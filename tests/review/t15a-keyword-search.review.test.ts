import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  keywordSearchBenefits,
  keywordSearchItems,
  listBenefits,
  matchesResidence,
  type BenefitListItem,
} from "../../src/lib/benefits/index.ts";
import { emptyProfile, type Profile } from "../../src/lib/profile/index.ts";

function item(id: string, f: Record<string, unknown> = {}, type: unknown = "중앙행정기관", agency: unknown = "기관"): BenefitListItem {
  return {
    id,
    list: { 서비스ID: id, 서비스명: "x", 소관기관명: agency, 소관기관유형: type, ...f },
    conditions: null,
  } as unknown as BenefitListItem;
}
const prof = (sido: string, sigungu?: string): Profile => ({
  ...emptyProfile(),
  residence: sigungu ? { sido, sigungu } : { sido },
});
const ids = (r: { id: string }[]) => r.map((x) => x.id);

describe("review: 경계", () => {
  it("빈 목록, undefined 프로필", () => {
    expect(keywordSearchItems([], undefined, "a")).toEqual([]);
    expect(keywordSearchItems([item("a", { 서비스명: "월세" })], undefined, "월세")).toHaveLength(1);
  });
  it("null 필드, 숫자 필드가 있어도 예외 없음", () => {
    const it1 = item("a", { 서비스명: null, 서비스목적요약: 5, 지원내용: null, 조회수: null });
    expect(keywordSearchItems([it1], null, "5")).toEqual([]);
    expect(keywordSearchItems([it1], null, null as unknown as string)).toEqual([]);
    expect(keywordSearchItems([it1], null, 123 as unknown as string)).toEqual([]);
  });
  it("전각 공백도 구분자(\\s)", () => {
    const r = keywordSearchItems([item("a", { 서비스명: "청년 월세" })], null, "청년　월세");
    expect(r).toHaveLength(1);
  });
  it("가중치 정확값: 서비스명5 > 목적2+분야2 > 지원내용1+대상1", () => {
    const items = [
      item("n", { 서비스명: "월세" }),
      item("sf", { 서비스목적요약: "월세", 서비스분야: "월세" }),
      item("ct", { 지원내용: "월세", 지원대상: "월세" }),
    ];
    expect(ids(keywordSearchItems(items, null, "월세"))).toEqual(["n", "sf", "ct"]);
  });
  it("같은 키워드 중복 입력은 두 번 합산(동작 기록)", () => {
    const items = [item("a", { 서비스명: "월세" }), item("b", { 지원내용: "월세 월세" })];
    expect(ids(keywordSearchItems(items, null, "월세 월세"))).toEqual(["a", "b"]);
  });
  it.each([-1, NaN, Infinity, 2.9, "3" as unknown as number, null as unknown as number])("limit %s", (l) => {
    const items = Array.from({ length: 12 }, (_, i) => item(String(i), { 서비스명: "월세" }));
    const n = keywordSearchItems(items, null, "월세", { limit: l }).length;
    if (l === -1) expect(n).toBe(0);
    else if (l === 2.9) expect(n).toBe(2);
    else expect(n).toBe(8);
  });
  it("입력 목록을 변경하지 않는다", () => {
    const items = [item("b", { 서비스명: "월세" }), item("a", { 서비스명: "월세" })];
    keywordSearchItems(items, null, "월세");
    expect(ids(items)).toEqual(["b", "a"]);
  });
  it("프로필 residence 누락/빈 시도면 지역 서비스 제외", () => {
    const items = [item("g", { 서비스명: "월세" }, "광역시도", "서울특별시"), item("c", { 서비스명: "월세" })];
    expect(ids(keywordSearchItems(items, { ...emptyProfile() }, "월세"))).toEqual(["c"]);
    expect(ids(keywordSearchItems(items, { ...emptyProfile(), residence: { sido: "" } } as Profile, "월세"))).toEqual(["c"]);
  });
  it("알 수 없는 기관유형/null 유형은 제외", () => {
    const items = [item("u", { 서비스명: "월세" }, "기타"), item("n", { 서비스명: "월세" }, null)];
    expect(keywordSearchItems(items, prof("서울특별시", "강남구"), "월세")).toEqual([]);
  });
  it("시군구가 시도 없는 프로필(sigungu 없음)이면 시군구 서비스 제외", () => {
    const items = [item("s", { 서비스명: "월세" }, "시군구", "서울특별시 강남구")];
    expect(keywordSearchItems(items, prof("서울특별시"), "월세")).toEqual([]);
  });
});

const has = fs.existsSync(path.join(process.cwd(), "data", "benefits.json"));
describe.skipIf(!has)("review: 실데이터 지역 혼입", () => {
  const profiles: [string, Profile | null][] = [
    ["서울", prof("서울특별시", "강남구")],
    ["경기", prof("경기도", "수원시")],
    ["부산", prof("부산광역시", "중구")],
    ["null", null],
  ];
  it.each(profiles)("%s", async (_n, p) => {
    const all = new Map((await listBenefits()).map((i) => [i.id, i]));
    for (const q of ["청년 월세", "임산부", "농업인", "  ", "zzzzqq"]) {
      const r = await keywordSearchBenefits(p, q);
      expect(r.length).toBeLessThanOrEqual(8);
      for (const x of r) {
        const l = all.get(x.id)!.list;
        expect(matchesResidence(l.소관기관유형, l.소관기관명, p?.residence ?? null)).toBe(true);
        expect("detail" in x).toBe(false);
      }
      if (q === "청년 월세") expect(r.length).toBeGreaterThan(0);
    }
  });
});
