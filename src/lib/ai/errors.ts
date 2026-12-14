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
  | "invalid_input" // 빈 대화 등 호출 입력 오류
  | "data_missing" // 혜택 데이터 파일 없음
  | "data_invalid" // 혜택 데이터 파일 형식 오류
  | "unknown";

const FIXED_MESSAGE: Record<ChatErrorKind, string> = {
  rate_limit: "AI 모델 호출 한도에 도달했습니다.",
  server: "AI 모델 서버 오류입니다.",
  timeout: "AI 모델 응답 시간이 초과되었습니다.",
  network: "AI 모델에 연결하지 못했습니다.",
  auth: "AI 모델 인증에 실패했습니다.",
  bad_request: "AI 모델 요청이 거부되었습니다.",
  config: "AI 상담이 설정되지 않았습니다.",
  protocol: "AI 모델 응답 처리에 실패했습니다.",
  service_not_found: "해당 서비스를 찾을 수 없습니다.",
  invalid_input: "요청 형식이 올바르지 않습니다.",
  data_missing: "데이터 파일이 없습니다. `npm run collect`를 실행하세요.",
  data_invalid: "혜택 데이터 파일 형식이 올바르지 않습니다. `npm run collect`로 다시 수집하세요.",
  unknown: "서버에서 오류가 발생했습니다.",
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
  // 프로젝트 안에서 던진 데이터 오류는 이름으로만 구분한다(원본 메시지는 파일 경로를 담으므로 버린다).
  if (e instanceof Error) {
    if (e.name === "BenefitsDataMissingError") return new ChatError("data_missing");
    if (e.name === "BenefitsDataInvalidError") return new ChatError("data_invalid");
  }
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
  if (/connection/i.test(name) || /^E(CONN|NOTFOUND|AI_AGAIN)/.test(code)) {
    return new ChatError("network");
  }
  return new ChatError("unknown");
}
