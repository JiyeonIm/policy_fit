import {
  GENDERS,
  HOUSEHOLD_SITUATIONS,
  INCOME_BANDS,
  TRAITS,
  type Profile,
} from "../profile/index.ts";

// 판정 로직 (SPEC 4.1, 4.2). 순수 함수이며 외부 호출이 없다.
// 사업자·법인 코드(JA11xx, 12xx, 21xx, 22xx)는 읽지 않는다 (D-35).
// 현재 연도는 인자로 주입한다(기본값은 실행 시점 연도).

// met = 통과(합친 상태에서는 충족), unmet = 미충족, check = 추가 확인 필요
export type Verdict = "met" | "unmet" | "check";

export const CATEGORIES = ["연령", "성별", "소득", "대상 특성", "가구 상황"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Reason = {
  category: Category;
  serviceCondition: string;
  userValue: string;
  result: Verdict;
};

export type EligibilityResult = {
  status: Verdict;
  label: string;
  byCategory: Record<Category, Verdict>;
  reasons: Reason[];
};

// 서비스 conditions: 병합 레코드(JA0110, JA0111은 정수 또는 null, 나머지는 "Y" 또는 빈 값).
export type ConditionsInput = { [key: string]: unknown } | null | undefined;

export const STATUS_LABELS: Record<Verdict, string> = {
  met: "조건에 맞을 가능성 있음",
  unmet: "조건에 맞지 않음",
  check: "추가 확인 필요",
};

export function statusLabel(v: Verdict): string {
  return STATUS_LABELS[v];
}

const NO_INPUT = "입력 없음";
const NO_INFO = "정보 없음";
const UNLIMITED = "제한 없음";

type CodeItem = { readonly code: string; readonly label: string };

function isY(c: ConditionsInput, code: string): boolean {
  return !!c && c[code] === "Y";
}

// 공통 규칙: 모두 Y면 통과, Y가 하나도 없으면 확인, 사용자 입력이 없으면 확인,
// 입력한 값 중 하나라도 Y면 통과, 아니면 미충족. noneCode가 Y인 경우는 입력에 "해당없음"이 있을 때 일치로 처리한다.
function judgeSet(
  c: ConditionsInput,
  items: readonly CodeItem[],
  selected: readonly string[],
): Verdict {
  const ys = items.filter((i) => isY(c, i.code));
  if (ys.length === 0) return "check";
  if (ys.length === items.length) return "met";
  if (selected.length === 0) return "check";
  return selected.some((s) => isY(c, s)) ? "met" : "unmet";
}

function summarizeSet(c: ConditionsInput, items: readonly CodeItem[]): string {
  const ys = items.filter((i) => isY(c, i.code));
  if (ys.length === 0) return NO_INFO;
  if (ys.length === items.length) return UNLIMITED;
  return ys.map((i) => i.label).join(", ");
}

function labelsOf(items: readonly CodeItem[], codes: readonly string[]): string {
  if (codes.length === 0) return NO_INPUT;
  return codes.map((code) => items.find((i) => i.code === code)?.label ?? code).join(", ");
}

function ageBounds(c: ConditionsInput): { start: number; end: number } | null {
  const s = c?.JA0110;
  const e = c?.JA0111;
  if (typeof s !== "number" || typeof e !== "number") return null;
  return { start: s, end: e };
}

function judgeAge(c: ConditionsInput, birthYear: number | null, year: number): Verdict {
  const b = ageBounds(c);
  if (!b) return "check";
  if (b.start === 0 && b.end === 120) return "met";
  if (birthYear === null) return "check";
  const age = year - birthYear;
  const checkStart = b.start > 0;
  const checkEnd = b.end < 120;
  if ((checkStart && age < b.start - 1) || (checkEnd && age > b.end + 1)) return "unmet";
  if ((checkStart && age <= b.start + 1) || (checkEnd && age >= b.end - 1)) return "check";
  return "met";
}

function summarizeAge(c: ConditionsInput): string {
  const b = ageBounds(c);
  if (!b) return NO_INFO;
  if (b.start === 0 && b.end === 120) return UNLIMITED;
  if (b.end === 120) return `만 ${b.start}세 이상`;
  if (b.start === 0) return `만 ${b.end}세 이하`;
  return `만 ${b.start}~${b.end}세`;
}

export function judgeCategories(
  conditions: ConditionsInput,
  profile: Profile | null | undefined,
  currentYear: number = new Date().getFullYear(),
): Record<Category, Verdict> {
  const c = conditions ?? null;
  if (!c) {
    return { 연령: "check", 성별: "check", 소득: "check", "대상 특성": "check", "가구 상황": "check" };
  }
  const p = profile ?? null;
  return {
    연령: judgeAge(c, p?.birthYear ?? null, currentYear),
    성별: judgeSet(c, GENDERS, p?.gender ? [p.gender] : []),
    소득: judgeSet(c, INCOME_BANDS, p?.incomeBand ? [p.incomeBand] : []),
    "대상 특성": judgeSet(c, TRAITS, p?.traits ?? []),
    "가구 상황": judgeSet(c, HOUSEHOLD_SITUATIONS, p?.household ?? []),
  };
}

export function combineVerdicts(verdicts: readonly Verdict[]): Verdict {
  if (verdicts.includes("unmet")) return "unmet";
  if (verdicts.includes("check")) return "check";
  return "met";
}

export function buildReasons(
  conditions: ConditionsInput,
  profile: Profile | null | undefined,
  byCategory: Record<Category, Verdict>,
  currentYear: number,
): Reason[] {
  const c = conditions ?? null;
  const p = profile ?? null;
  const age =
    p?.birthYear == null
      ? NO_INPUT
      : `${p.birthYear}년생 (나이 ${currentYear - p.birthYear}세 기준)`;
  const user: Record<Category, string> = {
    연령: age,
    성별: labelsOf(GENDERS, p?.gender ? [p.gender] : []),
    소득: p?.incomeBand ? labelsOf(INCOME_BANDS, [p.incomeBand]) : NO_INPUT,
    "대상 특성": labelsOf(TRAITS, p?.traits ?? []),
    "가구 상황": labelsOf(HOUSEHOLD_SITUATIONS, p?.household ?? []),
  };
  const service: Record<Category, string> = c
    ? {
        연령: summarizeAge(c),
        성별: summarizeSet(c, GENDERS),
        소득: summarizeSet(c, INCOME_BANDS),
        "대상 특성": summarizeSet(c, TRAITS),
        "가구 상황": summarizeSet(c, HOUSEHOLD_SITUATIONS),
      }
    : {
        연령: NO_INFO,
        성별: NO_INFO,
        소득: NO_INFO,
        "대상 특성": NO_INFO,
        "가구 상황": NO_INFO,
      };
  return CATEGORIES.map((category) => ({
    category,
    serviceCondition: service[category],
    userValue: user[category],
    result: byCategory[category],
  }));
}

export function evaluateEligibility(
  conditions: ConditionsInput,
  profile: Profile | null | undefined,
  currentYear: number = new Date().getFullYear(),
): EligibilityResult {
  const byCategory = judgeCategories(conditions, profile, currentYear);
  const status = combineVerdicts(CATEGORIES.map((k) => byCategory[k]));
  return {
    status,
    label: statusLabel(status),
    byCategory,
    reasons: buildReasons(conditions, profile, byCategory, currentYear),
  };
}

