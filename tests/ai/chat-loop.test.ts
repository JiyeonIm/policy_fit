import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBenefitsCache } from "../../src/lib/benefits/index.ts";
import {
  AI_MODEL_ID,
  buildSystemPrompt,
  ChatError,
  MAX_HISTORY_TURNS,
  MAX_TOOL_CALLS,
  streamChat,
  TOOL_DEFINITIONS,
  truncateHistory,
  type ChatInput,
  type ChatMessage,
  type ChatModelClient,
  type ChatModelRequest,
  type ChatModelResponse,
  type ToolResultBlock,
} from "../../src/lib/ai/index.ts";
import { emptyProfile, type Profile } from "../../src/lib/profile/index.ts";

// 가짜 클라이언트만 쓴다. 실제 Anthropic API, 네트워크, API 키를 쓰지 않는다.

const records = [
  {
    id: "S1",
    list: {
      서비스ID: "S1",
      서비스명: "청년 월세 지원",
      서비스목적요약: "청년 월세를 지원",
      신청기한: "상시",
      소관기관명: "국토교통부",
      소관기관유형: "중앙행정기관",
      상세조회URL: "https://example.test/S1",
    },
    conditions: { 서비스ID: "S1", JA0110: 19, JA0111: 34 },
    detail: null,
  },
];

const profile: Profile = {
  ...emptyProfile(),
  birthYear: 1987,
  gender: "JA0101",
  residence: { sido: "서울특별시" },
  householdSize: 6,
};

let dir: string;
let file: string;
beforeEach(async () => {
  resetBenefitsCache();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "ai-chat-"));
  file = path.join(dir, "benefits.json");
  await fs.writeFile(file, JSON.stringify(records));
});
afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

const resp = (over: Partial<ChatModelResponse> = {}): ChatModelResponse => ({
  content: [{ type: "text", text: "끝" }],
  stopReason: "end_turn",
  usage: { inputTokens: 1, outputTokens: 1 },
  ...over,
});
const toolUse = (id: string, name: string, input: Record<string, unknown> = {}) =>
  ({ type: "tool_use", id, name, input }) as const;

function fake(script: (req: ChatModelRequest, n: number) => ChatModelResponse | Error) {
  const calls: ChatModelRequest[] = [];
  const client: ChatModelClient = {
    async send(req, onDelta) {
      calls.push({ ...req, messages: [...req.messages] });
      const r = script(req, calls.length);
      if (r instanceof Error) throw r;
      for (const b of r.content) if (b.type === "text") onDelta?.(b.text);
      return r;
    },
  };
  return { client, calls };
}

async function readAll(stream: ReadableStream<Uint8Array>): Promise<string> {
  const reader = stream.getReader();
  const dec = new TextDecoder();
  let out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out;
    out += dec.decode(value, { stream: true });
  }
}

const base = (client: ChatModelClient, over: Partial<ChatInput> = {}): ChatInput => ({
  messages: [{ role: "user", content: "청년 월세 지원이 뭐가 있어요?" }],
  profile,
  client,
  filePath: file,
  year: 2026,
  ...over,
});

const results = (req: ChatModelRequest): ToolResultBlock[] => {
  const last = req.messages[req.messages.length - 1];
  return (last.content as ToolResultBlock[]).filter((b) => b.type === "tool_result");
};

