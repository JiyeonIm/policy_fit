import { describe, it, expect } from "vitest";
import { parseAnswer, parseInline, classifyHref } from "../../src/lib/chat/render.ts";
import { buildChatRequest, MAX_BODY_BYTES } from "../../src/lib/chat/request.ts";
import { readChatStream } from "../../src/lib/chat/stream.ts";

const flat = (t: string) => JSON.stringify(parseAnswer(t));
const enc = new TextEncoder();
function resOf(chunks: (Uint8Array | Error)[]): Response {
  let i = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(c) {
      if (i >= chunks.length) return c.close();
      const x = chunks[i++];
      if (x instanceof Error) return c.error(x);
      c.enqueue(x);
    },
  });
  return { body } as unknown as Response;
}

describe("U-1/U-2 render", () => {
  it("internal/external", () => {
    expect(parseInline("[기초연금](/benefits/SSE000000170)")).toEqual([
      { type: "internal", label: "기초연금", href: "/benefits/SSE000000170" },
    ]);
    expect(parseInline("[공식](https://plus.gov.kr/a?b=1)")[0].type).toBe("external");
    expect(parseInline("[공식](http://plus.gov.kr)")[0].type).toBe("external");
  });
  it.each([
    "javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "//evil.example", "/api/chat",
    "/benefits/", "/benefits/a/b", "/benefits/a?x=1", "/benefits/../api/chat", "https://", "ftp://x.y",
    " javascript:x", "vbscript:x", "/benefits/%2e%2e", "https:evil.com",
  ])("reject %s", (h) => {
    expect(classifyHref(h)).toBeNull();
    const r = parseInline(`[x](${h})`);
    expect(r.every((n) => n.type === "text")).toBe(true);
  });
  it("script text stays text", () => {
    const b = parseAnswer("<script>alert(1)</script>\n- <img src=x onerror=1>");
    expect(JSON.stringify(b)).not.toMatch(/internal|external/);
    expect(flat("<script>alert(1)</script>")).toContain("<script>alert(1)</script>");
  });
  it("empty / odd inputs do not throw", () => {
    expect(parseAnswer("")).toEqual([]);
    expect(parseAnswer("   \n\n")).toEqual([]);
    for (const s of ["**", "****", "[](", "[a](", "[a]()", "**[a](/benefits/X1)**", "- ", "-", "\r\n- a\r\n- b", "[a](/benefits/X1)(x)", "[a [b](/benefits/X1)"]) {
      expect(() => parseAnswer(s)).not.toThrow();
    }
    expect(parseAnswer("**[a](/benefits/X1)**")).toEqual([
      { type: "paragraph", children: [{ type: "bold", children: [{ type: "internal", label: "a", href: "/benefits/X1" }] }] },
    ]);
      });
  it("href with label containing html", () => {
    const r = parseInline("[<b>x</b>](/benefits/A1)");
    expect(r[0]).toMatchObject({ type: "internal", label: "<b>x</b>" });
  });
  it("long input perf", () => {
    const s = "[a](".repeat(3000) + "**".repeat(3000);
    const t = Date.now();
    parseAnswer(s);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});

describe("U-3 request", () => {
  const prof = { birthYear: 1995, region: "서울특별시", householdSize: 3 } as never;
  const mk = (n: number, long = 0) => {
    const h: { role: "user" | "assistant"; content: string }[] = [];
    for (let i = 0; i < n; i++) {
      h.push({ role: "user", content: "q" + i });
      h.push({ role: "assistant", content: "a".repeat(long || 3) });
    }
    h.push({ role: "user", content: "last" });
    return h;
  };
  it("omit serviceId / null / empty", () => {
    expect("serviceId" in buildChatRequest(mk(0), null)).toBe(false);
    expect("serviceId" in buildChatRequest(mk(0), null, null)).toBe(false);
    expect("serviceId" in buildChatRequest(mk(0), null, "")).toBe(false);
    expect(buildChatRequest(mk(0), undefined).profile).toBeNull();
    expect(buildChatRequest(mk(0), null, "S1").serviceId).toBe("S1");
  });
  it("strips householdSize", () => {
    const b = buildChatRequest(mk(0), prof);
    expect(b.profile).not.toHaveProperty("householdSize");
    expect(b.profile).toMatchObject({ birthYear: 1995 });
  });
  it("10 turns", () => {
    for (const n of [0, 9, 10, 11, 30]) {
      const b = buildChatRequest(mk(n), null);
      const users = b.messages.filter((m) => m.role === "user").length;
      expect(users).toBe(Math.min(n + 1, 10));
      expect(b.messages[0].role).toBe("user");
      expect(b.messages.at(-1)).toEqual({ role: "user", content: "last" });
    }
  });
  it("throws without trailing user / empty", () => {
    expect(() => buildChatRequest([], null)).toThrow();
    expect(() => buildChatRequest([{ role: "assistant", content: "x" }], null)).toThrow();
    expect(() => buildChatRequest([{ role: "user", content: "x" }, { role: "assistant", content: "y" }], null)).toThrow();
  });
  it("20KB trimming keeps last, messages <=1000 chars", () => {
    const b = buildChatRequest(mk(10, 1000).map((m) => ({ ...m, content: m.role === "assistant" ? "가".repeat(2500) : m.content })), null);
    expect(new TextEncoder().encode(JSON.stringify(b)).length).toBeLessThanOrEqual(MAX_BODY_BYTES);
    expect(b.messages.every((m) => m.content.length <= 1000)).toBe(true);
    expect(b.messages.at(-1)!.content).toBe("last");
    expect(b.messages[0].role).toBe("user");
  });
  it("does not mutate input", () => {
    const h = mk(12);
    const copy = JSON.stringify(h);
    buildChatRequest(h, prof);
    expect(JSON.stringify(h)).toBe(copy);
  });
});

describe("U-4 stream", () => {
  it("multibyte split at every byte", async () => {
    const bytes = enc.encode("안녕하세요 😀 혜택");
    const r = await readChatStream(resOf([...bytes].map((b) => new Uint8Array([b]))));
    expect(r).toEqual({ ok: true, text: "안녕하세요 😀 혜택" });
  });
  it("order + callback", async () => {
    const seen: string[] = [];
    const r = await readChatStream(resOf([enc.encode("a"), enc.encode("b"), enc.encode("c")]), (t) => seen.push(t));
    expect(r.text).toBe("abc");
    expect(seen).toEqual(["a", "ab", "abc"]);
  });
  it("mid error preserves text", async () => {
    const r = await readChatStream(resOf([enc.encode("부분"), new Error("x")]));
    expect(r).toEqual({ ok: false, text: "부분" });
  });
  it("error at first chunk / empty / null body", async () => {
    expect(await readChatStream(resOf([new Error("x")]))).toEqual({ ok: false, text: "" });
    expect(await readChatStream(resOf([]))).toEqual({ ok: true, text: "" });
    expect(await readChatStream({ body: null } as unknown as Response)).toEqual({ ok: false, text: "" });
  });
  it("empty chunk ignored; dangling partial byte at end", async () => {
    const r = await readChatStream(resOf([new Uint8Array(0), enc.encode("x"), new Uint8Array([0xea])]));
    expect(r.ok).toBe(true);
    expect(r.text.startsWith("x")).toBe(true);
  });
});
