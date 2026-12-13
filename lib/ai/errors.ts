// AI 상담 오류 (T-15c). 오류 객체에는 종류와 고정 문구만 담는다.
// 프로필 값, 메시지 본문, API 키, 원본 오류 객체(cause)를 담지 않는다.

export type ChatErrorKind =
  | "rate_limit" // 429
  | "server" // 5xx
  | "timeout" // 요청 시간 초과
  | "network" // 연결 실패
  | "auth" // 401, 403 (키 문제)
  | "bad_request" // 그 외 4xx
  | "config" // API 키 없음
  | "protocol" // 도구 루프가 끝나지 않음 등
  | "service_not_found" // 존재하지 않는 serviceId
  | "unknown";

const FIXED_MESSAGE: Record<ChatErrorKind, string> = {
  rate_limit: "AI 모델 호출 한도에 도달했습니다.",
  server: "AI 모델 서버 오류입니다.",
  timeout: "AI 모델 응답 시간이 초과되었습니다.",
  network: "AI 모델에 연결하지 못했습니다.",
  auth: "AI 모델 인증에 실패했습니다.",
  bad_request: "AI 모델 요청이 거부되었습니다.",
  config: "AI 모델 설정이 없습니다.",
  protocol: "AI 모델 응답 처리에 실패했습니다.",
  service_not_found: "해당 서비스ID가 없습니다.",
  unknown: "AI 상담 처리 중 오류가 발생했습니다.",
};

export class ChatError extends Error {
  readonly kind: ChatErrorKind;
  constructor(kind: ChatErrorKind) {
    super(FIXED_MESSAGE[kind]);
    this.name = "ChatError";
    this.kind = kind;
  }
}

// 어떤 오류든 ChatError로 바꾼다. 원본의 message와 cause는 버린다.
// Anthropic SDK 오류와 가짜 클라이언트 오류를 모두 status, name, code로만 판별한다.
export function toChatError(e: unknown): ChatError {
  if (e instanceof ChatError) return e;
  const o = (typeof e === "object" && e !== null ? e : {}) as Record<string, unknown>;
  const name = typeof o.name === "string" ? o.name : "";
  const code = typeof o.code === "string" ? o.code : "";
  const status = typeof o.status === "number" ? o.status : null;
  if (status === 429) return new ChatError("rate_limit");
  if (status === 408 || status === 504 || /timeout/i.test(name) || /TIMEDOUT/i.test(code)) {
    return new ChatError("timeout");
  }
  if (status === 401 || status === 403) return new ChatError("auth");
  if (status !== null && status >= 500) return new ChatError("server");
  if (status !== null && status >= 400) return new ChatError("bad_request");
  if (/connection/i.test(name) || /^E(CONN|NOTFOUND|AI_AGAIN)/.test(code) || name === "TypeError") {
    return new ChatError("network");
  }
  return new ChatError("unknown");
}
