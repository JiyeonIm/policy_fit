import { describe, expect, it } from "vitest";
import { evaluateEligibility, judgeCategories, combineVerdicts } from "../../src/lib/eligibility/index.ts";
import { GENDERS, INCOME_BANDS, TRAITS, HOUSEHOLD_SITUATIONS, emptyProfile } from "../../src/lib/profile/index.ts";

const Y = "Y";
const all = (items: readonly { code: string }[]) => Object.fromEntries(items.map((i) => [i.code, Y]));
const age = (s: number | null, e: number | null) => ({ JA0110: s, JA0111: e });
const prof = (o: object) => ({ ...emptyProfile(), ...o }) as ReturnType<typeof emptyProfile>;
const ageV = (c: Record<string, unknown>, byr: number | null) => judgeCategories(c, prof({ birthYear: byr }), 2026)["연령"];

describe("age", () => {
  const exp: Record<number, string> = { 17: "unmet", 18: "check", 19: "check", 20: "check", 21: "met", 32: "met", 33: "check", 34: "check", 35: "check", 36: "unmet" };
  for (const [a, v] of Object.entries(exp)) it(`19~34 age ${a}`, () => expect(ageV(age(19, 34), 2026 - +a)).toBe(v));
  it("0~120 any age", () => { for (const a of [0, 60, 120]) expect(ageV(age(0, 120), 2026 - a)).toBe("met"); expect(ageV(age(0, 120), null)).toBe("met"); });
  it("0~30", () => {
    for (let a = 0; a <= 28; a++) expect(ageV(age(0, 30), 2026 - a)).toBe("met");
    for (const a of [29, 30, 31]) expect(ageV(age(0, 30), 2026 - a)).toBe("check");
    for (const a of [32, 100]) expect(ageV(age(0, 30), 2026 - a)).toBe("unmet");
  });
  it("20~120", () => {
    expect(ageV(age(20, 120), 2026 - 120)).toBe("met");
    expect(ageV(age(20, 120), 2026 - 17)).toBe("unmet");
    expect(ageV(age(20, 120), 2026 - 19)).toBe("check");
  });
  it("null bounds / no birth year", () => {
    expect(ageV(age(null, null), 2000)).toBe("check");
    expect(ageV(age(19, 34), null)).toBe("check");
    expect(ageV({}, 2000)).toBe("check");
  });
});

describe("sets", () => {
  const cases = [
    ["성별", GENDERS, "gender", false],
    ["소득", INCOME_BANDS, "incomeBand", false],
    ["대상 특성", TRAITS, "traits", true],
    ["가구 상황", HOUSEHOLD_SITUATIONS, "household", true],
  ] as const;
  for (const [cat, items, key, multi] of cases) {
    const a = items[0].code, b = items[1].code;
    const pv = (code: string | null) => prof({ [key]: multi ? (code ? [code] : []) : code });
    it(`${cat}`, () => {
      const j = (c: Record<string, unknown>, p: object) => judgeCategories(c, p as never, 2026)[cat];
      expect(j(all(items), pv(null))).toBe("met");
      expect(j({ [a]: Y }, pv(a))).toBe("met");
      expect(j({ [a]: Y }, pv(b))).toBe("unmet");
      expect(j({ [a]: Y }, pv(null))).toBe("check");
      expect(j({}, pv(a))).toBe("check");
      expect(j({}, pv(null))).toBe("check");
      expect(j({ [a]: "N" }, pv(a))).toBe("check");
      expect(j({ [a]: "y" }, pv(a))).toBe("check");
      if (multi) {
        expect(j({ [b]: Y }, prof({ [key]: [a, b] }))).toBe("met");
        const none = key === "traits" ? "JA0322" : "JA0410";
        expect(j({ [none]: Y }, pv(none))).toBe("met");
        expect(j({ [none]: Y }, pv(a))).toBe("unmet");
      }
    });
  }
});

describe("combine/null/ignore/reasons", () => {
  it("combine", () => {
    expect(combineVerdicts(["met", "check", "unmet", "met", "met"])).toBe("unmet");
    expect(combineVerdicts(["met", "check", "met", "met", "met"])).toBe("check");
    expect(combineVerdicts(["met", "met", "met", "met", "met"])).toBe("met");
  });
  it("null/undefined inputs", () => {
    for (const c of [null, undefined]) for (const p of [null, undefined, emptyProfile()]) {
      const r = evaluateEligibility(c, p, 2026);
      expect(Object.values(r.byCategory)).toEqual(Array(5).fill("check"));
      expect(r.status).toBe("check");
      expect(r.label).toBe("추가 확인 필요");
      expect(r.reasons).toHaveLength(5);
    }
    expect(() => evaluateEligibility({}, null)).not.toThrow();
    expect(() => evaluateEligibility({ JA0110: "19", JA0111: NaN, JA0201: 1 }, prof({ traits: undefined }) as never, 2026)).not.toThrow();
  });
  it("business codes ignored", () => {
    const base = { ...age(19, 34), JA0101: Y, JA0201: Y };
    const p = prof({ birthYear: 2000, gender: "JA0101", incomeBand: "JA0201" });
    const r0 = evaluateEligibility(base, p, 2026);
    const r1 = evaluateEligibility({ ...base, JA1101: Y, JA1201: Y, JA2101: Y, JA2201: Y }, p, 2026);
    expect(r1.byCategory).toEqual(r0.byCategory);
    expect(r1.status).toBe(r0.status);
  });
  it("reasons + labels", () => {
    const r = evaluateEligibility({ ...age(19, 34), JA0102: Y }, prof({ birthYear: 2000, gender: "JA0101" }), 2026);
    expect(r.reasons.map((x) => x.category)).toEqual(["연령", "성별", "소득", "대상 특성", "가구 상황"]);
    expect(r.reasons[0].serviceCondition).toBe("만 19~34세");
    expect(r.reasons[1].serviceCondition).toBe("여성");
    expect(r.reasons[2].userValue).toBe("입력 없음");
    for (const x of r.reasons) expect(x.result).toBe(r.byCategory[x.category]);
    expect(r.status).toBe("unmet");
    expect(r.label).toBe("조건에 맞지 않음");
    expect(evaluateEligibility({ ...age(0, 120), ...all(GENDERS), ...all(INCOME_BANDS), ...all(TRAITS), ...all(HOUSEHOLD_SITUATIONS) }, emptyProfile(), 2026).label).toBe("조건에 맞을 가능성 있음");
  });
});
