// 상담 답변 텍스트를 화면 조각으로 바꾸는 순수 함수 (D-63).
// 지원 범위는 굵게(**), 글머리 목록(-), 링크 [이름](주소)뿐이다. HTML은 해석하지 않고 모두 일반 텍스트다.
// 링크는 /benefits/{서비스ID} (앱 내부)와 http(s) (외부)만 허용하고, 그 밖의 주소는 원문 그대로 일반 텍스트로 둔다.

export type Inline =
  | { type: "text"; text: string }
  | { type: "bold"; children: Inline[] }
  | { type: "internal"; label: string; href: string }
  | { type: "external"; label: string; href: string };

export type Block =
  | { type: "paragraph"; children: Inline[] }
  | { type: "list"; items: Inline[][] };

const INTERNAL_PATH = /^\/benefits\/[A-Za-z0-9_-]+$/;

export function classifyHref(href: string): "internal" | "external" | null {
  if (INTERNAL_PATH.test(href)) return "internal";
  if (!/^https?:\/\//i.test(href)) return null;
  try {
    const url = new URL(href);
    if ((url.protocol === "http:" || url.protocol === "https:") && url.hostname !== "") {
      return "external";
    }
  } catch {
    // 주소로 읽을 수 없으면 링크로 만들지 않는다
  }
  return null;
}

const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;

function pushText(out: Inline[], text: string) {
  if (text === "") return;
  const last = out[out.length - 1];
  if (last && last.type === "text") last.text += text;
  else out.push({ type: "text", text });
}

// 굵게 안에서는 링크만 해석한다.
function parseLinks(text: string): Inline[] {
  const out: Inline[] = [];
  let pos = 0;
  for (const m of text.matchAll(LINK)) {
    const start = m.index ?? 0;
    pushText(out, text.slice(pos, start));
    const kind = classifyHref(m[2]);
    if (kind) out.push({ type: kind, label: m[1], href: m[2] });
    else pushText(out, m[0]);
    pos = start + m[0].length;
  }
  pushText(out, text.slice(pos));
  return out;
}

const BOLD = /\*\*([^*\n]+?)\*\*/g;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let pos = 0;
  for (const m of text.matchAll(BOLD)) {
    const start = m.index ?? 0;
    for (const n of parseLinks(text.slice(pos, start))) appendInline(out, n);
    out.push({ type: "bold", children: parseLinks(m[1]) });
    pos = start + m[0].length;
  }
  for (const n of parseLinks(text.slice(pos))) appendInline(out, n);
  return out;
}

function appendInline(out: Inline[], n: Inline) {
  if (n.type === "text") pushText(out, n.text);
  else out.push(n);
}

const LIST_LINE = /^\s*-\s+(.*)$/;

export function parseAnswer(text: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: Inline[][] | null = null;

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", children: parseInline(paragraph.join("\n")) });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      blocks.push({ type: "list", items: list });
      list = null;
    }
  };

  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const item = LIST_LINE.exec(line);
    if (item) {
      flushParagraph();
      list ??= [];
      list.push(parseInline(item[1]));
    } else if (line.trim() === "") {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();
  return blocks;
}
