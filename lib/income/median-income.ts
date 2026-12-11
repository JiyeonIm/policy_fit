// 기준 중위소득 데이터 (원 단위, 월). 보건복지부 고시 원문으로 확인한 1~7인 값만 둔다.
// 8인 이상 금액은 표에 넣지 않고 고시에 명시된 산식으로 convert.ts가 계산한다 (D-50).
// 새 연도 표는 적용 전에 이 파일에 추가한다 (D-28).

export type MedianIncomeTable = {
  /** 적용 연도 */
  year: number;
  /** 가구원 수 1~7인 순서의 월 기준 중위소득(원) */
  amounts: readonly [number, number, number, number, number, number, number];
  /** 고시 페이지 URL (보건복지부) */
  source: string;
  /** 고시 번호 */
  noticeNo: string;
  /** 고시 명칭 */
  noticeTitle: string;
  /** 고시 일자 (YYYY-MM-DD) */
  noticeDate: string;
  /** 시행일 (YYYY-MM-DD) */
  effectiveDate: string;
  /** 고시 연도 */
  noticeYear: number;
  /** 고시 원문과 대조한 일자 (YYYY-MM-DD) */
  checkedAt: string;
};

export const MEDIAN_INCOME_TABLES: readonly MedianIncomeTable[] = [
  {
    year: 2026,
    amounts: [2564238, 4199292, 5359036, 6494738, 7556719, 8555952, 9515150],
    source: "https://www.mohw.go.kr/board.es?mid=a10409020000&bid=0026&act=view&list_no=1487112",
    noticeNo: "보건복지부 고시 제2025-135호",
    noticeTitle: "2026년 기준 중위소득 및 생계·의료급여 선정기준과 최저보장수준",
    noticeDate: "2025-08-01",
    effectiveDate: "2026-01-01",
    noticeYear: 2025,
    checkedAt: "2026-12-11",
  },
  {
    year: 2027,
    amounts: [2736042, 4480645, 5718091, 6929885, 8063019, 9129201, 10152665],
    source: "https://www.mohw.go.kr/board.es?mid=a10409020000&bid=0026&act=view&list_no=1491489",
    noticeNo: "보건복지부 고시 제2026-157호",
    noticeTitle: "기준 중위소득, 생계급여·의료급여의 수급자 선정기준 및 최저보장수준",
    noticeDate: "2026-07-29",
    effectiveDate: "2027-01-01",
    noticeYear: 2026,
    checkedAt: "2026-12-11",
  },
];

/** 현재 연도 표, 없으면 가장 최근(연도가 가장 큰) 표. 표가 하나도 없으면 null. */
export function selectTable(
  currentYear: number,
  tables: readonly MedianIncomeTable[] = MEDIAN_INCOME_TABLES,
): MedianIncomeTable | null {
  const exact = tables.find((t) => t.year === currentYear);
  if (exact) return exact;
  let latest: MedianIncomeTable | null = null;
  for (const t of tables) if (!latest || t.year > latest.year) latest = t;
  return latest;
}
