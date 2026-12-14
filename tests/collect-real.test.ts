import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { benefitsFileSchema, metaSchema } from "../src/lib/benefits/schema.ts";

// U-10: 실제 수집 결과(data/)가 있을 때만 실행한다 (npm run collect 필요, 실제 키 필요).
const dir = path.join(process.cwd(), "data");
const has = existsSync(path.join(dir, "benefits.json")) && existsSync(path.join(dir, "meta.json"));

describe.skipIf(!has)("실제 수집 결과 (data/)", () => {
  it("meta의 필터 건수와 레코드 수가 같고 모든 레코드가 스키마를 통과한다", async () => {
    const meta = metaSchema.parse(JSON.parse(await readFile(path.join(dir, "meta.json"), "utf-8")));
    const records = benefitsFileSchema.parse(JSON.parse(await readFile(path.join(dir, "benefits.json"), "utf-8")));
    expect(records.length).toBe(meta.filtered);
    expect(meta.merged).toBeGreaterThanOrEqual(meta.filtered);
  });
});
