import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  KEYWORD_SEARCH_LIMIT,
  keywordSearchBenefits,
  keywordSearchItems,
  matchesResidence,
  type BenefitListItem,
} from "../../src/lib/benefits/index.ts";
import { emptyProfile, type Profile } from "../../src/lib/profile/index.ts";

function item(
  id: string,
  fields: Record<string, unknown> = {},
  type: string | null = "중앙행정기관",
  agency: string | null = "기관",
): BenefitListItem {
  const list = {
    서비스ID: id,
    서비스명: `이름 ${id}`,
    소관기관명: agency,
    소관기관유형: type,
    서비스목적요약: "요약",
    신청기한: "상시",
    상세조회URL: `https://example.test/${id}`,
    ...fields,
  };
  return { id, list, conditions: null } as unknown as BenefitListItem;
}
const prof = (sido: string, sigungu?: string): Profile => ({
  ...emptyProfile(),
  residence: sigungu ? { sido, sigungu } : { sido },
});
const ids = (r: { id: string }[]) => r.map((x) => x.id);

describe("키워드 검색 점수 (U-1, U-2)", () => {
  it("서비스명 일치가 지원대상 일치보다 앞", () => {
    const items = [
      item("t", { 서비스명: "가", 서비스목적요약: "", 지원대상: "월세 지원" }),
      item("n", { 서비스명: "월세 지원", 서비스목적요약: "" }),
    ];
    expect(ids(keywordSearchItems(items, null, "월세"))).toEqual(["n", "t"]);
  });

  it("키워드마다 합산한다", () => {
    const items = [
      item("one", { 서비스명: "청년 지원", 서비스목적요약: "" }),
      item("two", { 서비스명: "청년 월세", 서비스목적요약: "" }),
    ];
    expect(ids(keywordSearchItems(items, null, "청년  월세"))).toEqual(["two", "one"]);
  });

  it("동점이면 조회수 내림차순, 같으면 ID 오름차순", () => {
    const base = { 서비스명: "월세", 서비스목적요약: "" };
    const items = [
      item("b", { ...base, 조회수: 5 }),
      item("a", { ...base, 조회수: 5 }),
      item("c", { ...base, 조회수: 100 }),
      item("d", { ...base }),
    ];
    expect(ids(keywordSearchItems(items, null, "월세"))).toEqual(["c", "a", "b", "d"]);
  });
});

describe("지역 필터 (U-3)", () => {
  const items = [
    item("c", {}, "중앙행정기관", "국세청"),
    item("p", {}, "공공기관", "공단"),
    item("seoul", {}, "광역시도", "서울특별시"),
    item("busan", {}, "광역시도", "부산광역시"),
    item("gg", {}, "광역시도", "경기도"),
    item("gangnam", {}, "시군구", "서울특별시 강남구"),
    item("jung", {}, "시군구", "부산광역시 중구"),
    item("edu", {}, "교육청", "부산광역시교육청"),
  ];
  const q = (p: Profile | null) => ids(keywordSearchItems(items, p, "이름"));

  it("서울특별시 강남구", () => {
    expect(q(prof("서울특별시", "강남구")).sort()).toEqual(["c", "gangnam", "p", "seoul"]);
  });
  it("경기도", () => {
    expect(q(prof("경기도")).sort()).toEqual(["c", "gg", "p"]);
  });
  it("부산광역시", () => {
    expect(q(prof("부산광역시", "중구")).sort()).toEqual(["busan", "c", "edu", "jung", "p"]);
  });
  it("프로필 null이면 중앙행정기관과 공공기관만", () => {
    expect(q(null).sort()).toEqual(["c", "p"]);
  });
});

describe("빈 질의 (U-4)", () => {
  const items = [item("a")];
  it.each(["", "   ", "\t\n", "없는단어xyz"])("빈 배열: %j", (query) => {
    expect(keywordSearchItems(items, null, query)).toEqual([]);
  });
  it("문자열이 아닌 값도 예외 없이 빈 배열", () => {
    expect(keywordSearchItems(items, null, undefined as unknown as string)).toEqual([]);
  });
});

describe("limit (U-5)", () => {
  const items = Array.from({ length: 20 }, (_, i) => item(String(i).padStart(2, "0")));
  it("기본 상한은 상수", () => {
    expect(keywordSearchItems(items, null, "이름")).toHaveLength(KEYWORD_SEARCH_LIMIT);
    expect(KEYWORD_SEARCH_LIMIT).toBe(8);
  });
  it("limit 지정", () => {
    expect(keywordSearchItems(items, null, "이름", { limit: 3 })).toHaveLength(3);
    expect(keywordSearchItems(items, null, "이름", { limit: 0 })).toHaveLength(0);
    expect(keywordSearchItems(items, null, "이름", { limit: 100 })).toHaveLength(20);
  });
});

describe("반환 항목 (U-6)", () => {
  it("필수 필드가 있고 detail은 없다", () => {
    const [r] = keywordSearchItems([item("x", { 신청기한: "2026-12-31" })], null, "이름");
    expect(r).toEqual({
      id: "x",
      name: "이름 x",
      summary: "요약",
      agency: "기관",
      deadlineText: "2026-12-31",
      detailUrl: "https://example.test/x",
    });
    expect("detail" in r).toBe(false);
  });
  it("값이 없으면 null", () => {
    const [r] = keywordSearchItems(
      [item("y", { 서비스목적요약: undefined, 신청기한: undefined, 상세조회URL: undefined, 서비스명: "이름 y" })],
      null,
      "이름",
    );
    expect(r.summary).toBeNull();
    expect(r.deadlineText).toBeNull();
    expect(r.detailUrl).toBeNull();
  });
});

const has = fs.existsSync(path.join(process.cwd(), "data", "benefits.json"));
describe.skipIf(!has)("실제 data/ (U-7)", () => {
  it("청년 월세 검색 결과가 있고 모두 거주지 필터를 통과한다", async () => {
    const residence = { sido: "서울특별시", sigungu: "강남구" };
    const r = await keywordSearchBenefits(prof(residence.sido, residence.sigungu), "청년 월세");
    expect(r.length).toBeGreaterThanOrEqual(1);
    const { listBenefits } = await import("../../src/lib/benefits/index.ts");
    const byId = new Map((await listBenefits()).map((i) => [i.id, i]));
    for (const x of r) {
      const l = byId.get(x.id)!.list;
      expect(matchesResidence(l.소관기관유형, l.소관기관명, residence)).toBe(true);
    }
  });
});
