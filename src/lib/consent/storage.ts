// AI 상담 동의 localStorage 저장소 (SPEC 8, D-34). 서버로 보내지 않는다.
// - 저장 형식: 키 `policyfit.consent.ai`에 문자열 "true"만 저장한다(동의 여부만, 시각·버전 없음).
// - "true"가 아닌 모든 값(빈 문자열, 임의 문자열, 손상 값)은 미동의로 읽고 예외를 던지지 않는다.
// - localStorage에 접근할 수 없으면 메모리에서만 동작한다.

export const CONSENT_STORAGE_KEY = "policyfit.consent.ai";
const CONSENT_VALUE = "true";

type StorageOptions = {
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null; // 테스트용 재정의. null이면 사용 불가
};

type StorageLike = NonNullable<StorageOptions["storage"]>;

let memoryConsent = false;

export function resetMemoryConsent(): void {
  memoryConsent = false;
}

function resolveStorage(options: StorageOptions): StorageLike | null {
  if ("storage" in options) return options.storage ?? null;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readConsent(options: StorageOptions = {}): boolean {
  const storage = resolveStorage(options);
  if (!storage) return memoryConsent;
  try {
    // 저장은 실패했지만 읽기는 되는 환경에서는 메모리 동의도 함께 본다.
    return storage.getItem(CONSENT_STORAGE_KEY) === CONSENT_VALUE || memoryConsent;
  } catch {
    return memoryConsent;
  }
}

export function writeConsent(options: StorageOptions = {}): void {
  const storage = resolveStorage(options);
  if (storage) {
    try {
      storage.setItem(CONSENT_STORAGE_KEY, CONSENT_VALUE);
      memoryConsent = false;
      return;
    } catch {
      // 아래에서 메모리에 보관한다
    }
  }
  memoryConsent = true;
}

export function clearConsent(options: StorageOptions = {}): void {
  memoryConsent = false;
  const storage = resolveStorage(options);
  if (!storage) return;
  try {
    storage.removeItem(CONSENT_STORAGE_KEY);
  } catch {
    // 지우지 못해도 메모리 값은 이미 철회되었다
  }
}
