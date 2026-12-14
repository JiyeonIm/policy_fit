import { z } from "zod";
import {
  GENDER_CODES,
  HOUSEHOLD_CODES,
  HOUSEHOLD_SIZE_VALUES,
  INCOME_BAND_CODES,
  NONE_HOUSEHOLD_CODE,
  NONE_TRAIT_CODE,
  PROFILE_VERSION,
  TRAIT_CODES,
  type HouseholdCode,
  type TraitCode,
} from "./constants.ts";

// 프로필 zod 스키마 (SPEC 3, 3.2).
// 값 표현: 비어 있는 단일 값 필드는 null(소득 "모르겠음"과 미입력도 null, D-46),
// 복수 선택은 빈 배열. 모든 필드가 비어 있는 프로필도 유효하다.

const SIZE_SET: ReadonlySet<number> = new Set(HOUSEHOLD_SIZE_VALUES);

export function createProfileSchema(currentYear: number = new Date().getFullYear()) {
  return z
    .strictObject({
      version: z.literal(PROFILE_VERSION),
      birthYear: z
        .number()
        .int()
        .min(currentYear - 120)
        .max(currentYear)
        .nullable(),
      gender: z.enum(GENDER_CODES).nullable(),
      residence: z
        .strictObject({
          sido: z.string().min(1),
          sigungu: z.string().min(1).optional(),
        })
        .nullable(),
      householdSize: z
        .number()
        .refine((n) => SIZE_SET.has(n), "가구원 수는 1~7 또는 8(8인 이상)이어야 합니다")
        .nullable(),
      incomeBand: z.enum(INCOME_BAND_CODES).nullable(),
      traits: z.array(z.enum(TRAIT_CODES)),
      household: z.array(z.enum(HOUSEHOLD_CODES)),
    })
    .superRefine((p, ctx) => {
      if (p.traits.includes(NONE_TRAIT_CODE) && p.traits.length > 1) {
        ctx.addIssue({
          code: "custom",
          path: ["traits"],
          message: "해당없음은 다른 대상 특성과 함께 선택할 수 없습니다",
        });
      }
      if (p.household.includes(NONE_HOUSEHOLD_CODE) && p.household.length > 1) {
        ctx.addIssue({
          code: "custom",
          path: ["household"],
          message: "해당없음은 다른 가구 상황과 함께 선택할 수 없습니다",
        });
      }
      if (new Set(p.traits).size !== p.traits.length) {
        ctx.addIssue({ code: "custom", path: ["traits"], message: "중복된 코드가 있습니다" });
      }
      if (new Set(p.household).size !== p.household.length) {
        ctx.addIssue({ code: "custom", path: ["household"], message: "중복된 코드가 있습니다" });
      }
    });
}

export const profileSchema = createProfileSchema();

export type Profile = z.infer<ReturnType<typeof createProfileSchema>>;

export function emptyProfile(): Profile {
  return {
    version: PROFILE_VERSION,
    birthYear: null,
    gender: null,
    residence: null,
    householdSize: null,
    incomeBand: null,
    traits: [],
    household: [],
  };
}

// 폼용: "해당없음"과 다른 값이 함께 있으면 "해당없음"만 남긴다. 중복도 제거한다.
// (스키마 검증은 해당없음 혼합을 실패로 처리한다. 저장 전에 이 함수를 거친다.)
function normalizeCodes<T extends string>(codes: readonly T[], none: T): T[] {
  if (codes.includes(none)) return [none];
  return [...new Set(codes)];
}

export function normalizeTraits(codes: readonly TraitCode[]): TraitCode[] {
  return normalizeCodes(codes, NONE_TRAIT_CODE);
}

export function normalizeHousehold(codes: readonly HouseholdCode[]): HouseholdCode[] {
  return normalizeCodes(codes, NONE_HOUSEHOLD_CODE);
}
