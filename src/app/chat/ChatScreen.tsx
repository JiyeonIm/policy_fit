"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { readProfile } from "../../lib/profile/index.ts";
import { buildChatRequest, MAX_MESSAGE_CHARS, type ChatMessage } from "../../lib/chat/request.ts";
import { readChatStream } from "../../lib/chat/stream.ts";
import { ErrorNotice } from "../../components/ErrorNotice";
import { Loading } from "../../components/Loading";
import {
  CHAT_BACK_LABEL,
  CHAT_INPUT_LABEL,
  CHAT_INPUT_PLACEHOLDER,
  CHAT_INTRO_TEXT,
  CHAT_SEND_LABEL,
  CHAT_TITLE,
  chatServiceContextText,
  DISCLAIMER,
} from "../../components/messages";
import { AnswerText } from "./AnswerText";

// 상담 화면 (SPEC 5.0, 5.1, 7.2, D-63). 대화 이력은 화면 상태(메모리)에만 두고 저장하지 않는다.
// 프로필은 localStorage에서 읽어 요청 본문으로만 보낸다. URL에는 serviceId만 쓴다 (D-39).

type Status = "idle" | "loading" | "streaming" | "error";

const nameSchema = z.object({ name: z.string() });

export function ChatScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const serviceId = params.get("serviceId")?.trim() || undefined;

  const [history, setHistory] = useState<ChatMessage[]>([]); // 완성된 대화(마지막이 사용자 질문이면 답변 대기·실패)
  const [pending, setPending] = useState(""); // 스트리밍 중이거나 실패한 답변의 지금까지 텍스트
  const [status, setStatus] = useState<Status>("idle");
  const [input, setInput] = useState("");
  const [serviceName, setServiceName] = useState<string | null>(null);
  const busy = status === "loading" || status === "streaming";
  const logRef = useRef<HTMLDivElement>(null);
  const runId = useRef(0);

  useEffect(() => {
    if (!serviceId) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/benefits/${encodeURIComponent(serviceId)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: null }),
        });
        if (!res.ok) return;
        const data = nameSchema.parse(await res.json());
        if (!cancelled) setServiceName(data.name);
      } catch {
        // 이름을 못 읽어도 대화는 계속할 수 있다
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [serviceId]);

  useEffect(() => {
    // 대화 영역 안에서만 맨 아래로 내린다. 위쪽 안내문과 입력창은 화면에 그대로 둔다 (D-67).
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [history, pending, status]);

  async function run(next: ChatMessage[]) {
    const id = ++runId.current;
    setHistory(next);
    setPending("");
    setStatus("loading");
    const fail = () => {
      if (id === runId.current) setStatus("error");
    };
    try {
      const body = buildChatRequest(next, readProfile().profile, serviceId);
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        fail();
        return;
      }
      const result = await readChatStream(res, (text) => {
        if (id !== runId.current) return;
        setPending(text);
        setStatus("streaming");
      });
      if (id !== runId.current) return;
      if (!result.ok || result.text.trim() === "") {
        setPending(result.text);
        fail();
        return;
      }
      setHistory((h) => [...h, { role: "assistant", content: result.text }]);
      setPending("");
      setStatus("idle");
    } catch {
      fail();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (busy || text === "") return;
    setInput("");
    void run([...history, { role: "user", content: text }]);
  }

  function onRetry() {
    // 마지막 사용자 질문을 그대로 다시 보낸다.
    const lastUser = history.length - 1;
    if (busy || history[lastUser]?.role !== "user") return;
    void run(history.slice(0, lastUser + 1));
  }

  function onBack() {
    // 이전 화면(메인 또는 상세)으로 돌아간다. 기록이 없으면 메인으로 간다.
    if (window.history.length > 1) router.back();
    else router.replace("/");
  }

  const sendDisabled = busy || input.trim() === "";

  return (
    <section className="chat" data-testid="chat-area">
      {/* 위쪽 고정 안내 (D-67). 아래쪽은 layout의 footer(D-63). 역할을 구분해 스크린리더가 둘을 같은 것으로 읽지 않게 한다. 포커스를 받지 않는다. */}
      <div role="note" className="chat-top-notice" data-testid="chat-top-notice">
        {DISCLAIMER}
      </div>
      <div className="chat-head">
        <button type="button" className="chat-back" onClick={onBack}>
          {CHAT_BACK_LABEL}
        </button>
        <h1 className="page-title">{CHAT_TITLE}</h1>
      </div>
      {serviceId && serviceName && <p className="chat-context">{chatServiceContextText(serviceName)}</p>}

      <div ref={logRef} className="chat-log" role="log" aria-busy={busy}>
        {history.length === 0 && status === "idle" && <p className="chat-intro">{CHAT_INTRO_TEXT}</p>}
        {history.map((m, i) =>
          m.role === "user" ? (
            <p key={i} className="chat-msg chat-msg--user">
              {m.content}
            </p>
          ) : (
            <div key={i} className="chat-msg chat-msg--assistant">
              <AnswerText text={m.content} />
            </div>
          ),
        )}
        {pending !== "" && (
          <div className="chat-msg chat-msg--assistant">
            <AnswerText text={pending} />
          </div>
        )}
        {status === "loading" && <Loading />}
        {status === "error" && <ErrorNotice onRetry={onRetry} />}
      </div>

      <form className="chat-form" onSubmit={onSubmit}>
        <label htmlFor="chat-input" className="chat-label">
          {CHAT_INPUT_LABEL}
        </label>
        <div className="chat-form-row">
          <input
            id="chat-input"
            type="text"
            className="chat-input"
            value={input}
            maxLength={MAX_MESSAGE_CHARS}
            placeholder={CHAT_INPUT_PLACEHOLDER}
            autoComplete="off"
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn" aria-disabled={sendDisabled}>
            {CHAT_SEND_LABEL}
          </button>
        </div>
      </form>
    </section>
  );
}
