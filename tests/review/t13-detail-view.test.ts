import { describe, expect, it } from "vitest";
import { buildDetailView, usableText, usableUrl } from "../../src/lib/benefits/detail-view";

describe("T-13 review edge", () => {
  it("non-string values are ignored", () => {
    for (const v of [0, 1, true, false, [], ["a"], {}, NaN]) {
      const r = buildDetailView({ 지원내용: v, 상세조회URL: v }, { 지원대상: v, 구비서류: v, 온라인신청사이트URL: v });
      expect(r.support).toBeNull();
      expect(r.target).toBeNull();
      expect(r.documents).toEqual([]);
      expect(r.officialUrl).toBeNull();
      expect(r.applyUrl).toBeNull();
    }
  });
  it("non-object inputs do not throw", () => {
    for (const x of [null, undefined, 5 as never, "str" as never, [] as never]) {
      expect(() => buildDetailView(x, x)).not.toThrow();
    }
  });
  it("fullwidth / nbsp / tab whitespace", () => {
    expect(usableText("　")).toBeNull();
    expect(usableText(" ")).toBeNull();
    expect(usableText("\t\n")).toBeNull();
    expect(usableText("해당　없음")).toBeNull();
    expect(usableText("해당없음.")).toBe("해당없음.");
    expect(usableText("해당 없음 없음")).not.toBeNull();
  });
  it("fallback skips none-valued detail even when list also none", () => {
    expect(buildDetailView({ 지원내용: "해당없음" }, { 지원내용: "" }).support).toBeNull();
  });
  it("urls", () => {
    expect(usableUrl("HTTPS://a.kr")).toBe("HTTPS://a.kr");
    expect(usableUrl("https://")).toBeNull();
    expect(usableUrl("ftp://a.kr")).toBeNull();
    expect(usableUrl("data:text/html,x")).toBeNull();
    expect(usableUrl("https://a.kr\nhttps://b.kr")).toBeNull();
    expect(usableUrl(" ")).toBeNull();
  });
  it("document and law ordering and only requested keys", () => {
    const r = buildDetailView({}, { 자치법규: "c", 법령: "a", 행정규칙: "b", 구비서류: "x", 기타: "y" });
    expect(r.laws.map((l) => l.label)).toEqual(["법령", "행정규칙", "자치법규"]);
    expect(r.documents.map((l) => l.label)).toEqual(["구비서류"]);
  });
  it("deadline falls back to list; criteria/method do not", () => {
    const r = buildDetailView({ 신청기한: "L", 선정기준: "x", 신청방법: "y" }, null);
    expect(r.deadline).toBe("L");
    expect(r.criteria).toBeNull();
    expect(r.method).toBeNull();
  });
  it("prototype-ish keys", () => {
    expect(() => buildDetailView(Object.create(null), { __proto__: null } as never)).not.toThrow();
  });
});
