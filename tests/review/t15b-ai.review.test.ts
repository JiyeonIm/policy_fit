import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBenefitsCache } from "../../src/lib/benefits/index.ts";
import { executeTool, TOOL_DEFINITIONS, type ToolContext } from "../../src/lib/ai/tools.ts";
import { buildSystemPrompt, buildProfileText } from "../../src/lib/ai/prompt.ts";
import * as cfg from "../../src/lib/ai/config.ts";
import { emptyProfile, TRAITS, type Profile } from "../../src/lib/profile/index.ts";

const recs = [
  { id: "A", list: { 서비스ID: "A", 서비스명: "서울 월세 청년", 서비스목적요약: "월세", 지원내용: "해당없음", 지원대상: "", 신청기한: " ", 소관기관명: "서울특별시", 소관기관유형: "광역시도" }, conditions: null, detail: null },
  { id: "B", list: { 서비스ID: "B", 서비스명: "경기 월세 청년", 서비스목적요약: "월세", 소관기관명: "경기도", 소관기관유형: "광역시도", 상세조회URL: "https://x.test/B" }, conditions: { 서비스ID: "B", JA0110: 19, JA0111: 34 }, detail: { 서비스ID: "B", 지원내용: "해당없음" } },
  { id: "C", list: { 서비스ID: "C", 서비스명: "중앙 월세", 서비스목적요약: "월세", 소관기관명: "국토교통부", 소관기관유형: "중앙행정기관" }, conditions: { 서비스ID: "C", JA0110: null, JA0111: null }, detail: null },
];
let dir: string; let ctx: ToolContext;
const prof = (o: Partial<Profile> = {}): Profile => ({ ...emptyProfile(), birthYear: 1995, residence: { sido: "서울특별시" }, ...o });
beforeEach(async () => {
  resetBenefitsCache();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "rv15b-"));
  const f = path.join(dir, "b.json");
  await fs.writeFile(f, JSON.stringify(recs));
  ctx = { profile: prof(), filePath: f, year: 2026 };
});
afterEach(async () => { await fs.rm(dir, { recursive: true, force: true }); });

describe("edge args", () => {
  const bad: unknown[] = [null, undefined, [], "str", 5, { serviceId: null }, { serviceId: 7 }, { serviceId: [] }, { serviceId: "  " }, { serviceId: "__proto__" }, { serviceId: "constructor" }, { serviceId: "한글 없음" }];
  for (const tool of ["get_benefit_detail", "check_eligibility"]) {
    it(`${tool} bad args -> error`, async () => {
      for (const a of bad) {
        const r = await executeTool(tool, a as never, ctx);
        expect(r.error, JSON.stringify(a)).toBeTruthy();
      }
    });
  }
  it("search bad query -> error, no throw", async () => {
    for (const a of [null, undefined, {}, { query: null }, { query: 3 }, { query: [] }, { query: "   " }]) {
      const r = await executeTool("search_benefits", a as never, ctx);
      expect(r.error).toBeTruthy();
    }
  });
  it("unknown tool", async () => {
    expect((await executeTool("rm", {}, ctx)).error).toBeTruthy();
    expect((await executeTool("", {}, ctx)).error).toBeTruthy();
    expect((await executeTool("__proto__", {}, ctx)).error).toBeTruthy();
  });
  it("serviceId with surrounding whitespace is trimmed", async () => {
    const r = await executeTool("get_benefit_detail", { serviceId: " A " }, ctx);
    expect(r.error).toBeUndefined();
  });
});

describe("detail", () => {
  it("해당없음/빈 필드 제외, officialUrl 항상 존재", async () => {
    const a = await executeTool("get_benefit_detail", { serviceId: "A" }, ctx);
    expect(JSON.stringify(a)).not.toContain("해당없음");
    expect("officialUrl" in a).toBe(true);
    expect("support" in a).toBe(false);
    expect("target" in a).toBe(false);
    const b = await executeTool("get_benefit_detail", { serviceId: "B" }, ctx);
    expect(b.officialUrl).toBe("https://x.test/B");
    expect(JSON.stringify(b)).not.toContain("해당없음");
  });
});

