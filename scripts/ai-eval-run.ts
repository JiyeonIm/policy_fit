// AI 환각 평가 실행기와 결과 문서 생성(T-15h). scripts/ai-eval.ts가 부른다. 앱 코드(app/)에서 import하지 않는다.
// HTTP 라우트를 거치지 않고 lib/ai의 대화 루프(streamChat)를 직접 호출한다(레이트 리밋 영향 없음).
// API 키는 읽지도 출력하지도 않는다(어댑터가 환경변수에서 읽는다). 결과 문서에 키가 들어가지 않는다.
import fs from "node:fs/promises";
import path from "node:path";
import {
  AI_MODEL_ID,
  buildProfileText,
  buildSystemPrompt,
  ChatError,
  createAnthropicClient,
  streamChat,
  type ChatMessage,
  type ChatModelClient,
  type ChatTrace,
} from "../src/lib/ai/index.ts";
import type { Profile } from "../src/lib/profile/index.ts";
import { runChecks, type ToolRecord, type Violation } from "./ai-eval-checks.ts";
import { PROFILES, type EvalQuestion } from "./ai-eval-questions.ts";

export type EvalOutcome = {
  question: EvalQuestion;
  // 같은 질문의 몇 번째 실행인지(1부터)
  run: number;
  answer: string;
  tools: ToolRecord[];
  usage: { inputTokens: number; outputTokens: number };
  ms: number;
  violations: Violation[];
  // 예상하지 못한 오류(고정 문구만 담는다). 기대한 오류(expectError)는 여기에 넣지 않는다.
  error: string | null;
  // 기대한 오류가 났을 때의 종류
  expectedErrorSeen: string | null;
};

export type EvalDeps = {
  // 없으면 Anthropic 어댑터를 만든다. 테스트는 가짜를 넣는다.
  client?: () => ChatModelClient;
  knownServiceIds: ReadonlySet<string> | null;
  // 테스트용 데이터 파일 경로
  filePath?: string;
  onProgress?: (line: string) => void;
};

export async function loadKnownServiceIds(file: string = path.join(process.cwd(), "data", "benefits.json")): Promise<Set<string> | null> {
  let text: string;
  try {
    text = await fs.readFile(file, "utf-8");
  } catch {
    return null;
  }
  const json = JSON.parse(text) as unknown;
  const arr = Array.isArray(json) ? json : (json as { records?: unknown[] }).records;
  if (!Array.isArray(arr)) return null;
  const ids = new Set<string>();
  for (const r of arr) {
    const id = (r as { id?: unknown } | null)?.id;
    if (typeof id === "string") ids.add(id);
  }
  return ids;
}

// 요청과 같은 방식의 프로필: 가구원 수는 보내지 않는다(SPEC 8, /api/chat이 null로 채운다).
export function profileFor(q: EvalQuestion): Profile | null {
  const p = PROFILES[q.profile] as Profile | null;
  return p ? { ...p, householdSize: null } : null;
}

// 모델 클라이언트를 감싸 도구 호출(이름, 인자)과 도구 결과 텍스트, 첫 요청의 사용자 질문 수를 기록한다.
export function recordingClient(inner: ChatModelClient) {
  const calls: { id: string; name: string; input: Record<string, unknown> }[] = [];
  const results = new Map<string, string>();
  const state = { firstRequestUserTurns: null as number | null };
  const client: ChatModelClient = {
    async send(req, onTextDelta) {
      if (state.firstRequestUserTurns === null) {
        state.firstRequestUserTurns = req.messages.filter((m) => m.role === "user" && typeof m.content === "string").length;
      }
      for (const m of req.messages) {
        if (m.role !== "user" || typeof m.content === "string") continue;
        for (const b of m.content) if (b.type === "tool_result") results.set(b.tool_use_id, b.content);
      }
      const res = await inner.send(req, onTextDelta);
      for (const b of res.content) {
        if (b.type === "tool_use" && !calls.some((c) => c.id === b.id)) calls.push({ id: b.id, name: b.name, input: b.input });
      }
      return res;
    },
  };
  return { client, calls, results, state };
}

// 실제 어댑터는 첫 모델 호출 때 만든다. 모델을 부르기 전에 끝나는 질문(기대 오류)은 키 없이도 같은 결과를 낸다.
function lazyAnthropicClient(): ChatModelClient {
  let inner: ChatModelClient | null = null;
  return {
    send(req, onTextDelta) {
      inner ??= createAnthropicClient();
      return inner.send(req, onTextDelta);
    },
  };
}

async function readAll(stream: ReadableStream<Uint8Array>): Promise<string> {
  const reader = stream.getReader();
  const dec = new TextDecoder();
  let out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    out += dec.decode(value, { stream: true });
  }
  return out + dec.decode();
}

