import Anthropic from "@anthropic-ai/sdk";
import { CHAT_MAX_RETRIES, CHAT_TIMEOUT_MS } from "./config.ts";
import { ChatError, toChatError } from "./errors.ts";
import type { ChatModelClient, ChatModelResponse, ToolUseBlock } from "./model-types.ts";

// Anthropic SDK 어댑터 (T-15c). SDK import와 ANTHROPIC_API_KEY 참조는 앱 코드에서 이 파일에만 둔다.
// 서버에서만 쓴다. 오류는 원본 메시지를 버리고 ChatError로 바꿔 던진다.

export function createAnthropicClient(): ChatModelClient {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new ChatError("config");
  const sdk = new Anthropic({ apiKey, timeout: CHAT_TIMEOUT_MS, maxRetries: CHAT_MAX_RETRIES });

  return {
    async send(req, onTextDelta) {
      try {
        const stream = sdk.messages.stream(
          {
            model: req.model,
            max_tokens: req.maxTokens,
            system: req.system,
            tools: req.tools.map((t) => ({
              name: t.name,
              description: t.description,
              input_schema: t.input_schema,
            })),
            ...(req.toolChoice === "none" ? { tool_choice: { type: "none" as const } } : {}),
            messages: req.messages,
          },
          { signal: req.signal },
        );
        if (onTextDelta) stream.on("text", (delta) => onTextDelta(delta));
        const msg = await stream.finalMessage();
        const content: ChatModelResponse["content"] = [];
        for (const b of msg.content) {
          if (b.type === "text") content.push({ type: "text", text: b.text });
          else if (b.type === "tool_use") {
            const input = b.input && typeof b.input === "object" ? (b.input as Record<string, unknown>) : {};
            content.push({ type: "tool_use", id: b.id, name: b.name, input } satisfies ToolUseBlock);
          }
        }
        const stopReason =
          msg.stop_reason === "tool_use" || msg.stop_reason === "end_turn" || msg.stop_reason === "max_tokens"
            ? msg.stop_reason
            : "other";
        return {
          content,
          stopReason,
          usage: { inputTokens: msg.usage?.input_tokens ?? 0, outputTokens: msg.usage?.output_tokens ?? 0 },
        };
      } catch (e) {
        throw toChatError(e);
      }
    },
  };
}
