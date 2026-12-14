import { describe, expect, it } from "vitest";
import { buildChatRequest, MAX_BODY_BYTES, type ChatMessage } from "../../src/lib/chat/request.ts";
import { emptyProfile } from "../../src/lib/profile/index.ts";

const user = (c: string): ChatMessage => ({ role: "user", content: c });
const bot = (c: string): ChatMessage => ({ role: "assistant", content: c });

function turns(n: number, size = 5): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (let i = 0; i < n; i++) out.push(user(`q${i}`.padEnd(size, "x")), bot(`a${i}`.padEnd(size, "x")));
  return out;
}

describe("요청 본문 구성 [U-3]", () => {
  it("serviceId가 없으면 키를 생략한다", () => {
    const body = buildChatRequest([user("안녕")], null);
    expect("serviceId" in body).toBe(false);
    expect(buildChatRequest([user("안녕")], null, null)).not.toHaveProperty("serviceId");
    expect(buildChatRequest([user("안녕")], null, "")).not.toHaveProperty("serviceId");
  });

  it("serviceId가 있으면 싣는다", () => {
    expect(buildChatRequest([user("안녕")], null, "SSE1").serviceId).toBe("SSE1");
  });

  it("프로필의 householdSize를 제거하고 없으면 null", () => {
    const p = { ...emptyProfile(), birthYear: 1995, householdSize: 3 };
    const body = buildChatRequest([user("안녕")], p);
    expect(body.profile).not.toBeNull();
    expect("householdSize" in (body.profile as object)).toBe(false);
    expect(body.profile).toMatchObject({ birthYear: 1995 });
    expect(buildChatRequest([user("안녕")], null).profile).toBeNull();
    expect(buildChatRequest([user("안녕")], undefined).profile).toBeNull();
  });

  it("이력이 10턴을 넘으면 최근 10턴만 포함하고 마지막은 사용자 메시지", () => {
    const history = [...turns(12), user("마지막")];
    const body = buildChatRequest(history, null);
    const users = body.messages.filter((m) => m.role === "user");
    expect(users.length).toBe(10);
    expect(body.messages[0].role).toBe("user");
    expect(body.messages[0].content.startsWith("q3")).toBe(true);
    expect(body.messages[body.messages.length - 1]).toEqual(user("마지막"));
    expect(body.messages.length).toBeLessThanOrEqual(20);
  });

  it("10턴 이하면 모두 포함한다", () => {
    const history = [...turns(3), user("마지막")];
    expect(buildChatRequest(history, null).messages).toEqual(history);
  });

  it("마지막이 사용자 메시지가 아니면 거부한다", () => {
    expect(() => buildChatRequest([], null)).toThrow();
    expect(() => buildChatRequest([user("a"), bot("b")], null)).toThrow();
  });

  it("1,000자를 넘는 이전 답변은 앞 1,000자만 싣는다", () => {
    const body = buildChatRequest([user("q"), bot("가".repeat(1500)), user("다시")], null);
    expect(body.messages[1].content.length).toBe(1000);
  });

  it("본문이 20KB를 넘으면 오래된 턴부터 빼고 마지막 질문은 남긴다", () => {
    const big = "가".repeat(900);
    const history: ChatMessage[] = [];
    for (let i = 0; i < 9; i++) history.push(user(big), bot(big));
    history.push(user("마지막"));
    const body = buildChatRequest(history, { ...emptyProfile(), birthYear: 1995 });
    expect(new TextEncoder().encode(JSON.stringify(body)).length).toBeLessThanOrEqual(MAX_BODY_BYTES);
    expect(body.messages[0].role).toBe("user");
    expect(body.messages[body.messages.length - 1]).toEqual(user("마지막"));
  });
});
