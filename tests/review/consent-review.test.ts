import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONSENT_STORAGE_KEY, clearConsent, readConsent, resetMemoryConsent, toChatProfile, writeConsent } from "../../src/lib/consent/index.ts";
import { emptyProfile } from "../../src/lib/profile/index.ts";

beforeEach(() => resetMemoryConsent());
afterEach(() => vi.unstubAllGlobals());

function store(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

describe("consent review", () => {
  it("default global localStorage is used", () => {
    const s = store({ "policyfit.profile": "x" });
    vi.stubGlobal("localStorage", s);
    expect(readConsent()).toBe(false);
    writeConsent();
    expect(s.m.get(CONSENT_STORAGE_KEY)).toBe("true");
    expect(readConsent()).toBe(true);
    clearConsent();
    expect(readConsent()).toBe(false);
    expect(s.m.get("policyfit.profile")).toBe("x");
  });
  it("global localStorage getter throws -> memory", () => {
    vi.stubGlobal("localStorage", undefined);
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("SecurityError"); } });
    try {
      expect(readConsent()).toBe(false);
      writeConsent();
      expect(readConsent()).toBe(true);
      clearConsent();
      expect(readConsent()).toBe(false);
    } finally {
      delete (globalThis as Record<string, unknown>).localStorage;
    }
  });
  it("setItem fails (quota) but getItem works: consent still readable in memory", () => {
    const s = { getItem: () => null, setItem: () => { throw new Error("quota"); }, removeItem: () => {} };
    writeConsent({ storage: s });
    expect(readConsent({ storage: s })).toBe(true);
  });
  it("whitespace / 한글 values are not consent", () => {
    for (const v of [" true", "true ", "참", "동의", "\n"]) {
      expect(readConsent({ storage: store({ [CONSENT_STORAGE_KEY]: v }) })).toBe(false);
    }
  });
  it("toChatProfile keeps all other fields incl. arrays", () => {
    const p = { ...emptyProfile(), birthYear: 1900, gender: "JA0101" as const, residence: { sido: "서울특별시" }, householdSize: 8, incomeBand: null, traits: [], household: [] };
    const o = toChatProfile(p) as Record<string, unknown>;
    expect(Object.keys(o).sort()).toEqual(Object.keys(p).filter((k) => k !== "householdSize").sort());
    expect(o.birthYear).toBe(1900);
  });
  it("toChatProfile returns null for null and undefined", () => {
    expect(toChatProfile(null)).toBeNull();
    expect(toChatProfile(undefined)).toBeNull();
  });
});
