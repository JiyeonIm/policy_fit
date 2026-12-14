import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// T-17 U-2: app/globals.css의 색 토큰 쌍이 라이트와 다크 모두 WCAG 4.5:1 이상인지 검사한다.
// 값은 상수로 두지 않고 globals.css에서 읽는다(CSS와 테스트가 어긋나지 않게).

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");

function stripComments(s: string): string {
  return s.replace(/\/\*[\s\S]*?\*\//g, "");
}

// 중괄호 짝을 맞춰 블록 본문을 꺼낸다.
function blockAt(src: string, openIndex: number): string {
  let depth = 0;
  for (let i = openIndex; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) return src.slice(openIndex + 1, i);
    }
  }
  throw new Error("블록이 닫히지 않았다");
}

function parseVars(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const clean = stripComments(css);
const lightBody = blockAt(clean, clean.indexOf(":root {") + ":root ".length);
const darkMedia = clean.indexOf("@media (prefers-color-scheme: dark)");
const darkMediaBody = blockAt(clean, clean.indexOf("{", darkMedia));
const darkBody = blockAt(darkMediaBody, darkMediaBody.indexOf(":root {") + ":root ".length);

const light = parseVars(lightBody);
const dark = { ...light, ...parseVars(darkBody) };

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`6자리 hex 색이 아니다: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// [글자 변수, 바탕 변수]. 화면에서 실제로 글자가 바탕 위에 놓이는 조합만 적는다.
const PAIRS: [string, string, string][] = [
  ["본문/페이지", "--text", "--bg"],
  ["본문/카드", "--text", "--surface"],
  ["본문/안내 박스", "--text", "--info-bg"],
  ["본문/경고 박스", "--text", "--warn-bg"],
  ["본문/선택된 칩", "--text", "--selected-bg"],
  ["본문/사용자 말풍선", "--text", "--bubble-user"],
  ["보조 글자/페이지", "--sub", "--bg"],
  ["보조 글자/카드", "--sub", "--surface"],
  ["보조 글자/선택된 칩", "--sub", "--selected-bg"],
  ["링크/페이지", "--link", "--bg"],
  ["링크/카드", "--link", "--surface"],
  ["링크/선택된 칩", "--link", "--selected-bg"],
  ["주요 버튼 글자/바탕", "--on-primary", "--primary"],
  ["보조 버튼 글자/바탕", "--link", "--surface"],
  ["비활성 버튼 글자/바탕", "--disabled-ink", "--disabled-bg"],
  ["오류 글자/페이지", "--error-ink", "--bg"],
  ["오류 글자/카드", "--error-ink", "--surface"],
  ["배지 충족", "--badge-met-ink", "--badge-met-bg"],
  ["배지 추가 확인 필요", "--badge-check-ink", "--badge-check-bg"],
  ["배지 미충족", "--badge-unmet-ink", "--badge-unmet-bg"],
];

describe("색 대비 (WCAG 4.5:1)", () => {
  for (const [mode, vars] of [
    ["라이트", light],
    ["다크", dark],
  ] as const) {
    describe(mode, () => {
      for (const [name, fg, bg] of PAIRS) {
        it(`${name} (${fg} on ${bg})`, () => {
          expect(vars[fg], `${fg} 정의`).toBeDefined();
          expect(vars[bg], `${bg} 정의`).toBeDefined();
          expect(contrast(vars[fg], vars[bg])).toBeGreaterThanOrEqual(4.5);
        });
      }
    });
  }

  it("대비 계산식이 알려진 값과 맞는다", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(contrast("#0b5bd3", "#ffffff")).toBeCloseTo(6.08, 1);
  });
});

describe("시안 원색을 글자색으로 쓰지 않는다", () => {
  const FORBIDDEN = ["#16a34a", "#f59e0b", "#94a3b8"]; // Success, Warning, Muted

  // 글자색(color) 선언의 값(var 참조는 라이트와 다크 값으로 풀어서)을 모은다. background-color 등은 제외.
  const colorValues: string[] = [];
  for (const m of clean.matchAll(/(?<![\w-])color\s*:\s*([^;}]+)[;}]/g)) {
    const raw = m[1].trim();
    const v = /^var\((--[\w-]+)\)$/.exec(raw);
    if (v) {
      colorValues.push(light[v[1]] ?? "", dark[v[1]] ?? "");
    } else {
      colorValues.push(raw);
    }
  }

  it("color 선언이 있다 (파싱 확인)", () => {
    expect(colorValues.length).toBeGreaterThan(10);
  });

  it("color 값에 Success, Warning, Muted 원색이 없다", () => {
    for (const value of colorValues) {
      expect(FORBIDDEN).not.toContain(value.toLowerCase());
    }
  });

  it("글자색으로 쓰이는 변수 값에도 원색이 없다", () => {
    const textVars = ["--text", "--sub", "--link", "--on-primary", "--error-ink", "--disabled-ink",
      "--badge-met-ink", "--badge-check-ink", "--badge-unmet-ink"];
    for (const vars of [light, dark]) {
      for (const name of textVars) expect(FORBIDDEN).not.toContain(vars[name].toLowerCase());
    }
  });

  it("시안 원색은 흰 배경에서 4.5:1 미만이다 (글자로 쓰면 안 되는 근거)", () => {
    for (const hex of FORBIDDEN) expect(contrast(hex, "#ffffff")).toBeLessThan(4.5);
  });
});

describe("글자 크기와 포커스 규칙 (정적 검사)", () => {
  it("font-size가 모두 1rem(16px) 이상이거나 상속이다", () => {
    for (const m of clean.matchAll(/font-size\s*:\s*([^;}]+)[;}]/g)) {
      const v = m[1].trim();
      if (v === "inherit") continue;
      const rem = /^([\d.]+)rem$/.exec(v);
      const px = /^([\d.]+)px$/.exec(v);
      expect(rem || px, `알 수 없는 단위: ${v}`).toBeTruthy();
      const px16 = rem ? Number(rem[1]) * 16 : Number(px![1]);
      expect(px16, v).toBeGreaterThanOrEqual(16);
    }
  });

  it("포커스 윤곽선을 없애는 규칙이 없다", () => {
    expect(clean).not.toMatch(/outline\s*:\s*(none|0)\b/);
  });

  it("외부 주소, 웹폰트, 이미지 URL이 없다", () => {
    expect(clean).not.toMatch(/https?:\/\/|@import|@font-face|url\(/);
  });
});
