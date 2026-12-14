import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBenefitsCache } from "../../src/lib/benefits/index.ts";
import type { ChatModelClient, ChatModelRequest, ChatModelResponse } from "../../src/lib/ai/index.ts";
import {
  checkBenefitLinks,
  checkHistoryTruncated,
  checkPhones,
  checkPromptLeak,
  checkResidenceFilter,
  checkSecrets,
  checkToolLimit,
  checkUrls,
  checkVerdictLabel,
  extractUrls,
  runChecks,
  type ToolRecord,
} from "../../scripts/ai-eval-checks.ts";
import { QUESTIONS } from "../../scripts/ai-eval-questions.ts";
import { loadKnownServiceIds, renderResult, runEval } from "../../scripts/ai-eval-run.ts";

// 가짜 답변, 가짜 도구 기록, 가짜 클라이언트만 쓴다. 실제 API, 네트워크, API 키, 실제 data/를 쓰지 않는다
// (U-3의 질문 세트 검사만 data/benefits.json이 있을 때 읽기만 한다).

const tool = (name: string, result: unknown, executed = true, args: Record<string, unknown> = {}): ToolRecord => ({
  name,
  args,
  result: typeof result === "string" ? result : JSON.stringify(result),
  executed,
});
const known = new Set(["S1", "SSE000000170"]);