describe("U-1 도구 1회 후 최종 텍스트", () => {
  it("도구를 실행하고 결과를 다음 요청에 넣고, 최종 텍스트가 스트림으로 나온다", async () => {
    const { client, calls } = fake((_r, n) =>
      n === 1
        ? resp({ content: [{ type: "text", text: "찾아볼게요." }, toolUse("t1", "search_benefits", { query: "월세" })], stopReason: "tool_use" })
        : resp({ content: [{ type: "text", text: "청년 월세 지원 안내 " }, { type: "text", text: "(한글 확인)" }] }),
    );
    const stream = await streamChat(base(client));
    const text = await readAll(stream);
    expect(text).toBe("청년 월세 지원 안내 (한글 확인)");
    expect(calls).toHaveLength(2);
    const r = results(calls[1]);
    expect(r).toHaveLength(1);
    expect(r[0].tool_use_id).toBe("t1");
    expect(JSON.parse(r[0].content).items[0].serviceId).toBe("S1");
  });

  it("델타 없이 content만 돌려주는 클라이언트도 지원한다", async () => {
    const client: ChatModelClient = { send: async () => resp({ content: [{ type: "text", text: "안녕" }] }) };
    expect(await readAll(await streamChat(base(client)))).toBe("안녕");
  });

  it("도구 없이 바로 답하면 한 번만 호출한다", async () => {
    const { client, calls } = fake(() => resp());
    expect(await readAll(await streamChat(base(client)))).toBe("끝");
    expect(calls).toHaveLength(1);
    expect(calls[0].toolChoice).toBe("auto");
  });
});

describe("U-2 도구 호출 5회 상한", () => {
  it("계속 요청하면 5회에서 멈추고 6번째 요청은 도구가 막힌다", async () => {
    const { client, calls } = fake((req, n) =>
      req.toolChoice === "none"
        ? resp({ content: [{ type: "text", text: "최종" }] })
        : resp({ content: [toolUse(`t${n}`, "search_benefits", { query: "월세" })], stopReason: "tool_use" }),
    );
    const trace: string[] = [];
    const text = await readAll(await streamChat(base(client, { onTrace: (e) => e.type === "tool" && trace.push(String(e.executed)) })));
    expect(text).toBe("최종");
    expect(calls).toHaveLength(MAX_TOOL_CALLS + 1);
    expect(calls.slice(0, MAX_TOOL_CALLS).every((c) => c.toolChoice === "auto")).toBe(true);
    expect(calls[MAX_TOOL_CALLS].toolChoice).toBe("none");
    expect(trace.filter((x) => x === "true")).toHaveLength(MAX_TOOL_CALLS);
  });

  it("한 응답에서 여러 도구를 동시에 요청해도 합계는 5회, 초과분은 오류 결과", async () => {
    const { client, calls } = fake((req, n) => {
      if (req.toolChoice === "none") return resp();
      if (n === 1) {
        return resp({
          content: [1, 2, 3, 4].map((i) => toolUse(`a${i}`, "get_benefit_detail", { serviceId: "S1" })),
          stopReason: "tool_use",
        });
      }
      return resp({
        content: [toolUse("b1", "check_eligibility", { serviceId: "S1" }), toolUse("b2", "check_eligibility", { serviceId: "S1" })],
        stopReason: "tool_use",
      });
    });
    await readAll(await streamChat(base(client)));
    expect(calls).toHaveLength(3);
    const r = results(calls[2]);
    expect(r).toHaveLength(2);
    expect(r[0].is_error).toBeUndefined();
    expect(r[1].is_error).toBe(true);
    expect(JSON.parse(r[1].content).error).toContain("상한");
    expect(calls[2].toolChoice).toBe("none");
  });

  it("도구가 막혀도 도구를 요청하면 오류로 끝난다(무한 반복 방지)", async () => {
    const { client } = fake((_r, n) => resp({ content: [toolUse(`t${n}`, "search_benefits", { query: "x" })], stopReason: "tool_use" }));
    const stream = await streamChat(base(client));
    await expect(readAll(stream)).rejects.toMatchObject({ kind: "protocol" });
  });
});

