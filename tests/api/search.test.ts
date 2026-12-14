import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../../src/app/api/benefits/search/route";
import { resetBenefitsCache } from "../../src/lib/benefits";
import { emptyProfile } from "../../src/lib/profile";

// 임시 디렉터리에 만든 가짜 데이터만 사용한다 (실제 data/ 미사용).
let dir: string;

function rec(id: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    list: {
      서비스ID: id,
      서비스명: `서비스 ${id}`,
      소관기관명: "국세청",
      소관기관유형: "중앙행정기관",
      조회수: 1,
      서비스목적요약: "요약",
      지원유형: "현금",
      신청기한: "상시",
      ...extra,
    },
    conditions: { 서비스ID: id, JA0110: null, JA0111: null },
    detail: { 서비스ID: id, 지원내용: "비밀 상세" },
  };
}

function writeData(n: number) {
  fs.mkdirSync(path.join(dir, "data"), { recursive: true });
  const records = Array.from({ length: n }, (_, i) => rec(`S${String(i).padStart(3, "0")}`));
  fs.writeFileSync(path.join(dir, "data", "benefits.json"), JSON.stringify(records));
}

function post(body: unknown, raw = false) {
  return POST(
    new Request("http://localhost/api/benefits/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: raw ? (body as string) : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "t07-"));
  vi.spyOn(process, "cwd").mockReturnValue(dir);
  resetBenefitsCache();
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("POST /api/benefits/search", () => {
  it("U-1 응답 형태, 항목 키, detail 없음", async () => {
    writeData(25);
    const res = await post({ profile: emptyProfile(), page: 1, pageSize: 20 });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Object.keys(json).sort()).toEqual(["items", "page", "pageSize", "total"]);
    expect(json.items).toHaveLength(20);
    expect(json.total).toBe(25);
    expect(Object.keys(json.items[0]).sort()).toEqual(
      ["agency", "deadlineText", "id", "name", "status", "summary", "supportType"],
    );
    expect(JSON.stringify(json)).not.toContain("비밀 상세");
  });

  it("U-2 profile null은 모두 check", async () => {
    writeData(5);
    const res = await post({ profile: null, page: 1 });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.items.length).toBe(5);
    expect(json.items.every((i: { status: string }) => i.status === "check")).toBe(true);
  });

  it("U-3 기본값과 경계", async () => {
    writeData(55);
    const ok = await (await post({ profile: null })).json();
    expect(ok.pageSize).toBe(20);
    expect(ok.page).toBe(1);
    expect((await post({ profile: null, pageSize: 50 })).status).toBe(200);
    expect((await post({ profile: null, pageSize: 51 })).status).toBe(400);
    expect((await post({ profile: null, pageSize: 0 })).status).toBe(400);
    for (const page of [0, -1, 1.5, "1", null]) {
      expect((await post({ profile: null, page })).status).toBe(400);
    }
    expect((await post({ profile: null, includeUnmet: "yes" })).status).toBe(400);
    expect((await post({ profile: null, includeUnmet: true })).status).toBe(200);
  });

  it("U-4 프로필 스키마 위반은 400이고 값을 되풀이하지 않는다", async () => {
    writeData(1);
    const bad1 = { ...emptyProfile(), birthYear: "SECRET1995" };
    const bad2 = { ...emptyProfile(), gender: "SECRETCODE" };
    for (const profile of [bad1, bad2]) {
      const res = await post({ profile });
      expect(res.status).toBe(400);
      const text = await res.text();
      expect(text).not.toContain("SECRET");
      expect(JSON.parse(text).error.code).toBe("INVALID_REQUEST");
    }
  });

  it("본문이 객체가 아니거나 알 수 없는 키는 400", async () => {
    expect((await post([1])).status).toBe(400);
    expect((await post({ profile: null, extra: 1 })).status).toBe(400);
    expect((await post(null)).status).toBe(400);
  });

  it("U-5 JSON이 아닌 본문은 400", async () => {
    const res = await post("not json {", true);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_JSON");
    expect((await post("", true)).status).toBe(400);
  });

  it("U-6 데이터 파일 없음은 일반 500과 구분되고 npm run collect 안내", async () => {
    const res = await post({ profile: null });
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.error.code).toBe("BENEFITS_DATA_MISSING");
    expect(json.error.message).toContain("npm run collect");
  });

  it("데이터 형식 오류도 collect 안내와 별도 코드", async () => {
    fs.mkdirSync(path.join(dir, "data"), { recursive: true });
    fs.writeFileSync(path.join(dir, "data", "benefits.json"), "{broken");
    const res = await post({ profile: null });
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error.code).toBe("BENEFITS_DATA_INVALID");
    expect(json.error.message).toContain("npm run collect");
  });

  it("로그에 요청 본문을 출력하지 않는다", async () => {
    writeData(1);
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    await post({ profile: { ...emptyProfile(), birthYear: 1995 } });
    await post({ profile: { ...emptyProfile(), birthYear: "x" } });
    for (const s of spies) expect(s).not.toHaveBeenCalled();
  });

  it("U-7 GET은 405", async () => {
    const res = GET();
    expect(res.status).toBe(405);
    expect(res.headers.get("Allow")).toBe("POST");
  });
});
