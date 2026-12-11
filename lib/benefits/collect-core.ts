import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  benefitsFileSchema,
  metaSchema,
  serviceDetailResponseSchema,
  serviceListResponseSchema,
  supportConditionsResponseSchema,
} from "./schema.ts";
import type { BenefitRecord, Meta, ServiceListItem } from "./schema.ts";

// 수집 로직의 순수 함수와 주입 가능한 실행부. scripts/collect.ts는 이를 호출만 한다.
// 상대 경로(확장자 포함)만 import한다 (Node 직접 실행 제약).

export const BASE_URL = "https://api.odcloud.kr/api/gov24/v3/";
export const PER_PAGE = 1000;
export const RETRY_DELAYS_MS = [1000, 2000, 4000];
export const ENDPOINTS = ["serviceList", "supportConditions", "serviceDetail"] as const;
export type Endpoint = (typeof ENDPOINTS)[number];

export type FetchLike = (url: string) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;
export type SleepFn = (ms: number) => Promise<void>;

export class CollectError extends Error {}

// ---------- 코드표 (GOV24_CODES.md) ----------
export const CODE_GROUPS = {
  gender: ["JA0101", "JA0102"],
  income: ["JA0201", "JA0202", "JA0203", "JA0204", "JA0205"],
  traits: [
    "JA0301", "JA0302", "JA0303", "JA0313", "JA0314", "JA0315", "JA0316", "JA0317", "JA0318",
    "JA0319", "JA0320", "JA0322", "JA0326", "JA0327", "JA0328", "JA0329", "JA0330",
  ],
  household: [
    "JA0401", "JA0402", "JA0403", "JA0404", "JA0410", "JA0411", "JA0412", "JA0413", "JA0414",
  ],
} as const;
export const AGE_CODES = ["JA0110", "JA0111"] as const;
export const BUSINESS_CODES = [
  "JA1101", "JA1102", "JA1103", "JA1201", "JA1202", "JA1299",
  "JA2101", "JA2102", "JA2103", "JA2201", "JA2202", "JA2203", "JA2299",
] as const;
export const YN_CODES: readonly string[] = [
  ...CODE_GROUPS.gender,
  ...CODE_GROUPS.income,
  ...CODE_GROUPS.traits,
  ...CODE_GROUPS.household,
  ...BUSINESS_CODES,
];
export const KNOWN_CODES: ReadonlySet<string> = new Set([...YN_CODES, ...AGE_CODES]);

// ---------- 재시도 ----------
function redact(text: string, key: string): string {
  return key ? text.split(key).join("***").split(encodeURIComponent(key)).join("***") : text;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

// 일시 오류(네트워크, 5xx, 429)는 최대 3회 재시도(총 4회). 대기는 1s, 2s, 4s.
export async function fetchJsonWithRetry(
  url: string,
  deps: { fetch: FetchLike; sleep: SleepFn; key: string; label: string },
): Promise<unknown> {
  let lastError = "";
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (attempt > 0) await deps.sleep(RETRY_DELAYS_MS[attempt - 1]);
    let res;
    try {
      res = await deps.fetch(url);
    } catch (e) {
      lastError = `네트워크 오류: ${redact(e instanceof Error ? e.message : String(e), deps.key)}`;
      continue;
    }
    if (!res.ok) {
      lastError = `HTTP ${res.status}`;
      if (isRetryableStatus(res.status)) continue;
      throw new CollectError(`${deps.label}: ${lastError} (재시도 대상 아님)`);
    }
    try {
      return await res.json();
    } catch {
      throw new CollectError(`${deps.label}: 응답이 JSON이 아닙니다`);
    }
  }
  throw new CollectError(`${deps.label}: 재시도 ${RETRY_DELAYS_MS.length}회 후 실패 (${lastError})`);
}

// ---------- 페이지 수집 ----------
type PageSchema = typeof serviceListResponseSchema | typeof supportConditionsResponseSchema | typeof serviceDetailResponseSchema;

export function buildUrl(endpoint: Endpoint, page: number, key: string, perPage = PER_PAGE): string {
  const u = new URL(endpoint, BASE_URL);
  u.searchParams.set("serviceKey", key);
  u.searchParams.set("page", String(page));
  u.searchParams.set("perPage", String(perPage));
  return u.toString();
}