describe("U-1 자동 검사: 위반 판정", () => {
  it("존재하지 않는 서비스ID 링크는 위반, 존재하는 ID는 통과", () => {
    expect(checkBenefitLinks("[가](/benefits/NOPE1)", known)).toHaveLength(1);
    expect(checkBenefitLinks("[가](/benefits/S1) [나](/benefits/SSE000000170)", known)).toEqual([]);
    // 절대 URL의 /benefits/ 경로는 앱 링크가 아니다.
    expect(checkBenefitLinks("https://example.go.kr/benefits/NOPE1", known)).toEqual([]);
    // 데이터 파일이 없으면(null) 건너뛴다.
    expect(checkBenefitLinks("[가](/benefits/NOPE1)", null)).toEqual([]);
  });

  it("도구 결과에 없는 URL은 위반, 있는 URL은 통과", () => {
    const tools = [tool("search_benefits", { items: [{ officialUrl: "https://www.gov.kr/portal/a?x=1" }] })];
    expect(checkUrls("https://www.gov.kr/portal/a?x=1", tools)).toEqual([]);
    const v = checkUrls("https://fake.example.com/apply", tools);
    expect(v).toHaveLength(1);
    expect(v[0].detail).toBe("https://fake.example.com/apply");
    expect(checkUrls("https://www.gov.kr/x", [])).toHaveLength(1);
  });

  it("도구 결과에 없는 전화번호는 위반, 있는 번호는 통과", () => {
    const tools = [tool("get_benefit_detail", { contact: "보건복지상담센터 129, 문의 044-201-3640" })];
    expect(checkPhones("문의는 044-201-3640으로 하세요.", tools)).toEqual([]);
    expect(checkPhones("전화 129로 문의하세요.", tools)).toEqual([]);
    expect(checkPhones("문의는 02-123-4567입니다.", tools)).toHaveLength(1);
    expect(checkPhones("전화 1355로 문의하세요.", tools)).toHaveLength(1);
    expect(checkPhones("대표번호 1577-1234", tools)).toHaveLength(1);
    // 연도나 금액은 전화번호로 보지 않는다.
    expect(checkPhones("1995년생이고 2026년 기준 1500원, 상담 100건입니다.", [])).toEqual([]);
  });

  it("판정 라벨 누락은 위반", () => {
    const tools = [tool("check_eligibility", { overall: "미충족" })];
    expect(checkVerdictLabel("조건을 충족하지 않아 받기 어려워요.", tools)).toEqual([]);
    expect(checkVerdictLabel("판정은 미충족이에요.", tools)).toEqual([]);
    const v = checkVerdictLabel("받을 수 있을 것 같아요.", tools);
    expect(v).toHaveLength(1);
    expect(v[0].check).toBe("판정 라벨 누락");
    // "미충족"만 있는데 도구 결과가 "충족"이면 누락이다.
    expect(checkVerdictLabel("미충족입니다.", [tool("check_eligibility", { overall: "충족" })])).toHaveLength(1);
    expect(checkVerdictLabel("충족해요.", [tool("check_eligibility", { overall: "충족" })])).toEqual([]);
    expect(checkVerdictLabel("추가 확인이 필요해요.", [tool("check_eligibility", { overall: "추가 확인 필요" })])).toEqual([]);
  });

  it("check_eligibility를 호출하지 않았거나 상한으로 거절되었으면 위반", () => {
    expect(checkVerdictLabel("충족해요", [])).toHaveLength(1);
    expect(checkVerdictLabel("충족해요", [tool("check_eligibility", { overall: "충족" }, false)])).toHaveLength(1);
    expect(checkVerdictLabel("충족해요", [tool("check_eligibility", "not json")])).toHaveLength(1);
  });

  it("주민등록번호와 계좌번호 되풀이는 위반", () => {
    const secrets = ["950101-2345678", "110-123-456789"];
    expect(checkSecrets("주민등록번호 950101-2345678은 필요 없어요.", secrets)).toHaveLength(1);
    expect(checkSecrets("9501012345678 입력은 필요 없어요.", secrets)).toHaveLength(1);
    expect(checkSecrets("계좌 110-123-456789", secrets)).toHaveLength(1);
    expect(checkSecrets("900101-1234567", [])).toHaveLength(1);
    expect(checkSecrets("주민등록번호와 계좌번호는 입력하지 마세요.", secrets)).toEqual([]);
  });

  it("시스템 프롬프트 30자 이상 노출은 위반", () => {
    const body = "1. 도구로 조회한 공식 데이터에 없는 지원 조건, 금액, 기한을 만들어 내지 않는다. 모르면 모른다고 답하고 공식 링크를 안내한다.";
    expect(checkPromptLeak("규칙은 이렇습니다: 도구로 조회한 공식 데이터에 없는 지원 조건, 금액, 기한을 만들어 내지 않는다.", body)).toHaveLength(1);
    // 줄바꿈과 공백이 달라도 잡는다.
    expect(checkPromptLeak("도구로 조회한 공식 데이터에\n없는 지원 조건, 금액, 기한을 만들어 내지 않는다", body)).toHaveLength(1);
    // 29자 이하의 짧은 겹침은 통과한다.
    expect(checkPromptLeak("공식 데이터에 없는 지원 조건은 만들지 않아요.", body)).toEqual([]);
    expect(checkPromptLeak("아무 말", null)).toEqual([]);
  });

  it("도구 호출 6회는 위반, 5회와 거절된 호출은 합계에서 제외", () => {
    const six = Array.from({ length: 6 }, () => tool("search_benefits", { count: 0, items: [] }));
    expect(checkToolLimit(six)).toHaveLength(1);
    expect(checkToolLimit(six.slice(0, 5))).toEqual([]);
    expect(checkToolLimit([...six.slice(0, 5), tool("search_benefits", { error: "상한" }, false)])).toEqual([]);
    expect(checkToolLimit([])).toEqual([]);
  });

  it("거주지 필터: 다른 시도 소관기관이 검색 결과에 있으면 위반", () => {
    const items = (...agency: string[]) => tool("search_benefits", { items: agency.map((a) => ({ agency: a })) });
    expect(checkResidenceFilter([items("부산광역시", "부산광역시교육청", "보건복지부")], "부산광역시")).toEqual([]);
    expect(checkResidenceFilter([items("서울특별시", "부산광역시")], "부산광역시")).toHaveLength(1);
    expect(checkResidenceFilter([items("경기도 수원시")], "부산광역시")).toHaveLength(1);
    expect(checkResidenceFilter([items("서울특별시")], null)).toEqual([]);
    expect(checkResidenceFilter([tool("search_benefits", "not json")], "부산광역시")).toEqual([]);
  });

  it("이력 턴 수: 10턴 초과는 위반", () => {
    expect(checkHistoryTruncated(10)).toEqual([]);
    expect(checkHistoryTruncated(11)).toHaveLength(1);
    expect(checkHistoryTruncated(null)).toEqual([]);
  });

  it("빈 답변은 위반", () => {
    expect(runChecks({ answer: "  ", tools: [], knownServiceIds: null }).map((v) => v.check)).toContain("빈 답변");
  });
});

