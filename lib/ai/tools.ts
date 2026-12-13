import { getBenefitById, keywordSearchBenefits } from "../benefits/index.ts";
import { buildDetailView, usableText } from "../benefits/detail-view.ts";
import { evaluateEligibility, type Verdict } from "../eligibility/index.ts";
import type { Profile } from "../profile/index.ts";
import { MAX_DEADLINE_CHARS, MAX_FIELD_CHARS, MAX_SUMMARY_CHARS } from "./config.ts";

// AI 도구 3개의 정의와 실행 함수 (SPEC 5.1, D-59). 네트워크와 API 키를 쓰지 않는다.
// 프로필은 모델 인자가 아니라 서버가 컨텍스트로 주입한다. 모델이 넘긴 profile, filters 등은 무시한다.

export type ToolContext = {
  profile: Profile | null;
  // 테스트용 데이터 파일 경로 재정의
  filePath?: string;
  // 테스트용 기준 연도 재정의
  year?: number;
};

export type ToolName = "search_benefits" | "get_benefit_detail" | "check_eligibility";

export type ToolDefinition = {
  name: ToolName;
  description: string;
  input_schema: {
    type: "object";
    properties: Record<string, { type: "string"; description: string }>;
    required: string[];
  };
};

export const TOOL_DEFINITIONS: readonly ToolDefinition[] = [
  {
    name: "search_benefits",
    description:
      "캐시된 공식 혜택 목록에서 키워드로 검색한다. 사용자 거주지에 맞는 혜택만 돌려주며, 자격 판정은 하지 않는다.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "공백으로 구분한 검색 키워드" } },
      required: ["query"],
    },
  },
  {
    name: "get_benefit_detail",
    description:
      "서비스ID로 혜택의 공식 상세 내용(지원내용, 지원대상, 선정기준, 신청방법, 신청기한 등)과 공식 URL을 조회한다.",
    input_schema: {
      type: "object",
      properties: { serviceId: { type: "string", description: "혜택 서비스ID" } },
      required: ["serviceId"],
    },
  },
  {
    name: "check_eligibility",
    description:
      "코드 규칙으로 사용자 프로필과 해당 혜택의 지원 조건을 비교해 충족, 미충족, 추가 확인 필요를 돌려준다. 프로필은 서버가 넣는다.",
    input_schema: {
      type: "object",
      properties: { serviceId: { type: "string", description: "혜택 서비스ID" } },
      required: ["serviceId"],
    },
  },
];

const VERDICT_LABEL: Record<Verdict, string> = {
  met: "충족",
  unmet: "미충족",
  check: "추가 확인 필요",
};

function cut(s: string, n: number = MAX_FIELD_CHARS): string {
  return s.length > n ? s.slice(0, n) + "…(이하 생략)" : s;
}

function cutOrNull(s: string | null, n: number): string | null {
  return s === null ? null : cut(s, n);
}

function strArg(args: Record<string, unknown> | null | undefined, key: string): string {
  const v = args?.[key];
  return typeof v === "string" ? v.trim() : "";
}

// 같은 키워드를 두 번 넣으면 점수가 중복 합산되므로 중복을 없앤다(T-15a 이어받은 처리).
export function dedupeQuery(query: string): string {
  return [...new Set(query.split(/\s+/).filter(Boolean))].join(" ");
}

async function searchBenefitsTool(args: Record<string, unknown>, ctx: ToolContext) {
  const query = dedupeQuery(strArg(args, "query"));
  if (query === "") return { error: "query가 비어 있습니다." };
  const found = await keywordSearchBenefits(ctx.profile, query, {}, ctx.filePath);
  const items = found.map((it) => ({
    serviceId: it.id,
    name: it.name,
    summary: cutOrNull(it.summary, MAX_SUMMARY_CHARS),
    agency: it.agency,
    deadline: cutOrNull(it.deadlineText, MAX_DEADLINE_CHARS),
    officialUrl: it.detailUrl,
  }));
  return { count: items.length, items };
}

async function getBenefitDetailTool(args: Record<string, unknown>, ctx: ToolContext) {
  const serviceId = strArg(args, "serviceId");
  const rec = serviceId ? await getBenefitById(serviceId, ctx.filePath) : null;
  if (!rec) return { error: "해당 서비스ID가 없습니다." };
  const list = rec.list as Record<string, unknown>;
  const v = buildDetailView(list, rec.detail as Record<string, unknown> | null);
  const out: Record<string, unknown> = { serviceId: rec.id };
  const put = (key: string, value: string | null | undefined) => {
    if (value) out[key] = cut(value);
  };
  put("name", usableText(list.서비스명));
  put("summary", usableText(list.서비스목적요약));
  put("support", v.support);
  put("target", v.target);
  put("criteria", v.criteria);
  put("method", v.method);
  put("deadline", v.deadline);
  put("agency", v.agency);
  put("contact", v.contact);
  if (v.documents.length) out.documents = v.documents.map((d) => ({ label: d.label, text: cut(d.text) }));
  if (v.laws.length) out.laws = v.laws.map((d) => ({ label: d.label, text: cut(d.text) }));
  put("applyUrl", v.applyUrl);
  // 공식 URL은 항상 포함한다. 목록에 없으면 null.
  out.officialUrl = v.officialUrl;
  return out;
}

async function checkEligibilityTool(args: Record<string, unknown>, ctx: ToolContext) {
  const serviceId = strArg(args, "serviceId");
  const rec = serviceId ? await getBenefitById(serviceId, ctx.filePath) : null;
  if (!rec) return { error: "해당 서비스ID가 없습니다." };
  const profile = ctx.profile;
  const res = evaluateEligibility(rec.conditions, profile, ctx.year ?? new Date().getFullYear());
  // 프로필이 없으면 제한 없는 서비스도 모두 추가 확인 필요 (D-48).
  const overall: Verdict = profile ? res.status : "check";
  return {
    serviceId: rec.id,
    overall: VERDICT_LABEL[overall],
    profileProvided: profile !== null,
    reasons: res.reasons.map((r) => ({
      category: r.category,
      serviceCondition: r.serviceCondition,
      userValue: r.userValue,
      result: VERDICT_LABEL[profile ? r.result : "check"],
    })),
  };
}

// 도구 실행. 알 수 없는 도구나 잘못된 인자도 예외가 아니라 { error }로 돌려준다.
// 데이터 파일 오류 같은 예외는 호출 쪽(T-15c)이 처리한다.
export async function executeTool(
  name: string,
  args: Record<string, unknown> | null | undefined,
  ctx: ToolContext,
): Promise<Record<string, unknown>> {
  const a = args && typeof args === "object" ? args : {};
  switch (name) {
    case "search_benefits":
      return searchBenefitsTool(a, ctx);
    case "get_benefit_detail":
      return getBenefitDetailTool(a, ctx);
    case "check_eligibility":
      return checkEligibilityTool(a, ctx);
    default:
      return { error: `알 수 없는 도구: ${name}` };
  }
}
