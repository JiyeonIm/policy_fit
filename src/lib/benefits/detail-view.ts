// 상세 화면 필드 매핑 (SPEC 7.1). 순수 함수라 fs를 쓰지 않으며 클라이언트에서도 import한다.
// 값이 비어 있거나 공백뿐이거나 "해당없음"이면 그 항목은 결과에서 뺀다.
// 줄바꿈은 건드리지 않는다(표시 쪽에서 CSS white-space로 보존). 신청기한은 날짜로 해석하지 않는다 (D-41).

export type RawFields = Record<string, unknown> | null | undefined;

export type LabeledText = { label: string; text: string };

export type DetailView = {
  support: string | null;
  target: string | null;
  criteria: string | null;
  method: string | null;
  deadline: string | null;
  documents: LabeledText[];
  agency: string | null;
  contact: string | null;
  laws: LabeledText[];
  officialUrl: string | null;
  applyUrl: string | null;
};

// 공백 차이("해당 없음")까지 같은 값으로 본다.
function isNone(s: string): boolean {
  return s.replace(/\s+/g, "") === "해당없음";
}

// 사용할 수 있는 문자열이면 원문 그대로, 아니면 null.
export function usableText(v: unknown): string | null {
  if (typeof v !== "string") return null;
  if (v.trim() === "") return null;
  if (isNone(v)) return null;
  return v;
}

// 앞에서부터 처음으로 사용할 수 있는 값.
function firstUsable(...vals: unknown[]): string | null {
  for (const v of vals) {
    const t = usableText(v);
    if (t !== null) return t;
  }
  return null;
}

// 외부 링크는 http(s)만 허용한다 (javascript: 같은 스킴 차단).
export function usableUrl(v: unknown): string | null {
  const t = usableText(v);
  if (t === null) return null;
  const u = t.trim();
  return /^https?:\/\/\S+$/i.test(u) ? u : null;
}

function labeled(src: RawFields, keys: readonly string[]): LabeledText[] {
  const out: LabeledText[] = [];
  for (const k of keys) {
    const text = usableText(src?.[k]);
    if (text !== null) out.push({ label: k, text });
  }
  return out;
}

export const DOCUMENT_KEYS = ["구비서류", "본인확인필요구비서류", "공무원확인구비서류"] as const;
export const LAW_KEYS = ["법령", "행정규칙", "자치법규"] as const;

export function buildDetailView(list: RawFields, detail: RawFields): DetailView {
  return {
    support: firstUsable(detail?.지원내용, list?.지원내용),
    target: firstUsable(detail?.지원대상, list?.지원대상),
    criteria: firstUsable(detail?.선정기준),
    method: firstUsable(detail?.신청방법),
    // detail이 null이면 목록의 신청기한 원문을 쓴다.
    deadline: firstUsable(detail?.신청기한, list?.신청기한),
    documents: labeled(detail, DOCUMENT_KEYS),
    agency: firstUsable(detail?.접수기관명, list?.접수기관),
    contact: firstUsable(detail?.문의처, list?.전화문의),
    laws: labeled(detail, LAW_KEYS),
    officialUrl: usableUrl(list?.상세조회URL),
    applyUrl: usableUrl(detail?.온라인신청사이트URL),
  };
}
