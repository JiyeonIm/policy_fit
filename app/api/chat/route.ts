import { z } from "zod";
import {
  CHAT_MAX_BODY_BYTES,
  CHAT_MAX_MESSAGE_CHARS,
  CHAT_MAX_MESSAGES,
  clientKey,
  createRateLimiter,
  streamChat,
  toChatError,
  type ChatErrorKind,
} from "../../../lib/ai";
import { createProfileSchema, type Profile } from "../../../lib/profile";

// POST /api/chat (SPEC 5.1, 6.2, D-59, D-60). 성공하면 일반 텍스트 스트림을 돌려준다.
// 프로필 값, 메시지 본문, API 키를 로그와 오류 본문에 남기지 않는다. 이 파일에는 console 호출이 없다.
// 가구원 수는 서버가 AI 처리 전에 제거한다(SPEC 8, D-34).

const limiter = createRateLimiter();

function errorResponse(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
  headers?: HeadersInit,
) {
  return Response.json({ error: { code, message, ...extra } }, { status, headers });
}

const ERROR_MAP: Record<ChatErrorKind, [number, string, string]> = {
  service_not_found: [404, "NOT_FOUND", "해당 서비스를 찾을 수 없습니다."],
  config: [503, "AI_NOT_CONFIGURED", "AI 상담이 설정되지 않았습니다."],
  data_missing: [503, "BENEFITS_DATA_MISSING", "데이터 파일이 없습니다. `npm run collect`를 실행하세요."],
  data_invalid: [500, "BENEFITS_DATA_INVALID", "혜택 데이터 파일 형식이 올바르지 않습니다. `npm run collect`로 다시 수집하세요."],
  invalid_input: [400, "INVALID_REQUEST", "요청 형식이 올바르지 않습니다."],
  rate_limit: [502, "AI_UPSTREAM_ERROR", "AI 상담 연결에 실패했습니다. 잠시 후 다시 시도하세요."],
  server: [502, "AI_UPSTREAM_ERROR", "AI 상담 연결에 실패했습니다. 잠시 후 다시 시도하세요."],
  timeout: [502, "AI_UPSTREAM_ERROR", "AI 상담 연결에 실패했습니다. 잠시 후 다시 시도하세요."],
  network: [502, "AI_UPSTREAM_ERROR", "AI 상담 연결에 실패했습니다. 잠시 후 다시 시도하세요."],
  auth: [502, "AI_UPSTREAM_ERROR", "AI 상담 연결에 실패했습니다. 잠시 후 다시 시도하세요."],
  bad_request: [502, "AI_UPSTREAM_ERROR", "AI 상담 연결에 실패했습니다. 잠시 후 다시 시도하세요."],
  protocol: [502, "AI_UPSTREAM_ERROR", "AI 상담 연결에 실패했습니다. 잠시 후 다시 시도하세요."],
  unknown: [500, "INTERNAL_ERROR", "서버에서 오류가 발생했습니다."],
};

export async function POST(request: Request) {
  // 제한은 본문 검증보다 먼저 센다. 잘못된 요청을 반복해도 제한된다.
  const limit = limiter.check(clientKey(request.headers, process.env.TRUST_PROXY_HEADERS === "true"));
  if (!limit.allowed) {
    return errorResponse(
      429,
      "RATE_LIMITED",
      "요청이 너무 많습니다. 잠시 후 다시 시도하세요.",
      {},
      { "Retry-After": String(limit.retryAfterSec) },
    );
  }

  const tooLarge = () =>
    errorResponse(400, "REQUEST_TOO_LARGE", "요청 본문이 너무 큽니다.", { fields: ["(본문)"] });
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > CHAT_MAX_BODY_BYTES) return tooLarge();

  let text: string;
  try {
    text = await request.text();
  } catch {
    return errorResponse(400, "INVALID_JSON", "요청 본문이 올바른 JSON이 아닙니다.");
  }
  if (new TextEncoder().encode(text).length > CHAT_MAX_BODY_BYTES) return tooLarge();

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return errorResponse(400, "INVALID_JSON", "요청 본문이 올바른 JSON이 아닙니다.");
  }

  // 출생연도 허용 범위가 연도에 따라 달라 요청마다 만든다.
  const messageSchema = z.strictObject({
    role: z.enum(["user", "assistant"]),
    content: z
      .string()
      .min(1)
      .max(CHAT_MAX_MESSAGE_CHARS)
      .refine((s) => s.trim() !== ""),
  });
  const bodySchema = z.strictObject({
    messages: z
      .array(messageSchema)
      .min(1)
      .max(CHAT_MAX_MESSAGES)
      .refine((m) => m[m.length - 1]?.role === "user"),
    // 클라이언트는 SPEC 8에 따라 householdSize를 보내지 않는다. 없으면 null로 채워 스키마를 통과시킨다.
    profile: z
      .preprocess(
        (p) =>
          p !== null && typeof p === "object" && !Array.isArray(p) && !("householdSize" in p)
            ? { ...p, householdSize: null }
            : p,
        createProfileSchema(),
      )
      .nullable()
      .optional(),
    serviceId: z.string().min(1).max(100).nullable().optional(),
  });
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    // 값은 되풀이하지 않고 위치만 알려 준다.
    const fields = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "(본문)"))];
    return errorResponse(400, "INVALID_REQUEST", "요청 형식이 올바르지 않습니다.", { fields });
  }

  const { messages, serviceId } = parsed.data;
  // 가구원 수를 AI 처리 전에 제거한다.
  const profile: Profile | null = parsed.data.profile
    ? { ...parsed.data.profile, householdSize: null }
    : null;

  try {
    const stream = await streamChat({ messages, profile, serviceId });
    return new Response(stream, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (e) {
    const [status, code, message] = ERROR_MAP[toChatError(e).kind];
    return errorResponse(status, code, message);
  }
}

export function GET() {
  return errorResponse(405, "METHOD_NOT_ALLOWED", "POST로 요청하세요.", {}, { Allow: "POST" });
}
