// 상담 응답 스트림 읽기 (SPEC 6.2). 일반 텍스트 스트림을 조각마다 이어 붙인다.
// 중간에 실패해도 이미 받은 텍스트는 돌려준다.

export type StreamResult = { ok: boolean; text: string };

export async function readChatStream(
  res: Response,
  onText?: (accumulated: string) => void,
): Promise<StreamResult> {
  if (!res.body) return { ok: false, text: "" };
  const reader = res.body.getReader();
  // stream: true로 조각 경계에 걸린 멀티바이트 글자를 이어 붙인다.
  const decoder = new TextDecoder("utf-8");
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.length > 0) {
        text += decoder.decode(value, { stream: true });
        onText?.(text);
      }
    }
    const tail = decoder.decode();
    if (tail !== "") {
      text += tail;
      onText?.(text);
    }
    return { ok: true, text };
  } catch {
    return { ok: false, text };
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // 이미 해제된 경우 무시한다
    }
  }
}
