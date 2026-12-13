// AI 상담 설정 (T-15b). 모델 ID는 앱 코드에서 이 파일에만 둔다.

export const AI_MODEL_ID = "claude-sonnet-5-5";

// 한 답변에서 도구를 호출할 수 있는 최대 횟수 (D-59). check_eligibility 호출도 포함한다.
export const MAX_TOOL_CALLS = 5;

// 모델에 보내는 대화 이력의 최대 턴 수 (D-59).
export const MAX_HISTORY_TURNS = 10;

// 도구 결과의 필드별 최대 글자 수 (실험 scripts/ai-experiment.ts의 1,500자를 초기값으로 사용).
export const MAX_FIELD_CHARS = 1500;

// 검색 결과 요약과 신청기한의 최대 글자 수 (실험 값).
export const MAX_SUMMARY_CHARS = 160;
export const MAX_DEADLINE_CHARS = 80;

// 프롬프트의 답변 길이 제한 (D-32 "짧게, 항목 수 제한"). 구체 값은 Generator가 정했다.
export const MAX_BENEFITS_PER_ANSWER = 3;
export const MAX_SENTENCES_PER_BENEFIT = 3;

// Claude 호출 설정 (T-15c). 실험(scripts/ai-experiment.ts)의 값을 초기값으로 쓴다. temperature는 지정하지 않는다.
export const CHAT_MAX_TOKENS = 2000;
export const CHAT_TIMEOUT_MS = 180_000;
// SDK 자동 재시도 횟수. 429와 5xx에서 한 번만 재시도한다(최악 대기 시간이 timeout의 2배를 넘지 않게).
export const CHAT_MAX_RETRIES = 1;

// /api/chat 요청 제한 (D-60). 값은 이 파일에서만 관리한다.
export const CHAT_RATE_LIMIT_PER_MINUTE = 10;
export const CHAT_RATE_WINDOW_MS = 60_000;
export const CHAT_MAX_MESSAGE_CHARS = 1000;
export const CHAT_MAX_MESSAGES = 20;
export const CHAT_MAX_BODY_BYTES = 20 * 1024;
