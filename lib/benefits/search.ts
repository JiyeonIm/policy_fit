import {
  evaluateEligibility,
  type Verdict,
} from "../eligibility/index.ts";
import type { Profile } from "../profile/index.ts";
import { listBenefits, type BenefitListItem } from "./load.ts";
import { buildRegions, type Region } from "./regions.ts";

// 지역 필터(SPEC 4.4) + 판정 + 정렬(4.3) + 페이지네이션 (6.2 search 응답).

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

export type SearchItem = {
  id: string;
  name: string;
  summary: string | null;
  supportType: string | null;
  deadlineText: string | null;
  agency: string | null;
  // 판정 상태 값(met | unmet | check). 화면 라벨 변환은 화면에서 한다 (D-47).
  status: Verdict;
};

export type SearchOptions = {
  page?: number;
  pageSize?: number;
  includeUnmet?: boolean;
  currentYear?: number;
};

export type SearchResult = {
  items: SearchItem[];
  page: number;
  pageSize: number;
  total: number;
};

type Residence = { sido: string; sigungu?: string } | null | undefined;

// 소관기관유형별 포함 규칙. 지방출자_출연기관, 지방공기업, 알 수 없는 유형은 제외.
export function matchesResidence(
  type: string | null | undefined,
  agencyName: string | null | undefined,
  residence: Residence,
): boolean {
  if (type === "중앙행정기관" || type === "공공기관") return true;
  if (!residence || !residence.sido) return false;
  const name = agencyName?.trim() ?? "";
  const { sido, sigungu } = residence;
  switch (type) {
    case "광역시도":
      return name === sido;
    case "교육청":
      return name.startsWith(sido);
    case "시군구":
      return !!sigungu && name === `${sido} ${sigungu}`;
    default:
      return false;
  }
}

const ORDER: Record<Verdict, number> = { met: 0, check: 1, unmet: 2 };

export function toItem(it: BenefitListItem, status: Verdict): SearchItem {
  const l = it.list;
  return {
    id: it.id,
    name: l.서비스명,
    summary: asText(l.서비스목적요약),
    supportType: asText(l.지원유형),
    deadlineText: asText(l.신청기한),
    agency: asText(l.소관기관명),
    status,
  };
}

function asText(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function views(it: BenefitListItem): number {
  return it.list.조회수 ?? 0;
}

function normInt(v: number | undefined, def: number, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return def;
  return Math.min(max, Math.max(min, Math.floor(v)));
}

// 순수 함수: 이미 읽은 목록에 대해 검색한다.
export function searchItems(
  items: readonly BenefitListItem[],
  profile: Profile | null | undefined,
  options: SearchOptions = {},
): SearchResult {
  const page = normInt(options.page, 1, 1, Number.MAX_SAFE_INTEGER);
  const pageSize = normInt(options.pageSize, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
  const includeUnmet = options.includeUnmet ?? false;
  const year = options.currentYear ?? new Date().getFullYear();
  const residence = profile?.residence ?? null;

  const rows: { it: BenefitListItem; status: Verdict }[] = [];
  for (const it of items) {
    if (!matchesResidence(it.list.소관기관유형, it.list.소관기관명, residence)) continue;
    // 프로필이 없으면 제한 없는 서비스도 check (D-48). 판정 함수(T-04)는 바꾸지 않는다.
    const status: Verdict = profile
      ? evaluateEligibility(it.conditions, profile, year).status
      : "check";
    if (status === "unmet" && !includeUnmet) continue;
    rows.push({ it, status });
  }
  rows.sort(
    (a, b) =>
      ORDER[a.status] - ORDER[b.status] ||
      views(b.it) - views(a.it) ||
      (a.it.id < b.it.id ? -1 : a.it.id > b.it.id ? 1 : 0),
  );
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize).map((r) => toItem(r.it, r.status)),
    page,
    pageSize,
    total: rows.length,
  };
}

// 데이터 모듈에서 읽어 검색한다. filePath는 테스트용 재정의.
export async function searchBenefits(
  profile: Profile | null | undefined,
  options: SearchOptions = {},
  filePath?: string,
): Promise<SearchResult> {
  return searchItems(await listBenefits(filePath), profile, options);
}

export async function listRegions(filePath?: string): Promise<Region[]> {
  return buildRegions(await listBenefits(filePath));
}
