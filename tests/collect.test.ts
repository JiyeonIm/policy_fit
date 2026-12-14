import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  buildReport,
  buildUrl,
  fetchJsonWithRetry,
  filterTargets,
  isTarget,
  mergeRecords,
  normalizeAge,
  runCollect,
} from "../src/lib/benefits/collect-core.ts";
import type { FetchLike } from "../src/lib/benefits/collect-core.ts";
import { benefitsFileSchema } from "../src/lib/benefits/schema.ts";
import type { ServiceListItem } from "../src/lib/benefits/schema.ts";
import { conditionItems, detailItems, listItems } from "./fixtures/collect-fixture.ts";

const KEY = "SECRET-KEY-VALUE";
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const status = (s: number) => ({ ok: false, status: s, json: async () => ({}) });

function makeSleep() {
  const calls: number[] = [];
  return { calls, sleep: async (ms: number) => void calls.push(ms) };
}

// 엔드포인트별 정상 응답을 perPage에 맞춰 페이지로 나눠 주는 목 fetch
function pagedFetch(data: Record<string, unknown[]>, log: string[] = []): FetchLike {
  return async (url) => {
    const u = new URL(url);
    const ep = u.pathname.split("/").pop() as string;
    const page = Number(u.searchParams.get("page"));
    const perPage = Number(u.searchParams.get("perPage"));
    log.push(`${ep}?page=${page}&perPage=${perPage}`);
    const all = data[ep];
    return ok({ totalCount: all.length, data: all.slice((page - 1) * perPage, page * perPage) });
  };
}
const fixtureData = () => ({
  serviceList: listItems,
  supportConditions: conditionItems,
  serviceDetail: detailItems,
});

describe("재시도 (U-1, U-2)", () => {
  const label = "t";
  it("네트워크 오류, 5xx, 429를 각 1회 낸 뒤 성공하면 1, 2, 4초 대기한다", async () => {
    const seq = [new Error("net"), status(503), status(429), ok({ a: 1 })];
    const { calls, sleep } = makeSleep();
    const f: FetchLike = async () => {
      const s = seq.shift()!;
      if (s instanceof Error) throw s;
      return s;
    };
    await expect(fetchJsonWithRetry("u", { fetch: f, sleep, key: KEY, label })).resolves.toEqual({ a: 1 });
    expect(calls).toEqual([1000, 2000, 4000]);
  });

  it("4회 연속 일시 오류면 총 4회 시도 후 던진다", async () => {
    let n = 0;
    const { calls, sleep } = makeSleep();
    const f: FetchLike = async () => {
      n++;
      return status(500);
    };
    await expect(fetchJsonWithRetry("u", { fetch: f, sleep, key: KEY, label })).rejects.toThrow();
    expect(n).toBe(4);
    expect(calls).toEqual([1000, 2000, 4000]);
  });

  it("401 같은 재시도 대상이 아닌 오류는 즉시 실패한다", async () => {
    let n = 0;
    const f: FetchLike = async () => {
      n++;
      return status(401);
    };
    await expect(fetchJsonWithRetry("u", { fetch: f, sleep: makeSleep().sleep, key: KEY, label })).rejects.toThrow();
    expect(n).toBe(1);
  });

  it("오류 메시지에 인증키가 있으면 가린다", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "collect-"));
    const errs: string[] = [];
    const f: FetchLike = async () => {
      throw new Error(`fetch failed ${KEY}`);
    };
    const code = await runCollect({
      fetch: f, sleep: makeSleep().sleep, key: KEY, dataDir: dir, logError: (m) => errs.push(m),
    });
    expect(code).toBe(1);
    expect(errs.join("\n")).not.toContain(KEY);
    await rm(dir, { recursive: true });
  });
});