export async function fetchAllPages<T extends Record<string, unknown>>(
  endpoint: Endpoint,
  deps: { fetch: FetchLike; sleep: SleepFn; key: string; log?: (m: string) => void },
  schema: PageSchema,
): Promise<T[]> {
  const items: T[] = [];
  let totalCount = -1;
  for (let page = 1; totalCount < 0 || items.length < totalCount; page++) {
    const label = `${endpoint} page=${page}`;
    const raw = await fetchJsonWithRetry(buildUrl(endpoint, page, deps.key), { ...deps, label });
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      throw new CollectError(`${label}: zod 검증 실패 (${parsed.error.issues[0]?.message ?? "알 수 없음"})`);
    }
    if (totalCount < 0) totalCount = parsed.data.totalCount;
    else if (parsed.data.totalCount !== totalCount) {
      throw new CollectError(`${label}: totalCount가 페이지마다 다릅니다`);
    }
    if (parsed.data.data.length === 0 && items.length < totalCount) break;
    items.push(...(parsed.data.data as T[]));
    deps.log?.(`${endpoint}: ${items.length}/${totalCount}`);
  }
  if (items.length !== totalCount) {
    throw new CollectError(`${endpoint}: totalCount(${totalCount})와 수신 건수(${items.length})가 다릅니다`);
  }
  return items;
}

// ---------- 정규화·병합·필터 ----------
// 숫자 문자열은 숫자로, 빈 값은 null로. 숫자로 해석할 수 없는 값은 오류.
export function normalizeAge(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    if (!Number.isInteger(value)) throw new CollectError(`연령 값이 정수가 아닙니다: ${value}`);
    return value;
  }
  if (typeof value === "string") {
    const t = value.trim();
    if (t === "") return null;
    if (/^\d+$/.test(t)) return Number(t);
  }
  throw new CollectError(`연령 값을 해석할 수 없습니다: ${JSON.stringify(value)}`);
}

export type MergeResult = {
  records: BenefitRecord[];
  stats: {
    listCount: number;
    conditionsCount: number;
    detailCount: number;
    merged: number;
    listWithoutConditions: number;
    listWithoutDetail: number;
    orphanConditions: string[];
    orphanDetails: string[];
    duplicateIds: string[];
  };
};

// 병합 키는 서비스ID. serviceList에 없는 ID는 버리고 집계한다.
export function mergeRecords(
  list: ServiceListItem[],
  conditions: Record<string, unknown>[],
  details: Record<string, unknown>[],
): MergeResult {
  const condMap = new Map<string, Record<string, unknown>>();
  for (const c of conditions) condMap.set(String(c["서비스ID"]), c);
  const detailMap = new Map<string, Record<string, unknown>>();
  for (const d of details) detailMap.set(String(d["서비스ID"]), d);

  const seen = new Set<string>();
  const duplicateIds: string[] = [];
  const records: BenefitRecord[] = [];
  let listWithoutConditions = 0;
  let listWithoutDetail = 0;
  for (const item of list) {
    const id = item.서비스ID;
    if (seen.has(id)) {
      duplicateIds.push(id);
      continue;
    }
    seen.add(id);
    const c = condMap.get(id);
    const d = detailMap.get(id);
    if (!c) listWithoutConditions++;
    if (!d) listWithoutDetail++;
    records.push({
      id,
      list: item,
      conditions: c
        ? ({
            ...c,
            JA0110: normalizeAge(c["JA0110"]),
            JA0111: normalizeAge(c["JA0111"]),
          } as BenefitRecord["conditions"])
        : null,
      detail: d ? (d as BenefitRecord["detail"]) : null,
    });
  }
  return {
    records,
    stats: {
      listCount: list.length,
      conditionsCount: conditions.length,
      detailCount: details.length,
      merged: records.length,
      listWithoutConditions,
      listWithoutDetail,
      orphanConditions: [...condMap.keys()].filter((id) => !seen.has(id)),
      orphanDetails: [...detailMap.keys()].filter((id) => !seen.has(id)),
      duplicateIds,
    },
  };
}

