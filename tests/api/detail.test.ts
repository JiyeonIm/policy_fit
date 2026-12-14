import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../../src/app/api/benefits/[id]/route";
import { resetBenefitsCache } from "../../src/lib/benefits";
import { emptyProfile } from "../../src/lib/profile";

// 임시 디렉터리에 만든 가짜 데이터만 사용한다 (실제 data/ 미사용).
let dir: string;

function rec(id: string, extra: Record<string, unknown> = {}, detail: unknown = undefined) {
  return {
    id,
    list: {
      서비스ID: id,
      서비스명: `서비스 ${id}`,
      소관기관명: "서울특별시 강남구",
      소관기관유형: "시군구",
      조회수: 1,
      서비스목적요약: "요약",
      지원유형: "현금",
      신청기한: "상시",
      ...extra,
    },
    conditions: { 서비스ID: id, JA0110: null, JA0111: null },
    detail: detail === undefined ? { 서비스ID: id, 지원내용: "상세 내용" } : detail,
  };
}

function writeData(records: unknown[]) {
  fs.mkdirSync(path.join(dir, "data"), { recursive: true });
  fs.writeFileSync(path.join(dir, "data", "benefits.json"), JSON.stringify(records));
}

function post(id: string, body: unknown, raw = false) {
  return POST(
    new Request(`http://localhost/api/benefits/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: raw ? (body as string) : JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "t08-"));
  vi.spyOn(process, "cwd").mockReturnValue(dir);
  resetBenefitsCache();
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("POST /api/benefits/[id]", () => {
  it("U-1, U-2 목록 필드, detail, status, reasons 5개 구분", async () => {
    writeData([rec("S1")]);
    const res = await post("S1", { profile: emptyProfile() });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Object.keys(json).sort()).toEqual(
      ["agency", "deadlineText", "detail", "id", "list", "name", "reasons", "status", "summary", "supportType"],
    );
    expect(json.id).toBe("S1");
    expect(json.detail).toEqual({ 서비스ID: "S1", 지원내용: "상세 내용" });
    expect(["met", "unmet", "check"]).toContain(json.status);
    expect(json.reasons.map((r: { category: string }) => r.category)).toEqual(
      ["연령", "성별", "소득", "대상 특성", "가구 상황"],
    );
    for (const r of json.reasons) {
      expect(Object.keys(r).sort()).toEqual(["category", "result", "serviceCondition", "userValue"]);
    }
  });

  it("U-3 profile null 또는 생략이면 status와 모든 result가 check", async () => {
    writeData([rec("S1")]);
    for (const body of [{ profile: null }, {}]) {
      const json = await (await post("S1", body)).json();
      expect(json.status).toBe("check");
      expect(json.reasons).toHaveLength(5);
      expect(json.reasons.every((r: { result: string }) => r.result === "check")).toBe(true);
    }
  });

  it("U-4 없는 ID는 404이고 프로필 값을 되풀이하지 않는다", async () => {
    writeData([rec("S1")]);
    const res = await post("__none__", { profile: { ...emptyProfile(), birthYear: 1995 } });
    expect(res.status).toBe(404);
    const text = await res.text();
    expect(JSON.parse(text).error.code).toBe("NOT_FOUND");
    expect(text).not.toContain("1995");
  });

  it("U-5 detail이 null이면 200과 detail null", async () => {
    writeData([rec("S1", {}, null)]);
    const res = await post("S1", { profile: null });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.detail).toBeNull();
    expect(json.name).toBe("서비스 S1");
    expect(json.status).toBe("check");
  });

  it("U-6 잘못된 프로필과 JSON이 아닌 본문은 400, GET은 405", async () => {
    writeData([rec("S1")]);
    const res = await post("S1", { profile: { ...emptyProfile(), birthYear: "SECRET1995" } });
    expect(res.status).toBe(400);
    const text = await res.text();
    expect(text).not.toContain("SECRET");
    expect(JSON.parse(text).error.code).toBe("INVALID_REQUEST");
    expect((await post("S1", { profile: null, extra: 1 })).status).toBe(400);
    expect((await post("S1", [1])).status).toBe(400);
    const bad = await post("S1", "not json {", true);
    expect(bad.status).toBe(400);
    expect((await bad.json()).error.code).toBe("INVALID_JSON");
    expect((await post("S1", "", true)).status).toBe(400);
    const g = GET();
    expect(g.status).toBe(405);
    expect(g.headers.get("Allow")).toBe("POST");
  });

  it("U-7 지역 필터는 적용되지 않는다", async () => {
    writeData([rec("S1")]);
    const profile = { ...emptyProfile(), residence: { sido: "부산광역시", sigungu: "해운대구" } };
    const res = await post("S1", { profile });
    expect(res.status).toBe(200);
    expect((await res.json()).id).toBe("S1");
  });

  it("데이터 파일 없음은 503", async () => {
    const res = await post("S1", { profile: null });
    expect(res.status).toBe(503);
    expect((await res.json()).error.message).toContain("npm run collect");
  });

  it("로그에 요청 본문을 출력하지 않는다", async () => {
    writeData([rec("S1")]);
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    await post("S1", { profile: { ...emptyProfile(), birthYear: 1995 } });
    await post("S1", { profile: { ...emptyProfile(), birthYear: "x" } });
    await post("none", { profile: null });
    for (const s of spies) expect(s).not.toHaveBeenCalled();
  });
});
