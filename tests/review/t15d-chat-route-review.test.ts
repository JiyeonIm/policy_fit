import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../../src/app/api/chat/route";
import { createAnthropicClient } from "../../src/lib/ai/client.ts";
import type { ChatModelClient, ChatModelRequest } from "../../src/lib/ai/index.ts";
import { createRateLimiter } from "../../src/lib/ai/rate-limit.ts";
import { CHAT_MAX_BODY_BYTES, CHAT_RATE_LIMIT_PER_MINUTE } from "../../src/lib/ai/config.ts";
import { emptyProfile } from "../../src/lib/profile/index.ts";

vi.mock("../../src/lib/ai/rate-limit.ts", async (orig) => {
  const actual = await orig<typeof import("../../src/lib/ai/rate-limit.ts")>();
  // 운영 코드는 헤더를 읽지 않는다. 테스트에서만 헤더로 클라이언트를 구분한다.
  return { ...actual, clientKey: (h?: Headers) => h?.get("x-forwarded-for") ?? actual.SHARED_CLIENT_KEY };
});
vi.mock("../../src/lib/ai/client.ts", async (orig) => {
  const actual = await orig<typeof import("../../src/lib/ai/client.ts")>();
  return { ...actual, createAnthropicClient: vi.fn() };
});
let calls: ChatModelRequest[];
let n = 0;
beforeEach(() => {
  calls = [];
  const client: ChatModelClient = {
    async send(req, onDelta) {
      calls.push(req);
      onDelta?.("ok");
      return { content: [{ type: "text", text: "ok" }], stopReason: "end_turn", usage: { inputTokens: 1, outputTokens: 1 } };
    },
  };
  vi.mocked(createAnthropicClient).mockReturnValue(client);
});
afterEach(() => vi.useRealTimers());

function req(body: string, headers: Record<string, string> = {}) {
  return POST(new Request("http://localhost/api/chat", { method: "POST", headers: { "x-forwarded-for": `1.1.1.${++n}`, ...headers }, body }));
}
const U = [{ role: "user", content: "질문" }];

describe("T-15d review", () => {
  it("non-object JSON bodies are 400", async () => {
    for (const b of ["null", "[]", "42", '"s"', "", "true"]) {
      const r = await req(b);
      expect(r.status, b).toBe(400);
    }
    expect(calls).toHaveLength(0);
  });
  it("bad field types are 400", async () => {
    const bads = [
      { messages: "x" },
      { messages: [null] },
      { messages: [{ role: "user" }] },
      { messages: [{ role: "user", content: 5 }] },
      { messages: [{ role: "user", content: "a", extra: 1 }] },
      { messages: U, serviceId: 5 },
      { messages: U, serviceId: "" },
      { messages: U, profile: "x" },
      { messages: U, profile: [] },
      { messages: U, profile: { ...emptyProfile(), birthYear: 1800 } },
      { messages: U, profile: { ...emptyProfile(), birthYear: 3000 } },
      { messages: U, profile: { ...emptyProfile(), unknownKey: 1 } },
    ];
    for (const b of bads) expect((await req(JSON.stringify(b))).status, JSON.stringify(b)).toBe(400);
    expect(calls).toHaveLength(0);
  });
  it("__proto__ key is rejected, not polluting", async () => {
    const r = await req('{"messages":[{"role":"user","content":"a"}],"__proto__":{"x":1}}');
    expect(r.status).toBe(400);
  });
  it("body size boundary by bytes (multibyte)", async () => {
    const base = JSON.stringify({ messages: U, pad: "" });
    const padLen = CHAT_MAX_BODY_BYTES - Buffer.byteLength(base);
    // exact limit but unknown field -> 400 INVALID_REQUEST (not too large)
    const ok = JSON.stringify({ messages: U, pad: "x".repeat(padLen) });
    expect(Buffer.byteLength(ok)).toBe(CHAT_MAX_BODY_BYTES);
    expect((await (await req(ok)).json()).error.code).toBe("INVALID_REQUEST");
    const over = JSON.stringify({ messages: U, pad: "가".repeat(Math.ceil(CHAT_MAX_BODY_BYTES / 3)) });
    expect((await (await req(over)).json()).error.code).toBe("REQUEST_TOO_LARGE");
    // lying content-length (small) with big body still caught
    const lie = await req(over, { "content-length": "10" });
    expect(lie.status).toBe(400);
    // huge declared length
    expect((await req(JSON.stringify({ messages: U }), { "content-length": "999999" })).status).toBe(400);
  });
  it("whitespace serviceId behaves as none; missing profile ok", async () => {
    const r = await req(JSON.stringify({ messages: U, serviceId: "  " }));
    expect(r.status).toBe(200);
    expect(await r.text()).toBe("ok");
  });
  it("householdSize invalid values: still no leak", async () => {
    const r = await req(JSON.stringify({ messages: U, profile: { ...emptyProfile(), householdSize: 5 } }));
    expect(r.status).toBe(200);
    await r.text();
    expect(JSON.stringify(calls)).not.toContain("householdSize");
  });
  it("rate limit counts invalid requests; missing ip header shares one key", async () => {
    const mk = () => POST(new Request("http://localhost/api/chat", { method: "POST", body: "garbage" }));
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) expect((await mk()).status).toBe(400);
    const r = await mk();
    expect(r.status).toBe(429);
    expect((await r.json()).error.code).toBe("RATE_LIMITED");
  });
  it("limiter: sliding window, retryAfter, boundary at exactly 60s", () => {
    let t = 1000;
    const l = createRateLimiter(() => t);
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) expect(l.check("a").allowed).toBe(true);
    const x = l.check("a");
    expect(x.allowed).toBe(false);
    if (!x.allowed) expect(x.retryAfterSec).toBe(60);
    t += 59_999;
    expect(l.check("a").allowed).toBe(false);
    t += 1;
    expect(l.check("a").allowed).toBe(true);
    expect(l.check("b").allowed).toBe(true);
  });
  it("limiter prune with >1000 keys keeps working", () => {
    let t = 0;
    const l = createRateLimiter(() => t);
    for (let i = 0; i < 1500; i++) l.check("k" + i);
    t = 120_000;
    expect(l.check("new").allowed).toBe(true);
  });
  it("real clientKey ignores spoofable forwarding headers", async () => {
    const real = await vi.importActual<typeof import("../../src/lib/ai/rate-limit.ts")>("../../src/lib/ai/rate-limit.ts");
    const a = real.clientKey(new Headers({ "x-forwarded-for": "1.2.3.4", "x-real-ip": "5.6.7.8" }));
    expect(a).toBe(real.clientKey(new Headers()));
    expect(a).toBe(real.SHARED_CLIENT_KEY);
  });
  it("error body never echoes env key", async () => {
    process.env.ANTHROPIC_API_KEY = "sk-ant-SECRETVALUE";
    vi.mocked(createAnthropicClient).mockImplementation(() => {
      throw new Error("sk-ant-SECRETVALUE leaked");
    });
    const r = await req(JSON.stringify({ messages: U }));
    expect(await r.text()).not.toContain("SECRETVALUE");
    delete process.env.ANTHROPIC_API_KEY;
  });
});
