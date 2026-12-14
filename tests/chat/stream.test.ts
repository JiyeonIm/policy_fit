import { describe, expect, it } from "vitest";
import { readChatStream } from "../../src/lib/chat/stream.ts";

function streamOf(chunks: (Uint8Array | Error)[]): Response {
  let i = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i >= chunks.length) return controller.close();
      const c = chunks[i++];
      if (c instanceof Error) controller.error(c);
      else controller.enqueue(c);
    },
  });
  return new Response(body);
}
const enc = (s: string) => new TextEncoder().encode(s);

describe("readChatStream [U-4]", () => {
  it("조각을 순서대로 이어 붙인다", async () => {
    const seen: string[] = [];
    const r = await readChatStream(streamOf([enc("안녕"), enc("하세요"), enc("!")]), (t) => seen.push(t));
    expect(r).toEqual({ ok: true, text: "안녕하세요!" });
    expect(seen).toEqual(["안녕", "안녕하세요", "안녕하세요!"]);
  });

  it("중간에 오류가 나면 오류 상태로 끝나고 받은 텍스트를 보존한다", async () => {
    const r = await readChatStream(streamOf([enc("앞부분 "), enc("둘째"), new Error("끊김")]));
    expect(r.ok).toBe(false);
    expect(r.text).toBe("앞부분 둘째");
  });

  it("멀티바이트 글자가 조각 경계에서 깨지지 않는다", async () => {
    const bytes = enc("한글 혜택 😀 안내");
    const parts: Uint8Array[] = [];
    for (let i = 0; i < bytes.length; i += 2) parts.push(bytes.slice(i, i + 2)); // 글자 중간에서 자른다
    const r = await readChatStream(streamOf(parts));
    expect(r).toEqual({ ok: true, text: "한글 혜택 😀 안내" });
    expect(r.text).not.toContain("�");
  });

  it("본문이 없거나 빈 스트림", async () => {
    expect(await readChatStream(new Response(null))).toEqual({ ok: false, text: "" });
    expect(await readChatStream(streamOf([]))).toEqual({ ok: true, text: "" });
  });
});
