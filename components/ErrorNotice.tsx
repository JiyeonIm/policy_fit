"use client";

import { useRouter } from "next/navigation";
import { ERROR_TEXT, RETRY_LABEL } from "./messages";
import { StatusIcon } from "./StatusIcon";

// onRetry가 없으면 현재 경로를 다시 불러온다 (서버 컴포넌트에서 쓸 때).
// heading이 true면 화면에 제목이 없는 상태에서 오류 문구가 제목(h1)이 된다.
export function ErrorNotice({ onRetry, heading = false }: { onRetry?: () => void; heading?: boolean }) {
  const router = useRouter();
  return (
    <div className="status-box status-box--error" role="alert">
      <StatusIcon kind="error" />
      {heading ? <h1 className="status-heading">{ERROR_TEXT}</h1> : <p>{ERROR_TEXT}</p>}
      <button type="button" className="btn" onClick={onRetry ?? (() => router.refresh())}>
        {RETRY_LABEL}
      </button>
    </div>
  );
}
