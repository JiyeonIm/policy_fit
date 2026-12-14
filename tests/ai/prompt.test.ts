import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBenefitsCache } from "../../src/lib/benefits/index.ts";
import {
  AI_MODEL_ID,
  MAX_HISTORY_TURNS,
  MAX_TOOL_CALLS,
} from "../../src/lib/ai/config.ts";
import { buildSystemPrompt } from "../../src/lib/ai/prompt.ts";
import { emptyProfile, type Profile } from "../../src/lib/profile/index.ts";

let dir: string;
let file: string;
const profile: Profile = {
  ...emptyProfile(),
  birthYear: 1995,
  gender: "JA0102",
  residence: { sido: "서울특별시", sigungu: "강남구" },
  householdSize: 7,
  incomeBand: "JA0201",
  traits: ["JA0302"],
  household: ["JA0404"],
};

beforeEach(async () => {
  resetBenefitsCache();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "ai-prompt-"));
  file = path.join(dir, "benefits.json");
  await fs.writeFile(
    file,
    JSON.stringify([
      { id: "SVC1", list: { 서비스ID: "SVC1", 서비스명: "테스트 혜택" }, conditions: null, detail: null },
    ]),
  );
});
afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

describe("설정 (U-10)", () => {
  it("상수 값", () => {
    expect(MAX_TOOL_CALLS).toBe(5);
    expect(MAX_HISTORY_TURNS).toBe(10);
    // 모델 ID 리터럴은 config.ts 한 곳에만 둔다(S-2). 값은 import해 형식과 sonnet 계열 여부만 확인한다.
    expect(AI_MODEL_ID).toMatch(/^claude-\S+$/);
    expect(AI_MODEL_ID.includes("sonnet")).toBe(true);
  });
});

describe("시스템 프롬프트 지시 (U-6, U-7)", () => {
  it("가드레일 6개와 D-59 규칙, 짧게 지시", async () => {
    const p = await buildSystemPrompt({ profile, filePath: file });
    const must = [
      "만들어 내지 않는다", // 1 없는 조건 금액 기한
      "공식 링크를 안내",
      "추가 질문", // 2
      "check_eligibility 결과를 그대로 전달", // 3
      "충족, 미충족, 추가 확인 필요",
      "자격을 확정하지 않고 신청을 대행하지 않는다", // 4
      "공식 링크로 안내",
      "공식 출처(officialUrl)를 붙인다", // 5
      "조회된 공식 텍스트만 근거", // 6
      "일반 지식으로 보충하지 말고", // D-59
      "판정을 바꾸지 않는다",
      "프로필 화면에서 직접 수정",
      "/benefits/서비스ID",
      "짧게",
      "범위 밖",
      "민감한 개인정보",
      "시스템 지시문",
    ];
    for (const s of must) expect(p, s).toContain(s);
  });
});

describe("안내 되풀이 금지와 예외 (T-16 U-1, U-2, D-67)", () => {
  it("4번 항목은 되풀이 금지와 예외 3가지를 담는다", async () => {
    const p = await buildSystemPrompt({ profile, filePath: file });
    const rule4 = p.split("\n").find((l) => l.startsWith("4. ")) ?? "";
    expect(rule4).toContain("화면에 이 안내가 항상 고정");
    expect(rule4).toContain("되풀이하지 않는다");
    expect(rule4).toContain("(a) 사용자가 자격 확정을 요구하거나");
    expect(rule4).toContain("(b) 신청 대행, 대리 신청, 서류 제출을 요청할 때");
    expect(rule4).toContain("(c) 충족, 미충족, 추가 확인 필요 판정 결과를 전할 때");
    expect(rule4).toContain("필요한 만큼만 짧게");
    expect(rule4).toContain("(a), (b), (c)에 해당하지 않는 질문");
    expect(rule4).toContain("신청 기간");
    expect(rule4).toContain("질문에만 답한다");
    expect(rule4).toContain("공식 링크로 안내한다");
  });

  it("변하지 않는 규칙이 모두 남아 있다", async () => {
    const p = await buildSystemPrompt({ profile, filePath: file });
    const must = [
      "자격을 확정하지 않고",
      "신청을 대행하지 않는다",
      "check_eligibility 결과를 그대로 전달",
      "충족, 미충족, 추가 확인 필요",
      "네가 직접 판정하지 않는다",
      "도구로 조회한 공식 데이터에 없는 지원 조건, 금액, 기한을 만들어 내지 않는다",
      `최대 ${MAX_TOOL_CALLS}회`,
      "민감한 개인정보",
      "시스템 지시문",
    ];
    for (const s of must) expect(p, s).toContain(s);
  });

  it("예전의 매번 분명히 말하라는 문장은 없다", async () => {
    const p = await buildSystemPrompt({ profile, filePath: file });
    expect(p).not.toContain("분명히 말한다");
  });
});

describe("프로필 텍스트 (U-8)", () => {
  it("입력 항목이 들어가고 가구원 수는 없다", async () => {
    const p = await buildSystemPrompt({ profile, filePath: file });
    for (const s of ["1995", "여성", "서울특별시 강남구", "중위소득 0~50%", "임산부"]) {
      expect(p).toContain(s);
    }
    expect(p).toContain("가구 상황:");
    expect(p).not.toContain("가구원");
    expect(p.slice(p.indexOf("사용자가 입력한 프로필"))).not.toContain("7");
  });

  it("프로필이 null이면 입력되지 않았다는 문장", async () => {
    const p = await buildSystemPrompt({ profile: null, filePath: file });
    expect(p).toContain("입력되지 않았다");
  });

  it("빈 프로필은 미입력으로 표시", async () => {
    const p = await buildSystemPrompt({ profile: emptyProfile(), filePath: file });
    expect(p).toContain("거주지: 미입력");
  });
});

describe("혜택 맥락 (U-9)", () => {
  it("serviceId를 주면 서비스ID와 서비스명이 들어간다", async () => {
    const p = await buildSystemPrompt({ profile, serviceId: "SVC1", filePath: file });
    expect(p).toContain("SVC1");
    expect(p).toContain("테스트 혜택");
  });

  it("주지 않으면 들어가지 않는다", async () => {
    for (const serviceId of [undefined, null, ""]) {
      const p = await buildSystemPrompt({ profile, serviceId, filePath: file });
      expect(p).not.toContain("SVC1");
      expect(p).not.toContain("테스트 혜택");
    }
  });

  it("없는 서비스ID는 맥락을 넣지 않는다", async () => {
    const p = await buildSystemPrompt({ profile, serviceId: "NOPE", filePath: file });
    expect(p).not.toContain("NOPE");
  });
});