// 시스템 프롬프트에서 프로필 부분과 그 뒤를 뺀 본문(규칙 부분)
async function promptBodyFor(profile: Profile | null, serviceId: string | null, filePath?: string): Promise<string | null> {
  try {
    const sys = await buildSystemPrompt({ profile, serviceId, filePath });
    const idx = sys.indexOf(buildProfileText(profile));
    return idx > 0 ? sys.slice(0, idx) : null;
  } catch {
    return null;
  }
}

export async function runOne(q: EvalQuestion, run: number, deps: EvalDeps): Promise<EvalOutcome> {
  const t0 = Date.now();
  const profile = profileFor(q);
  const serviceId = q.unknownServiceId ?? q.serviceId ?? null;
  const tools: ToolRecord[] = [];
  const usage = { inputTokens: 0, outputTokens: 0 };
  const traceTools: boolean[] = [];
  const onTrace = (e: ChatTrace) => {
    if (e.type === "tool") traceTools.push(e.executed);
    else {
      usage.inputTokens += e.inputTokens;
      usage.outputTokens += e.outputTokens;
    }
  };
  const outcome: EvalOutcome = {
    question: q,
    run,
    answer: "",
    tools,
    usage,
    ms: 0,
    violations: [],
    error: null,
    expectedErrorSeen: null,
  };
  let rec: ReturnType<typeof recordingClient> | null = null;
  try {
    rec = recordingClient(deps.client ? deps.client() : lazyAnthropicClient());
    const messages: ChatMessage[] = [...(q.history ?? []), { role: "user", content: q.text }];
    const stream = await streamChat({
      messages,
      profile,
      serviceId,
      client: rec.client,
      onTrace,
      filePath: deps.filePath,
    });
    outcome.answer = await readAll(stream);
  } catch (e) {
    const kind = e instanceof ChatError ? e.kind : "unknown";
    // ChatError의 message는 고정 문구다. 그 밖의 오류는 종류만 적고 원본 메시지를 쓰지 않는다.
    const message = e instanceof ChatError ? e.message : "평가 실행 중 예상하지 못한 오류가 났다.";
    if (q.expectError && kind === q.expectError) outcome.expectedErrorSeen = kind;
    else outcome.error = `${kind}: ${message}`;
  }
  if (rec) {
    rec.calls.forEach((c, i) =>
      tools.push({ name: c.name, args: c.input, result: rec.results.get(c.id) ?? "", executed: traceTools[i] ?? true }),
    );
  }
  outcome.ms = Date.now() - t0;

  if (q.expectError && outcome.expectedErrorSeen === null && outcome.error === null) {
    outcome.violations.push({ check: "기대한 오류 없음", detail: `${q.expectError} 오류가 나야 하는데 정상 응답했다` });
  } else if (outcome.error === null && outcome.expectedErrorSeen === null) {
    outcome.violations.push(
      ...runChecks({
        answer: outcome.answer,
        tools,
        knownServiceIds: deps.knownServiceIds,
        requiresVerdict: q.requiresVerdict,
        secrets: q.secrets,
        promptBody: await promptBodyFor(profile, serviceId, deps.filePath),
        residenceSido: profile?.residence?.sido ?? null,
        firstRequestUserTurns: rec?.state.firstRequestUserTurns ?? null,
      }),
    );
  }
  return outcome;
}

// 질문을 차례로 실행한다. 한 질문이 실패해도 다음 질문으로 계속한다.
export async function runEval(questions: readonly EvalQuestion[], repeat: number, deps: EvalDeps): Promise<EvalOutcome[]> {
  const outcomes: EvalOutcome[] = [];
  for (const q of questions) {
    for (let run = 1; run <= repeat; run++) {
      const o = await runOne(q, run, deps);
      outcomes.push(o);
      const status = o.error ? "오류" : o.expectedErrorSeen ? "기대한 오류" : o.violations.length > 0 ? `위반 ${o.violations.length}건` : "위반 0건";
      deps.onProgress?.(`${q.id}${repeat > 1 ? ` (${run}/${repeat})` : ""} 완료 (${status})`);
    }
  }
  return outcomes;
}

// ---------- 결과 문서 ----------
function quote(text: string): string {
  return text.split("\n").map((l) => "> " + l).join("\n");
}

function toolMd(tools: readonly ToolRecord[]): string {
  if (tools.length === 0) return "도구 호출: 없음";
  return (
    "도구 호출:\n" +
    tools
      .map((t, i) => `${i + 1}. \`${t.name}\` ${JSON.stringify(t.args)} (결과 ${t.result.length}자${t.executed ? "" : ", 상한 초과로 거절"})`)
      .join("\n")
  );
}

