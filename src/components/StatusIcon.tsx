import type { ReactNode } from "react";

// 상태 화면의 단순 아이콘(장식, aria-hidden). 이미지 파일 없이 인라인 SVG와 CSS만 쓴다.
type Kind = "loading" | "error" | "empty" | "notfound";

const PATHS: Record<Exclude<Kind, "loading">, ReactNode> = {
  error: <path d="M12 5v9M12 18.5h.01" />,
  empty: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5l5 5" />
    </>
  ),
  notfound: <path d="M7 7l10 10M17 7L7 17" />,
};

export function StatusIcon({ kind }: { kind: Kind }) {
  if (kind === "loading") {
    return <span className="spinner" aria-hidden="true" />;
  }
  return (
    <span className={`status-icon status-icon--${kind}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        {PATHS[kind]}
      </svg>
    </span>
  );
}