describe("실행부 (U-3, U-4, U-9, U-13)", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "collect-"));
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  async function seed() {
    await writeFile(path.join(dir, "benefits.json"), '[{"old":true}]', "utf-8");
    await writeFile(path.join(dir, "meta.json"), '{"old":true}', "utf-8");
    return [
      await readFile(path.join(dir, "benefits.json")),
      await readFile(path.join(dir, "meta.json")),
    ];
  }
  async function expectUntouched(before: Buffer[]) {
    expect(await readFile(path.join(dir, "benefits.json"))).toEqual(before[0]);
    expect(await readFile(path.join(dir, "meta.json"))).toEqual(before[1]);
    expect((await readdir(dir)).sort()).toEqual(["benefits.json", "meta.json"]);
  }

  it("(a) 최종 실패하면 종료 코드 1이고 기존 파일이 변하지 않는다", async () => {
    const before = await seed();
    const code = await runCollect({ fetch: async () => status(500), sleep: makeSleep().sleep, key: KEY, dataDir: dir });
    expect(code).toBe(1);
    await expectUntouched(before);
  });

  it("(b) totalCount와 수신 건수가 다르면 종료 코드 1이고 기존 파일이 변하지 않는다", async () => {
    const before = await seed();
    // 2페이지가 비어 있어 수신 건수(1)가 totalCount(5)보다 적다
    const g: FetchLike = async (url) => {
      const page = Number(new URL(url).searchParams.get("page"));
      return page === 1 ? ok({ totalCount: 5, data: [listItems[0]] }) : ok({ totalCount: 5, data: [] });
    };
    const code = await runCollect({ fetch: g, sleep: makeSleep().sleep, key: KEY, dataDir: dir });
    expect(code).toBe(1);
    await expectUntouched(before);
  });

  it("(c) zod 검증 실패면 종료 코드 1이고 기존 파일이 변하지 않는다", async () => {
    const before = await seed();
    const f: FetchLike = async () => ok({ totalCount: 1, data: [{ 서비스명: "ID 없음" }] });
    expect(await runCollect({ fetch: f, sleep: makeSleep().sleep, key: KEY, dataDir: dir })).toBe(1);
    await expectUntouched(before);
    const bad: FetchLike = async () => ok({ unexpected: true });
    expect(await runCollect({ fetch: bad, sleep: makeSleep().sleep, key: KEY, dataDir: dir })).toBe(1);
    await expectUntouched(before);
  });

  it("키가 없으면 호출 없이 종료 코드 1", async () => {
    let n = 0;
    const f: FetchLike = async () => {
      n++;
      return ok({});
    };
    expect(await runCollect({ fetch: f, sleep: makeSleep().sleep, key: "", dataDir: dir })).toBe(1);
    expect(n).toBe(0);
  });

  it("성공하면 종료 코드 0, 필터 통과분만 저장, meta 기록, .tmp가 남지 않는다", async () => {
    await seed();
    const logs: string[] = [];
    const code = await runCollect({
      fetch: pagedFetch(fixtureData()),
      sleep: makeSleep().sleep,
      key: KEY,
      dataDir: dir,
      now: () => new Date("2026-12-11T00:00:00Z"),
      log: (m) => logs.push(m),
    });
    expect(code).toBe(0);
    expect((await readdir(dir)).sort()).toEqual(["benefits.json", "meta.json"]);
    const records = benefitsFileSchema.parse(JSON.parse(await readFile(path.join(dir, "benefits.json"), "utf-8")));
    expect(records.map((r) => r.id)).toEqual(["T1", "T2", "T3"]); // 개인, 가구, 개인||법인
    const meta = JSON.parse(await readFile(path.join(dir, "meta.json"), "utf-8"));
    expect(meta).toEqual({
      collectedAt: "2026-12-11T00:00:00.000Z",
      received: { serviceList: 6, supportConditions: 6, serviceDetail: 5 },
      merged: 6,
      filtered: 3,
    });
    expect(logs.join("\n")).not.toContain(KEY);
  });

  it("perPage=1000으로 세 엔드포인트의 전 페이지를 순차 호출한다", async () => {
    const mk = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ 서비스ID: `S${i}`, 서비스명: `n${i}`, 사용자구분: "개인" }));
    const calls: string[] = [];
    const data = {
      serviceList: mk(2500),
      supportConditions: mk(2500).map(({ 서비스ID, 서비스명 }) => ({ 서비스ID, 서비스명, JA0110: 0, JA0111: 120 })),
      serviceDetail: mk(1001),
    };
    const code = await runCollect({ fetch: pagedFetch(data, calls), sleep: makeSleep().sleep, key: KEY, dataDir: dir });
    expect(code).toBe(0);
    expect(calls).toEqual([
      "serviceList?page=1&perPage=1000",
      "serviceList?page=2&perPage=1000",
      "serviceList?page=3&perPage=1000",
      "supportConditions?page=1&perPage=1000",
      "supportConditions?page=2&perPage=1000",
      "supportConditions?page=3&perPage=1000",
      "serviceDetail?page=1&perPage=1000",
      "serviceDetail?page=2&perPage=1000",
    ]);
  });

  it("buildUrl은 serviceKey, page, perPage를 붙인다", () => {
    const u = new URL(buildUrl("serviceList", 2, "K"));
    expect(u.origin + u.pathname).toBe("https://api.odcloud.kr/api/gov24/v3/serviceList");
    expect(u.searchParams.get("serviceKey")).toBe("K");
    expect(u.searchParams.get("page")).toBe("2");
    expect(u.searchParams.get("perPage")).toBe("1000");
  });
});

