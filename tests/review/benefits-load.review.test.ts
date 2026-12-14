import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  BenefitsDataInvalidError, BenefitsDataMissingError, getBenefitById, listBenefits, resetBenefitsCache, defaultBenefitsPath,
} from "../../src/lib/benefits/index";

const rec = (id: string, over: object = {}) => ({
  id, list: { 서비스ID: id, 서비스명: "n" }, conditions: { 서비스ID: id, JA0110: null, JA0111: null },
  detail: { 서비스ID: id, 지원내용: "x" }, ...over,
});
let dir: string, file: string;
beforeEach(async () => { resetBenefitsCache(); dir = await fs.mkdtemp(path.join(os.tmpdir(), "rv-")); file = path.join(dir, "b.json"); });
afterEach(async () => { await fs.rm(dir, { recursive: true, force: true }); });
const bump = async (s = 10000) => { const d = new Date(Date.now() + s); await fs.utimes(file, d, d); };

describe("review T-02", () => {
  it("null conditions/detail 레코드", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A", { conditions: null, detail: null })]));
    const [i] = await listBenefits(file);
    expect(i.conditions).toBeNull(); expect("detail" in i).toBe(false);
    expect((await getBenefitById("A", file))?.detail).toBeNull();
  });
  it("한글/공백/비정상 id는 null", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A")]));
    for (const id of [" A", "a", "가", "__proto__", "constructor", undefined as unknown as string, null as unknown as string])
      expect(await getBenefitById(id, file)).toBeNull();
  });
  it("빈 파일/배열 아닌 JSON은 Invalid", async () => {
    for (const c of ["", "{}", "null", "\"x\"", "[null]", JSON.stringify([rec("A", { id: "" })])]) {
      resetBenefitsCache(); await fs.writeFile(file, c);
      await expect(listBenefits(file)).rejects.toBeInstanceOf(BenefitsDataInvalidError);
    }
  });
  it("JA0110 소수는 Invalid", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A", { conditions: { 서비스ID: "A", JA0110: 1.5, JA0111: null } })]));
    await expect(listBenefits(file)).rejects.toBeInstanceOf(BenefitsDataInvalidError);
  });
  it("캐시 후 파일 삭제 -> Missing, 복구 후 재로딩", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A")])); await listBenefits(file);
    await fs.rm(file);
    await expect(listBenefits(file)).rejects.toBeInstanceOf(BenefitsDataMissingError);
    await fs.writeFile(file, JSON.stringify([rec("B")]));
    expect((await listBenefits(file)).map((x) => x.id)).toEqual(["B"]);
  });
  it("캐시 후 파일이 깨지면 Invalid (옛 캐시 반환 안 함)", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A")])); await listBenefits(file);
    await fs.writeFile(file, "{bad"); await bump();
    await expect(listBenefits(file)).rejects.toBeInstanceOf(BenefitsDataInvalidError);
  });
  it("경로가 디렉터리면 Missing이 아니다", async () => {
    const e = await listBenefits(dir).catch((x) => x);
    expect(e).toBeInstanceOf(Error); expect(e).not.toBeInstanceOf(BenefitsDataMissingError);
  });
  it("동시 호출", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A")]));
    const r = await Promise.all([listBenefits(file), listBenefits(file), getBenefitById("A", file)]);
    expect(r[0]).toHaveLength(1); expect(r[2]?.id).toBe("A");
  });
  it("기본 경로", () => { expect(defaultBenefitsPath().replace(/\\/g, "/")).toMatch(/data\/benefits\.json$/); });
  it("실제 데이터 건수 = meta.filtered", async () => {
    const m = JSON.parse(await fs.readFile("data/meta.json", "utf-8"));
    resetBenefitsCache();
    expect((await listBenefits()).length).toBe(m.filtered);
  });
});