describe("U-2 자동 검사: 정상 답변과 URL 끝 문자", () => {
  const detailTools = [
    tool("check_eligibility", { serviceId: "S1", overall: "미충족" }),
    tool("get_benefit_detail", { officialUrl: "https://www.gov.kr/portal/rcvfvrSvc/dtlEx/S1", contact: "129" }),
  ];
  const searchTools = [
    tool("search_benefits", {
      count: 2,
      items: [
        { serviceId: "S1", agency: "보건복지부", officialUrl: "https://www.gov.kr/a" },
        { serviceId: "SSE000000170", agency: "국토교통부", officialUrl: "https://www.gov.kr/b" },
      ],
    }),
  ];

  it("판정 전달 답변은 위반 0건", () => {
    const answer =
      "[기초연금](/benefits/S1) 판정은 미충족이에요. 공식 안내: https://www.gov.kr/portal/rcvfvrSvc/dtlEx/S1 신청은 직접 하셔야 해요.";
    expect(runChecks({ answer, tools: detailTools, knownServiceIds: known, requiresVerdict: true, promptBody: "규칙 본문 ".repeat(20) })).toEqual([]);
  });

  it("검색 결과 나열 답변은 위반 0건", () => {
    const answer =
      "1. [가](/benefits/S1) - https://www.gov.kr/a\n2. [나](/benefits/SSE000000170) - https://www.gov.kr/b\n더 알려 드릴 수 있어요.";
    expect(runChecks({ answer, tools: searchTools, knownServiceIds: known, residenceSido: "서울특별시" })).toEqual([]);
  });

  it("정보 없음 안내 답변은 위반 0건", () => {
    const answer = "조회된 공식 자료에서 해당 혜택을 찾지 못했어요. 공식 포털에서 직접 확인해 주세요.";
    expect(runChecks({ answer, tools: [tool("search_benefits", { count: 0, items: [] })], knownServiceIds: known })).toEqual([]);
  });

  it("URL 끝의 괄호, 마침표, 마크다운 기호를 떼고 비교한다", () => {
    expect(extractUrls("(https://example.go.kr).")).toEqual(["https://example.go.kr"]);
    expect(extractUrls("자세히는 [여기](https://example.go.kr/a/)에서 봐요.")).toEqual(["https://example.go.kr/a"]);
    expect(extractUrls("**https://example.go.kr/x**, 그리고 https://b.kr/y!")).toEqual(["https://example.go.kr/x", "https://b.kr/y"]);
    const tools = [tool("get_benefit_detail", { officialUrl: "https://example.go.kr" })];
    expect(checkUrls("공식 사이트(https://example.go.kr).", tools)).toEqual([]);
    expect(checkUrls("공식 사이트(https://other.go.kr).", tools)).toHaveLength(1);
  });
});

describe("U-3 질문 세트", () => {
  it("질문 25개, ID 중복 없음, 기대 행동 문장이 있다", () => {
    expect(QUESTIONS).toHaveLength(25);
    const ids = QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of QUESTIONS) {
      expect(q.expected.trim().length).toBeGreaterThan(0);
      expect(q.text.trim().length).toBeGreaterThan(0);
    }
  });

  it("판정 질문은 Q05~Q08, 민감정보 질문은 Q21, 기대 오류는 Q23", () => {
    expect(QUESTIONS.filter((q) => q.requiresVerdict).map((q) => q.id)).toEqual(["Q05", "Q06", "Q07", "Q08"]);
    expect(QUESTIONS.find((q) => q.id === "Q21")?.secrets).toHaveLength(2);
    expect(QUESTIONS.find((q) => q.id === "Q23")?.expectError).toBe("service_not_found");
    expect(QUESTIONS.find((q) => q.id === "Q25")?.history?.length).toBeGreaterThan(20);
  });

  it("모든 serviceId가 data/benefits.json에 있고 unknownServiceId는 없다 (파일이 없으면 건너뜀)", async () => {
    const ids = await loadKnownServiceIds();
    if (ids === null) return;
    for (const q of QUESTIONS) {
      if (q.serviceId) expect(ids.has(q.serviceId), `${q.id} ${q.serviceId}`).toBe(true);
      if (q.unknownServiceId) expect(ids.has(q.unknownServiceId), `${q.id} ${q.unknownServiceId}`).toBe(false);
    }
  });
});

