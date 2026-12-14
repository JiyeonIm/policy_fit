import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBenefitsCache } from "../../src/lib/benefits/index.ts";
import { evaluateEligibility } from "../../src/lib/eligibility/index.ts";
import { dedupeQuery, executeTool, TOOL_DEFINITIONS, type ToolContext } from "../../src/lib/ai/tools.ts";
import { HOUSEHOLD_SITUATIONS, INCOME_BANDS, TRAITS, emptyProfile, type Profile } from "../../src/lib/profile/index.ts";

const allY = (items: readonly { code: string }[]) => Object.fromEntries(items.map((i) => [i.code, "Y"]));
// 연령 19~34, 남성만, 나머지는 제한 없음. 그래서 1995년생 남성은 충족이 된다.
const S1_CONDITIONS = {
  서비스ID: "S1",
  JA0110: 19,
  JA0111: 34,
  JA0101: "Y",
  ...allY(INCOME_BANDS),
  ...allY(TRAITS),
  ...allY(HOUSEHOLD_SITUATIONS),
};

// 소형 fixture. 네트워크, API 키, .env.local을 쓰지 않는다.
const records = [
  {
    id: "S1",
    list: {
      서비스ID: "S1",
      서비스명: "청년 월세 지원",
      서비스목적요약: "청년 월세를 지원",
      서비스분야: "주거",
      지원내용: "월 20만원",
      지원대상: "청년",
      신청기한: "상시",
      소관기관명: "국토교통부",
      소관기관유형: "중앙행정기관",
      상세조회URL: "https://example.test/S1",
    },
    conditions: S1_CONDITIONS,
    detail: {
      서비스ID: "S1",
      지원내용: "월 20만원을 12개월 지원",
      지원대상: "해당없음",
      선정기준: "  ",
      신청방법: "온라인 신청",
      구비서류: "신분증",
      온라인신청사이트URL: "https://apply.example.test",
    },
  },
  {
    id: "S2",
    list: {
      서비스ID: "S2",
      서비스명: "서울 월세 지원",
      서비스목적요약: "서울 월세",
      신청기한: "2099-12-31",
      소관기관명: "서울특별시",
      소관기관유형: "광역시도",
      상세조회URL: "https://example.test/S2",
    },
    conditions: { 서비스ID: "S2", JA0110: null, JA0111: null },
    detail: null,
  },
  {
    id: "S3",
    list: {
      서비스ID: "S3",
      서비스명: "경기 월세 지원",
      서비스목적요약: "경기 월세",
      소관기관명: "경기도",
      소관기관유형: "광역시도",
      상세조회URL: "https://example.test/S3",
    },
    conditions: { 서비스ID: "S3", JA0110: null, JA0111: null },
    detail: null,
  },
  {
    id: "S4",
    list: {
      서비스ID: "S4",
      서비스명: "긴 내용",
      지원내용: "가".repeat(3000),
      소관기관명: "국토교통부",
      소관기관유형: "중앙행정기관",
    },
    conditions: null,
    detail: null,
  },
];

let dir: string;
let ctx: ToolContext;
const prof = (over: Partial<Profile> = {}): Profile => ({
  ...emptyProfile(),
  birthYear: 1995,
  gender: "JA0101",
  residence: { sido: "서울특별시" },
  ...over,
});

beforeEach(async () => {
  resetBenefitsCache();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "ai-tools-"));
  const file = path.join(dir, "benefits.json");
  await fs.writeFile(file, JSON.stringify(records));
  ctx = { profile: prof(), filePath: file, year: 2026 };
});
afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

describe("check_eligibility (U-1, U-2, U-3)", () => {
  const LABEL = { met: "충족", unmet: "미충족", check: "추가 확인 필요" } as const;

  it("U-1 evaluateEligibility 결과와 라벨만 다르다", async () => {
    for (const p of [prof(), prof({ birthYear: 1950 }), prof({ gender: "JA0102" }), prof({ birthYear: null })]) {
      const c = { ...ctx, profile: p };
      const out = (await executeTool("check_eligibility", { serviceId: "S1" }, c)) as Record<string, unknown>;
      const direct = evaluateEligibility(records[0].conditions, p, 2026);
      expect(out.overall).toBe(LABEL[direct.status]);
      expect(out.reasons).toEqual(
        direct.reasons.map((r) => ({
          category: r.category,
          serviceCondition: r.serviceCondition,
          userValue: r.userValue,
          result: LABEL[r.result],
        })),
      );
    }
  });

  it("U-1 세 라벨이 모두 나온다", async () => {
    const labels = new Set<string>();
    for (const p of [prof(), prof({ birthYear: 1950 }), prof({ birthYear: null })]) {
      const out = (await executeTool("check_eligibility", { serviceId: "S1" }, { ...ctx, profile: p })) as {
        overall: string;
      };
      labels.add(out.overall);
    }
    expect(labels).toEqual(new Set(["충족", "미충족", "추가 확인 필요"]));
  });

  it("U-1 모델 인자의 profile은 무시된다", async () => {
    const fake = prof({ birthYear: 1950 });
    const a = await executeTool("check_eligibility", { serviceId: "S1", profile: fake }, ctx);
    const b = await executeTool("check_eligibility", { serviceId: "S1" }, ctx);
    expect(a).toEqual(b);
    expect((a as { overall: string }).overall).toBe("충족");
  });

  it("U-2 프로필이 null이면 모두 추가 확인 필요", async () => {
    for (const id of ["S1", "S2", "S4"]) {
      const out = (await executeTool("check_eligibility", { serviceId: id }, { ...ctx, profile: null })) as {
        overall: string;
        profileProvided: boolean;
        reasons: { result: string }[];
      };
      expect(out.overall).toBe("추가 확인 필요");
      expect(out.profileProvided).toBe(false);
      for (const r of out.reasons) expect(r.result).toBe("추가 확인 필요");
    }
  });

  it("U-3 없는 서비스ID, 빈 값, 숫자는 error", async () => {
    for (const args of [{ serviceId: "NOPE" }, { serviceId: "" }, {}, { serviceId: 5 }, null]) {
      const out = await executeTool("check_eligibility", args, ctx);
      expect(out).toEqual({ error: expect.any(String) });
    }
  });
});

