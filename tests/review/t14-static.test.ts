import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(d: string): string[] {
  return readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = walk("src/app");
const tsx = files.filter((f) => f.endsWith(".tsx"));
const css = files.filter((f) => f.endsWith(".css"));

describe("T-14 static a11y", () => {
  it("S-3: outline none 단독 사용 없음", () => {
    for (const f of css) expect(readFileSync(f, "utf8")).not.toMatch(/outline\s*:\s*(none|0)\b/);
  });
  it("S-3: focus-visible 규칙이 있음", () => {
    expect(css.map((f) => readFileSync(f, "utf8")).join("")).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px/);
  });
  it("S-2: img 태그 없음 또는 alt 있음", () => {
    for (const f of tsx) {
      const m = readFileSync(f, "utf8").match(/<img\b[^>]*>/g) ?? [];
      for (const t of m) expect(t).toMatch(/\balt=/);
    }
  });
  it("S-4: router push/replace 에 profile 쿼리 없음", () => {
    for (const f of tsx) expect(readFileSync(f, "utf8")).not.toMatch(/\?[a-zA-Z]+=\$\{[^}]*profile/);
  });
  it("aria-labelledby 가 가리키는 id 접두어가 describedby와 일치", () => {
    const s = readFileSync("src/app/MainList.tsx", "utf8");
    for (const suf of ["-b", "-n", "-s", "-t", "-d", "-a"]) expect(s).toContain("${base}" + suf);
  });
});
