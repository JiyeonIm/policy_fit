import { createProfileSchema, type Profile } from "./schema.ts";

// 프로필 localStorage 저장소 (SPEC 3.2, 7.2). 서버로 보내지 않는다.
// - 읽을 때 zod로 검증한다. 깨진 JSON, version 불일치, 스키마 불일치면 키를 지우고 corrupted로 알린다.
// - localStorage에 접근할 수 없으면 예외 없이 메모리에서만 동작하고 unavailable로 알린다.

export const PROFILE_STORAGE_KEY = "policyfit.profile";

export type ReadResult = {
  profile: Profile | null;
  corrupted: boolean; // 저장된 값을 읽지 못해 초기화됨
  unavailable: boolean; // localStorage 사용 불가 (메모리 모드)
};

export type WriteResult = {
  saved: boolean; // localStorage에 저장됨
  unavailable: boolean; // localStorage 사용 불가 (메모리에만 보관)
};

type StorageOptions = {
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null; // 테스트용 재정의. null이면 사용 불가
  year?: number;
};

type StorageLike = NonNullable<StorageOptions["storage"]>;

let memoryProfile: Profile | null = null;

export function resetMemoryProfile(): void {
  memoryProfile = null;
}

function resolveStorage(options: StorageOptions): StorageLike | null {
  if ("storage" in options) return options.storage ?? null;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readProfile(options: StorageOptions = {}): ReadResult {
  const unavailable: ReadResult = { profile: memoryProfile, corrupted: false, unavailable: true };
  const storage = resolveStorage(options);
  if (!storage) return unavailable;

  let raw: string | null;
  try {
    raw = storage.getItem(PROFILE_STORAGE_KEY);
  } catch {
    return unavailable;
  }
  if (raw === null) return { profile: null, corrupted: false, unavailable: false };

  const reset = (): ReadResult => {
    try {
      storage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // 제거에 실패해도 초기화된 것으로 처리한다
    }
    return { profile: null, corrupted: true, unavailable: false };
  };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return reset();
  }
  const result = createProfileSchema(options.year).safeParse(parsed);
  if (!result.success) return reset();
  return { profile: result.data, corrupted: false, unavailable: false };
}

export function writeProfile(profile: Profile, options: StorageOptions = {}): WriteResult {
  const storage = resolveStorage(options);
  if (storage) {
    try {
      storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      memoryProfile = null;
      return { saved: true, unavailable: false };
    } catch {
      // 아래에서 메모리에 보관한다
    }
  }
  memoryProfile = profile;
  return { saved: false, unavailable: true };
}
