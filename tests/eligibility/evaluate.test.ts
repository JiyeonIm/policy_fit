import { describe, expect, it } from "vitest";
import {
  combineVerdicts,
  evaluateEligibility,
  judgeCategories,
  statusLabel,
  type Verdict,
} from "../../src/lib/eligibility/index.ts";
import {
  GENDERS,
  HOUSEHOLD_SITUATIONS,
  INCOME_BANDS,
  TRAITS,
  emptyProfile,
  type Profile,
} from "../../src/lib/profile/index.ts";

const YEAR = 2026;
const ALL = {
  gender: GENDERS.map((g) => g.code),
  income: INCOME_BANDS.map((g) => g.code),
  traits: TRAITS.map((g) => g.code),
  household: HOUSEHOLD_SITUATIONS.map((g) => g.code),
};

function cond(ys: string[] = [], start: number | null = 0, end: number | null = 120) {
  const o: Record<string, unknown> = { 서비스ID: "X", JA0110: start, JA0111: end };
  for (const y of ys) o[y] = "Y";
  return o;
}
function prof(p: Partial<Profile> = {}): Profile {
  return { ...emptyProfile(), ...p };
}
const age = (c: Record<string, unknown>, a: number | null) =>
  judgeCategories(c, prof({ birthYear: a === null ? null : YEAR - a }), YEAR).연령;

describe("연령", () => {
  it("19~34 경계 (U-1)", () => {
    const c = cond([], 19, 34);
    const exp: Record<number, Verdict> = { 17: "unmet", 18: "check", 19: "check", 20: "check", 21: "met", 32: "met", 33: "check", 34: "check", 35: "check", 36: "unmet" };
    for (const [a, v] of Object.entries(exp)) expect(age(c, Number(a)), `나이 ${a}`).toBe(v);
    for (let a = 21; a <= 32; a++) expect(age(c, a)).toBe("met");
  });
  it("0~120 제한 없음, 한쪽 경계만 적용 (U-2)", () => {
    for (const a of [0, 60, 120]) expect(age(cond([], 0, 120), a)).toBe("met");
    const c = cond([], 0, 30);
    for (let a = 0; a <= 28; a++) expect(age(c, a)).toBe("met");
    for (const a of [29, 30, 31]) expect(age(c, a)).toBe("check");
    for (const a of [32, 80]) expect(age(c, a)).toBe("unmet");
    const d = cond([], 20, 120);
    expect(age(d, 100)).toBe("met");
    expect(age(d, 19)).toBe("check");
    expect(age(d, 18)).toBe("unmet");
  });
  it("null과 미입력 (U-3)", () => {
    expect(age(cond([], null, null), 30)).toBe("check");
    expect(age(cond([], 19, 34), null)).toBe("check");
    expect(age(cond([], 0, 120), null)).toBe("met");
    expect(judgeCategories(cond([], 19, 34), null, YEAR).연령).toBe("check");
  });
});

type Case = { name: string; key: "성별" | "소득" | "대상 특성" | "가구 상황"; all: string[]; set: (v: string[]) => Partial<Profile>; none?: string };
const cases: Case[] = [
  { name: "성별", key: "성별", all: ALL.gender, set: (v) => ({ gender: (v[0] ?? null) as Profile["gender"] }) },
  { name: "소득", key: "소득", all: ALL.income, set: (v) => ({ incomeBand: (v[0] ?? null) as Profile["incomeBand"] }) },
  { name: "대상 특성", key: "대상 특성", all: ALL.traits, set: (v) => ({ traits: v as Profile["traits"] }), none: "JA0322" },
  { name: "가구 상황", key: "가구 상황", all: ALL.household, set: (v) => ({ household: v as Profile["household"] }), none: "JA0410" },
];

