import { describe, expect, it } from "vitest";
import { buildRegions, searchItems, type BenefitListItem } from "../../src/lib/benefits/index";
import {
  GENDERS,
  HOUSEHOLD_SITUATIONS,
  INCOME_BANDS,
  TRAITS,
  emptyProfile,
  type Profile,
} from "../../src/lib/profile/index.ts";

const YEAR = 2026;
const allY: Record<string, unknown> = { JA0110: 0, JA0111: 120 };
for (const g of [...GENDERS, ...INCOME_BANDS, ...TRAITS, ...HOUSEHOLD_SITUATIONS]) allY[g.code] = "Y";

type Kind = "met" | "unmet" | "check";
function item(
  id: string,
  type: string | null,
  agency: string | null,
  opts: { kind?: Kind; views?: number | null } = {},
): BenefitListItem {
  const kind = opts.kind ?? "met";
  const conditions =
    kind === "check" ? null : kind === "unmet" ? { 서비스ID: id, JA0110: 0, JA0111: 10 } : { 서비스ID: id, ...allY };
  const list: Record<string, unknown> = {
    서비스ID: id,
    서비스명: `이름 ${id}`,
    소관기관명: agency,
    소관기관유형: type,
    서비스목적요약: "요약",
    지원유형: "현금",
    신청기한: "상시",
  };
  if (opts.views !== null && opts.views !== undefined) list.조회수 = opts.views;
  return { id, list, conditions } as unknown as BenefitListItem;
}
const prof = (p: Partial<Profile> = {}): Profile => ({ ...emptyProfile(), birthYear: 1990, ...p });
const search = (items: BenefitListItem[], p: Profile | null, o = {}) =>
  searchItems(items, p, { currentYear: YEAR, pageSize: 50, ...o });
const ids = (items: BenefitListItem[], p: Profile | null, o = {}) =>
  search(items, p, o).items.map((i) => i.id);

const REGION_ITEMS = [
  item("c", "중앙행정기관", "국세청"),
  item("p", "공공기관", "공단"),
  item("g1", "광역시도", "서울특별시"),
  item("g2", "광역시도", "부산광역시"),
  item("e1", "교육청", "서울특별시교육청"),
  item("e2", "교육청", "부산광역시교육청"),
  item("s1", "시군구", "서울특별시 종로구"),
  item("s2", "시군구", "서울특별시 중구"),
  item("s3", "시군구", "부산광역시 중구"),
  item("f", "지방출자_출연기관", "서울특별시 어떤재단"),
  item("u", "지방공기업", "서울특별시 공사"),
];

describe("지역 목록 (U-1, U-2)", () => {
  const items = [
    item("1", "광역시도", "서울특별시"),
    item("2", "광역시도", "세종특별자치시"),
    item("3", "광역시도", "제주특별자치도"),
    item("4", "시군구", "서울특별시 종로구"),
    item("5", "시군구", "서울특별시 종로구"),
    item("6", "시군구", "서울특별시 중구"),
    item("7", "시군구", "경기도 수원시"),
    item("8", "중앙행정기관", "국세청"),
    item("9", "교육청", "강원특별자치도교육청"),
    item("10", "시군구", null),
  ];
  const r = buildRegions(items);
  it("시도는 광역시도 이름과 시군구 첫 단어의 합집합", () => {
    expect(r.map((x) => x.sido)).toEqual(["경기도", "서울특별시", "세종특별자치시", "제주특별자치도"]);
  });
  it("시군구 유형이 없는 시도는 시군구 목록이 빈 배열", () => {
    expect(r.find((x) => x.sido === "세종특별자치시")?.sigungus).toEqual([]);
    expect(r.find((x) => x.sido === "제주특별자치도")?.sigungus).toEqual([]);
  });
  it("시군구는 두 번째 단어이고 중복 없음", () => {
    expect(r.find((x) => x.sido === "서울특별시")?.sigungus).toEqual(["종로구", "중구"]);
    expect(r.find((x) => x.sido === "경기도")?.sigungus).toEqual(["수원시"]);
  });
  it("빈 입력", () => {
    expect(buildRegions([])).toEqual([]);
  });
});

describe("지역 필터 (U-3, U-4, U-5)", () => {
  it("시도+시군구", () => {
    const got = ids(REGION_ITEMS, prof({ residence: { sido: "서울특별시", sigungu: "종로구" } })).sort();
    expect(got).toEqual(["c", "e1", "g1", "p", "s1"]);
  });
  it("거주지 미입력은 중앙행정기관과 공공기관만", () => {
    expect(ids(REGION_ITEMS, prof()).sort()).toEqual(["c", "p"]);
  });
  it("시도만 입력하면 시군구 유형 제외", () => {
    const got = ids(REGION_ITEMS, prof({ residence: { sido: "서울특별시" } })).sort();
    expect(got).toEqual(["c", "e1", "g1", "p"]);
  });
  it("교육청은 소관기관명이 시도명으로 시작하면 포함(SPEC 4.4, D-49)", () => {
    const items = [
      item("e1", "교육청", "서울특별시교육청"),
      item("e3", "교육청", "서울특별시동부교육지원청"),
      item("e4", "교육청", "부산광역시교육청"),
    ];
    expect(ids(items, prof({ residence: { sido: "서울특별시" } }))).toEqual(["e1", "e3"]);
  });
  it("유형이 null이면 제외", () => {
    expect(ids([item("x", null, "서울특별시")], prof({ residence: { sido: "서울특별시" } }))).toEqual([]);
  });
});

