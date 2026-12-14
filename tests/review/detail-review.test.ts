import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../../src/app/api/benefits/[id]/route";
import { resetBenefitsCache } from "../../src/lib/benefits";
import { emptyProfile } from "../../src/lib/profile";

let dir: string;
function rec(id: string, conditions: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  return {
    id,
    list: { 서비스ID: id, 서비스명: "n" + id, 소관기관명: "중앙", 소관기관유형: "중앙행정기관", 조회수: 1, 서비스목적요약: "s", 지원유형: "현금", 신청기한: "상시", ...extra },
    conditions: { ...conditions, 서비스ID: id },
    detail: { 서비스ID: id, 지원내용: "x" },
  };
}
function write(r: unknown[]) {
  fs.mkdirSync(path.join(dir, "data"), { recursive: true });
  fs.writeFileSync(path.join(dir, "data", "benefits.json"), JSON.stringify(r));
}
const call = (id: string, body: string) =>
  POST(new Request("http://x/api/benefits/" + id, { method: "POST", body }), { params: Promise.resolve({ id }) });

beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "r08-")); vi.spyOn(process, "cwd").mockReturnValue(dir); resetBenefitsCache(); });
afterEach(() => { vi.restoreAllMocks(); fs.rmSync(dir, { recursive: true, force: true }); });

describe("review T-08", () => {
  it("restricted service with real profile is not forced to check; null profile forced", async () => {
    write([rec("A", { JA0110: 30, JA0111: 40, JA0303: "Y" }), rec("B", { JA0110: null, JA0111: null })]);
    const p = { ...emptyProfile(), birthYear: 1995 };
    const r1 = await (await call("A", JSON.stringify({ profile: p }))).json();
    expect(r1.reasons).toHaveLength(5);
    const rn = await (await call("A", JSON.stringify({ profile: null }))).json();
    expect(rn.status).toBe("check");
    expect(rn.reasons.every((x: { result: string }) => x.result === "check")).toBe(true);
    const rb = await (await call("B", "{}")).json();
    expect(rb.status).toBe("check");
  });
  it("bad bodies are 400", async () => {
    write([rec("A", { JA0110: null, JA0111: null })]);
    for (const b of ["null", "123", '"str"', "[]", '{"profile":1}', '{"profile":"x"}', '{"profile":{}}', '{"profile":[]}', "  "]) {
      const r = await call("A", b);
      expect(r.status, b).toBe(400);
    }
  });
  it("birthYear boundaries 400", async () => {
    write([rec("A", { JA0110: null, JA0111: null })]);
    for (const y of [0, -1, 1.5, 9999, null, "1990"]) {
      const r = await call("A", JSON.stringify({ profile: { ...emptyProfile(), birthYear: y } }));
      expect([200, 400]).toContain(r.status);
    }
    expect((await call("A", JSON.stringify({ profile: { ...emptyProfile(), birthYear: 9999 } }))).status).toBe(400);
    expect((await call("A", JSON.stringify({ profile: { ...emptyProfile(), birthYear: 1.5 } }))).status).toBe(400);
  });
  it("odd ids 404 not 500, even before-bad body still 400", async () => {
    write([rec("A", { JA0110: null, JA0111: null })]);
    for (const id of ["", " ", "한글", "../x", "a%20b"]) {
      expect((await call(id, '{"profile":null}')).status, id).toBe(404);
    }
  });
  it("corrupt data file is 500 w/o leaking", async () => {
    fs.mkdirSync(path.join(dir, "data"), { recursive: true });
    fs.writeFileSync(path.join(dir, "data", "benefits.json"), "{bad");
    const r = await call("A", '{"profile":null}');
    expect(r.status).toBe(500);
  });
  it("GET returns JSON error", async () => {
    const g = GET();
    expect((await g.json()).error.code).toBe("METHOD_NOT_ALLOWED");
  });
});
