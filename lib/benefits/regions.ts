import type { BenefitListItem } from "./load.ts";

// 지역 목록은 수집 데이터에서만 만든다 (SPEC 4.4). 외부 행정구역표와 하드코딩 목록은 쓰지 않는다.

export type Region = { sido: string; sigungus: string[] };

type RegionSource = Pick<BenefitListItem, "list">;

const TYPE_SIDO = "광역시도";
const TYPE_SIGUNGU = "시군구";

// 시도 목록(가나다순)과 시도별 시군구 목록(중복 없음, 가나다순).
// 시도 = 광역시도 유형의 소관기관명 + 시군구 유형 소관기관명의 첫 단어.
// 시군구 = 시군구 유형 소관기관명("시도 시군구")의 두 번째 단어.
export function buildRegions(items: readonly RegionSource[]): Region[] {
  const map = new Map<string, Set<string>>();
  const ensure = (sido: string) => {
    const existing = map.get(sido);
    if (existing) return existing;
    const created = new Set<string>();
    map.set(sido, created);
    return created;
  };
  for (const { list } of items) {
    const name = list.소관기관명?.trim();
    if (!name) continue;
    if (list.소관기관유형 === TYPE_SIDO) {
      ensure(name);
    } else if (list.소관기관유형 === TYPE_SIGUNGU) {
      const [sido, sigungu] = name.split(/\s+/);
      if (!sido) continue;
      const set = ensure(sido);
      if (sigungu) set.add(sigungu);
    }
  }
  return [...map.keys()]
    .sort()
    .map((sido) => ({ sido, sigungus: [...(map.get(sido) as Set<string>)].sort() }));
}
