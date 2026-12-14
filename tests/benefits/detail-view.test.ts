import { describe, expect, it } from "vitest";
import {
  buildDetailView,
  usableText,
  usableUrl,
} from "../../src/lib/benefits/detail-view";

describe("U-1 폴백 규칙", () => {
  const list = {
    지원내용: "목록 내용",
    지원대상: "목록 대상",
    접수기관: "목록 기관",
    전화문의: "목록 전화",
    신청기한: "목록 기한",
  };
  it("detail 값이 있으면 detail을 쓴다", () => {
    const v = buildDetailView(list, {
      지원내용: "상세 내용",
      지원대상: "상세 대상",
      접수기관명: "상세 기관",
      문의처: "상세 문의",
      신청기한: "상세 기한",
    });
    expect(v.support).toBe("상세 내용");
    expect(v.target).toBe("상세 대상");
    expect(v.agency).toBe("상세 기관");
    expect(v.contact).toBe("상세 문의");
    expect(v.deadline).toBe("상세 기한");
  });
  it("detail 값이 없으면 목록 값을 쓴다", () => {
    const v = buildDetailView(list, { 지원내용: "", 지원대상: "  ", 접수기관명: null, 문의처: "해당없음" });
    expect(v.support).toBe("목록 내용");
    expect(v.target).toBe("목록 대상");
    expect(v.agency).toBe("목록 기관");
    expect(v.contact).toBe("목록 전화");
  });
});

describe("U-2 빈 값, 해당없음, detail null", () => {
  it.each([[""], ["   "], [null], [undefined], ["해당없음"], [" 해당 없음 "], ["해당\n없음"], [3]])(
    "%j 는 항목에서 빠진다",
    (value) => {
      const v = buildDetailView({}, { 지원내용: value, 선정기준: value, 신청방법: value, 구비서류: value, 법령: value });
      expect(v.support).toBeNull();
      expect(v.criteria).toBeNull();
      expect(v.method).toBeNull();
      expect(v.documents).toEqual([]);
      expect(v.laws).toEqual([]);
    },
  );
  it("detail이 null이면 목록 필드만으로 구성된다", () => {
    const v = buildDetailView(
      { 지원내용: "A", 지원대상: "B", 접수기관: "C", 전화문의: "D", 신청기한: "E", 상세조회URL: "https://x.kr/a" },
      null,
    );
    expect(v).toMatchObject({ support: "A", target: "B", agency: "C", contact: "D", deadline: "E", officialUrl: "https://x.kr/a" });
    expect(v.criteria).toBeNull();
    expect(v.method).toBeNull();
    expect(v.documents).toEqual([]);
    expect(v.laws).toEqual([]);
    expect(v.applyUrl).toBeNull();
  });
  it("list도 detail도 null이어도 예외 없이 모두 비어 있다", () => {
    const v = buildDetailView(null, undefined);
    expect(v.support).toBeNull();
    expect(v.officialUrl).toBeNull();
  });
  it("값은 원문(줄바꿈 포함) 그대로 둔다", () => {
    expect(buildDetailView({}, { 신청방법: "1. 방문\n2. 우편" }).method).toBe("1. 방문\n2. 우편");
    expect(usableText("해당없음 외 기타")).toBe("해당없음 외 기타");
  });
});

describe("U-3 필요서류, 근거 법령", () => {
  it("값이 있는 것만 라벨과 함께 담는다", () => {
    const v = buildDetailView({}, {
      구비서류: "신분증",
      본인확인필요구비서류: "",
      공무원확인구비서류: "주민등록등본",
      법령: "해당없음",
      행정규칙: "규칙 A",
      자치법규: null,
    });
    expect(v.documents).toEqual([
      { label: "구비서류", text: "신분증" },
      { label: "공무원확인구비서류", text: "주민등록등본" },
    ]);
    expect(v.laws).toEqual([{ label: "행정규칙", text: "규칙 A" }]);
  });
});

describe("U-4 공식 링크", () => {
  it("상세조회URL이 있으면 officialUrl, 온라인신청사이트URL이 있을 때만 applyUrl", () => {
    const a = buildDetailView({ 상세조회URL: "https://www.gov.kr/portal/1" }, { 온라인신청사이트URL: "https://apply.kr" });
    expect(a.officialUrl).toBe("https://www.gov.kr/portal/1");
    expect(a.applyUrl).toBe("https://apply.kr");
    const b = buildDetailView({ 상세조회URL: "https://www.gov.kr/portal/1" }, { 온라인신청사이트URL: "" });
    expect(b.applyUrl).toBeNull();
    const c = buildDetailView({}, { 온라인신청사이트URL: "https://apply.kr" });
    expect(c.officialUrl).toBeNull();
  });
  it("http(s)가 아닌 스킴과 공백 포함 값은 링크로 만들지 않는다", () => {
    expect(usableUrl("javascript:alert(1)")).toBeNull();
    expect(usableUrl("www.gov.kr")).toBeNull();
    expect(usableUrl("해당없음")).toBeNull();
    expect(usableUrl("https://a.kr/x y")).toBeNull();
    expect(usableUrl("  http://a.kr  ")).toBe("http://a.kr");
  });
});
