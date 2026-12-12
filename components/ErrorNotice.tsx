"use client";

import { useRouter } from "next/navigation";
import { ERROR_TEXT, RETRY_LABEL } from "./messages";

// onRetry가 없으면 현재 경로를 다시 불러온다 (서버 컴포넌트에서 쓸 때).
export function ErrorNotice({ onRetry }: { onRetry?: () => void }) {
  const router = useRouter();
  return (
    <div className="status-box status-box--error" role="alert">
      <p>{ERROR_TEXT}</p>
      <button type="button" className="btn" onClick={onRetry ?? (() => router.refresh())}>
        {RETRY_LABEL}
      </button>
    </div>
  );
}
