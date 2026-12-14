import { describe, expect, it } from "vitest";
import { chatEntryUrl } from "../../src/lib/chat/entry.ts";

describe("상담 진입 URL [U-1]", () => {
  it("serviceId가 없으면 쿼리 없는 /chat", () => {
    expect(chatEntryUrl()).toBe("/chat");
    expect(chatEntryUrl(null)).toBe("/chat");
    expect(chatEntryUrl("")).toBe("/chat");
  });
  it("서비스ID를 싣는다", () => {
    expect(chatEntryUrl("149200005007")).toBe("/chat?serviceId=149200005007");
  });
  it("예약문자를 인코딩한다", () => {
    const url = chatEntryUrl("a&b=c#d/e ?f");
    expect(url).toBe("/chat?serviceId=a%26b%3Dc%23d%2Fe%20%3Ff");
    expect(new URL(url, "http://x").searchParams.get("serviceId")).toBe("a&b=c#d/e ?f");
    expect(new URL(url, "http://x").searchParams.size).toBe(1);
  });
});