describe("병합 (U-5)", () => {
  const merged = mergeRecords(listItems as ServiceListItem[], conditionItems, detailItems);
  const byId = Object.fromEntries(merged.records.map((r) => [r.id, r]));

  it("조건이 없으면 conditions null, 상세가 없으면 detail null", () => {
    expect(byId["T6"].conditions).toBeNull();
    expect(byId["T5"].detail).toBeNull();
    expect(byId["T1"].detail).not.toBeNull();
  });
  it("list에 없는 ID는 빠지고 병합 누락으로 집계된다", () => {
    expect(merged.records.map((r) => r.id)).toEqual(["T1", "T2", "T3", "T4", "T5", "T6"]);
    expect(merged.stats.orphanConditions).toEqual(["ORPHAN-C"]);
    expect(merged.stats.orphanDetails).toEqual(["ORPHAN-D"]);
    expect(merged.stats.listWithoutConditions).toBe(1);
    expect(merged.stats.listWithoutDetail).toBe(2);
  });
  it("레코드는 { id, list, conditions, detail }이고 원본 키를 보존한다", () => {
    const r = byId["T3"];
    expect(Object.keys(r)).toEqual(["id", "list", "conditions", "detail"]);
    expect(r.list).toEqual(listItems[2]);
    expect(Object.keys(r.conditions!).sort()).toEqual(Object.keys(conditionItems[2]).sort());
    expect(r.detail).toEqual(detailItems[2]);
  });
  it("중복 ID는 첫 항목만 남기고 집계한다", () => {
    const m = mergeRecords([listItems[0], listItems[0]] as ServiceListItem[], [], []);
    expect(m.records).toHaveLength(1);
    expect(m.stats.duplicateIds).toEqual(["T1"]);
  });
});

describe("연령 정규화 (U-6)", () => {
  it("숫자 문자열은 숫자, 빈 값은 null, 0과 120은 그대로", () => {
    expect(normalizeAge("18")).toBe(18);
    expect(normalizeAge(" 65 ")).toBe(65);
    expect(normalizeAge("")).toBeNull();
    expect(normalizeAge("  ")).toBeNull();
    expect(normalizeAge(null)).toBeNull();
    expect(normalizeAge(undefined)).toBeNull();
    expect(normalizeAge(0)).toBe(0);
    expect(normalizeAge("0")).toBe(0);
    expect(normalizeAge(120)).toBe(120);
    expect(normalizeAge("120")).toBe(120);
  });
  it("숫자가 아닌 문자열은 오류", () => {
    expect(() => normalizeAge("abc")).toThrow();
    expect(() => normalizeAge("-1")).toThrow();
    expect(() => normalizeAge(1.5)).toThrow();
  });
  it("병합 결과에 반영된다", () => {
    const m = mergeRecords(listItems as ServiceListItem[], conditionItems, detailItems);
    const c = Object.fromEntries(m.records.map((r) => [r.id, r.conditions]));
    expect([c["T1"]?.JA0110, c["T1"]?.JA0111]).toEqual([0, 120]);
    expect([c["T2"]?.JA0110, c["T2"]?.JA0111]).toEqual([null, null]);
    expect([c["T3"]?.JA0110, c["T3"]?.JA0111]).toEqual([19, 34]);
  });
});

