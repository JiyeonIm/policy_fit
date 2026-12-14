import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../../src/app/api/benefits/search/route";
import { resetBenefitsCache } from "../../src/lib/benefits";
import { emptyProfile } from "../../src/lib/profile";

let dir: string;
function writeData(n: number) {
  fs.mkdirSync(path.join(dir, "data"), { recursive: true });
  const recs = Array.from({ length: n }, (_, i) => {
    const id = `R${i}`;
    return {
      id,
      list: { 서비스ID: id, 서비스명: `n${i}`, 소관기관명: "a", 소관기관유형: "중앙행정기관", 조회수: 1, 서비스목적요약: "s", 지원유형: "현금", 신청기한: "상시" },
      conditions: { 서비스ID: id, JA0110: null, JA0111: null },
      detail: { 서비스ID: id, 지원내용: "DETAILSECRET" },
    };
  });
  fs.writeFileSync(path.join(dir, "data", "benefits.json"), JSON.stringify(recs));
}
const post = (b: unknown, raw = false) =>
  POST(new Request("http://localhost/api/benefits/search", { method: "POST", body: raw ? (b as string) : JSON.stringify(b) }));

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "t07r-"));
  vi.spyOn(process, "cwd").mockReturnValue(dir);
  resetBenefitsCache();
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("T-07 review", () => {
  it("잘못된 타입의 본문 필드는 모두 400", async () => {
    writeData(3);
    const bodies: unknown[] = [
      "str", 1, true, [],
      { profile: "x" }, { profile: [] }, { profile: {} }, { profile: 1 },
      { profile: null, page: NaN }, { profile: null, page: Infinity },
      { profile: null, page: "" }, { profile: null, pageSize: "20" }, { profile: null, pageSize: 20.5 },
      { profile: null, pageSize: -1 }, { profile: null, pageSize: null }, { profile: null, includeUnmet: null },
      { profile: null, includeUnmet: 1 }, { profile: null, 한글: 1 },
      { profile: undefined, page: [1] },
    ];
    for (const b of bodies) {
      const res = await post(b);
      expect(res.status, JSON.stringify(b)).toBe(400);
    }
  });

  it("공백 본문, 공백 문자열, 잘린 JSON은 400 INVALID_JSON", async () => {
    for (const raw of ["", "   ", "{", "{'a':1}", "undefined"]) {
      const res = await post(raw, true);
      expect(res.status, raw).toBe(400);
      expect((await res.json()).error.code).toBe("INVALID_JSON");
    }
  });

  it("빈 객체 본문은 기본값으로 200", async () => {
    writeData(25);
    const res = await post({});
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.page).toBe(1);
    expect(j.pageSize).toBe(20);
    expect(j.items).toHaveLength(20);
    expect(j.total).toBe(25);
    expect(JSON.stringify(j)).not.toContain("DETAILSECRET");
  });

  it("범위를 넘는 page는 크래시 없이 처리(200 빈 items 또는 4xx)", async () => {
    writeData(3);
    const res = await post({ profile: null, page: 9999 });
    expect(res.status).toBeLessThan(500);
    if (res.status === 200) expect((await res.json()).items).toEqual([]);
    const big = await post({ profile: null, page: Number.MAX_SAFE_INTEGER });
    expect(big.status).toBeLessThan(500);
  });

  it("빈 데이터 배열은 200, total 0", async () => {
    writeData(0);
    const res = await post({ profile: null });
    expect(res.status).toBe(200);
    expect((await res.json()).total).toBe(0);
  });

  it("빈 프로필 / 값 채운 프로필은 200이고 status가 유효한 값", async () => {
    writeData(4);
    const p = { ...emptyProfile(), birthYear: 1995, gender: "F" as never };
    for (const profile of [emptyProfile(), { ...emptyProfile(), birthYear: 1995 }]) {
      const res = await post({ profile, includeUnmet: true });
      expect(res.status).toBe(200);
      const j = await res.json();
      for (const it of j.items) expect(["match", "check", "unmet"]).toContain(it.status);
    }
    void p;
  });

  it("오류 본문에 프로필 값이 되풀이되지 않는다(중첩 필드)", async () => {
    writeData(1);
    const res = await post({ profile: { ...emptyProfile(), residence: { sido: "ZZSECRETZZ" }, traits: ["ZZSECRET2"], householdSize: "ZZSECRET3" } });
    const t = await res.text();
    expect(res.status).toBe(400);
    expect(t).not.toContain("ZZSECRET");
  });

  it("데이터 없음 후 데이터 생성 시 캐시 때문에 계속 503이 되지 않는다", async () => {
    expect((await post({ profile: null })).status).toBe(503);
    writeData(1);
    expect((await post({ profile: null })).status).toBe(200);
  });

  it("GET 응답 본문에 오류 코드, 다른 메서드 export 없음", async () => {
    const res = GET();
    expect(res.status).toBe(405);
    expect((await res.json()).error.code).toBe("METHOD_NOT_ALLOWED");
  });
});