describe.each(cases)("$name 판정 (U-4~U-7)", ({ key, all, set, none }) => {
  const j = (ys: string[], sel: string[]) => judgeCategories(cond(ys), prof(set(sel)), YEAR)[key];
  const [a, b] = all.filter((x) => x !== none);
  it("모두 Y면 통과", () => {
    expect(j(all, [])).toBe("met");
    expect(j(all, [a])).toBe("met");
  });
  it("선택값이 Y면 통과, 아니면 미충족", () => {
    expect(j([a], [a])).toBe("met");
    expect(j([b], [a])).toBe("unmet");
  });
  it("미입력이면 추가 확인 필요", () => {
    expect(j([a], [])).toBe("check");
  });
  it("전부 빈 값이면 추가 확인 필요", () => {
    expect(j([], [])).toBe("check");
    expect(j([], [a])).toBe("check");
  });
  it("프로필 null", () => {
    expect(judgeCategories(cond([a]), null, YEAR)[key]).toBe("check");
  });
  if (none) {
    it("해당없음 규칙", () => {
      expect(j([none], [none])).toBe("met");
      expect(j([a], [none])).toBe("unmet");
      expect(j([none], [a])).toBe("unmet");
      expect(j([none, a], [a])).toBe("met");
    });
  }
});

describe("합치기 (U-8)", () => {
  const t: [Verdict[], Verdict][] = [
    [["met", "met", "met", "met", "met"], "met"],
    [["met", "check", "met", "met", "met"], "check"],
    [["met", "check", "unmet", "met", "check"], "unmet"],
    [["unmet", "met", "met", "met", "met"], "unmet"],
    [["check", "check", "check", "check", "check"], "check"],
  ];
  it.each(t)("%j -> %s", (v, e) => expect(combineVerdicts(v)).toBe(e));
});

describe("null 처리 (U-9)", () => {
  it("conditions null", () => {
    for (const p of [null, prof({ birthYear: 2000 })]) {
      const r = evaluateEligibility(null, p, YEAR);
      expect(Object.values(r.byCategory)).toEqual(Array(5).fill("check"));
      expect(r.status).toBe("check");
    }
  });
  it("프로필 null", () => {
    const r = evaluateEligibility(cond(["JA0101", "JA0201", "JA0301", "JA0401"], 19, 34), null, YEAR);
    expect(r.status).toBe("check");
    expect(Object.values(r.byCategory)).toEqual(Array(5).fill("check"));
  });
});

describe("사업자·법인 코드 무시 (U-10)", () => {
  it("결과 동일", () => {
    const base = cond(["JA0101", "JA0201", "JA0301", "JA0401"], 19, 34);
    const extra = { ...base, JA1101: "Y", JA1201: "Y", JA2101: "Y", JA2201: "Y" };
    const p = prof({ birthYear: 2000, gender: "JA0101", incomeBand: "JA0201", traits: ["JA0301"], household: ["JA0401"] });
    expect(evaluateEligibility(extra, p, YEAR)).toEqual(evaluateEligibility(base, p, YEAR));
    const p2 = prof({ birthYear: 2000 });
    expect(evaluateEligibility(extra, p2, YEAR)).toEqual(evaluateEligibility(base, p2, YEAR));
  });
});

describe("reasons (U-11)", () => {
  it("5항목과 요약 문자열", () => {
    const c = cond(["JA0102"], 19, 34);
    const r = evaluateEligibility(c, prof({ birthYear: 2000, gender: "JA0101" }), YEAR);
    expect(r.reasons.map((x) => x.category)).toEqual(["연령", "성별", "소득", "대상 특성", "가구 상황"]);
    r.reasons.forEach((x) => expect(x.result).toBe(r.byCategory[x.category]));
    expect(r.reasons[0].serviceCondition).toBe("만 19~34세");
    expect(r.reasons[1].serviceCondition).toBe("여성");
    expect(r.reasons[1].userValue).toBe("남성");
    expect(r.reasons[2].userValue).toBe("입력 없음");
    const all = evaluateEligibility(cond(ALL.income), emptyProfile(), YEAR);
    expect(all.reasons[2].serviceCondition).toBe("제한 없음");
    expect(all.reasons[0].serviceCondition).toBe("제한 없음");
    expect(evaluateEligibility(null, null, YEAR).reasons.every((x) => x.userValue === "입력 없음" && x.serviceCondition === "정보 없음")).toBe(true);
  });
});

describe("라벨 (U-12)", () => {
  it("매핑", () => {
    expect(statusLabel("met")).toBe("조건에 맞을 가능성 있음");
    expect(statusLabel("unmet")).toBe("조건에 맞지 않음");
    expect(statusLabel("check")).toBe("추가 확인 필요");
    expect(evaluateEligibility(null, null, YEAR).label).toBe("추가 확인 필요");
  });
});
