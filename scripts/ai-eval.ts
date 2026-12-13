// AI 환각 평가 실행 (T-15h, D-66).
// 사용: node --env-file=.env.local scripts/ai-eval.ts [--only Q01,Q05] [--repeat N] [--out experiments/ai-eval]
// 기본은 25개 질문을 1회씩 실행한다. --only를 쓰면 결과를 RESULT.partial.md로 쓴다.
// 종료 코드: 0 = 위반·오류 없음, 1 = 위반 또는 오류가 있음, 2 = 실행 전 입력 오류.
// API 키는 환경변수에서만 읽고(어댑터) 출력하지 않는다. 앱 코드(app/)에서 import하지 않는다.
import { registerHooks } from "node:module";

// lib/benefits의 일부 파일은 확장자 없는 상대 import를 쓴다(Next 번들러용). 앱 코드를 고치지 않고
// 이 스크립트 안에서만 "./load" 같은 경로를 ".ts"로 해석한다(tsx 없이 Node 직접 실행 규칙 유지).
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (e) {
      if (specifier.startsWith(".") && !/\.[cm]?[jt]s$|\.json$/.test(specifier)) return nextResolve(specifier + ".ts", context);
      throw e;
    }
  },
});

// 훅을 등록한 뒤에 가져와야 하므로 정적 import 대신 동적 import를 쓴다.
const { loadKnownServiceIds, runEval, writeResult } = await import("./ai-eval-run.ts");
const { QUESTIONS } = await import("./ai-eval-questions.ts");

const MAX_REPEAT = 10;

function argValue(args: string[], name: string): string | null {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] ?? "") : null;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const onlyArg = argValue(args, "--only");
  const repeatArg = argValue(args, "--repeat");
  const outDir = argValue(args, "--out") || "experiments/ai-eval";

  const repeat = repeatArg === null ? 1 : Number(repeatArg);
  if (!Number.isInteger(repeat) || repeat < 1 || repeat > MAX_REPEAT) {
    process.stderr.write(`--repeat는 1~${MAX_REPEAT}의 정수여야 합니다.\n`);
    return 2;
  }
  let questions = QUESTIONS;
  if (onlyArg !== null) {
    const ids = onlyArg.split(",").map((s) => s.trim()).filter(Boolean);
    const unknown = ids.filter((id) => !QUESTIONS.some((q) => q.id === id));
    if (ids.length === 0 || unknown.length > 0) {
      process.stderr.write(`--only에 알 수 없는 질문 ID가 있습니다: ${unknown.join(", ") || "(비어 있음)"}\n`);
      return 2;
    }
    questions = QUESTIONS.filter((q) => ids.includes(q.id));
  }
  // 모델을 부르는 질문이 하나라도 있는데 키가 없으면 라이브 실행을 생략한다. 키 값은 출력하지 않는다.
  if (!process.env.ANTHROPIC_API_KEY && questions.some((q) => !q.expectError)) {
    process.stderr.write("ANTHROPIC_API_KEY가 없어 라이브 실행을 생략합니다 (.env.local).\n");
    return 2;
  }

  const known = await loadKnownServiceIds();
  if (known === null) process.stderr.write("data/benefits.json이 없어 링크 존재 검사를 건너뜁니다.\n");

  const outcomes = await runEval(questions, repeat, {
    knownServiceIds: known,
    onProgress: (line) => process.stdout.write(line + "\n"),
  });
  const file = await writeResult(outcomes, { outDir, repeat, partial: onlyArg !== null });
  const violations = outcomes.reduce((n, o) => n + o.violations.length, 0);
  const errors = outcomes.filter((o) => o.error).length;
  const tokensIn = outcomes.reduce((n, o) => n + o.usage.inputTokens, 0);
  const tokensOut = outcomes.reduce((n, o) => n + o.usage.outputTokens, 0);
  process.stdout.write(`토큰 입력 ${tokensIn}, 출력 ${tokensOut}. 위반 ${violations}건, 오류 ${errors}건.\n쓴 파일: ${file}\n`);
  return violations > 0 || errors > 0 ? 1 : 0;
}

process.exitCode = await main();
