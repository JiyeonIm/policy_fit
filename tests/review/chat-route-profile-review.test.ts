import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../../src/app/api/chat/route";
import { createAnthropicClient } from "../../src/lib/ai/client.ts";
import type { ChatModelRequest } from "../../src/lib/ai/index.ts";
import { resetBenefitsCache } from "../../src/lib/benefits/index.ts";
import { emptyProfile } from "../../src/lib/profile/index.ts";
import { toChatProfile } from "../../src/lib/consent/chat-profile.ts";

vi.mock("../../src/lib/ai/client.ts", async (orig) => {
  const actual = await orig<typeof import("../../src/lib/ai/client.ts")>();
  return { ...actual, createAnthropicClient: vi.fn() };
});
let dir: string;
let calls: ChatModelRequest[];
let n = 0;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "rv-"));
  vi.spyOn(process, "cwd").mockReturnValue(dir);
  fs.mkdirSync(path.join(dir, "data"), { recursive: true });
  fs.writeFileSync(path.join(dir, "data", "benefits.json"), "[]");
  resetBenefitsCache();
  calls = [];
  vi.stubEnv("TRUST_PROXY_HEADERS", "true");
  vi.mocked(createAnthropicClient).mockReturnValue({
    async send(req, onDelta) {
      calls.push({ ...req });
      onDelta?.("ok");
      return { content: [{ type: "text", text: "ok" }], stopReason: "end_turn", usage: { inputTokens: 1, outputTokens: 1 } };
    },
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });
const post = (profile: unknown, omit = false) =>
  POST(new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.9.0.${++n}` },
    body: JSON.stringify(omit ? { messages: [{ role: "user", content: "hi" }] } : { messages: [{ role: "user", content: "hi" }], profile }),
  }));
const base = { ...emptyProfile(), birthYear: 1995, residence: { sido: "서울특별시" } };
describe("chat route profile", () => {
  it("toChatProfile output accepted", async () => {
    expect((await post(toChatProfile(base as never))).status).toBe(200);
  });
  it("null and omitted accepted", async () => {
    expect((await post(null)).status).toBe(200);
    expect((await post(undefined, true)).status).toBe(200);
  });
  it("garbage profile rejected", async () => {
    for (const p of ["x", 5, [], [1], true]) expect((await post(p)).status).toBe(400);
  });
  it("invalid field rejected even without householdSize", async () => {
    const p = { ...toChatProfile(base as never), birthYear: "abc" };
    expect((await post(p)).status).toBe(400);
    const q = { ...toChatProfile(base as never), birthYear: 1800 };
    expect((await post(q)).status).toBe(400);
  });
  it("householdSize provided is dropped / not forwarded", async () => {
    const r = await post({ ...toChatProfile(base as never), householdSize: 6 });
    expect(r.status).toBe(200);
    expect(JSON.stringify(calls)).not.toContain('"householdSize":6');
  });
});
