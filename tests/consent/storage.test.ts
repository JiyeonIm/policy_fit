import { beforeEach, describe, expect, it } from "vitest";
import {
  CONSENT_STORAGE_KEY,
  clearConsent,
  readConsent,
  resetMemoryConsent,
  writeConsent,
} from "../../src/lib/consent/index.ts";

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => (data.has(k) ? (data.get(k) as string) : null),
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

beforeEach(() => resetMemoryConsent());

describe("consent storage", () => {
  it("값이 없으면 미동의, 저장하면 동의, 철회하면 미동의", () => {
    const storage = fakeStorage();
    expect(readConsent({ storage })).toBe(false);
    writeConsent({ storage });
    expect(storage.data.has(CONSENT_STORAGE_KEY)).toBe(true);
    expect(readConsent({ storage })).toBe(true);
    clearConsent({ storage });
    expect(storage.data.has(CONSENT_STORAGE_KEY)).toBe(false);
    expect(readConsent({ storage })).toBe(false);
  });

  it("다른 키(프로필)는 변하지 않는다", () => {
    const storage = fakeStorage({ "policyfit.profile": '{"a":1}' });
    writeConsent({ storage });
    clearConsent({ storage });
    expect(storage.getItem("policyfit.profile")).toBe('{"a":1}');
  });

  it.each(["", "abc", "false", "TRUE", "1", "{", "null"])("손상 값 %j는 미동의", (v) => {
    const storage = fakeStorage({ [CONSENT_STORAGE_KEY]: v });
    expect(readConsent({ storage })).toBe(false);
  });

  it("localStorage가 예외를 던지면 메모리에서 동작한다", () => {
    expect(readConsent({ storage: throwing })).toBe(false);
    writeConsent({ storage: throwing });
    expect(readConsent({ storage: throwing })).toBe(true);
    clearConsent({ storage: throwing });
    expect(readConsent({ storage: throwing })).toBe(false);
  });

  it("storage가 null이면 메모리에서 동작한다", () => {
    writeConsent({ storage: null });
    expect(readConsent({ storage: null })).toBe(true);
    clearConsent({ storage: null });
    expect(readConsent({ storage: null })).toBe(false);
  });
});
