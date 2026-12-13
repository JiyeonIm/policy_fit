import { toChatProfile } from "../consent/chat-profile.ts";
import type { ChatProfile } from "../consent/chat-profile.ts";
import type { Profile } from "../profile/schema.ts";

// 상담 요청 본문 구성 (SPEC 5.1, 6.2, D-59, D-60). 클라이언트 코드라 서버 모듈을 가져오지 않고 서버 제한값을 같은 값으로 둔다.
export const MAX_HISTORY_TURNS = 10; // D-59: 최근 10턴
export const MAX_MESSAGE_CHARS = 1000; // D-60: 메시지 하나 1,000자
export const MAX_BODY_BYTES = 20 * 1024; // D-60: 본문 20KB

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type ChatRequestBody = {
  messages: ChatMessage[];
  profile: ChatProfile | null;
  serviceId?: string;
};

function bodyBytes(body: ChatRequestBody): number {
  return new TextEncoder().encode(JSON.stringify(body)).length;
}

// history의 마지막 메시지는 사용자 메시지여야 한다. 최근 10턴(사용자 질문 기준)만 싣고,
// 본문이 서버 제한을 넘으면 가장 오래된 턴부터 뺀다. 마지막 질문은 항상 남긴다.
// 서버는 메시지 길이 초과를 잘라 주지 않고 거절하므로, 이전 답변이 1,000자를 넘으면 앞 1,000자만 싣는다.
export function buildChatRequest(
  history: ChatMessage[],
  profile: Profile | null | undefined,
  serviceId?: string | null,
): ChatRequestBody {
  const last = history[history.length - 1];
  if (!last || last.role !== "user") {
    throw new Error("마지막 메시지는 사용자 메시지여야 합니다.");
  }

  const userIdx: number[] = [];
  history.forEach((m, i) => {
    if (m.role === "user") userIdx.push(i);
  });
  let startUser = Math.max(0, userIdx.length - MAX_HISTORY_TURNS);

  const build = (from: number): ChatRequestBody => {
    const messages = history.slice(userIdx[from]).map((m) => ({
      role: m.role,
      content: m.content.length > MAX_MESSAGE_CHARS ? m.content.slice(0, MAX_MESSAGE_CHARS) : m.content,
    }));
    const body: ChatRequestBody = { messages, profile: toChatProfile(profile) };
    if (serviceId) body.serviceId = serviceId;
    return body;
  };

  let body = build(startUser);
  while (startUser < userIdx.length - 1 && bodyBytes(body) > MAX_BODY_BYTES) {
    startUser += 1;
    body = build(startUser);
  }
  return body;
}