describe("정렬 (U-6)", () => {
  const p = prof();
  it("충족 먼저, 같은 상태는 조회수 내림차순, 조회수 없음은 0", () => {
    const items = [
      item("a", "중앙행정기관", "x", { kind: "check", views: 999 }),
      item("b", "중앙행정기관", "x", { kind: "met", views: 1 }),
      item("c", "중앙행정기관", "x", { kind: "met", views: 50 }),
      item("d", "중앙행정기관", "x", { kind: "met", views: null }),
      item("e", "중앙행정기관", "x", { kind: "check", views: 5 }),
    ];
    expect(ids(items, p)).toEqual(["c", "b", "d", "a", "e"]);
  });
  it("조회수가 같으면 입력 순서와 무관하게 동일(id 순)", () => {
    const items = ["z", "m", "a", "k"].map((i) => item(i, "공공기관", "x", { views: 3 }));
    const first = ids(items, p);
    expect(first).toEqual(["a", "k", "m", "z"]);
    expect(ids([...items].reverse(), p)).toEqual(first);
    expect(ids(items, p)).toEqual(first);
  });
});

describe("includeUnmet (U-7)", () => {
  const items = [
    item("u", "공공기관", "x", { kind: "unmet", views: 9999 }),
    item("m", "공공기관", "x", { kind: "met", views: 1 }),
    item("k", "공공기관", "x", { kind: "check", views: 2 }),
  ];
  it("기본은 미충족 제외, total에서도 제외", () => {
    const r = search(items, prof());
    expect(r.items.map((i) => i.id)).toEqual(["m", "k"]);
    expect(r.total).toBe(2);
  });
  it("true면 포함되고 맨 뒤", () => {
    const r = search(items, prof(), { includeUnmet: true });
    expect(r.items.map((i) => i.id)).toEqual(["m", "k", "u"]);
    expect(r.total).toBe(3);
  });
});

describe("페이지네이션 (U-8)", () => {
  const items = Array.from({ length: 125 }, (_, i) =>
    item(String(i).padStart(3, "0"), "공공기관", "x", { views: 1000 - i }),
  );
  it("pageSize 50, page 3은 25건, total 125", () => {
    const r = searchItems(items, prof(), { page: 3, pageSize: 50, currentYear: YEAR });
    expect(r.items).toHaveLength(25);
    expect(r.total).toBe(125);
    expect(r.page).toBe(3);
    expect(r.items[0].id).toBe("100");
  });
  it("기본 pageSize 20, 최대 50", () => {
    expect(searchItems(items, prof(), { currentYear: YEAR }).items).toHaveLength(20);
    const big = searchItems(items, prof(), { pageSize: 500, currentYear: YEAR });
    expect(big.pageSize).toBe(50);
    expect(big.items).toHaveLength(50);
  });
  it("범위 밖 page는 빈 배열과 올바른 total", () => {
    const r = searchItems(items, prof(), { page: 4, pageSize: 50, currentYear: YEAR });
    expect(r.items).toEqual([]);
    expect(r.total).toBe(125);
  });
  it("page 0 이하는 1로 취급", () => {
    expect(searchItems(items, prof(), { page: 0, currentYear: YEAR }).page).toBe(1);
  });
  it("빈 목록", () => {
    const r = searchItems([], prof(), { currentYear: YEAR });
    expect(r).toEqual({ items: [], page: 1, pageSize: 20, total: 0 });
  });
});

describe("항목 형태 (U-9)", () => {
  it("필드가 정해진 7개뿐이고 status는 내부 값", () => {
    const r = search([item("a", "공공기관", "기관A")], prof());
    expect(Object.keys(r.items[0]).sort()).toEqual(
      ["agency", "deadlineText", "id", "name", "status", "summary", "supportType"].sort(),
    );
    expect(r.items[0]).toEqual({
      id: "a",
      name: "이름 a",
      summary: "요약",
      supportType: "현금",
      deadlineText: "상시",
      agency: "기관A",
      status: "met",
    });
  });
  it("값이 없으면 null", () => {
    const row = item("a", "공공기관", null);
    delete (row.list as Record<string, unknown>).지원유형;
    const r = search([row], prof());
    expect(r.items[0].supportType).toBeNull();
    expect(r.items[0].agency).toBeNull();
  });
});

describe("프로필 null (U-10)", () => {
  it("모든 status가 check이고 거주지 미입력 규칙 적용", () => {
    const items = [
      item("c", "중앙행정기관", "x", { kind: "check" }),
      item("u", "공공기관", "x", { kind: "unmet" }),
      item("g", "광역시도", "서울특별시"),
    ];
    const r = search(items, null);
    expect(r.items.map((i) => i.id).sort()).toEqual(["c", "u"]);
    expect(r.items.every((i) => i.status === "check")).toBe(true);
    // 제한이 있는 조건은 프로필 null이면 모두 추가 확인 필요
    const restricted = item("r", "공공기관", "x");
    restricted.conditions = { 서비스ID: "r", JA0110: 19, JA0111: 34, JA0201: "Y" } as never;
    expect(search([restricted], null).items[0].status).toBe("check");
    expect(r.total).toBe(2);
  });
  it("제한 없는 서비스도 프로필 null이면 check (D-48)", () => {
    // 모든 구분이 제한 없음(전체 허용)인 서비스: 프로필이 있으면 met
    const free = item("f", "중앙행정기관", "x");
    expect(search([free], prof()).items[0].status).toBe("met");
    expect(search([free], null).items[0].status).toBe("check");
    expect(searchItems([free], undefined, { currentYear: YEAR }).items[0].status).toBe("check");
  });
  it("제한 있는 서비스는 프로필 null이면 check (D-48)", () => {
    const restricted = item("r", "공공기관", "x");
    restricted.conditions = { 서비스ID: "r", JA0110: 19, JA0111: 34, JA0201: "Y" } as never;
    expect(search([restricted], null).items[0].status).toBe("check");
  });
});
