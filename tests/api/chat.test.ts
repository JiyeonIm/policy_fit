import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../../src/app/api/chat/route";
import { createAnthropicClient } from "../../src/lib/ai/client.ts";
import type { ChatModelClient, ChatModelRequest } from "../../src/lib/ai/index.ts";
import { CHAT_MAX_BODY_BYTES, CHAT_MAX_MESSAGE_CHARS, CHAT_MAX_MESSAGES, CHAT_RATE_LIMIT_PER_MINUTE } from "../../src/lib/ai/config.ts";
import { resetBenefitsCache } from "../../src/lib/benefits/index.ts";
import { emptyProfile } from "../../src/lib/profile/index.ts";
import { toChatProfile } from "../../src/lib/consent/chat-profile.ts";

// 가짜 AI 클라이언트만 쓴다. 실제 Anthropic API와 네트워크를 쓰지 않는다.
vi.mock("../../src/lib/ai/client.ts", async (orig) => {
  const actual = await orig<typeof import("../../src/lib/ai/client.ts")>();
  return { ...actual, createAnthropicClient: vi.fn() };
});
const realClient = (await vi.importActual<typeof import("../../src/lib/ai/client.ts")>("../../src/lib/ai/client.ts"))
  .createAnthropicClient;

let dir: string;
let calls: ChatModelRequest[];
let nextIp = 0;
const SECRET_MSG = "비밀질문내용XYZ";
const PROFILE = { ...emptyProfile(), birthYear: 1987, householdSize: 6, residence: { sido: "서울특별시" } };

function useFake(opts: { text?: string; fail?: unknown; midFail?: boolean } = {}) {
  const client: ChatModelClient = {
    async send(req, onDelta) {
      calls.push({ ...req, messages: [...req.messages] });
      if (opts.fail) throw opts.fail;
      if (opts.midFail) throw Object.assign(new Error("boom"), { status: 500 });
      const text = opts.text ?? "안녕하세요 답변입니다";
      onDelta?.(text);
      return { content: [{ type: "text", text }], stopReason: "end_turn", usage: { inputTokens: 1, outputTokens: 1 } };
    },
  };
  vi.mocked(createAnthropicClient).mockReturnValue(client);
}

function writeData() {
  fs.mkdirSync(path.join(dir, "data"), { recursive: true });
  const rec = {
    id: "S1",
    list: { 서비스ID: "S1", 서비스명: "청년 월세 지원", 소관기관명: "국토교통부", 소관기관유형: "중앙행정기관", 신청기한: "상시" },
    conditions: { 서비스ID: "S1", JA0110: null, JA0111: null },
    detail: null,
  };
  fs.writeFileSync(path.join(dir, "data", "benefits.json"), JSON.stringify([rec]));
}

const msgs = (content = SECRET_MSG) => [{ role: "user", content }];
function post(body: unknown, opts: { raw?: boolean; ip?: string } = {}) {
  return POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": opts.ip ?? `10.0.0.${++nextIp}` },
      body: opts.raw ? (body as string) : JSON.stringify(body),
    }),
  );
}

