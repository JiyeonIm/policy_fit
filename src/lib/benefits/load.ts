import fs from "node:fs/promises";
import path from "node:path";
import { benefitsFileSchema, type BenefitRecord } from "./schema";

// data/benefits.json 접근은 이 모듈 안에서만 한다 (SPEC 2.2, D-36).
// 쓰기는 collect-core.ts가 임시 파일 작성 후 rename으로 교체하므로, 캐시 키는 mtime 외에 size, ino, ctime도 함께 비교한다.

export type BenefitListItem = Omit<BenefitRecord, "detail">;

// 데이터 파일이 없을 때
export class BenefitsDataMissingError extends Error {
  readonly code = "BENEFITS_DATA_MISSING";
  constructor(filePath: string) {
    super(`데이터 파일이 없습니다. \`npm run collect\`를 실행하세요. (${filePath})`);
    this.name = "BenefitsDataMissingError";
  }
}

// 파일은 있으나 JSON 형식 또는 zod 스키마가 맞지 않을 때
export class BenefitsDataInvalidError extends Error {
  readonly code = "BENEFITS_DATA_INVALID";
  constructor(filePath: string, detail: string) {
    super(`데이터 파일 형식이 올바르지 않습니다. \`npm run collect\`로 다시 수집하세요. (${filePath}: ${detail})`);
    this.name = "BenefitsDataInvalidError";
  }
}

type Cache = {
  filePath: string;
  sig: string;
  records: BenefitRecord[];
  items: BenefitListItem[];
  byId: Map<string, BenefitRecord>;
};

let cache: Cache | null = null;

export function defaultBenefitsPath(): string {
  return path.join(process.cwd(), "data", "benefits.json");
}

async function load(filePath: string): Promise<Cache> {
  let sig: string;
  try {
    const st = await fs.stat(filePath);
    sig = `${st.mtimeMs}:${st.ctimeMs}:${st.size}:${st.ino}`;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new BenefitsDataMissingError(filePath);
    throw e;
  }
  if (cache && cache.filePath === filePath && cache.sig === sig) return cache;

  let text: string;
  try {
    text = await fs.readFile(filePath, "utf-8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new BenefitsDataMissingError(filePath);
    throw e;
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new BenefitsDataInvalidError(filePath, (e as Error).message);
  }
  const parsed = benefitsFileSchema.safeParse(json);
  if (!parsed.success) throw new BenefitsDataInvalidError(filePath, parsed.error.issues[0]?.message ?? "스키마 불일치");

  const records = parsed.data;
  const items = records.map(({ id, list, conditions }) => ({ id, list, conditions }));
  const byId = new Map(records.map((r) => [r.id, r]));
  cache = { filePath, sig, records, items, byId };
  return cache;
}

// 목록 항목(detail 제외). filePath는 테스트용 재정의.
export async function listBenefits(filePath: string = defaultBenefitsPath()): Promise<BenefitListItem[]> {
  return (await load(filePath)).items;
}

// ID별 전체 레코드. 없으면 null.
export async function getBenefitById(
  id: string,
  filePath: string = defaultBenefitsPath(),
): Promise<BenefitRecord | null> {
  return (await load(filePath)).byId.get(id) ?? null;
}

// 테스트용 캐시 초기화
export function resetBenefitsCache(): void {
  cache = null;
}
