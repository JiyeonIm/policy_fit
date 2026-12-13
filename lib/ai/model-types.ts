import type { ToolDefinition } from "./tools.ts";

// 모델 호출의 좁은 인터페이스 (T-15c). SDK 타입에 의존하지 않는다. 테스트는 이 인터페이스를 가짜로 바꿔 쓴다.

export type TextBlock = { type: "text"; text: string };
export type ToolUseBlock = { type: "tool_use"; id: string; name: string; input: Record<string, unknown> };
export type ToolResultBlock = { type: "tool_result"; tool_use_id: string; content: string; is_error?: boolean };

export type ModelMessage =
  | { role: "user"; content: string | (TextBlock | ToolResultBlock)[] }
  | { role: "assistant"; content: string | (TextBlock | ToolUseBlock)[] };

export type ChatModelRequest = {
  model: string;
  maxTokens: number;
  system: string;
  tools: readonly ToolDefinition[];
  // "none"이면 도구 정의는 보내되 모델이 도구를 쓰지 못하게 한다(tool_choice none).
  toolChoice: "auto" | "none";
  messages: ModelMessage[];
  signal?: AbortSignal;
};

export type ChatModelResponse = {
  content: (TextBlock | ToolUseBlock)[];
  stopReason: "tool_use" | "end_turn" | "max_tokens" | "other";
  usage: { inputTokens: number; outputTokens: number };
};

export type ChatModelClient = {
  // onTextDelta는 텍스트 조각이 올 때마다 부른다(선택). 반환값에는 전체 content가 들어 있어야 한다.
  send(req: ChatModelRequest, onTextDelta?: (delta: string) => void): Promise<ChatModelResponse>;
};
