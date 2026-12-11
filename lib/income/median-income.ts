// 기준 중위소득 데이터 (원 단위, 월). 공식 고시로 확인한 값만 둔다. 추정·산식으로 만든 값 금지.
// 새 연도 표는 적용 전에 이 파일에 추가한다 (D-28).

export type MedianIncomeTable = {
  year: number;
  /** 가구원 수 1~7인 순서의 월 기준 중위소득(원) */
  amounts: readonly [number, number, number, number, number, number, number];
  source: string;
  /** 고시(결정) 연도. 확인되지 않은 추정값이다(2026년 표 2025, 2027년 표 2026). 공식 고시로 확인하면 고친다. */
  noticeYear: number;
  /** 호출자가 위 출처의 표와 대조한 일자 (YYYY-MM-DD) */
  checkedAt: string;
};

const SOURCE_URL = "https://www.mohw.go.kr/menu.es?mid=a10708010900";
const SOURCE = `보건복지부 기준 중위소득 고시(매년 8월 1일까지 공표), 연도별 기준중위소득 표 ${SOURCE_URL}`;

export const MEDIAN_INCOME_TABLES: readonly MedianIncomeTable[] = [
  {
    year: 2026,
    amounts: [2564238, 4199292, 5359036, 6494738, 7556719, 8555952, 9515150],
    source: SOURCE,
    noticeYear: 2025,
    checkedAt: "2026-12-11",
  },
  {
    // 2~3인, 5~7인은 MOHW 표 한 곳에서만 확인했다(두 번째 출처 없음). 고시 번호·일자는 확인하지 못했다.
    year: 2027,
    amounts: [2736042, 4480645, 5718091, 6929885, 8063019, 9129201, 10152665],
    source: SOURCE,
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
