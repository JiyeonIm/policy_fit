import { z } from "zod";
import {
  BenefitsDataInvalidError,
  BenefitsDataMissingError,
  getBenefitById,
  toSearchItem,
} from "../../../../lib/benefits";
import { evaluateEligibility } from "../../../../lib/eligibility";
import { createProfileSchema } from "../../../../lib/profile";

// POST /api/benefits/[id] (SPEC 6.2, D-39). 프로필은 본문으로만 받고 로그에 남기지 않는다.
// 오류 본문에는 프로필 값을 되풀이하지 않는다. 지역 필터는 상세 조회에 적용하지 않는다.

function errorResponse(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
  headers?: HeadersInit,
) {
  return Response.json({ error: { code, message, ...extra } }, { status, headers });
}

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorResponse(400, "INVALID_JSON", "요청 본문이 올바른 JSON이 아닙니다.");
  }

  // 출생연도 허용 범위가 현재 연도에 따라 달라 요청마다 만든다.
  const bodySchema = z.strictObject({
    profile: createProfileSchema().nullable().optional(),
  });
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "(본문)"))];
    return errorResponse(400, "INVALID_REQUEST", "요청 형식이 올바르지 않습니다.", { fields });
  }
  const profile = parsed.data.profile ?? null;

  try {
    const record = await getBenefitById(id);
    if (!record) {
      return errorResponse(404, "NOT_FOUND", "해당 서비스를 찾을 수 없습니다.");
    }
    const result = evaluateEligibility(record.conditions, profile, new Date().getFullYear());
    // 프로필이 없으면 제한 없는 서비스도 모두 추가 확인 필요 (D-48, search와 동일).
    const status = profile ? result.status : "check";
    const reasons = profile
      ? result.reasons
      : result.reasons.map((r) => ({ ...r, result: "check" as const }));
    return Response.json({
      ...toSearchItem(record, status),
      // 상세 화면의 폴백 필드(지원내용, 지원대상, 상세조회URL 등)를 위해 목록 원본 필드를 함께 내린다 (T-13).
      list: record.list,
      detail: record.detail ?? null,
      reasons,
    });
  } catch (e) {
    if (e instanceof BenefitsDataMissingError) {
      return errorResponse(
        503,
        "BENEFITS_DATA_MISSING",
        "데이터 파일이 없습니다. `npm run collect`를 실행하세요.",
      );
    }
    if (e instanceof BenefitsDataInvalidError) {
      return errorResponse(
        500,
        "BENEFITS_DATA_INVALID",
        "혜택 데이터 파일 형식이 올바르지 않습니다. `npm run collect`로 다시 수집하세요.",
      );
    }
    return errorResponse(500, "INTERNAL_ERROR", "서버에서 오류가 발생했습니다.");
  }
}

// 프로필을 URL로 받지 않는다.
export function GET() {
  return errorResponse(405, "METHOD_NOT_ALLOWED", "POST로 요청하세요.", {}, { Allow: "POST" });
}