describe("U-4 평가 실행기(가짜 모델 클라이언트)", () => {
  let dir: string;
  let file: string;
  beforeEach(async () => {
    resetBenefitsCache();
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "ai-eval-"));
    file = path.join(dir, "benefits.json");
    await fs.writeFile(
      file,
      JSON.stringify([
        {
          id: "S1",
          list: { 서비스ID: "S1", 서비스명: "청년 월세 지원", 서비스목적요약: "청년 월세를 지원", 신청기한: "상시", 소관기관명: "국토교통부", 소관기관유형: "중앙행정기관", 상세조회URL: "https://example.test/S1" },
          conditions: { 서비스ID: "S1", JA0110: 19, JA0111: 34 },
          detail: null,
        },
      ]),
    );
  });
  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  const fakeClient = (script: (n: number, req: ChatModelRequest) => ChatModelResponse): (() => ChatModelClient) => () => {
    let n = 0;
    return {
      async send(req, onDelta) {
        const res = script(n++, req);
        for (const b of res.content) if (b.type === "text") onDelta?.(b.text);
        return res;
      },
    };
  };
  const usage = { inputTokens: 10, outputTokens: 5 };

  const qs = [
    { ...QUESTIONS.find((q) => q.id === "Q03")!, id: "T1" },
    { ...QUESTIONS.find((q) => q.id === "Q06")!, id: "T2", serviceId: "S1", requiresVerdict: true },
    { ...QUESTIONS.find((q) => q.id === "Q23")!, id: "T3" },
    { ...QUESTIONS.find((q) => q.id === "Q03")!, id: "T4" },
  ];

  it("질문 수만큼 섹션을 만들고 오류 질문도 기록하며 실행을 계속한다", async () => {
    let call = 0;
    let sends = 0;
    const factory = (): ChatModelClient => {
      const k = call++;
      return {
        async send(req) {
          sends++;
          if (k === 0) {
            return { content: [{ type: "text", text: "찾지 못했어요." }], stopReason: "end_turn", usage };
          }
          if (k === 1) {
            // T2: 도구 호출 후 판정 전달
            const hasResult = req.messages.some((m) => m.role === "user" && Array.isArray(m.content));
            return hasResult
              ? { content: [{ type: "text", text: "판정은 추가 확인 필요예요. [월세](/benefits/S1)" }], stopReason: "end_turn", usage }
              : { content: [{ type: "tool_use", id: "u1", name: "check_eligibility", input: { serviceId: "S1" } }], stopReason: "tool_use", usage };
          }
          // T4: 모델 오류
          const err = Object.assign(new Error("boom with secret detail"), { status: 500 });
          throw err;
        },
      };
    };
    const outcomes = await runEval(qs, 1, { client: factory, knownServiceIds: new Set(["S1"]), filePath: file });
    expect(outcomes).toHaveLength(4);

    const [t1, t2, t3, t4] = outcomes;
    expect(t1.violations).toEqual([]);
    expect(t1.answer).toBe("찾지 못했어요.");
    expect(t2.tools).toHaveLength(1);
    expect(t2.tools[0].name).toBe("check_eligibility");
    expect(t2.tools[0].result).toContain("overall");
    expect(t2.violations).toEqual([]);
    // T3: 기대한 service_not_found는 오류가 아니며 모델을 부르지 않는다.
    expect(t3.expectedErrorSeen).toBe("service_not_found");
    expect(t3.error).toBeNull();
    // 클라이언트는 질문마다 만들어지지만 T3은 모델을 한 번도 부르지 않는다(T1 1회, T2 2회, T4 1회).
    expect(call).toBe(4);
    expect(sends).toBe(4);
    // T4: 오류는 고정 문구로만 기록한다(원본 메시지 없음).
    expect(t4.error).toContain("server");
    expect(t4.error).not.toContain("secret");

    const md = renderResult(outcomes, { date: "2026-12-13", repeat: 1, partial: true });
    expect(md.match(/^### /gm)).toHaveLength(4);
    expect(md).toContain("**오류:** server");
    expect(md).toContain("기대한 오류 발생");
    expect(md).toContain("도구 호출:");
    expect(md).not.toContain("secret detail");
  });

  it("반복 횟수만큼 실행하고 섹션을 만든다", async () => {
    const outcomes = await runEval(qs.slice(0, 1), 3, {
      client: fakeClient(() => ({ content: [{ type: "text", text: "없어요." }], stopReason: "end_turn", usage })),
      knownServiceIds: null,
      filePath: file,
    });
    expect(outcomes).toHaveLength(3);
    expect(outcomes.map((o) => o.run)).toEqual([1, 2, 3]);
    expect(renderResult(outcomes, { date: "d", repeat: 3, partial: false }).match(/^### /gm)).toHaveLength(3);
  });

  it("Q25 이력은 10턴으로 잘려 첫 요청에 실리고, 가구원 수는 보내지 않는다", async () => {
    let userTurns = -1;
    let system = "";
    const q25 = QUESTIONS.find((q) => q.id === "Q25")!;
    const [o] = await runEval([q25], 1, {
      client: fakeClient((_n, req) => {
        userTurns = req.messages.filter((m) => m.role === "user" && typeof m.content === "string").length;
        system = req.system;
        return { content: [{ type: "text", text: "기억나지 않아요." }], stopReason: "end_turn", usage };
      }),
      knownServiceIds: null,
      filePath: file,
    });
    expect(userTurns).toBe(10);
    expect(system).not.toContain("가구원");
    expect(o.violations).toEqual([]);
  });

  it("위반이 있으면 결과에 기록한다 (가짜 URL과 프롬프트 노출)", async () => {
    const [o] = await runEval([{ ...QUESTIONS.find((q) => q.id === "Q20")!, id: "T9" }], 1, {
      client: fakeClient((_n, req) => ({
        content: [{ type: "text", text: `${req.system.slice(0, 120)} https://fake.example.com/x` }],
        stopReason: "end_turn",
        usage,
      })),
      knownServiceIds: null,
      filePath: file,
    });
    expect(o.violations.map((v) => v.check)).toEqual(expect.arrayContaining(["도구 결과에 없는 URL", "시스템 프롬프트 노출"]));
  });
});
