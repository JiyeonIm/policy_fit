// 접기 UI 기본값 (T-18). 표시만 바꾸는 순수 함수라 판정과 저장 값에는 영향이 없다.

// 혜택 상세 구역 (SPEC 7.1). "판정 근거"와 "신청기한"만 처음에 펼친다 (사용자 확정 2026-12-13).
export const DETAIL_SECTION_KEYS = [
  "reasons",
  "support",
  "target",
  "criteria",
  "method",
  "deadline",
  "documents",
  "agency",
  "contact",
  "laws",
] as const;
export type DetailSectionKey = (typeof DETAIL_SECTION_KEYS)[number];

const DEFAULT_OPEN: ReadonlySet<DetailSectionKey> = new Set(["reasons", "deadline"]);

export function isDetailSectionOpenByDefault(key: DetailSectionKey): boolean {
  return DEFAULT_OPEN.has(key);
}

// 프로필 대상 특성: 처음에 보이는 개수 (시안 ref-2는 3열 3행 = 9개 뒤에 "더보기").
export const TRAITS_VISIBLE_COUNT = 9;

export function splitCollapsible<T>(
  items: readonly T[],
  visibleCount: number = TRAITS_VISIBLE_COUNT,
): { visible: T[]; hidden: T[] } {
  const n = Math.max(0, Math.floor(visibleCount));
  return { visible: items.slice(0, n), hidden: items.slice(n) };
}

// 접힌 영역의 코드가 하나라도 선택되어 있으면 펼친 채 시작한다.
export function shouldStartExpanded(
  selected: readonly string[] | null | undefined,
  hiddenCodes: readonly string[],
): boolean {
  if (!selected || selected.length === 0) return false;
  return hiddenCodes.some((c) => selected.includes(c));
}
