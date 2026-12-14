import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BenefitsDataInvalidError,
  BenefitsDataMissingError,
  getBenefitById,
  listBenefits,
  resetBenefitsCache,
} from "../../src/lib/benefits/index";

const rec = (id: string) => ({
  id,
  list: { 서비스ID: id, 서비스명: `서비스 ${id}` },
  conditions: { 서비스ID: id, JA0110: null, JA0111: null },
  detail: { 서비스ID: id, 지원내용: "내용" },
});

let dir: string;
let file: string;

beforeEach(async () => {
  resetBenefitsCache();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "benefits-"));
  file = path.join(dir, "benefits.json");
});
afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe("lib/benefits", () => {
  it("U-1 목록에는 detail이 없고 id, list, conditions가 있다", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A"), rec("B")]));
    const items = await listBenefits(file);
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect("detail" in item).toBe(false);
      expect(item.id).toBeTruthy();
      expect(item.list).toBeTruthy();
      expect("conditions" in item).toBe(true);
    }
  });

  it("빈 배열도 읽는다", async () => {
    await fs.writeFile(file, "[]");
    expect(await listBenefits(file)).toEqual([]);
  });

  it("U-2 ID 조회는 detail 포함 전체 레코드, 없으면 null", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A")]));
    const r = await getBenefitById("A", file);
    expect(r?.detail?.["지원내용"]).toBe("내용");
    expect(await getBenefitById("ZZZ", file)).toBeNull();
    expect(await getBenefitById("", file)).toBeNull();
  });

  it("U-3 두 번 호출해도 파일은 한 번만 읽는다", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A")]));
    const spy = vi.spyOn(fs, "readFile");
    await listBenefits(file);
    await listBenefits(file);
    await getBenefitById("A", file);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("U-4 수정 시각이 바뀌면 새 내용을 읽는다", async () => {
    await fs.writeFile(file, JSON.stringify([rec("A")]));
    expect(await listBenefits(file)).toHaveLength(1);
    await fs.writeFile(file, JSON.stringify([rec("A"), rec("B")]));
    const future = new Date(Date.now() + 10_000);
    await fs.utimes(file, future, future);
    expect(await listBenefits(file)).toHaveLength(2);
    expect(await getBenefitById("B", file)).not.toBeNull();
  });

  it("U-5 파일이 없으면 Missing 오류, 메시지에 npm run collect", async () => {
    const err = await listBenefits(path.join(dir, "none.json")).catch((e) => e);
    expect(err).toBeInstanceOf(BenefitsDataMissingError);
    expect(err.code).toBe("BENEFITS_DATA_MISSING");
    expect(err.message).toContain("npm run collect");
    await expect(getBenefitById("A", path.join(dir, "none.json"))).rejects.toBeInstanceOf(BenefitsDataMissingError);
  });

  it("U-6 스키마 불일치와 깨진 JSON은 Invalid 오류(Missing과 구분)", async () => {
    await fs.writeFile(file, JSON.stringify([{ id: "A" }]));
    const err = await listBenefits(file).catch((e) => e);
    expect(err).toBeInstanceOf(BenefitsDataInvalidError);
    expect(err).not.toBeInstanceOf(BenefitsDataMissingError);

    resetBenefitsCache();
    await fs.writeFile(file, "{not json");
    await expect(listBenefits(file)).rejects.toBeInstanceOf(BenefitsDataInvalidError);
  });
});
