import type { Profile } from "../profile/index.ts";
import { listBenefits, type BenefitListItem } from "./load.ts";
import { matchesResidence } from "./search.ts";

// AI 상담 search_benefits 도구용 키워드 검색 (T-15a).
// 점수 규칙은 scripts/ai-experiment.ts의 실험 구현을 그대로 옮긴 것이다.
// 지역 필터만 적용하고 판정 상태로는 거르지 않는다(D-59 4).

// 기본 결과 상한 (설정 상수 한 곳)
export const KEYWORD_SEARCH_LIMIT = 8;

// 필드별 가중치 (키워드마다 합산)
export const KEYWORD_WEIGHTS = {
  서비스명: 5,
  서비스목적요약: 2,
  서비스분야: 2,
  지원내용: 1,
  지원대상: 1,
} as const;

export type KeywordSearchItem = {
  id: string;
  name: string;
  summary: string | null;
  agency: string | null;
  // 신청기한 원문
  deadlineText: string | null;
  detailUrl: string | null;
};

export type KeywordSearchOptions = {
  limit?: number;
};

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function textOrNull(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function normLimit(v: number | undefined): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return KEYWORD_SEARCH_LIMIT;
  return Math.max(0, Math.floor(v));
}

function scoreOf(list: Record<string, unknown>, tokens: readonly string[]): number {
  let score = 0;
  for (const t of tokens) {
    for (const [field, weight] of Object.entries(KEYWORD_WEIGHTS)) {
      if (text(list[field]).includes(t)) score += weight;
    }
  }
  return score;
}

// 순수 함수: 이미 읽은 목록에서 공백으로 구분한 키워드로 검색한다.
export function keywordSearchItems(
  items: readonly BenefitListItem[],
  profile: Profile | null | undefined,
  query: string,
  options: KeywordSearchOptions = {},
): KeywordSearchItem[] {
  const tokens = (typeof query === "string" ? query : "").split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const limit = normLimit(options.limit);
  const residence = profile?.residence ?? null;

  const scored: { it: BenefitListItem; score: number; views: number }[] = [];
  for (const it of items) {
    const l = it.list as Record<string, unknown>;
    if (!matchesResidence(it.list.소관기관유형, it.list.소관기관명, residence)) continue;
    const score = scoreOf(l, tokens);
    if (score > 0) scored.push({ it, score, views: it.list.조회수 ?? 0 });
  }
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.views - a.views ||
      (a.it.id < b.it.id ? -1 : a.it.id > b.it.id ? 1 : 0),
  );
  return scored.slice(0, limit).map(({ it }) => {
    const l = it.list as Record<string, unknown>;
    return {
      id: it.id,
      name: text(l.서비스명),
      summary: textOrNull(l.서비스목적요약),
      agency: textOrNull(l.소관기관명),
      deadlineText: textOrNull(l.신청기한),
      detailUrl: textOrNull(l.상세조회URL),
    };
  });
}

// 데이터 모듈에서 읽어 검색한다. filePath는 테스트용 재정의.
export async function keywordSearchBenefits(
  profile: Profile | null | undefined,
  query: string,
  options: KeywordSearchOptions = {},
  filePath?: string,
): Promise<KeywordSearchItem[]> {
  return keywordSearchItems(await listBenefits(filePath), profile, query, options);
}
