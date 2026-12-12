import { NONE_HOUSEHOLD_CODE, NONE_TRAIT_CODE } from "./constants.ts";

// 복수 선택 토글 (SPEC 3). "해당없음"은 단독 선택이다.
// - 해당없음을 켜면 다른 선택이 모두 해제된다.
// - 해당없음이 선택된 상태에서 다른 코드를 켜면 해당없음이 해제된다.
export function toggleCode<T extends string>(current: readonly T[], code: T, none: T): T[] {
  if (current.includes(code)) return current.filter((c) => c !== code);
  if (code === none) return [none];
  return [...current.filter((c) => c !== none), code];
}

export function toggleTrait<T extends string>(current: readonly T[], code: T): T[] {
  return toggleCode(current, code, NONE_TRAIT_CODE as unknown as T);
}

export function toggleHousehold<T extends string>(current: readonly T[], code: T): T[] {
  return toggleCode(current, code, NONE_HOUSEHOLD_CODE as unknown as T);
}
