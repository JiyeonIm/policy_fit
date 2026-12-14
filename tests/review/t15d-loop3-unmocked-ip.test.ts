import { describe, expect, it } from "vitest";
import { clientKey, createRateLimiter } from "../../src/lib/ai/rate-limit.ts";
import { CHAT_RATE_LIMIT_PER_MINUTE } from "../../src/lib/ai/config.ts";

describe("실제 clientKey (모킹 없음)", () => {
  it("서로 다른 IP 헤더가 서로 다른 키를 낸다 (U-4: 다른 IP는 영향 없음)", () => {
    const a = clientKey(new Headers({ "x-forwarded-for": "1.1.1.1" }), true);
    const b = clientKey(new Headers({ "x-forwarded-for": "2.2.2.2" }), true);
    expect(a).not.toBe(b);
  });
  it("한 클라이언트가 한도를 채우면 다른 클라이언트가 막히지 않는다", () => {
    const l = createRateLimiter(() => 0);
    const a = clientKey(new Headers({ "x-forwarded-for": "1.1.1.1" }), true);
    const b = clientKey(new Headers({ "x-forwarded-for": "2.2.2.2" }), true);
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) l.check(a);
    expect(l.check(b).allowed).toBe(true);
  });
  it("가짜 시계로 1분 후 허용, 경계 직전 거절", () => {
    let t = 0;
    const l = createRateLimiter(() => t);
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) l.check("k");
    t = 59_999;
    expect(l.check("k").allowed).toBe(false);
    t = 60_000;
    expect(l.check("k").allowed).toBe(true);
  });
});
