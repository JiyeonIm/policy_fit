import { beforeEach, describe, expect, it } from "vitest";
import { PROFILE_STORAGE_KEY, emptyProfile, readProfile, writeProfile, resetMemoryProfile, validateBirthYear } from "../../src/lib/profile/index.ts";

const Y = 2026;
function fs(init: Record<string, string> = {}) {
  const d = new Map(Object.entries(init));
  return { d, getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, v: string) => void d.set(k, v), removeItem: (k: string) => void d.delete(k) };
}
beforeEach(() => resetMemoryProfile());

describe("review U-4", () => {
  for (const v of ["1905", "2027", "1906.5", "-1990", "1e3", "abc", "１９９０", "199 0", "123456", "0x7C6", "NaN", "٢٠٢٠"]) {
    it(`reject ${v}`, () => expect(validateBirthYear(v, Y).ok).toBe(false));
  }
  for (const v of ["", "   "]) it(`empty ${JSON.stringify(v)} -> null`, () => expect(validateBirthYear(v, Y)).toEqual({ ok: true, value: null }));
  it("boundaries", () => {
    expect(validateBirthYear("1906", Y)).toEqual({ ok: true, value: 1906 });
    expect(validateBirthYear("2026", Y)).toEqual({ ok: true, value: 2026 });
  });
  it("other year", () => {
    expect(validateBirthYear("1900", 2020).ok).toBe(true);
    expect(validateBirthYear("1899", 2020).ok).toBe(false);
  });
});
describe("review U-2", () => {
  const bad = ["", "[]", "123", '"x"', "undefined", JSON.stringify({ ...emptyProfile(), extra: 1 }), JSON.stringify({ ...emptyProfile(), version: "1" }), JSON.stringify({ ...emptyProfile(), residence: { sido: "" } }), JSON.stringify({ ...emptyProfile(), birthYear: 1990.5 })];
  for (const raw of bad) it(`corrupt ${raw.slice(0, 40)}`, () => {
    const s = fs({ [PROFILE_STORAGE_KEY]: raw });
    const r = readProfile({ storage: s, year: Y });
    expect(r).toEqual({ profile: null, corrupted: true, unavailable: false });
    expect(s.d.has(PROFILE_STORAGE_KEY)).toBe(false);
  });
  it("second read after reset is not corrupted", () => {
    const s = fs({ [PROFILE_STORAGE_KEY]: "{broken" });
    readProfile({ storage: s, year: Y });
    expect(readProfile({ storage: s, year: Y }).corrupted).toBe(false);
  });
});
describe("review U-3", () => {
  it("only setItem throws (quota)", () => {
    const s = { ...fs(), setItem: () => { throw new Error("quota"); } };
    expect(writeProfile(emptyProfile(), { storage: s })).toEqual({ saved: false, unavailable: true });
  });
  it("only getItem throws", () => {
    const s = { ...fs(), getItem: () => { throw new Error("x"); } };
    expect(readProfile({ storage: s, year: Y }).unavailable).toBe(true);
  });
  it("successful write clears memory", () => {
    writeProfile({ ...emptyProfile(), birthYear: 1990 }, { storage: null });
    writeProfile({ ...emptyProfile(), birthYear: 2000 }, { storage: fs() });
    expect(readProfile({ storage: null }).profile).toBeNull();
  });
  it("round trip full profile with residence sido only", () => {
    const s = fs(); const p = { ...emptyProfile(), residence: { sido: "세종특별자치시" } };
    writeProfile(p, { storage: s });
    expect(readProfile({ storage: s, year: Y }).profile).toEqual(p);
  });
});
