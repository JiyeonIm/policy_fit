import { describe, expect, it } from "vitest";
import { chatEntryUrl } from "../../src/lib/chat/entry.ts";

describe("chatEntryUrl review", () => {
  it("falsy/blank", () => {
    expect(chatEntryUrl(undefined)).toBe("/chat");
    expect(chatEntryUrl(null)).toBe("/chat");
    expect(chatEntryUrl("")).toBe("/chat");
  });
  it("whitespace-only id is encoded (receiver trims it)", () => {
    expect(chatEntryUrl("   ")).toBe("/chat?serviceId=%20%20%20");
  });
  it("korean and reserved chars roundtrip", () => {
    for (const id of ["가나다", "a+b", "100%", "a b", "?serviceId=x&profile=1", "../x", "x\n"]) {
      const u = new URL(chatEntryUrl(id), "http://x");
      expect(u.pathname).toBe("/chat");
      expect([...u.searchParams.keys()]).toEqual(["serviceId"]);
      expect(u.searchParams.get("serviceId")).toBe(id);
    }
  });
  it("lone surrogate does not crash", () => {
    expect(() => chatEntryUrl("\ud800")).toThrow();
  });
});