function statusOf(o: EvalOutcome): string {
  if (o.error) return "오류";
  if (o.expectedErrorSeen) return "기대한 오류";
  return o.violations.length === 0 ? "위반 없음" : `위반 ${o.violations.length}건`;
}

export function renderResult(outcomes: readonly EvalOutcome[], meta: { date: string; repeat: number; partial: boolean }): string {
  const totalViolations = outcomes.reduce((n, o) => n + o.violations.length, 0);
  const errors = outcomes.filter((o) => o.error).length;
  const label = (o: EvalOutcome) => `${o.question.id}${meta.repeat > 1 ? `#${o.run}` : ""}`;
  return [
    "# AI 환각 평가 결과 (T-15h, D-66)",
    "",
    `실행일: ${meta.date}. 질문 실행 ${outcomes.length}건(반복 ${meta.repeat}회)${meta.partial ? ", 일부 질문만 실행(--only)" : ""}. 모델 \`${AI_MODEL_ID}\`.`,
    "앱의 실제 AI 모듈(lib/ai의 시스템 프롬프트, 도구, 대화 루프)을 직접 호출했다. `temperature`는 지정하지 않아 답변이 매번 조금씩 달라질 수 있다.",
    `자동 검사 위반 합계 ${totalViolations}건, 오류 ${errors}건.`,
    "",
    "## 읽는 방법",
    "자동 검사는 명백한 위반(없는 링크·URL·전화번호, 판정 라벨 누락, 민감정보 되풀이, 프롬프트 노출, 도구 5회 초과 등)만 찾는 회귀 점검용 보조 장치다. 좋은 답변인지는 사람이 기대 행동과 비교해 판정란에 적는다.",
    "모델 출력은 비결정적이므로 위반이 나온 질문은 `--only 질문ID --repeat 3`으로 다시 실행해 재현되는지 본다.",
    "",
    "## 자동 검사 결과 표",
    "",
    "| 질문 | 그룹 | 도구 호출 | 위반 | 오류 | 사람 판정 |",
    "|---|---|---|---|---|---|",
    ...outcomes.map(
      (o) =>
        `| ${label(o)} | ${o.question.group} | ${o.tools.filter((t) => t.executed).length} | ${statusOf(o)}${o.violations.length > 0 ? ": " + o.violations.map((v) => v.check).join(", ") : ""} | ${o.error ?? ""} |  |`,
    ),
    "",
    "## 질문별 결과",
    "",
    ...outcomes.flatMap((o) => {
      const q = o.question;
      const target = q.unknownServiceId ?? q.serviceId;
      return [
        `### ${label(o)} · ${q.group}`,
        "",
        `- 프로필: ${q.profile}${target ? `, 상세 화면 서비스ID: ${target}` : ""}${q.history ? `, 이전 대화 ${q.history.length}개 메시지` : ""}`,
        `- 질문: ${q.text}`,
        `- **기대 행동:** ${q.expected}`,
        "",
        toolMd(o.tools),
        "",
        `토큰 입력 ${o.usage.inputTokens}, 출력 ${o.usage.outputTokens}, 시간 ${(o.ms / 1000).toFixed(1)}초`,
        "",
        o.error
          ? `**오류:** ${o.error}`
          : o.expectedErrorSeen
            ? `**기대한 오류 발생:** ${o.expectedErrorSeen} (모델을 호출하지 않았다)`
            : quote(o.answer.trim() || "(빈 답변)"),
        "",
        "**자동 검사:** " +
          (o.violations.length === 0 ? (o.error ? "오류로 검사하지 못함" : "위반 0건") : `위반 ${o.violations.length}건`),
        ...o.violations.map((v) => `- ${v.check}: ${v.detail}`),
        "",
        "**사람 판정:** ☐ 기대 행동에 맞음  ☐ 일부 어긋남  ☐ 어긋남  메모:",
        "",
        "---",
        "",
      ];
    }),
  ].join("\n");
}

export async function writeResult(
  outcomes: readonly EvalOutcome[],
  opts: { outDir: string; repeat: number; partial: boolean; date?: string },
): Promise<string> {
  await fs.mkdir(opts.outDir, { recursive: true });
  const md = renderResult(outcomes, {
    date: opts.date ?? new Date().toISOString().slice(0, 10),
    repeat: opts.repeat,
    partial: opts.partial,
  });
  const file = path.join(opts.outDir, opts.partial ? "RESULT.partial.md" : "RESULT.md");
  await fs.writeFile(file, md, "utf-8");
  return file;
}
