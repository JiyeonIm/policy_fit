import { mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fetchAllPages, fetchJsonWithRetry, filterTargets, isTarget, mergeRecords, normalizeAge, runCollect } from "../../src/lib/benefits/collect-core.ts";

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const st = (status: number) => ({ ok: false, status, json: async () => ({}) });

describe("review: retry", () => {
  it("sleep 순서 1000,2000,4000 및 4회 실패 시 시도 4회", async () => {
    const sleeps: number[] = [];
    let n = 0;
    await expect(
      fetchJsonWithRetry("u", { key: "k", label: "x", sleep: async (m) => void sleeps.push(m), fetch: async () => { n++; return st(503); } }),
    ).rejects.toThrow();
    expect(n).toBe(4);
    expect(sleeps).toEqual([1000, 2000, 4000]);
  });
  it("404는 재시도 없음", async () => {
    let n = 0;
    await expect(fetchJsonWithRetry("u", { key: "k", label: "x", sleep: async () => {}, fetch: async () => { n++; return st(404); } })).rejects.toThrow();
    expect(n).toBe(1);
  });
});

describe("review: normalizeAge", () => {
  it.each([["0", 0], ["120", 120], ["", null], [" ", null], [null, null], [undefined, null], [0, 0]])("%j", (i, o) => {
    expect(normalizeAge(i)).toBe(o);
  });
  it.each(["abc", "-1", "1.5", "만18세", {}, [], true])("invalid %j throws", (i) => {
    expect(() => normalizeAge(i)).toThrow();
  });
});

describe("review: filter", () => {
  it.each([["개인", true], ["가구", true], ["개인||가구", true], ["개인||법인/시설/단체", true], ["소상공인", false], ["법인/시설/단체", false],
    ["소상공인||법인/시설/단체", false], ["개인정보", false], ["", false], [null, false], [undefined, false], [5, false], ["개인 ", true], ["개인가구", false]])("%j", (i, o) => {
    expect(isTarget(i)).toBe(o);
  });
});

describe("review: merge", () => {
  it("빈 입력", () => {
    const r = mergeRecords([], [], []);
    expect(r.records).toEqual([]);
    expect(filterTargets(r.records)).toEqual([]);
  });
  it("orphan 집계", () => {
    const r = mergeRecords([{ 서비스ID: "A", 서비스명: "a" }], [{ 서비스ID: "B" }], [{ 서비스ID: "C" }]);
    expect(r.stats.orphanConditions).toEqual(["B"]);
    expect(r.stats.orphanDetails).toEqual(["C"]);
    expect(r.records[0]).toMatchObject({ id: "A", conditions: null, detail: null });
  });
});

describe("review: pagination", () => {
  it("빈 data로 조기 종료 시 totalCount 불일치 오류", async () => {
    const f = async (u: string) => (u.includes("page=1&") || u.includes("page=1") ? ok({ totalCount: 3, data: [{ 서비스ID: "1" }] }) : ok({ totalCount: 3, data: [] }));
    await expect(fetchAllPages("serviceDetail", { fetch: f as never, sleep: async () => {}, key: "k" }, (await import("../../src/lib/benefits/schema.ts")).serviceDetailResponseSchema)).rejects.toThrow();
  });
  it("totalCount 0이면 빈 배열", async () => {
    const out = await fetchAllPages("serviceDetail", { fetch: (async () => ok({ totalCount: 0, data: [] })) as never, sleep: async () => {}, key: "k" }, (await import("../../src/lib/benefits/schema.ts")).serviceDetailResponseSchema);
    expect(out).toEqual([]);
  });
});

describe("review: runCollect 실패 보존", () => {
  it("잘못된 형태 응답/예외 던지는 fetch에도 기존 파일 보존, 키 비노출", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "rv-"));
    await writeFile(path.join(dir, "benefits.json"), "OLD");
    await writeFile(path.join(dir, "meta.json"), "OLDMETA");
    const errs: string[] = [];
    for (const f of [
      async () => { throw new Error("boom SECRETKEY"); },
      async () => ok(null),
      async () => ok({ totalCount: "x", data: [] }),
      async () => ({ ok: true, status: 200, json: async () => { throw new Error("bad json"); } }),
    ]) {
      const code = await runCollect({ fetch: f as never, sleep: async () => {}, key: "SECRETKEY", dataDir: dir, logError: (m) => errs.push(m) });
      expect(code).toBe(1);
    }
    expect(await readFile(path.join(dir, "benefits.json"), "utf-8")).toBe("OLD");
    expect(await readFile(path.join(dir, "meta.json"), "utf-8")).toBe("OLDMETA");
    expect((await readdir(dir)).sort()).toEqual(["benefits.json", "meta.json"]);
    expect(errs.join("\n")).not.toContain("SECRETKEY");
  });
  it("연령이 숫자 아님이면 실패하고 기존 보존", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "rv-"));
    await writeFile(path.join(dir, "benefits.json"), "OLD");
    const f = async (u: string) => {
      if (u.includes("serviceList")) return ok({ totalCount: 1, data: [{ 서비스ID: "A", 서비스명: "a", 사용자구분: "개인" }] });
      if (u.includes("supportConditions")) return ok({ totalCount: 1, data: [{ 서비스ID: "A", JA0110: "abc" }] });
      return ok({ totalCount: 1, data: [{ 서비스ID: "A" }] });
    };
    expect(await runCollect({ fetch: f as never, sleep: async () => {}, key: "k", dataDir: dir })).toBe(1);
    expect(await readFile(path.join(dir, "benefits.json"), "utf-8")).toBe("OLD");
  });
});
