import { selectTable, type MedianIncomeTable } from "./median-income.ts";

export const INCOME_BAND_PERCENTS = [50, 75, 100, 200] as const;
export const NO_HOUSEHOLD_MESSAGE = "가구원 수를 선택하면 월소득 기준을 보여 드려요";
export const OVER_SEVEN_NOTICE = "8인 이상은 공식 안내에서 확인해 주세요";
export const OVER_TOP_LABEL = "200% 초과";

/**
 * 원 단위 금액을 "약 ○○만 원"으로 바꾼다.
 * 규칙: 만 원 미만을 반올림한다(5천 원 이상 올림, 0.5 경계는 올림).
 */
export function formatWonAsManwon(won: number): string {
  const man = Math.round(won / 10000);
  return `약 ${String(man).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}만 원`;
}

/**
 * 구간 상한(원) = 기준 중위소득 × 퍼센트 / 100, 원 미만 버림.
 * 구간 경계는 "이하"(상한 포함)로 본다. 안내용이며 판정에는 쓰지 않는다.
 */
export function bandUpperLimit(median: number, percent: number): number {
  return Math.floor((median * percent) / 100);
}

export type IncomeBandLimit = {
  percent: number;
  /** 월소득 상한(원). 마지막 구간(200% 초과)은 null */
  upperWon: number | null;
  /** 화면 표시 문자열 */
  label: string;
};

export type IncomeConversion =
  | { status: "needs-household"; message: string }
  | {
      status: "ok";
      year: number;
      householdSize: number;
      /** 7인 기준 금액을 쓴 경우(7인 이상 선택) */
      usedSevenPerson: boolean;
      /** 8인 이상은 공식 안내에서 확인하라는 문구. 7인 이상이 아니면 null */
      notice: string | null;
      medianWon: number;
      bands: IncomeBandLimit[];
    };

/**
 * 가구원 수별 소득 구간 상한 환산.
 * householdSize가 null/undefined면 안내 문구만 반환한다. 7 이상은 7인 기준 금액을 쓴다 (D-29).
 */
export function convertIncome(
  householdSize: number | null | undefined,
  currentYear: number,
  tables?: readonly MedianIncomeTable[],
): IncomeConversion {
  if (householdSize == null || !Number.isInteger(householdSize) || householdSize < 1) {
    return { status: "needs-household", message: NO_HOUSEHOLD_MESSAGE };
  }
  const table = selectTable(currentYear, tables);
  if (!table) return { status: "needs-household", message: NO_HOUSEHOLD_MESSAGE };

  const size = Math.min(householdSize, 7);
  const medianWon = table.amounts[size - 1];
  const bands: IncomeBandLimit[] = INCOME_BAND_PERCENTS.map((percent) => {
    const upperWon = bandUpperLimit(medianWon, percent);
    return { percent, upperWon, label: `${formatWonAsManwon(upperWon)} 이하` };
  });
  bands.push({ percent: 200, upperWon: null, label: OVER_TOP_LABEL });

  const over = householdSize >= 7;
  return {
    status: "ok",
    year: table.year,
    householdSize: size,
    usedSevenPerson: over,
    notice: over ? OVER_SEVEN_NOTICE : null,
    medianWon,
    bands,
  };
}