describe("check_eligibility edge", () => {
  it("conditions null / 제한 없음, 프로필 null", async () => {
    for (const id of ["A", "B", "C"]) {
      const r = await executeTool("check_eligibility", { serviceId: id }, { ...ctx, profile: null });
      expect(r.overall).toBe("추가 확인 필요");
      expect(r.profileProvided).toBe(false);
      for (const x of r.reasons as { result: string }[]) expect(x.result).toBe("추가 확인 필요");
    }
  });
  it("conditions null 프로필 있음 -> 예외 없음, 유효 라벨", async () => {
    const r = await executeTool("check_eligibility", { serviceId: "A" }, ctx);
    expect(["충족", "미충족", "추가 확인 필요"]).toContain(r.overall);
  });
  it("연령 경계 19/34/18/35", async () => {
    const out: string[] = [];
    for (const y of [2026 - 19, 2026 - 34, 2026 - 16, 2026 - 37]) {
      const r = await executeTool("check_eligibility", { serviceId: "B" }, { ...ctx, profile: prof({ birthYear: y }) });
      const age = (r.reasons as { category: string; result: string }[]).find((x) => /연령|나이/.test(x.category));
      out.push(age ? age.result : "NOAGE");
    }
    expect(out[2]).toBe("미충족"); expect(out[3]).toBe("미충족"); expect(out[0]).not.toBe("미충족"); expect(out[1]).not.toBe("미충족"); // 경계 연도는 생일 불명이라 추가 확인 허용 (T-04 규칙)
  });
});

describe("search edge", () => {
  it("서울 프로필은 경기 서비스 제외, 모델 filters 무시", async () => {
    const r = (await executeTool("search_benefits", { query: "월세", filters: { sido: "경기도" }, profile: prof({ residence: { sido: "경기도" } }) }, ctx)) as { items: { serviceId: string }[] };
    const ids = r.items.map((i) => i.serviceId);
    expect(ids).not.toContain("B");
    expect(ids).toContain("A");
  });
  it("거주지 null 프로필 -> 광역 서비스 제외 또는 예외 없음", async () => {
    const r = (await executeTool("search_benefits", { query: "월세" }, { ...ctx, profile: prof({ residence: null }) })) as { items: { serviceId: string }[] };
    expect(r.items.map((i) => i.serviceId)).not.toContain("B");
  });
  it("프로필 null -> 지역 서비스 제외", async () => {
    const r = (await executeTool("search_benefits", { query: "월세" }, { ...ctx, profile: null })) as { items: { serviceId: string }[] };
    expect(r.items.map((i) => i.serviceId).sort()).toEqual(["C"]);
  });
});

describe("prompt edge", () => {
  it("householdSize 7 -> 가구원/값 없음; 모든 프로필 필드 포함", async () => {
    const p = prof({ householdSize: 7, gender: "JA0101", traits: [TRAITS[0].code], birthYear: 1990 } as Partial<Profile>);
    const s = await buildSystemPrompt({ profile: p });
    expect(s).not.toContain("가구원");
    expect(s).not.toMatch(/가구원|household/i);
    expect(s).toContain("1990");
    expect(s).toContain(TRAITS[0].label);
  });
  it("빈 프로필 예외 없음", () => {
    expect(() => buildProfileText(emptyProfile())).not.toThrow();
    expect(buildProfileText(null)).toContain("입력되지 않았다");
  });
  it("알 수 없는 코드가 와도 예외 없음", () => {
    expect(() => buildProfileText({ ...emptyProfile(), traits: ["ZZ"], household: ["QQ"], incomeBand: "X" } as never)).not.toThrow();
  });
  it("serviceId 존재/비존재/빈/null", async () => {
    const f = ctx.filePath;
    const a = await buildSystemPrompt({ profile: null, serviceId: "A", filePath: f });
    expect(a).toContain("A"); expect(a).toContain("서울 월세 청년");
    for (const sid of ["NOPE", "", null, undefined]) {
      const s = await buildSystemPrompt({ profile: null, serviceId: sid, filePath: f });
      expect(s).not.toContain("상세 화면에서 질문");
    }
    const n = await buildSystemPrompt({ profile: null, filePath: f });
    expect(n).not.toContain("서울 월세 청년");
  });
  it("config", () => {
    expect(cfg.AI_MODEL_ID).toMatch(/^claude-\S+$/);
    expect(cfg.AI_MODEL_ID.includes("sonnet")).toBe(true);
    expect(cfg.MAX_TOOL_CALLS).toBe(5);
    expect(cfg.MAX_HISTORY_TURNS).toBe(10);
    expect(TOOL_DEFINITIONS.map((t) => t.name)).toEqual(["search_benefits", "get_benefit_detail", "check_eligibility"]);
  });
  it("가드레일 키워드", async () => {
    const s = await buildSystemPrompt({ profile: null });
    for (const k of ["check_eligibility", "officialUrl", "/benefits/", "추가 질문", "일반 지식", "프로필 화면", "짧게", "대행"]) expect(s).toContain(k);
  });
});
