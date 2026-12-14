import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "../../src/lib/ai/prompt.ts";
import { MAX_TOOL_CALLS } from "../../src/lib/ai/config.ts";
import { emptyProfile } from "../../src/lib/profile/index.ts";
import { DISCLAIMER } from "../../src/components/messages.ts";

async function prompt(profile = emptyProfile(), serviceId?: string) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "t16-"));
  return buildSystemPrompt({ profile, filePath: path.join(dir, "b.json"), serviceId } as never);
}

describe("T-16 프롬프트 독립 검증", () => {
  it("빈 프로필에서도 4번 항목과 규칙이 유지된다", async () => {
    const p = await prompt();
    const lines = p.split("\n");
    const idx = lines.findIndex((l) => l.startsWith("4. "));
    expect(idx).toBeGreaterThan(-1);
    for (const n of [1, 2, 3, 5, 6, 7]) expect(lines.some((l) => l.startsWith(`${n}. `))).toBe(true);
    expect(lines.filter((l) => l.startsWith("4. ")).length).toBe(1);
  });
  it("판정 라벨 3종, 5회 상한, 자격확정/대행 금지", async () => {
    const p = await prompt();
    for (const s of ["충족", "미충족", "추가 확인 필요", `${MAX_TOOL_CALLS}`, "확정하지 않고", "대행하지 않는다", "공식 링크"]) expect(p).toContain(s);
  });
  it("예외 (a)(b)(c)와 되풀이 금지가 같은 항목 안에 있다", async () => {
    const p = await prompt();
    const r = p.split("\n").find((l) => l.startsWith("4. "))!;
    expect(r).toMatch(/되풀이하지 않는다/);
    for (const k of ["(a)", "(b)", "(c)"]) expect(r).toContain(k);
    expect(r.indexOf("되풀이하지 않는다")).toBeLessThan(r.indexOf("(a)"));
  });
  it("프롬프트에 안내 문구 전체나 표식 문구, 키가 없다", async () => {
    const p = await prompt();
    expect(p).not.toContain(DISCLAIMER);
    expect(p).not.toMatch(/sk-ant|ANTHROPIC_API_KEY|DATA_GO_KR/);
  });
});
