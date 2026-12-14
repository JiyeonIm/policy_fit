import { describe, expect, it } from "vitest";
import { createProfileSchema, emptyProfile, normalizeTraits, profileSchema } from "../../src/lib/profile/index.ts";

const s = createProfileSchema(2026);
const base = emptyProfile();
const ok = (o: object) => s.safeParse({ ...base, ...o }).success;

describe("review T-03", () => {
  it("non-object inputs fail without throwing", () => {
    for (const v of [null, undefined, "", [], 1, "x"]) expect(s.safeParse(v).success).toBe(false);
  });
  it("birthYear edge", () => {
    for (const v of [undefined, Infinity, -Infinity, 0, -1, "", true, []]) expect(ok({ birthYear: v })).toBe(false);
    expect(ok({ birthYear: 1906 })).toBe(true);
  });
  it("householdSize edge", () => {
    for (const v of [undefined, NaN, Infinity, 7.0001, "7", true, 9, 8.0001, "8"]) expect(ok({ householdSize: v })).toBe(false);
    expect(ok({ householdSize: 8 })).toBe(true);
  });
  it("traits type edge", () => {
    for (const v of [null, undefined, "JA0326", [null], [" JA0326"], ["ja0326"], [""], ["해당없음"]]) expect(ok({ traits: v })).toBe(false);
    expect(ok({ household: [null] })).toBe(false);
  });
  it("residence edge", () => {
    for (const v of [{}, { sigungu: "x" }, { sido: " " , extra: 1}, "서울", [], { sido: null }]) expect(ok({ residence: v })).toBe(false);
    expect(ok({ residence: { sido: "서울", sigungu: undefined } })).toBe(true);
  });
  it("gender/income undefined or wrong", () => {
    expect(ok({ gender: undefined })).toBe(false);
    expect(ok({ gender: "" })).toBe(false);
    expect(ok({ incomeBand: "JA0110" })).toBe(false);
  });
  it("normalize does not mutate", () => {
    const a = ["JA0326", "JA0322"] as const;
    normalizeTraits([...a]);
    expect(a).toEqual(["JA0326", "JA0322"]);
  });
  it("default schema uses real year", () => {
    const y = new Date().getFullYear();
    expect(profileSchema.safeParse({ ...base, birthYear: y }).success).toBe(true);
    expect(profileSchema.safeParse({ ...base, birthYear: y + 1 }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, birthYear: y - 121 }).success).toBe(false);
  });
});