let logSpies: ReturnType<typeof vi.spyOn>[];
function logged(): string {
  return JSON.stringify(logSpies.flatMap((s) => s.mock.calls));
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "t15d-"));
  vi.spyOn(process, "cwd").mockReturnValue(dir);
  resetBenefitsCache();
  calls = [];
  vi.mocked(createAnthropicClient).mockReset();
  vi.stubEnv("TRUST_PROXY_HEADERS", "true");
  logSpies = (["log", "info", "warn", "error"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("POST /api/chat", () => {
  it("U-1 200 text/plain 스트림, 본문이 가짜 응답과 같다", async () => {
    useFake({ text: "가짜 응답입니다" });
    const res = await post({ messages: msgs(), profile: null });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(await res.text()).toBe("가짜 응답입니다");
  });

  it("U-2 형식 오류는 400이고 요청 값이 되풀이되지 않는다", async () => {
    useFake();
    const bad: unknown[] = [
      { profile: null },
      { messages: [], profile: null },
      { messages: [{ role: "user", content: SECRET_MSG }, { role: "assistant", content: SECRET_MSG }] },
      { messages: [{ role: "system", content: SECRET_MSG }] },
      { messages: msgs(), extra: SECRET_MSG },
      { messages: msgs(), profile: { ...PROFILE, birthYear: "1987비밀" } },
      { messages: msgs("   ") },
      { messages: msgs("가".repeat(CHAT_MAX_MESSAGE_CHARS + 1)) },
      { messages: Array.from({ length: CHAT_MAX_MESSAGES + 1 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: SECRET_MSG })) },
    ];
    for (const b of bad) {
      const res = await post(b);
      expect(res.status).toBe(400);
      const text = await res.text();
      expect(text).not.toContain(SECRET_MSG);
      expect(text).not.toContain("1987");
      expect(text).not.toContain("서울특별시");
    }
    const notJson = await post(`{${SECRET_MSG}`, { raw: true });
    expect(notJson.status).toBe(400);
    expect(await notJson.text()).not.toContain(SECRET_MSG);
    expect(calls).toHaveLength(0);
  });

  it("U-2 경계: 1000자와 20개는 허용, 본문 20KB 초과는 400", async () => {
    useFake();
    expect((await post({ messages: msgs("가".repeat(CHAT_MAX_MESSAGE_CHARS)) })).status).toBe(200);
    const twenty = Array.from({ length: CHAT_MAX_MESSAGES }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "a" }));
    twenty[CHAT_MAX_MESSAGES - 1].role = "user";
    expect((await post({ messages: twenty })).status).toBe(200);
    const big = await post({ messages: msgs(), pad: "x".repeat(CHAT_MAX_BODY_BYTES) });
    expect(big.status).toBe(400);
    expect((await big.json()).error.code).toBe("REQUEST_TOO_LARGE");
  });

  it("U-3 serviceId 없음 404, serviceId 없이 정상, profile null 정상", async () => {
    writeData();
    useFake();
    const nf = await post({ messages: msgs(), serviceId: "NOPE" });
    expect(nf.status).toBe(404);
    expect((await nf.json()).error.code).toBe("NOT_FOUND");
    expect((await post({ messages: msgs() })).status).toBe(200);
    expect((await post({ messages: msgs(), profile: null })).status).toBe(200);
    const ok = await post({ messages: msgs(), serviceId: "S1" });
    expect(ok.status).toBe(200);
    expect(calls.at(-1)?.system).toContain("청년 월세 지원");
  });

  it("U-4 제한 횟수 + 1번째는 429, 1분 뒤 허용, 다른 IP 무관", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-13T00:00:00Z"));
    useFake();
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) {
      expect((await post({ messages: msgs() }, { ip: "9.9.9.9" })).status).toBe(200);
    }
    const before = calls.length;
    const limited = await post({ messages: msgs() }, { ip: "9.9.9.9" });
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(calls.length).toBe(before);
    expect((await post({ messages: msgs() }, { ip: "8.8.8.8" })).status).toBe(200);
    vi.setSystemTime(new Date("2026-12-13T00:01:01Z"));
    expect((await post({ messages: msgs() }, { ip: "9.9.9.9" })).status).toBe(200);
  });

  it("클라이언트가 보내는 형태(householdSize 없음)의 프로필로 상담이 성공한다", async () => {
    useFake();
    const res = await post({ messages: msgs(), profile: toChatProfile(PROFILE) });
    expect(res.status).toBe(200);
    await res.text();
    expect(JSON.stringify(calls)).not.toContain("householdSize");
    // 다른 잘못된 값은 여전히 거부한다
    const bad = await post({ messages: msgs(), profile: { ...toChatProfile(PROFILE), birthYear: "x" } });
    expect(bad.status).toBe(400);
  });

  it("U-5 householdSize는 AI에 전달되지 않는다", async () => {
    useFake();
    const res = await post({ messages: msgs(), profile: { ...PROFILE, householdSize: 6 } });
    expect(res.status).toBe(200);
    await res.text();
    const sent = JSON.stringify(calls);
    expect(calls.length).toBeGreaterThan(0);
    expect(sent).not.toContain("householdSize");
    expect(sent).not.toMatch(/가구원/);
  });

  it("U-6 로그에 프로필 값과 메시지 본문이 없다 (성공, 400, 429, AI 실패)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-13T00:00:00Z"));
    useFake();
    await (await post({ messages: msgs(), profile: PROFILE })).text();
    await post({ messages: msgs(), profile: { ...PROFILE, birthYear: "x" } });
    useFake({ fail: Object.assign(new Error(SECRET_MSG), { status: 500 }) });
    await (await post({ messages: msgs(), profile: PROFILE })).text().catch(() => "");
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) await post({ messages: msgs(), profile: PROFILE }, { ip: "7.7.7.7" });
    expect((await post({ messages: msgs(), profile: PROFILE }, { ip: "7.7.7.7" })).status).toBe(429);
    const out = logged();
    expect(out).not.toContain(SECRET_MSG);
    expect(out).not.toContain("1987");
    expect(out).not.toContain("서울특별시");
  });

  it("U-7 호출 전 실패 502, 키 없음 503(값 미노출), 스트림 도중 실패는 읽기 오류", async () => {
    useFake({ fail: Object.assign(new Error(SECRET_MSG), { status: 500 }) });
    const mid = await post({ messages: msgs() });
    // 스트림 시작 후 실패: 200으로 시작했어도 읽기가 오류로 끝난다.
    expect(mid.status).toBe(200);
    await expect(mid.text()).rejects.toBeDefined();

    vi.mocked(createAnthropicClient).mockImplementation(() => {
      throw Object.assign(new Error("x"), { status: 500, name: "APIError" });
    });
    const pre = await post({ messages: msgs() });
    expect(pre.status).toBe(502);
    expect(await pre.text()).not.toContain(SECRET_MSG);

    const saved = process.env.ANTHROPIC_API_KEY;
    process.env.ANTHROPIC_API_KEY = "";
    vi.mocked(createAnthropicClient).mockImplementation(realClient);
    try {
      const res = await post({ messages: msgs() });
      expect(res.status).toBe(503);
      const text = await res.text();
      expect(text).not.toContain("ANTHROPIC");
      expect(text).not.toContain("sk-");
    } finally {
      if (saved === undefined) delete process.env.ANTHROPIC_API_KEY;
      else process.env.ANTHROPIC_API_KEY = saved;
    }
  });

  it("데이터 파일이 없고 serviceId가 있으면 503 BENEFITS_DATA_MISSING", async () => {
    useFake();
    const res = await post({ messages: msgs(), serviceId: "S1" });
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe("BENEFITS_DATA_MISSING");
  });

  it("U-4 환경변수 끈 경우: 헤더가 달라도 전체 합산으로 제한된다 (clientKey 실제 동작)", async () => {
    vi.stubEnv("TRUST_PROXY_HEADERS", "");
    useFake();
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) expect((await post({ messages: msgs() })).status).toBe(200);
    expect((await post({ messages: msgs() })).status).toBe(429);
    expect((await post({ messages: msgs() }, { ip: "5.5.5.5" })).status).toBe(429);
  });

  it("U-4 'true'가 아닌 값은 켜지 않는다", async () => {
    vi.stubEnv("TRUST_PROXY_HEADERS", "1");
    useFake();
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) await post({ messages: msgs() });
    expect((await post({ messages: msgs() })).status).toBe(429);
  });

  it("U-4 환경변수 켠 경우: 첫 x-forwarded-for 값별로 분리, 헤더 없으면 한 키", async () => {
    // 앞 테스트가 공유 키를 채웠으므로 시계를 한참 뒤로 옮긴다.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-01T00:00:00Z"));
    useFake();
    const ip = (v: string) => ({ ip: v });
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) await post({ messages: msgs() }, ip("3.3.3.3, 10.0.0.1"));
    expect((await post({ messages: msgs() }, ip(" 3.3.3.3 ,9.9.9.9"))).status).toBe(429);
    expect((await post({ messages: msgs() }, ip("4.4.4.4"))).status).toBe(200);
    const noHeader = () => POST(new Request("http://localhost/api/chat", { method: "POST", body: JSON.stringify({ messages: msgs() }) }));
    for (let i = 0; i < CHAT_RATE_LIMIT_PER_MINUTE; i++) expect((await noHeader()).status).toBe(200);
    expect((await noHeader()).status).toBe(429);
  });

  it("U-8 GET은 405와 Allow: POST", async () => {
    const res = GET();
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("POST");
  });
});
