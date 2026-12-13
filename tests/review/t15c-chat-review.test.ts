import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBenefitsCache } from "../../lib/benefits/index.ts";
import {
  AI_MODEL_ID, ChatError, streamChat, truncateHistory, TOOL_DEFINITIONS, buildSystemPrompt,
  type ChatModelClient, type ChatModelRequest, type ChatModelResponse, type ChatMessage,
} from "../../lib/ai/index.ts";
import { emptyProfile } from "../../lib/profile/index.ts";

const recs = [{
  id: "S1",
  list: { 서비스ID: "S1", 서비스명: "청년 월세 지원", 서비스목적요약: "월세", 신청기한: "상시", 소관기관명: "국토부", 소관기관유형: "중앙", 상세조회URL: "https://e.test/S1" },
  conditions: { 서비스ID: "S1", JA0110: 19, JA0111: 34 }, detail: null,
}];
let dir: string, file: string;
beforeEach(async () => { resetBenefitsCache(); dir = await fs.mkdtemp(path.join(os.tmpdir(), "rv-")); file = path.join(dir, "b.json"); await fs.writeFile(file, JSON.stringify(recs)); });
afterEach(async () => { await fs.rm(dir, { recursive: true, force: true }); });

const prof = { ...emptyProfile(), birthYear: 1987, residence: { sido: "서울특별시" }, householdSize: 7 };
const R = (o: Partial<ChatModelResponse> = {}): ChatModelResponse => ({ content: [{ type: "text", text: "ok" }], stopReason: "end_turn", usage: { inputTokens: 1, outputTokens: 1 }, ...o });
function fake(f: (r: ChatModelRequest, n: number) => ChatModelResponse | unknown) {
  const calls: ChatModelRequest[] = [];
  const client: ChatModelClient = { async send(req, d) {
    calls.push({ ...req, messages: [...req.messages] });
    const r = f(req, calls.length);
    if (r instanceof Error || (r && typeof r === "object" && !("content" in (r as object)))) throw r;
    for (const b of (r as ChatModelResponse).content) if (b.type === "text") d?.(b.text);
    return r as ChatModelResponse;
  } };
  return { client, calls };
}
async function readAll(s: ReadableStream<Uint8Array>) { const r = s.getReader(); const d = new TextDecoder(); let o = ""; for (;;) { const x = await r.read(); if (x.done) return o; o += d.decode(x.value, { stream: true }); } }
const msgs = (n: number): ChatMessage[] => Array.from({ length: n }, (_, i) => ({ role: i % 2 === 0 ? "user" : "assistant", content: `m${i}` }));
const tu = (id: string, name: string, input: Record<string, unknown> = {}) => ({ type: "tool_use" as const, id, name, input });
const inp = (client: ChatModelClient, o = {}) => ({ messages: [{ role: "user" as const, content: "q" }], profile: prof, client, filePath: file, year: 2026, ...o });

describe("truncateHistory edges", () => {
  it("empty -> []", () => expect(truncateHistory([])).toEqual([]));
  it("only assistant -> []", () => expect(truncateHistory([{ role: "assistant", content: "a" }])).toEqual([]));
  it("10 turns kept fully, 11 turns drops oldest", () => {
    expect(truncateHistory(msgs(19)).length).toBe(19);
    const t = truncateHistory(msgs(21));
    expect(t[0].content).toBe("m2"); expect(t[0].role).toBe("user"); expect(t.length).toBe(19);
  });
  it("leading assistant is dropped", () => {
    const t = truncateHistory([{ role: "assistant", content: "x" }, ...msgs(3)]);
    expect(t[0].role).toBe("user");
  });
});

