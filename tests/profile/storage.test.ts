import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PROFILE_STORAGE_KEY,
  emptyProfile,
  readProfile,
  resetMemoryProfile,
  writeProfile,
  birthYearRange,
  validateBirthYear,
  type Profile,
} from "../../src/lib/profile/index.ts";

const YEAR = 2026;

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const throwing = {
  getItem: () => {
    throw new Error("denied");
  },
  setItem: () => {
    throw new Error("denied");
  },
  removeItem: () => {
    throw new Error("denied");
  },
};

const sample: Profile = {
  ...emptyProfile(),
  birthYear: 1990,
  gender: "JA0102",
  residence: { sido: "서울특별시", sigungu: "마포구" },
};

beforeEach(() => resetMemoryProfile());
afterEach(() => vi.unstubAllGlobals());

describe("U-1 저장과 읽기", () => {
  it("키는 policyfit.profile", () => {
    expect(PROFILE_STORAGE_KEY).toBe("policyfit.profile");
  });
  it("저장한 값을 같은 값으로 읽는다", () => {
    const s = fakeStorage();
    expect(writeProfile(sample, { storage: s })).toEqual({ saved: true, unavailable: false });
    expect(s.data.has("policyfit.profile")).toBe(true);
    expect(readProfile({ storage: s, year: YEAR })).toEqual({
      profile: sample,
      corrupted: false,
      unavailable: false,
    });
  });
  it("저장된 값이 없으면 null, 손상 아님", () => {
    expect(readProfile({ storage: fakeStorage(), year: YEAR })).toEqual({
      profile: null,
      corrupted: false,
      unavailable: false,
    });
  });
  it("모든 필드가 빈 프로필도 저장된다", () => {
    const s = fakeStorage();
    writeProfile(emptyProfile(), { storage: s });
    expect(readProfile({ storage: s, year: YEAR }).profile).toEqual(emptyProfile());
  });
});

describe("U-2 손상 처리", () => {
  const cases: [string, string][] = [
    ["깨진 JSON", "{broken"],
    ["version 불일치", JSON.stringify({ ...sample, version: 2 })],
    ["version 없음", JSON.stringify({ birthYear: 1990 })],
    ["스키마 불일치", JSON.stringify({ ...sample, gender: "남" })],
    ["JSON null", "null"],
    ["범위 밖 출생연도", JSON.stringify({ ...sample, birthYear: 1800 })],
  ];
  for (const [name, raw] of cases) {
    it(`${name}: 초기화되고 키가 제거된다`, () => {
      const s = fakeStorage({ [PROFILE_STORAGE_KEY]: raw });
      expect(readProfile({ storage: s, year: YEAR })).toEqual({
        profile: null,
        corrupted: true,
        unavailable: false,
      });
      expect(s.data.has(PROFILE_STORAGE_KEY)).toBe(false);
    });
  }
  it("제거가 예외를 던져도 초기화 결과를 반환한다", () => {
    const s = { ...fakeStorage(), getItem: () => "{x", removeItem: throwing.removeItem };
    expect(readProfile({ storage: s, year: YEAR }).corrupted).toBe(true);
  });
});

describe("U-3 localStorage 사용 불가", () => {
  it("접근이 예외를 던지면 메모리 모드로 동작한다", () => {
    expect(readProfile({ storage: throwing, year: YEAR })).toEqual({
      profile: null,
      corrupted: false,
      unavailable: true,
    });
    expect(writeProfile(sample, { storage: throwing })).toEqual({ saved: false, unavailable: true });
    const after = readProfile({ storage: throwing, year: YEAR });
    expect(after.profile).toEqual(sample);
    expect(after.unavailable).toBe(true);
  });
  it("storage가 null이면 메모리 모드", () => {
    expect(writeProfile(sample, { storage: null }).unavailable).toBe(true);
    expect(readProfile({ storage: null }).profile).toEqual(sample);
  });
  it("전역 localStorage 접근 자체가 예외를 던져도 예외가 없다", () => {
    vi.stubGlobal("localStorage", undefined);
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("SecurityError");
      },
    });
    try {
      expect(readProfile().unavailable).toBe(true);
      expect(writeProfile(sample).unavailable).toBe(true);
    } finally {
      // vi.unstubAllGlobals가 원래 값을 복원한다
      Reflect.deleteProperty(globalThis, "localStorage");
    }
  });
});

describe("U-4 출생연도 검증", () => {
  const { min, max } = birthYearRange(YEAR);
  it("범위는 현재 연도 -120 ~ 현재 연도", () => {
    expect([min, max]).toEqual([1906, 2026]);
  });
  it("경계 포함 허용", () => {
    expect(validateBirthYear("1906", YEAR)).toEqual({ ok: true, value: 1906 });
    expect(validateBirthYear("2026", YEAR)).toEqual({ ok: true, value: 2026 });
    expect(validateBirthYear(" 1990 ", YEAR)).toEqual({ ok: true, value: 1990 });
  });
  it("경계 밖은 오류 메시지", () => {
    for (const v of ["1905", "2027", "0", "99999"]) {
      const r = validateBirthYear(v, YEAR);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).toContain("1906");
    }
  });
  it("정수가 아닌 값은 오류", () => {
    for (const v of ["1990.5", "abc", "-1990", "19 90", "1e3", "+1990"]) {
      expect(validateBirthYear(v, YEAR).ok).toBe(false);
    }
  });
  it("빈 입력은 미입력(null)", () => {
    expect(validateBirthYear("", YEAR)).toEqual({ ok: true, value: null });
    expect(validateBirthYear("   ", YEAR)).toEqual({ ok: true, value: null });
  });
});
