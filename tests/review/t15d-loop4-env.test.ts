import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "../../src/app/api/chat/route";
import { CHAT_RATE_LIMIT_PER_MINUTE } from "../../src/lib/ai/config.ts";
import { clientKey } from "../../src/lib/ai/rate-limit.ts";

afterEach(() => vi.unstubAllEnvs());
const req = (ip: string) =>
  new Request("http://x/api/chat", { method: "POST", headers: { "x-forwarded-for": ip }, body: "bad" });

describe("loop4 clientKey/env", () => {
  it("clientKey 경계", () => {
    expect(clientKey()).toBe("shared");
    expect(clientKey(new Headers(), true)).toBe("shared");
    expect(clientKey(new Headers({ "x-forwarded-for": " , 1.1.1.1" }), true)).toBe("shared");
    expect(clientKey(new Headers({ "x-forwarded-for": " 1.1.1.1 , 2.2.2.2" }), true)).toBe("ip:1.1.1.1");
  });
  it("env 꺼짐: 헤더가 달라도 합산되어 429", async () => {
    vi.stubEnv("TRUST_PROXY_HEADERS", "TRUE");
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) expect((await POST(req("9.9.9." + i))).status).toBe(400);
    const r = await POST(req("8.8.8.8"));
    expect(r.status).toBe(429);
    expect(r.headers.get("Retry-After")).toBeTruthy();
  });
});
