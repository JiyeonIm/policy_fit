import { selectTable, type MedianIncomeTable } from "./median-income.ts";

export const INCOME_BAND_PERCENTS = [50, 75, 100, 200] as const;
export const NO_HOUSEHOLD_MESSAGE = "가구원 수를 선택하면 월소득 기준을 보여 드려요";
export const OVER_TOP_LABEL = "200% 초과";
/** "8인 이상" 선택지의 저장 값 (D-50) */
export const EIGHT_OR_MORE_SIZE = 8;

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

/** 8인 이상 가구의 1인당 증가액(원) = 7인 금액 − 6인 금액 (고시 산식, D-50). */
export function perPersonIncrease(table: MedianIncomeTable): number {
  return table.amounts[6] - table.amounts[5];
}

/** "8인 이상" 안내 문구. 증가액은 기준 중위소득(100%) 기준이다. */
export function eightOrMoreNotice(increaseWon: number): string {
  return `1인 늘 때마다 ${formatWonAsManwon(increaseWon)} 추가`;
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
      /** 1~7 또는 8("8인 이상") */
      householdSize: number;
      /** "8인 이상" 선택이면 true. 이때 금액은 8인 기준이다 */
      eightOrMore: boolean;
      /** 1인당 증가액(7인 − 6인, 원). "8인 이상"이 아니면 null */
      perPersonIncreaseWon: number | null;
      /** "1인 늘 때마다 약 ○○만 원 추가" 문구. "8인 이상"이 아니면 null */
      notice: string | null;
      medianWon: number;
      bands: IncomeBandLimit[];
    };

/**
 * 가구원 수별 소득 구간 상한 환산.
 * householdSize는 프로필 저장 값 1~8이다(8 = "8인 이상", D-50).
 * 8은 고시 산식 7인 + (7인 − 6인) × (가구원 수 − 7)로 8인 금액을 계산한다.
 * null/undefined와 1~8 정수가 아닌 값은 안내 문구만 반환한다.
 */
export function convertIncome(
  householdSize: number | null | undefined,
  currentYear: number,
  tables?: readonly MedianIncomeTable[],
): IncomeConversion {
  if (
    householdSize == null ||
    !Number.isInteger(householdSize) ||
    householdSize < 1 ||
    householdSize > EIGHT_OR_MORE_SIZE
  ) {
    return { status: "needs-household", message: NO_HOUSEHOLD_MESSAGE };
  }
  const table = selectTable(currentYear, tables);
  if (!table) return { status: "needs-household", message: NO_HOUSEHOLD_MESSAGE };

  const eightOrMore = householdSize === EIGHT_OR_MORE_SIZE;
  const increase = perPersonIncrease(table);
  const medianWon = eightOrMore
    ? table.amounts[6] + increase * (householdSize - 7)
    : table.amounts[householdSize - 1];
  const bands: IncomeBandLimit[] = INCOME_BAND_PERCENTS.map((percent) => {
    const upperWon = bandUpperLimit(medianWon, percent);
    return { percent, upperWon, label: `${formatWonAsManwon(upperWon)} 이하` };
  });
  bands.push({ percent: 200, upperWon: null, label: OVER_TOP_LABEL });

  return {
    status: "ok",
    year: table.year,
    householdSize,
    eightOrMore,
    perPersonIncreaseWon: eightOrMore ? increase : null,
    notice: eightOrMore ? eightOrMoreNotice(increase) : null,
    medianWon,
    bands,
  };
}