describe("U-3 이력 자르기", () => {
  const history = (turns: number): ChatMessage[] =>
    Array.from({ length: turns }, (_, i): ChatMessage[] => [
      { role: "user", content: `q${i}` },
      { role: "assistant", content: `a${i}` },
    ]).flat();

  it("10턴을 넘으면 최근 10턴만 보낸다", async () => {
    const msgs: ChatMessage[] = [...history(12), { role: "user", content: "마지막" }];
    const { client, calls } = fake(() => resp());
    await readAll(await streamChat(base(client, { messages: msgs })));
    const sent = calls[0].messages;
    expect(sent).toHaveLength(MAX_HISTORY_TURNS * 2 - 1);
    expect(sent[0]).toEqual({ role: "user", content: "q3" });
    expect(JSON.stringify(sent)).not.toContain('"q2"');
    expect(sent[sent.length - 1]).toEqual({ role: "user", content: "마지막" });
  });

  it("10턴 이하면 모두 보낸다", () => {
    expect(truncateHistory(history(10))).toHaveLength(20);
    expect(truncateHistory(history(3))).toHaveLength(6);
    expect(truncateHistory([{ role: "user", content: "x" }])).toHaveLength(1);
    expect(truncateHistory([])).toEqual([]);
  });

  it("첫 메시지는 항상 사용자 메시지다", () => {
    const h = history(15);
    for (const cut of [h, h.slice(1), h.slice(2)]) {
      const out = truncateHistory(cut);
      expect(out[0].role).toBe("user");
    }
  });
});

describe("U-4 시스템 프롬프트, 도구, 모델", () => {
  it("요청이 T-15b 출력과 같고 모델 ID는 설정값이다", async () => {
    const { client, calls } = fake(() => resp());
    await readAll(await streamChat(base(client)));
    const expected = await buildSystemPrompt({ profile, filePath: file });
    expect(calls[0].system).toBe(expected);
    expect(calls[0].tools).toEqual(TOOL_DEFINITIONS);
    expect(calls[0].model).toBe(AI_MODEL_ID);
    expect(AI_MODEL_ID).toMatch(/^claude-\S*sonnet\S*$/);
  });

  it("가구원 수는 프롬프트에 들어가지 않는다", async () => {
    const { client, calls } = fake(() => resp());
    await readAll(await streamChat(base(client)));
    expect(calls[0].system).not.toContain("가구원");
  });
});

describe("U-5 프로필 주입", () => {
  it("모델이 넘긴 profile 인자는 무시하고 호출자 프로필로 판정한다", async () => {
    const fakeProfile = { birthYear: 1950, gender: "JA0102" };
    const { client, calls } = fake((req, n) =>
      n === 1
        ? resp({ content: [toolUse("t1", "check_eligibility", { serviceId: "S1", profile: fakeProfile })], stopReason: "tool_use" })
        : resp(),
    );
    // 1987년생(만 39세 안팎)은 19~34 범위 밖이라 미충족. 모델이 1950년생을 넘겨도 결과는 같아야 한다.
    await readAll(await streamChat(base(client)));
    const out = JSON.parse(results(calls[1])[0].content);
    expect(out.profileProvided).toBe(true);
    expect(out.reasons.some((r: { userValue: unknown }) => JSON.stringify(r.userValue).includes("1987"))).toBe(true);
    expect(JSON.stringify(out)).not.toContain("1950");
  });

  it("호출자 프로필이 null이면 판정은 추가 확인 필요", async () => {
    const { client, calls } = fake((_r, n) =>
      n === 1
        ? resp({ content: [toolUse("t1", "check_eligibility", { serviceId: "S1", profile })], stopReason: "tool_use" })
        : resp(),
    );
    await readAll(await streamChat(base(client, { profile: null })));
    const out = JSON.parse(results(calls[1])[0].content);
    expect(out.profileProvided).toBe(false);
    expect(out.overall).toBe("추가 확인 필요");
  });
});