describe("대상 필터 (U-7)", () => {
  it.each([
    ["개인", true],
    ["가구", true],
    ["개인||가구", true],
    ["개인||법인/시설/단체", true],
    ["소상공인", false],
    ["법인/시설/단체", false],
    ["소상공인||법인/시설/단체", false],
    ["개인정보", false],
    ["가구원", false],
    ["", false],
    [null, false],
    [undefined, false],
  ])("%j -> %s", (v, expected) => {
    expect(isTarget(v)).toBe(expected);
  });
  it("filterTargets는 통과한 레코드만 남긴다", () => {
    const m = mergeRecords(listItems as ServiceListItem[], conditionItems, detailItems);
    expect(filterTargets(m.records).map((r) => r.id)).toEqual(["T1", "T2", "T3"]);
  });
});

describe("집계 보고 (U-8)", () => {
  const m = mergeRecords(listItems as ServiceListItem[], conditionItems, detailItems);
  const rep = buildReport(m.records, m.stats);

  it("건수와 고유 값", () => {
    expect(rep.total).toBe(6);
    expect(rep.filtered).toBe(3);
    expect(rep.userTypeValues).toEqual({
      개인: 1, 가구: 1, "개인||법인/시설/단체": 1, 소상공인: 1, "법인/시설/단체": 1, 개인정보: 1,
    });
    expect(rep.tokenCounts).toEqual({ 개인: 2, 가구: 1, "법인/시설/단체": 2, 소상공인: 1, 개인정보: 1 });
    expect(rep.agencyTypesTarget).toEqual({ 시군구: 2, 중앙행정기관: 1 });
    expect(rep.agencyTypesAll).toEqual({ 시군구: 3, 중앙행정기관: 1, 광역시도: 1, 공공기관: 1 });
    expect(rep.personCorpMixed).toBe(1);
    expect(rep.targetsWithBusinessCodes).toBe(1); // T3의 JA1101
  });
  it("병합 누락", () => {
    expect(rep.merge.orphanConditions).toEqual(["ORPHAN-C"]);
    expect(rep.merge.orphanDetails).toEqual(["ORPHAN-D"]);
  });
  it("코드별 Y 건수 (대상 3건: T1 전부 Y, T2 전부 빈 값, T3 일부)", () => {
    expect(rep.yCounts["JA0101"]).toBe(2); // T1, T3
    expect(rep.yCounts["JA0102"]).toBe(1); // T1
    expect(rep.yCounts["JA0201"]).toBe(2);
    expect(rep.yCounts["JA0322"]).toBe(2);
    expect(rep.yCounts["JA0410"]).toBe(2);
    expect(rep.yCounts["JA0301"]).toBe(1);
    expect(rep.yCounts["JA1101"]).toBe(1);
  });
  it("구분별 전부 빈 값과 연령", () => {
    // T2는 4구분 모두 전부 빈 값. T3는 모두 일부 Y.
    expect(rep.allEmpty).toEqual({ gender: 1, income: 1, traits: 1, household: 1 });
    expect(rep.age).toEqual({ bothNull: 1, oneNull: 0, startGtEnd: 0, noLimit0to120: 1 });
    expect(rep.noViewsInTargets).toBe(0);
  });
  it("해석 재검증: 이상 값과 표에 없는 코드를 사례 ID와 함께 낸다", () => {
    const odd = mergeRecords(
      [listItems[0]] as ServiceListItem[],
      [{ ...conditionItems[0], JA0101: "N", JA9999: "Y" }],
      [],
    );
    const r = buildReport(odd.records, odd.stats);
    expect(r.interpretation.unexpectedValues).toEqual([{ code: "JA0101", value: '"N"', ids: ["T1"] }]);
    expect(r.interpretation.unknownCodes).toEqual({ JA9999: ["T1"] });
    expect(rep.interpretation.unexpectedValues).toEqual([]);
    expect(rep.interpretation.unknownCodes).toEqual({});
    expect(rep.interpretation.genderBothY).toBe(1);
    expect(rep.interpretation.allIncomeY).toBe(1);
    expect(rep.interpretation.allTraitsY).toBe(1);
    expect(rep.interpretation.allHouseholdY).toBe(1);
  });
});
