import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listBenefits } from "../../src/lib/benefits/index";

const meta = path.join(process.cwd(), "data", "meta.json");
const has = fs.existsSync(meta) && fs.existsSync(path.join(process.cwd(), "data", "benefits.json"));

describe.skipIf(!has)("실제 data/", () => {
  it("목록 건수가 meta.filtered와 같다", async () => {
    const m = JSON.parse(fs.readFileSync(meta, "utf-8"));
    expect((await listBenefits()).length).toBe(m.filtered);
  });
});