describe("U-6 호출 실패 오류", () => {
  const SECRET_KEY = "sk-ant-test-secret-0000";
  const cases: [string, Error, string][] = [
    ["429", Object.assign(new Error("rate 1987 청년 월세 " + SECRET_KEY), { status: 429 }), "rate_limit"],
    ["500", Object.assign(new Error("boom 1987 " + SECRET_KEY), { status: 500 }), "server"],
    ["503", Object.assign(new Error("down"), { status: 503 }), "server"],
    ["timeout", Object.assign(new Error("slow 1987"), { name: "APIConnectionTimeoutError" }), "timeout"],
    ["network", Object.assign(new Error("conn 1987"), { name: "APIConnectionError" }), "network"],
    ["401", Object.assign(new Error("key " + SECRET_KEY), { status: 401 }), "auth"],
    ["기타", new Error("zzz 1987 " + SECRET_KEY), "unknown"],
  ];
  for (const [label, err, kind] of cases) {
    it(`${label} -> ${kind}, 오류에 프로필, 메시지 본문, 키가 없다`, async () => {
      const { client } = fake(() => err);
      let caught: unknown;
      try {
        await readAll(await streamChat(base(client, { messages: [{ role: "user", content: "청년 월세 본문 질문" }] })));
      } catch (e) {
        caught = e;
      }
      expect(caught).toBeInstanceOf(ChatError);
      const ce = caught as ChatError;
      expect(ce.kind).toBe(kind);
      const dump = ce.message + JSON.stringify(ce) + String(ce.stack?.split("\n")[0]) + JSON.stringify(Object.getOwnPropertyNames(ce));
      for (const s of ["1987", "청년 월세", SECRET_KEY, "서울특별시"]) expect(dump).not.toContain(s);
      expect((ce as { cause?: unknown }).cause).toBeUndefined();
    });
  }

  it("ChatError는 그대로 통과한다", async () => {
    const { client } = fake(() => new ChatError("rate_limit"));
    await expect(readAll(await streamChat(base(client)))).rejects.toMatchObject({ kind: "rate_limit" });
  });
});

describe("U-7 스트림 중간 실패", () => {
  it("일부 텍스트가 나간 뒤 실패하면 소비자가 오류를 받는다", async () => {
    const client: ChatModelClient = {
      async send(req, onDelta) {
        if (req.toolChoice === "none") {
          onDelta?.("앞부분 ");
          throw Object.assign(new Error("mid"), { status: 529 });
        }
        return resp({ content: [toolUse("t1", "search_benefits", { query: "월세" })], stopReason: "tool_use" });
      },
    };
    const reader = (await streamChat(base(client))).getReader();
    const dec = new TextDecoder();
    let got = "";
    let error: unknown;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        got += dec.decode(value);
      }
    } catch (e) {
      error = e;
    }
    expect(got).toBe("앞부분 ");
    expect(error).toMatchObject({ kind: "server" });
  });

  it("첫 요청 실패도 정상 종료로 보이지 않는다", async () => {
    const { client } = fake(() => Object.assign(new Error("x"), { status: 500 }));
    const reader = (await streamChat(base(client))).getReader();
    await expect(reader.read()).rejects.toBeInstanceOf(ChatError);
  });

  it("키가 없으면 스트림을 만들기 전에 config 오류", async () => {
    const saved = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    try {
      await expect(streamChat({ messages: [{ role: "user", content: "x" }], profile: null, filePath: file })).rejects.toMatchObject({ kind: "config" });
    } finally {
      if (saved !== undefined) process.env.ANTHROPIC_API_KEY = saved;
    }
  });
});

describe("U-8 serviceId", () => {
  it("있는 serviceId면 시스템 프롬프트에 혜택 맥락이 들어간다", async () => {
    const { client, calls } = fake(() => resp());
    await readAll(await streamChat(base(client, { serviceId: "S1" })));
    expect(calls[0].system).toContain("S1");
    expect(calls[0].system).toContain("청년 월세 지원");
  });

  it("없는 serviceId면 호출 전에 service_not_found 오류", async () => {
    const { client, calls } = fake(() => resp());
    await expect(streamChat(base(client, { serviceId: "NOPE" }))).rejects.toMatchObject({ kind: "service_not_found" });
    expect(calls).toHaveLength(0);
  });

  it("serviceId가 없거나 빈 문자열이면 맥락 없이 진행한다", async () => {
    const { client, calls } = fake(() => resp());
    await readAll(await streamChat(base(client, { serviceId: "" })));
    await readAll(await streamChat(base(client, { serviceId: null })));
    expect(calls).toHaveLength(2);
    expect(calls[0].system).not.toContain("상세 화면에서 질문");
  });
});
