import { getBenefitById } from "../benefits/index.ts";
import type { Profile } from "../profile/index.ts";
import { createAnthropicClient } from "./client.ts";
import { AI_MODEL_ID, CHAT_MAX_TOKENS, MAX_HISTORY_TURNS, MAX_TOOL_CALLS } from "./config.ts";
import { ChatError, toChatError } from "./errors.ts";
import type {
  ChatModelClient,
  ChatModelResponse,
  ModelMessage,
  TextBlock,
  ToolResultBlock,
  ToolUseBlock,
} from "./model-types.ts";
import { buildSystemPrompt } from "./prompt.ts";
import { executeTool, TOOL_DEFINITIONS } from "./tools.ts";

// AI 상담 대화 루프 (T-15c, SPEC 5.1, D-59).
// 출력 형식: 최종 답변 텍스트만 UTF-8 일반 텍스트 ReadableStream<Uint8Array>로 흘려 보낸다.
// 호출자는 `new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } })`로 그대로 쓸 수 있다.
// 도구 호출 중간 과정과 도구 호출 전의 안내 문장은 싣지 않는다.
// 실패하면 스트림이 오류로 끝난다(reader.read()가 ChatError로 reject). 정상 종료처럼 보이지 않는다.

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type ChatTrace =
  | { type: "tool"; name: string; executed: boolean }
  | { type: "usage"; inputTokens: number; outputTokens: number };

export type ChatInput = {
  // 마지막 항목이 이번 사용자 질문이다.
  messages: readonly ChatMessage[];
  profile: Profile | null;
  serviceId?: string | null;
  // 없으면 Anthropic 어댑터를 만든다. 테스트는 가짜를 넣는다.
  client?: ChatModelClient;
  // 도구 이름과 토큰 수만 전달한다(프로필, 메시지 본문 없음).
  onTrace?: (event: ChatTrace) => void;
  // 테스트용 데이터 파일 경로와 기준 연도 재정의
  filePath?: string;
  year?: number;
};

// 최근 MAX_HISTORY_TURNS턴만 남긴다. 1턴 = 사용자 메시지 1개와 이어지는 답변.
// 잘린 이력은 항상 사용자 메시지로 시작한다.
export function truncateHistory(messages: readonly ChatMessage[], maxTurns: number = MAX_HISTORY_TURNS): ChatMessage[] {
  const userIdx: number[] = [];
  messages.forEach((m, i) => {
    if (m.role === "user") userIdx.push(i);
  });
  if (userIdx.length === 0) return [];
  const start = userIdx.length > maxTurns ? userIdx[userIdx.length - maxTurns] : userIdx[0];
  return messages.slice(start);
}

const LIMIT_ERROR = { error: "도구 호출 횟수 상한에 도달했다." };
const TOOL_FAIL = { error: "도구를 실행하지 못했다." };

function textOf(res: ChatModelResponse): string {
  return res.content
    .filter((b): b is TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

async function runLoop(
  input: ChatInput,
  client: ChatModelClient,
  system: string,
  history: ChatMessage[],
  emit: (text: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const messages: ModelMessage[] = history.map((m) =>
    m.role === "user" ? { role: "user", content: m.content } : { role: "assistant", content: m.content },
  );
  const ctx = { profile: input.profile, filePath: input.filePath, year: input.year };
  let executed = 0;

  for (let turn = 0; turn < MAX_TOOL_CALLS + 2; turn++) {
    const toolsOff = executed >= MAX_TOOL_CALLS;
    // 도구가 막힌 요청은 반드시 마지막 요청이므로 조각을 바로 흘려 보낸다.
    // 그 외에는 도구 요청이 올 수 있어 응답이 끝날 때까지 모아 둔다.
    let buffered = "";
    let streamed = "";
    const onDelta = (d: string) => {
      if (toolsOff) {
        streamed += d;
        emit(d);
      } else buffered += d;
    };
    const res = await client.send(
      {
        model: AI_MODEL_ID,
        maxTokens: CHAT_MAX_TOKENS,
        system,
        tools: TOOL_DEFINITIONS,
        toolChoice: toolsOff ? "none" : "auto",
        messages: [...messages],
        signal,
      },
      onDelta,
    );
    input.onTrace?.({ type: "usage", inputTokens: res.usage.inputTokens, outputTokens: res.usage.outputTokens });

    const uses = res.content.filter((b): b is ToolUseBlock => b.type === "tool_use");
    if (res.stopReason !== "tool_use" || uses.length === 0 || toolsOff) {
      if (toolsOff) {
        if (streamed === "") emit(textOf(res));
        // 도구가 막혔는데도 텍스트 없이 도구만 요청하면 답이 없으므로 정상 종료로 보이지 않게 한다.
        if (streamed === "" && textOf(res) === "") throw new ChatError("protocol");
      } else {
        emit(buffered !== "" ? buffered : textOf(res));
      }
      return;
    }

    messages.push({ role: "assistant", content: res.content });
    const results: ToolResultBlock[] = [];
    for (const u of uses) {
      if (executed >= MAX_TOOL_CALLS) {
        input.onTrace?.({ type: "tool", name: u.name, executed: false });
        results.push({ type: "tool_result", tool_use_id: u.id, content: JSON.stringify(LIMIT_ERROR), is_error: true });
        continue;
      }
      executed++;
      input.onTrace?.({ type: "tool", name: u.name, executed: true });
      let out: Record<string, unknown>;
      try {
        out = await executeTool(u.name, u.input, ctx);
      } catch {
        out = TOOL_FAIL;
      }
      results.push({
        type: "tool_result",
        tool_use_id: u.id,
        content: JSON.stringify(out),
        ...("error" in out ? { is_error: true } : {}),
      });
    }
    messages.push({ role: "user", content: results });
  }
  throw new ChatError("protocol");
}

// 대화를 시작한다. serviceId가 없는 혜택이거나 API 키가 없으면 스트림을 만들기 전에 ChatError를 던진다.
// 모델 호출 중 오류는 스트림 오류로 전달된다.
export async function streamChat(input: ChatInput): Promise<ReadableStream<Uint8Array>> {
  const serviceId = input.serviceId?.trim() || null;
  const history = truncateHistory(input.messages);
  // 마지막 메시지가 사용자 질문이어야 한다. 빈 이력이나 assistant로 끝나는 이력은 모델에 보내지 않는다.
  if (history.length === 0 || history[history.length - 1].role !== "user") throw new ChatError("invalid_input");
  let client: ChatModelClient;
  let system: string;
  try {
    if (serviceId && !(await getBenefitById(serviceId, input.filePath))) {
      throw new ChatError("service_not_found");
    }
    client = input.client ?? createAnthropicClient();
    system = await buildSystemPrompt({ profile: input.profile, serviceId, filePath: input.filePath });
  } catch (e) {
    throw toChatError(e);
  }
  const enc = new TextEncoder();
  const ac = new AbortController();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        await runLoop(
          input,
          client,
          system,
          history,
          (t) => {
            if (t !== "") controller.enqueue(enc.encode(t));
          },
          ac.signal,
        );
        controller.close();
      } catch (e) {
        if (ac.signal.aborted) return;
        controller.error(toChatError(e));
      }
    },
    cancel() {
      ac.abort();
    },
  });
}
