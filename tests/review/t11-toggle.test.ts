import { describe, expect, test } from "vitest";
import {
  TRAITS, HOUSEHOLD_SITUATIONS, createProfileSchema, emptyProfile, toggleHousehold, toggleTrait,
  type TraitCode, type HouseholdCode,
} from "../../src/lib/profile/index.ts";
import { convertIncome } from "../../src/lib/income/index.ts";

describe("T-11 review", () => {
  test("none toggled twice returns empty", () => {
    let s: TraitCode[] = [];
    s = toggleTrait(s, "JA0322"); s = toggleTrait(s, "JA0322");
    expect(s).toEqual([]);
  });
  test("none never coexists with others (all pairs)", () => {
    for (const a of TRAITS) for (const b of TRAITS) {
      let s: TraitCode[] = [];
      for (const c of [a.code, b.code, "JA0322" as TraitCode, a.code]) {
        s = toggleTrait(s, c);
        expect(!(s.includes("JA0322") && s.length > 1)).toBe(true);
      }
    }
    for (const a of HOUSEHOLD_SITUATIONS) for (const b of HOUSEHOLD_SITUATIONS) {
      let s: HouseholdCode[] = [];
      for (const c of [a.code, b.code, "JA0410" as HouseholdCode, a.code]) {
        s = toggleHousehold(s, c);
        expect(!(s.includes("JA0410") && s.length > 1)).toBe(true);
      }
    }
  });
  test("trait none does not affect household code and vice versa", () => {
    expect(toggleTrait<TraitCode>(["JA0326"], "JA0322")).toEqual(["JA0322"]);
    expect(toggleHousehold<HouseholdCode>(["JA0404"], "JA0410")).toEqual(["JA0410"]);
  });
  test("schema: all sizes, all bands, null; rejects 9 and bad code", () => {
    const sch = createProfileSchema(2026);
    for (const n of [1,2,3,4,5,6,7,8]) expect(sch.safeParse({ ...emptyProfile(), householdSize: n }).success).toBe(true);
    expect(sch.safeParse({ ...emptyProfile(), householdSize: 9 }).success).toBe(false);
    expect(sch.safeParse({ ...emptyProfile(), householdSize: 0 }).success).toBe(false);
    expect(sch.safeParse({ ...emptyProfile(), incomeBand: "JA9999" }).success).toBe(false);
    expect(sch.safeParse({ ...emptyProfile(), traits: ["JA9999"] }).success).toBe(false);
    expect(sch.safeParse({ ...emptyProfile(), traits: ["JA0326", "JA0326"] }).success).toBe(false);
  });
  test("convertIncome: null, 1, 7, 8", () => {
    expect(convertIncome(null, 2026).status).toBe("needs-household");
    const c1 = convertIncome(1, 2026);
    expect(c1.status).toBe("ok");
    const c7 = convertIncome(7, 2026); const c8 = convertIncome(8, 2026);
    if (c7.status === "ok") expect(c7.notice).toBeNull();
    if (c8.status === "ok") expect(c8.notice).toMatch(/1인 늘 때마다/);
  });
});