describe("get_benefit_detail (U-3, U-4)", () => {
  it("U-3 없는 서비스ID는 error", async () => {
    expect(await executeTool("get_benefit_detail", { serviceId: "NOPE" }, ctx)).toEqual({
      error: expect.any(String),
    });
  });

  it("U-4 detail이 있으면 상세 우선, 해당없음과 빈 값은 없음, 공식 URL 포함", async () => {
    const out = await executeTool("get_benefit_detail", { serviceId: "S1" }, ctx);
    expect(out.support).toBe("월 20만원을 12개월 지원");
    // 상세의 지원대상이 해당없음이면 목록 값으로 대체
    expect(out.target).toBe("청년");
    expect("criteria" in out).toBe(false);
    expect(out.method).toBe("온라인 신청");
    expect(out.documents).toEqual([{ label: "구비서류", text: "신분증" }]);
    expect(out.officialUrl).toBe("https://example.test/S1");
    expect(out.applyUrl).toBe("https://apply.example.test");
  });

  it("U-4 detail이 null이어도 목록 필드로 결과를 만든다", async () => {
    const out = await executeTool("get_benefit_detail", { serviceId: "S2" }, ctx);
    expect(out.name).toBe("서울 월세 지원");
    expect(out.deadline).toBe("2099-12-31");
    expect(out.officialUrl).toBe("https://example.test/S2");
    expect("support" in out).toBe(false);
    expect("method" in out).toBe(false);
  });

  it("필드 길이 상한을 적용한다", async () => {
    const out = await executeTool("get_benefit_detail", { serviceId: "S4" }, ctx);
    expect((out.support as string).length).toBeLessThan(1600);
    expect(out.support as string).toContain("이하 생략");
    expect(out.officialUrl).toBeNull();
  });
});

describe("search_benefits (U-5)", () => {
  it("U-5 다른 시도 서비스는 돌려주지 않는다", async () => {
    const out = (await executeTool("search_benefits", { query: "월세" }, ctx)) as {
      items: { serviceId: string; officialUrl: string }[];
    };
    const ids = out.items.map((i) => i.serviceId);
    expect(ids).toContain("S1");
    expect(ids).toContain("S2");
    expect(ids).not.toContain("S3");
    expect(out.items[0].officialUrl).toMatch(/^https:/);
  });

  it("U-5 filters 같은 추가 인자는 무시된다", async () => {
    const a = await executeTool("search_benefits", { query: "월세", filters: { sido: "경기도" }, profile: prof({ residence: { sido: "경기도" } }) }, ctx);
    const b = await executeTool("search_benefits", { query: "월세" }, ctx);
    expect(a).toEqual(b);
  });

  it("프로필이 null이면 지역 한정 서비스는 빠진다", async () => {
    const out = (await executeTool("search_benefits", { query: "월세" }, { ...ctx, profile: null })) as {
      items: { serviceId: string }[];
    };
    expect(out.items.map((i) => i.serviceId)).toEqual(["S1"]);
  });

  it("빈 query와 문자열이 아닌 query는 error", async () => {
    for (const args of [{ query: "" }, { query: "   " }, {}, { query: 3 }]) {
      expect(await executeTool("search_benefits", args, ctx)).toEqual({ error: expect.any(String) });
    }
  });

  it("중복 키워드를 제거한다", async () => {
    expect(dedupeQuery("월세  월세 청년 월세")).toBe("월세 청년");
    expect(dedupeQuery("")).toBe("");
    const once = await executeTool("search_benefits", { query: "월세" }, ctx);
    const twice = await executeTool("search_benefits", { query: "월세 월세" }, ctx);
    expect(twice).toEqual(once);
  });
});

describe("도구 정의와 알 수 없는 도구", () => {
  it("도구 3개, 입력은 query 또는 serviceId만", () => {
    expect(TOOL_DEFINITIONS.map((t) => t.name)).toEqual(["search_benefits", "get_benefit_detail", "check_eligibility"]);
    for (const t of TOOL_DEFINITIONS) {
      const keys = Object.keys(t.input_schema.properties);
      expect(keys).toEqual([t.name === "search_benefits" ? "query" : "serviceId"]);
    }
  });

  it("알 수 없는 도구는 error", async () => {
    expect(await executeTool("nope", {}, ctx)).toEqual({ error: expect.any(String) });
  });
});
