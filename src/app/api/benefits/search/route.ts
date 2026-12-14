import { z } from "zod";
import {
  BenefitsDataInvalidError,
  BenefitsDataMissingError,
  MAX_PAGE_SIZE,
  DEFAULT_PAGE_SIZE,
  searchBenefits,
} from "../../../../lib/benefits";
import { createProfileSchema } from "../../../../lib/profile";

// POST /api/benefits/search (SPEC 6.2). 프로필은 본문으로만 받고 로그에 남기지 않는다.
// 오류 본문에는 프로필 값을 되풀이하지 않고 필드 경로만 담는다.

function errorResponse(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
  headers?: HeadersInit,
) {
  return Response.json({ error: { code, message, ...extra } }, { status, headers });
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorResponse(400, "INVALID_JSON", "요청 본문이 올바른 JSON이 아닙니다.");
  }

  // 출생연도 허용 범위가 현재 연도에 따라 달라 오래 떠 있는 서버에서 연도가 바뀌어도 맞도록 요청마다 만든다.
  const bodySchema = z.strictObject({
    profile: createProfileSchema().nullable().optional(),
    page: z.number().int().min(1).optional(),
    pageSize: z.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
    includeUnmet: z.boolean().optional(),
  });
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    // 값은 되풀이하지 않고 위치만 알려 준다.
    const fields = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "(본문)"))];
    return errorResponse(400, "INVALID_REQUEST", "요청 형식이 올바르지 않습니다.", { fields });
  }

  const { profile, page, pageSize, includeUnmet } = parsed.data;
  try {
    const result = await searchBenefits(profile ?? null, {
      page: page ?? 1,
      pageSize: pageSize ?? DEFAULT_PAGE_SIZE,
      includeUnmet: includeUnmet ?? false,
    });
    return Response.json(result);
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
