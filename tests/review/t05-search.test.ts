import { describe, expect, it } from "vitest";
import { buildRegions, searchItems, matchesResidence, type BenefitListItem, type SearchOptions } from "../../src/lib/benefits/index";
import { emptyProfile, type Profile } from "../../src/lib/profile/index.ts";

const mk = (
  id: string,
  type: string | null,
  agency: string | null,
  views?: number | null,
  cond: Record<string, unknown> | null = null,
): BenefitListItem =>
  ({ id, list: { 서비스ID: id, 서비스명: id, 소관기관명: agency, 소관기관유형: type, 조회수: views }, conditions: cond }) as unknown as BenefitListItem;
const P = (r?: { sido: string; sigungu?: string }): Profile =>
  ({ ...emptyProfile(), birthYear: 1990, residence: r }) as unknown as Profile;
const S = (items: BenefitListItem[], p: Profile | null, o: SearchOptions = {}) =>
  searchItems(items, p, { currentYear: 2026, ...o });

describe("review T-05", () => {
  it("region 빈/이상 입력", () => {
    expect(buildRegions([])).toEqual([]);
    const r = buildRegions([mk("1", "시군구", ""), mk("2", "시군구", null), mk("3", "시군구", "서울특별시"), mk("4", "광역시도", "  세종특별자치시 "), mk("5", "시군구", "서울특별시  종로구"), mk("6", "시군구", "서울특별시 종로구"), mk("7", "교육청", "서울특별시교육청")]);
    expect(r).toEqual([{ sido: "서울특별시", sigungus: ["종로구"] }, { sido: "세종특별자치시", sigungus: [] }]);
  });
  it("U-3 규칙", () => {
    const r = { sido: "서울특별시", sigungu: "종로구" };
    expect(matchesResidence("광역시도", "서울특별시 ", r)).toBe(true);
    expect(matchesResidence("광역시도", "서울특별시교육청", r)).toBe(false);
    expect(matchesResidence("교육청", "서울특별시교육청", r)).toBe(true);
    expect(matchesResidence("교육청", "부산광역시교육청", r)).toBe(false);
    expect(matchesResidence("시군구", "서울특별시 중구", r)).toBe(false);
    expect(matchesResidence("시군구", "서울특별시 종로구", r)).toBe(true);
    expect(matchesResidence("지방공기업", "서울특별시 공사", r)).toBe(false);
    expect(matchesResidence("지방출자_출연기관", "서울특별시", r)).toBe(false);
    expect(matchesResidence(null, "x", r)).toBe(false);
    expect(matchesResidence("중앙행정기관", null, null)).toBe(true);
  });
  it("U-4/U-5/U-10", () => {
    const items = [mk("c", "중앙행정기관", "a"), mk("p", "공공기관", "b"), mk("g", "광역시도", "세종특별자치시"), mk("e", "교육청", "세종특별자치시교육청"), mk("s", "시군구", "세종특별자치시 x")];
    expect(S(items, null).items.map((i) => i.id).sort()).toEqual(["c", "p"]);
    expect(S(items, P()).items.map((i) => i.id).sort()).toEqual(["c", "p"]);
    expect(S(items, P({ sido: "세종특별자치시" })).items.map((i) => i.id).sort()).toEqual(["c", "e", "g", "p"]);
    expect(S(items, P({ sido: "" })).total).toBe(2);
    expect(S(items, null).items.every((i) => i.status === "check")).toBe(true);
  });
  it("정렬/동률 결정성/조회수 없음", () => {
    const base = [mk("b", "중앙행정기관", "a", 5), mk("a", "중앙행정기관", "a", 5), mk("z", "중앙행정기관", "a"), mk("y", "중앙행정기관", "a", null), mk("h", "중앙행정기관", "a", 100)];
    const o1 = S(base, null).items.map((i) => i.id);
    const o2 = S([...base].reverse(), null).items.map((i) => i.id);
    expect(o1).toEqual(["h", "a", "b", "y", "z"]);
    expect(o2).toEqual(o1);
  });
  it("U-7 unmet", () => {
    const unmet = { JA0110: 0, JA0111: 10 };
    const items = [mk("u", "중앙행정기관", "a", 999, unmet), mk("k", "중앙행정기관", "a", 1)];
    expect(S(items, P()).total).toBe(1);
    const r = S(items, P(), { includeUnmet: true });
    expect(r.total).toBe(2);
    expect(r.items.map((i) => i.id)).toEqual(["k", "u"]);
    expect(r.items[1].status).toBe("unmet");
  });
  it("U-8 페이지네이션", () => {
    const items = Array.from({ length: 125 }, (_, i) => mk(String(i).padStart(3, "0"), "중앙행정기관", "a", i));
    expect(S(items, null, { pageSize: 50, page: 3 }).items).toHaveLength(25);
    expect(S(items, null, { pageSize: 50, page: 3 }).total).toBe(125);
    const out = S(items, null, { page: 99 });
    expect(out.items).toEqual([]); expect(out.total).toBe(125);
    expect(S(items, null).items).toHaveLength(20);
    expect(S(items, null, { pageSize: 1000 }).pageSize).toBe(50);
    expect(S(items, null, { pageSize: 0 }).pageSize).toBe(1);
    expect(S(items, null, { pageSize: -5 }).pageSize).toBe(1);
    expect(S(items, null, { page: 0 }).page).toBe(1);
    expect(S(items, null, { page: -3 }).page).toBe(1);
    expect(S(items, null, { page: NaN, pageSize: NaN }).items).toHaveLength(20);
    expect(S(items, null, { page: "2" as unknown as number }).page).toBe(1);
    expect(S([], null).items).toEqual([]);
  });
  it("U-9 필드", () => {
    const it = S([mk("1", "중앙행정기관", "a")], null).items[0];
    expect(Object.keys(it).sort()).toEqual(["agency", "deadlineText", "id", "name", "status", "summary", "supportType"]);
    expect(it.summary).toBeNull();
    expect(it).not.toHaveProperty("detail");
  });
});
