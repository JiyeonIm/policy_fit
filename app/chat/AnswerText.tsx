import Link from "next/link";
import type { ReactNode } from "react";
import { parseAnswer, type Inline } from "../../lib/chat/render.ts";

// 답변 텍스트를 React 요소로 그린다. HTML은 해석하지 않고 문자열은 모두 텍스트 노드로 들어간다 (D-63).
function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text":
        return n.text;
      case "bold":
        return <strong key={i}>{renderInline(n.children)}</strong>;
      case "internal":
        return (
          <Link key={i} href={n.href}>
            {n.label}
          </Link>
        );
      case "external":
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer">
            {n.label}
          </a>
        );
    }
  });
}

export function AnswerText({ text }: { text: string }) {
  return (
    <div className="chat-answer">
      {parseAnswer(text).map((b, i) =>
        b.type === "list" ? (
          <ul key={i}>
            {b.items.map((item, j) => (
              <li key={j}>{renderInline(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{renderInline(b.children)}</p>
        ),
      )}
    </div>
  );
}
