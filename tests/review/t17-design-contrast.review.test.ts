import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
function block(src: string, open: number): string {
  let d = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === "{") d++;
    else if (src[i] === "}" && --d === 0) return src.slice(open + 1, i);
  }
  throw new Error("unclosed");
}
const vars = (b: string) => Object.fromEntries([...b.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const light = vars(block(css, css.indexOf(":root {") + 6));
const dm = css.indexOf("@media (prefers-color-scheme: dark)");
const dmb = block(css, css.indexOf("{", dm));
const dark = { ...light, ...vars(block(dmb, dmb.indexOf(":root {") + 6)) };
const lum = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const cr = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// 독립 선정: 기존 테스트가 다루지 않은 조합
const EXTRA: [string, string][] = [
  ["--sub", "--info-bg"], ["--link", "--info-bg"], ["--text", "--badge-unmet-bg"],
  ["--error-ink", "--badge-unmet-bg"], ["--sub", "--bubble-user"], ["--link", "--bubble-user"],
  ["--link", "--warn-bg"], ["--sub", "--warn-bg"], ["--error-ink", "--info-bg"],
  ["--text", "--disabled-bg"], ["--error-ink", "--warn-bg"],
];
describe("T-17 추가 대비 쌍", () => {
  for (const [name, v] of [["light", light], ["dark", dark]] as const)
    for (const [f, b] of EXTRA) it(`${name} ${f} on ${b}`, () => expect(cr(v[f], v[b])).toBeGreaterThanOrEqual(4.5));
  for (const [name, v] of [["light", light], ["dark", dark]] as const) {
    it(`${name} 포커스 링(--link)이 배경/카드/선택칩 위 3:1 이상`, () => {
      for (const b of ["--bg", "--surface", "--selected-bg", "--info-bg"]) expect(cr(v["--link"], v[b])).toBeGreaterThanOrEqual(3);
    });
    it(`${name} 컨트롤 테두리 3:1 이상 (surface)`, () => expect(cr(v["--control-border"], v["--surface"])).toBeGreaterThanOrEqual(3));
    it(`${name} 모든 색 변수가 6자리 hex 또는 비색`, () => {
      for (const [k, val] of Object.entries(v)) if (/^--(bg|surface|text|sub|link|primary|.*-ink|.*-bg|.*-border)$/.test(k)) expect(val).toMatch(/^#[0-9a-f]{6}$/i);
    });
  }
  it("다크 블록이 라이트와 같은 변수 이름을 모두 재정의(누락 없음)", () => {
    const dk = Object.keys(vars(block(dmb, dmb.indexOf(":root {") + 6)));
    for (const k of Object.keys(light)) if (/color|ink|bg|border|text|sub|link|primary|error|surface/.test(k)) expect(dk, k).toContain(k);
  });
  it("outline none/0 없음, 16px 미만 font-size 없음, 외부 URL 없음", () => {
    expect(css).not.toMatch(/outline\s*:\s*(none|0)\b/);
    for (const m of css.matchAll(/font-size\s*:\s*([\d.]+)(px|rem)/g)) expect(parseFloat(m[1]) * (m[2] === "rem" ? 16 : 1)).toBeGreaterThanOrEqual(16);
    expect(css).not.toMatch(/https?:\/\/|@import|@font-face|url\(/);
  });
});
