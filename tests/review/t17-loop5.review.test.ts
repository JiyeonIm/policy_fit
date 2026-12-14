import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("T-17 loop5 independent static checks", () => {
  it("every font-size is >= 16px", () => {
    const vals = [...css.matchAll(/font-size\s*:\s*([^;]+);/g)].map((m) => m[1].trim());
    expect(vals.length).toBeGreaterThan(0);
    for (const v of vals) {
      if (v === "inherit") continue;
      const m = /^([\d.]+)(px|rem)$/.exec(v);
      expect(m, v).not.toBeNull();
      const px = m![2] === "rem" ? parseFloat(m![1]) * 16 : parseFloat(m![1]);
      expect(px, v).toBeGreaterThanOrEqual(16);
    }
  });
  it("no outline removal", () => {
    expect(css).not.toMatch(/outline\s*:\s*(none|0)\s*[;!]/);
  });
  it("no external resources", () => {
    expect(css).not.toMatch(/https?:\/\/|@import|@font-face|url\(/);
  });
  it("forbidden raw colors not used as text color", () => {
    for (const m of css.matchAll(/(?:^|[;{\s])color\s*:\s*([^;]+);/g)) {
      expect(m[1]).not.toMatch(/#16A34A|#F59E0B|#94A3B8/i);
    }
  });
  it("200px media query exists and keeps font >= 16px", () => {
    const i = css.indexOf("@media (max-width: 200px)");
    expect(i).toBeGreaterThan(-1);
    const block = css.slice(i);
    for (const m of block.matchAll(/font-size\s*:\s*([\d.]+)(px|rem)/g)) {
      expect(m[2] === "rem" ? +m[1] * 16 : +m[1]).toBeGreaterThanOrEqual(16);
    }
  });
});