describe("loop edges", () => {
  it("5 tools then 6th request toolChoice none; parallel 7 tools executes <=5", async () => {
    const { client, calls } = fake((_r, n) => n === 1
      ? R({ content: Array.from({ length: 7 }, (_, i) => tu(`t${i}`, "search_benefits", { query: "월세" })), stopReason: "tool_use" })
      : R({ content: [{ type: "text", text: "final" }] }));
    const text = await readAll(await streamChat(inp(client)));
    expect(text).toBe("final");
    const last = calls[1].messages.at(-1)!.content as { is_error?: boolean }[];
    expect(last.length).toBe(7);
    expect(last.filter((b) => !b.is_error).length).toBe(5);
    expect(last.filter((b) => b.is_error).length).toBe(2);
    expect(calls[1].toolChoice).toBe("none");
  });
  it("infinite tool requests terminate with error (no infinite loop)", async () => {
    const { client, calls } = fake(() => R({ content: [tu("x", "search_benefits", { query: "a" })], stopReason: "tool_use" }));
    await expect(readAll(await streamChat(inp(client)))).rejects.toBeInstanceOf(ChatError);
    expect(calls.length).toBeLessThanOrEqual(8);
    expect(calls.filter((c) => c.toolChoice === "auto").length).toBe(5);
  });
  it("unknown tool name / garbage input does not crash", async () => {
    const { client } = fake((_r, n) => n === 1 ? R({ content: [tu("a", "nope"), tu("b", "check_eligibility", { serviceId: 123 }), tu("c", "search_benefits", {})], stopReason: "tool_use" }) : R());
    expect(await readAll(await streamChat(inp(client)))).toBe("ok");
  });
  it("profile null still works with check_eligibility", async () => {
    const { client } = fake((_r, n) => n === 1 ? R({ content: [tu("a", "check_eligibility", { serviceId: "S1", profile: { birthYear: 1 } })], stopReason: "tool_use" }) : R());
    expect(await readAll(await streamChat(inp(client, { profile: null })))).toBe("ok");
  });
  it("injected profile used, not model-supplied", async () => {
    const { client, calls } = fake((_r, n) => n === 1 ? R({ content: [tu("a", "check_eligibility", { serviceId: "S1", profile: { birthYear: 1950 } })], stopReason: "tool_use" }) : R());
    await readAll(await streamChat(inp(client)));
    const a = JSON.stringify(calls[1].messages.at(-1));
    const b = fake((_r, n) => n === 1 ? R({ content: [tu("a", "check_eligibility", { serviceId: "S1" })], stopReason: "tool_use" }) : R());
    await readAll(await streamChat(inp(b.client)));
    expect(a).toBe(JSON.stringify(b.calls[1].messages.at(-1)));
  });
  it("request: model id, tools, system equal T-15b", async () => {
    const { client, calls } = fake(() => R());
    await readAll(await streamChat(inp(client, { serviceId: "S1" })));
    expect(calls[0].model).toBe(AI_MODEL_ID);
    expect(calls[0].model).toBe("claude-sonnet-5-5");
    expect(calls[0].tools).toEqual(TOOL_DEFINITIONS);
    expect(calls[0].system).toBe(await buildSystemPrompt({ profile: prof, serviceId: "S1", filePath: file }));
    expect(calls[0].system).not.toMatch(/가구원/);
  });
  it("serviceId unknown / blank", async () => {
    const { client } = fake(() => R());
    await expect(streamChat(inp(client, { serviceId: "ZZZ" }))).rejects.toMatchObject({ kind: "service_not_found" });
    expect(await readAll(await streamChat(inp(client, { serviceId: "  " })))).toBe("ok");
    expect(await readAll(await streamChat(inp(client, { serviceId: null })))).toBe("ok");
  });
  it("errors classified, no leaks", async () => {
    const SECRET = "sk-ant-SECRET1987 q 서울특별시";
    const cases: [unknown, string][] = [
      [Object.assign(new Error(SECRET), { status: 429 }), "rate_limit"],
      [Object.assign(new Error(SECRET), { status: 503 }), "server"],
      [Object.assign(new Error(SECRET), { name: "APIConnectionTimeoutError" }), "timeout"],
      [Object.assign(new Error(SECRET), { status: 401 }), "auth"],
      [Object.assign(new Error(SECRET), { status: 400 }), "bad_request"],
      [new Error(SECRET), "unknown"], [null, "unknown"], ["str", "unknown"],
    ];
    for (const [e, kind] of cases) {
      const { client } = fake(() => { throw e; });
      const err = await readAll(await streamChat(inp(client))).catch((x) => x);
      expect(err).toBeInstanceOf(ChatError); expect(err.kind).toBe(kind);
      const ser = err.message + JSON.stringify(err) + String(err.stack ?? "").split("\n")[0];
      expect(ser).not.toMatch(/SECRET|1987|서울/); expect((err as { cause?: unknown }).cause).toBeUndefined();
    }
  });
  it("mid-stream failure after text surfaces error", async () => {
    const { client } = fake((_r, n) => n === 1 ? R({ content: [tu("a", "search_benefits", { query: "월세" })], stopReason: "tool_use" }) : Object.assign(new Error("x"), { status: 500 }));
    const s = (await streamChat(inp(client))).getReader();
    await expect(s.read()).rejects.toMatchObject({ kind: "server" });
  });
  it("missing API key -> config error before stream", async () => {
    const old = process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_API_KEY;
    try { await expect(streamChat({ messages: [{ role: "user", content: "q" }], profile: null, filePath: file })).rejects.toMatchObject({ kind: "config" }); }
    finally { if (old !== undefined) process.env.ANTHROPIC_API_KEY = old; }
  });
  it("empty messages: does not hang", async () => {
    const { client, calls } = fake(() => R());
    const r = await Promise.race([readAll(await streamChat(inp(client, { messages: [] }))).then(() => "done", () => "err"), new Promise((r) => setTimeout(() => r("hang"), 2000))]);
    expect(["done", "err"]).toContain(r);
    console.log("empty messages -> model called with", calls[0]?.messages.length);
  });
  it("max_tokens stop with text", async () => {
    const { client } = fake(() => R({ stopReason: "max_tokens" }));
    expect(await readAll(await streamChat(inp(client)))).toBe("ok");
  });
});