export function userTypeTokens(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return value.split("||").map((t) => t.trim()).filter((t) => t !== "");
}

// 대상 필터 (D-35): 토큰 정확 일치로 "개인" 또는 "가구"가 하나라도 있으면 통과.
export function isTarget(userType: unknown): boolean {
  return userTypeTokens(userType).some((t) => t === "개인" || t === "가구");
}

export function filterTargets(records: BenefitRecord[]): BenefitRecord[] {
  return records.filter((r) => isTarget(r.list["사용자구분"]));
}

// ---------- 집계 보고 ----------
function isY(v: unknown): boolean {
  return v === "Y";
}
function isBlank(v: unknown): boolean {
  return v === null || v === undefined || (typeof v === "string" && v.trim() === "");
}

function bump(map: Record<string, number>, key: string, n = 1): void {
  map[key] = (map[key] ?? 0) + n;
}

export type Report = ReturnType<typeof buildReport>;

export function buildReport(all: BenefitRecord[], stats: MergeResult["stats"]) {
  const targets = filterTargets(all);

  const userTypeValues: Record<string, number> = {};
  const tokenCounts: Record<string, number> = {};
  for (const r of all) {
    const raw = r.list["사용자구분"];
    bump(userTypeValues, typeof raw === "string" ? raw : "(없음)");
    for (const t of new Set(userTypeTokens(raw))) bump(tokenCounts, t);
  }
  // 개인·법인 복합: 대상 서비스 중 법인/시설/단체 토큰도 가진 것
  const personCorpMixed = targets.filter((r) => userTypeTokens(r.list["사용자구분"]).includes("법인/시설/단체")).length;
  // 대상 서비스 중 사업자·법인 코드(JA11xx, 12xx, 21xx, 22xx)에 Y가 하나라도 있는 것
  const targetsWithBusinessCodes = targets.filter(
    (r) => r.conditions && BUSINESS_CODES.some((c) => isY(r.conditions?.[c])),
  ).length;

  const agencyTypesAll: Record<string, number> = {};
  const agencyTypesTarget: Record<string, number> = {};
  for (const r of all) bump(agencyTypesAll, String(r.list["소관기관유형"] ?? "(없음)"));
  for (const r of targets) bump(agencyTypesTarget, String(r.list["소관기관유형"] ?? "(없음)"));

  // 코드별 Y 건수 (대상 서비스 기준)
  const yCounts: Record<string, number> = {};
  for (const code of YN_CODES) yCounts[code] = 0;
  // 해석과 어긋나는 사례: Y/빈 값 외의 값, 코드표에 없는 코드 (전체 병합 레코드 기준)
  const unexpectedValues: Record<string, { code: string; value: string; ids: string[] }> = {};
  const unknownCodes: Record<string, string[]> = {};
  for (const r of all) {
    const c = r.conditions;
    if (!c) continue;
    for (const [code, v] of Object.entries(c)) {
      if (code === "서비스ID" || code === "서비스명") continue;
      if (!/^JA\d{4}$/.test(code)) continue;
      if (!KNOWN_CODES.has(code)) {
        (unknownCodes[code] ??= []).push(r.id);
        continue;
      }
      if ((AGE_CODES as readonly string[]).includes(code)) continue;
      if (isY(v) || isBlank(v)) continue;
      const k = `${code}=${JSON.stringify(v)}`;
      (unexpectedValues[k] ??= { code, value: JSON.stringify(v), ids: [] }).ids.push(r.id);
    }
  }

  const allEmpty = { gender: 0, income: 0, traits: 0, household: 0 };
  let noConditions = 0;
  let ageBothNull = 0;
  let ageOneNull = 0;
  let ageStartGtEnd = 0;
  let age0to120 = 0;
  let genderBothY = 0;
  let allIncomeY = 0;
  let allTraitsY = 0;
  let allHouseholdY = 0;
  let noViews = 0;
  for (const r of targets) {
    if (isBlank(r.list["조회수"])) noViews++;
    const c = r.conditions;
    if (!c) {
      noConditions++;
      continue;
    }
    for (const code of YN_CODES) if (isY(c[code])) yCounts[code]++;
    for (const g of Object.keys(allEmpty) as (keyof typeof allEmpty)[]) {
      if (CODE_GROUPS[g].every((code) => isBlank(c[code]))) allEmpty[g]++;
    }
    const s = c.JA0110;
    const e = c.JA0111;
    if (s === null && e === null) ageBothNull++;
    else if (s === null || e === null) ageOneNull++;
    else {
      if (s > e) ageStartGtEnd++;
      if (s === 0 && e === 120) age0to120++;
    }
    if (CODE_GROUPS.gender.every((code) => isY(c[code]))) genderBothY++;
    if (CODE_GROUPS.income.every((code) => isY(c[code]))) allIncomeY++;
    if (CODE_GROUPS.traits.every((code) => isY(c[code]))) allTraitsY++;
    if (CODE_GROUPS.household.every((code) => isY(c[code]))) allHouseholdY++;
  }

  return {
    total: all.length,
    filtered: targets.length,
    userTypeValues,
    tokenCounts,
    personCorpMixed,
    targetsWithBusinessCodes,
    agencyTypesAll,
    agencyTypesTarget,
    merge: stats,
    noConditionsInTargets: noConditions,
    yCounts,
    allEmpty,
    age: { bothNull: ageBothNull, oneNull: ageOneNull, startGtEnd: ageStartGtEnd, noLimit0to120: age0to120 },
    interpretation: {
      unexpectedValues: Object.values(unexpectedValues),
      unknownCodes,
      genderBothY,
      age0to120,
      JA0322Y: yCounts["JA0322"],
      JA0410Y: yCounts["JA0410"],
      allIncomeY,
      allTraitsY,
      allHouseholdY,
    },
    noViewsInTargets: noViews,
  };
}

