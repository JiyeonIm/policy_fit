import { describe, expect, test } from "vitest";
import {
  TRAITS, HOUSEHOLD_SITUATIONS, emptyProfile, readProfile, writeProfile, toggleTrait, toggleHousehold,
  type TraitCode, type HouseholdCode,
} from "../../src/lib/profile/index.ts";

function mem() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

describe("T-11 round trip", () => {
  test("counts: 17 traits, 9 household incl none", () => {
    expect(TRAITS.length).toBe(17);
    expect(HOUSEHOLD_SITUATIONS.length).toBe(9);
  });
  test("save then read keeps size/band/traits/household for every size", () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const s = mem();
      const p = { ...emptyProfile(), householdSize: n, incomeBand: "JA0202" as const,
        traits: toggleTrait<TraitCode>(toggleTrait<TraitCode>([], TRAITS[1].code), TRAITS[2].code),
        household: toggleHousehold<HouseholdCode>([], HOUSEHOLD_SITUATIONS[1].code) };
      writeProfile(p, { storage: s, year: 2026 });
      const r = readProfile({ storage: s, year: 2026 });
      expect(r.corrupted).toBe(false);
      expect(r.profile?.householdSize).toBe(n);
      expect(r.profile?.incomeBand).toBe("JA0202");
      expect(r.profile?.traits).toEqual(p.traits);
      expect(r.profile?.household).toEqual(p.household);
    }
  });
  test("income null (모르겠음) round trip", () => {
    const s = mem();
    writeProfile({ ...emptyProfile(), incomeBand: null, householdSize: null }, { storage: s, year: 2026 });
    const r = readProfile({ storage: s, year: 2026 });
    expect(r.profile?.incomeBand).toBeNull();
  });
  test("toggle with wrong-type input does not throw on empty", () => {
    expect(toggleTrait<TraitCode>([], "JA0322")).toEqual(["JA0322"]);
  });
});
