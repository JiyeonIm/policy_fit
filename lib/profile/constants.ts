// 프로필 코드 상수와 한글 라벨. 코드·의미는 GOV24_CODES.md 표와 같다.
// 판정, API, 폼이 모두 이 정의를 쓴다. 상대 경로 import만 사용한다.

export const PROFILE_VERSION = 1 as const;

export const GENDERS = [
  { code: "JA0101", label: "남성" },
  { code: "JA0102", label: "여성" },
] as const;

// 소득은 중위소득 5구간. 상한 비율(%)은 환산표(T-06)에서 쓴다. 마지막 구간은 상한 없음.
export const INCOME_BANDS = [
  { code: "JA0201", label: "중위소득 0~50%", upperPercent: 50 },
  { code: "JA0202", label: "중위소득 51~75%", upperPercent: 75 },
  { code: "JA0203", label: "중위소득 76~100%", upperPercent: 100 },
  { code: "JA0204", label: "중위소득 101~200%", upperPercent: 200 },
  { code: "JA0205", label: "중위소득 200% 초과", upperPercent: null },
] as const;

export const NONE_TRAIT_CODE = "JA0322" as const;
export const NONE_HOUSEHOLD_CODE = "JA0410" as const;

export const TRAITS = [
  { code: "JA0301", label: "예비부모/난임" },
  { code: "JA0302", label: "임산부" },
  { code: "JA0303", label: "출산/입양" },
  { code: "JA0313", label: "농업인" },
  { code: "JA0314", label: "어업인" },
  { code: "JA0315", label: "축산업인" },
  { code: "JA0316", label: "임업인" },
  { code: "JA0317", label: "초등학생" },
  { code: "JA0318", label: "중학생" },
  { code: "JA0319", label: "고등학생" },
  { code: "JA0320", label: "대학생/대학원생" },
  { code: "JA0322", label: "해당없음" },
  { code: "JA0326", label: "근로자/직장인" },
  { code: "JA0327", label: "구직자/실업자" },
  { code: "JA0328", label: "장애인" },
  { code: "JA0329", label: "국가보훈대상자" },
  { code: "JA0330", label: "질병/질환자" },
] as const;

export const HOUSEHOLD_SITUATIONS = [
  { code: "JA0401", label: "다문화가족" },
  { code: "JA0402", label: "북한이탈주민" },
  { code: "JA0403", label: "한부모가정/조손가정" },
  { code: "JA0404", label: "1인가구" },
  { code: "JA0410", label: "해당없음" },
  { code: "JA0411", label: "다자녀가구" },
  { code: "JA0412", label: "무주택세대" },
  { code: "JA0413", label: "신규전입" },
  { code: "JA0414", label: "확대가족" },
] as const;

// 가구원 수: 1~7인과 "8인 이상"(저장 값 8). 9 이상은 저장하지 않는다 (D-50).
export const HOUSEHOLD_SIZES = [
  { value: 1, label: "1인" },
  { value: 2, label: "2인" },
  { value: 3, label: "3인" },
  { value: 4, label: "4인" },
  { value: 5, label: "5인" },
  { value: 6, label: "6인" },
  { value: 7, label: "7인" },
  { value: 8, label: "8인 이상" },
] as const;

export type GenderCode = (typeof GENDERS)[number]["code"];
export type IncomeBandCode = (typeof INCOME_BANDS)[number]["code"];
export type TraitCode = (typeof TRAITS)[number]["code"];
export type HouseholdCode = (typeof HOUSEHOLD_SITUATIONS)[number]["code"];
export type HouseholdSize = (typeof HOUSEHOLD_SIZES)[number]["value"];

export const GENDER_CODES = GENDERS.map((g) => g.code) as [GenderCode, ...GenderCode[]];
export const INCOME_BAND_CODES = INCOME_BANDS.map((b) => b.code) as [
  IncomeBandCode,
  ...IncomeBandCode[],
];
export const TRAIT_CODES = TRAITS.map((t) => t.code) as [TraitCode, ...TraitCode[]];
export const HOUSEHOLD_CODES = HOUSEHOLD_SITUATIONS.map((h) => h.code) as [
  HouseholdCode,
  ...HouseholdCode[],
];
export const HOUSEHOLD_SIZE_VALUES = HOUSEHOLD_SIZES.map((s) => s.value);