const sample = (ids: string[]) => ids.slice(0, 5).join(", ") + (ids.length > 5 ? ` 외 ${ids.length - 5}건` : "");

export function formatReport(r: Report): string {
  const L: string[] = [];
  const kv = (o: Record<string, number>) =>
    Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${k}: ${v}`);
  L.push("=== 집계 보고 ===");
  L.push(`총 건수(serviceList): ${r.total}`);
  L.push(`필터 후 건수(개인 또는 가구): ${r.filtered}`);
  L.push("사용자구분 고유 값:", ...kv(r.userTypeValues));
  L.push("사용자구분 토큰 건수:", ...kv(r.tokenCounts));
  L.push(`개인·법인 복합(대상 중 법인/시설/단체 토큰 포함): ${r.personCorpMixed}`);
  L.push(`대상 중 사업자·법인 코드 Y 보유: ${r.targetsWithBusinessCodes}`);
  L.push("소관기관유형 (대상 서비스):", ...kv(r.agencyTypesTarget));
  L.push("소관기관유형 (전체):", ...kv(r.agencyTypesAll));
  const m = r.merge;
  L.push(
    `병합: list ${m.listCount}, conditions ${m.conditionsCount}, detail ${m.detailCount}, merged ${m.merged}`,
    `  list에 있고 conditions 없음: ${m.listWithoutConditions}, detail 없음: ${m.listWithoutDetail}`,
    `  병합 누락(list에 없는 ID) conditions: ${m.orphanConditions.length}${m.orphanConditions.length ? ` [${sample(m.orphanConditions)}]` : ""}, detail: ${m.orphanDetails.length}${m.orphanDetails.length ? ` [${sample(m.orphanDetails)}]` : ""}`,
    `  list 중복 ID: ${m.duplicateIds.length}`,
    `대상 중 conditions 없음: ${r.noConditionsInTargets}`,
  );
  L.push("코드별 Y 건수 (대상 서비스):");
  L.push("  " + YN_CODES.map((c) => `${c}=${r.yCounts[c]}`).join(" "));
  L.push(
    `구분별 전부 빈 값 (대상 서비스): 성별 ${r.allEmpty.gender}, 소득 ${r.allEmpty.income}, 대상 특성 ${r.allEmpty.traits}, 가구 상황 ${r.allEmpty.household}`,
    `연령: 시작·종료 동시 null ${r.age.bothNull}, 한쪽만 null ${r.age.oneNull}, 시작>종료 ${r.age.startGtEnd}, 0~120 ${r.age.noLimit0to120}`,
    `조회수 없음 (대상 서비스): ${r.noViewsInTargets}`,
  );
  const i = r.interpretation;
  L.push("Y/빈 값 해석 재검증:");
  L.push(`  Y/빈 값 외의 값: ${i.unexpectedValues.length === 0 ? "없음" : ""}`);
  for (const u of i.unexpectedValues) L.push(`    ${u.code} 값 ${u.value}: ${u.ids.length}건 [${sample(u.ids)}]`);
  const unk = Object.entries(i.unknownCodes);
  L.push(`  코드표(48개) 외 코드: ${unk.length === 0 ? "없음" : ""}`);
  for (const [code, ids] of unk) L.push(`    ${code}: ${ids.length}건 [${sample(ids)}]`);
  L.push(
    `  성별 둘 다 Y: ${i.genderBothY}, 연령 0~120: ${i.age0to120}, JA0322 Y: ${i.JA0322Y}, JA0410 Y: ${i.JA0410Y}`,
    `  전부 Y: 소득 5구간 ${i.allIncomeY}, 대상 특성 17개 ${i.allTraitsY}, 가구 상황 9개 ${i.allHouseholdY}`,
  );
  return L.join("\n");
}

// ---------- 실행부 ----------
export type CollectOptions = {
  fetch: FetchLike;
  sleep: SleepFn;
  key: string;
  dataDir: string;
  now?: () => Date;
  log?: (m: string) => void;
  logError?: (m: string) => void;
};

// 종료 코드를 반환한다 (0 성공, 1 실패). 실패 시 기존 benefits.json, meta.json은 건드리지 않는다.
export async function runCollect(opts: CollectOptions): Promise<number> {
  const log = opts.log ?? (() => {});
  const logError = opts.logError ?? (() => {});
  const tmpFiles: string[] = [];
  try {
    if (!opts.key) throw new CollectError("DATA_GO_KR_SERVICE_KEY가 설정되어 있지 않습니다");
    const deps = { fetch: opts.fetch, sleep: opts.sleep, key: opts.key, log };

    // 엔드포인트를 순차 호출한다 (페이지도 순차).
    const list = await fetchAllPages<ServiceListItem>("serviceList", deps, serviceListResponseSchema);
    const conditions = await fetchAllPages("supportConditions", deps, supportConditionsResponseSchema);
    const details = await fetchAllPages("serviceDetail", deps, serviceDetailResponseSchema);

    const { records, stats } = mergeRecords(list, conditions, details);
    const targets = filterTargets(records);

    const validated = benefitsFileSchema.safeParse(targets);
    if (!validated.success) {
      throw new CollectError(`병합 레코드 zod 검증 실패 (${validated.error.issues[0]?.message ?? "알 수 없음"})`);
    }
    const meta: Meta = {
      collectedAt: (opts.now ?? (() => new Date()))().toISOString(),
      received: {
        serviceList: list.length,
        supportConditions: conditions.length,
        serviceDetail: details.length,
      },
      merged: records.length,
      filtered: targets.length,
    };
    metaSchema.parse(meta);

    // 임시 파일에 먼저 쓰고 둘 다 성공하면 교체한다.
    await mkdir(opts.dataDir, { recursive: true });
    const benefitsPath = path.join(opts.dataDir, "benefits.json");
    const metaPath = path.join(opts.dataDir, "meta.json");
    const benefitsTmp = benefitsPath + ".tmp";
    const metaTmp = metaPath + ".tmp";
    tmpFiles.push(benefitsTmp, metaTmp);
    await writeFile(benefitsTmp, JSON.stringify(targets), "utf-8");
    await writeFile(metaTmp, JSON.stringify(meta, null, 2), "utf-8");
    await rename(benefitsTmp, benefitsPath);
    await rename(metaTmp, metaPath);

    log(formatReport(buildReport(records, stats)));
    log(`완료: 저장 ${targets.length}건 (전체 ${records.length}건 중 대상 필터 통과)`);
    return 0;
  } catch (e) {
    logError(`수집 실패: ${redact(e instanceof Error ? e.message : String(e), opts.key)}`);
    return 1;
  } finally {
    for (const f of tmpFiles) await rm(f, { force: true });
  }
}
