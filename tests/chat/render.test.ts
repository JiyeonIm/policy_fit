import { describe, expect, it } from "vitest";
import { classifyHref, parseAnswer, parseInline, type Inline } from "../../src/lib/chat/render.ts";

function links(nodes: Inline[]): Inline[] {
  return nodes.flatMap((n) =>
    n.type === "bold" ? links(n.children) : n.type === "text" ? [] : [n],
  );
}

describe("링크 변환 [U-1]", () => {
  it("/benefits/{서비스ID}는 앱 내부 링크", () => {
    const out = parseInline("[기초연금](/benefits/SSE000000170)");
    expect(out).toEqual([{ type: "internal", label: "기초연금", href: "/benefits/SSE000000170" }]);
  });

  it("https 링크는 외부 링크", () => {
    const out = parseInline("[공식](https://plus.gov.kr/service/123?a=1)");
    expect(out).toEqual([{ type: "external", label: "공식", href: "https://plus.gov.kr/service/123?a=1" }]);
  });

  it("http 링크도 외부 링크, 앞뒤 텍스트는 유지", () => {
    const out = parseInline("보세요 [공식](http://example.go.kr/a) 입니다");
    expect(out).toEqual([
      { type: "text", text: "보세요 " },
      { type: "external", label: "공식", href: "http://example.go.kr/a" },
      { type: "text", text: " 입니다" },
    ]);
  });
});

describe("안전성 [U-2]", () => {
  const bad = [
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "//evil.example",
    "//evil.example/benefits/abc",
    "/api/chat",
    "/benefits/",
    "/benefits/abc/def",
    "/benefits/../api/chat",
    "/benefits/abc?x=1",
    "vbscript:x",
    "ftp://example.com/a",
    "https://",
    "mailto:a@b.c",
  ];
  for (const href of bad) {
    it(`링크로 만들지 않는다: ${href}`, () => {
      expect(classifyHref(href)).toBeNull();
      const out = parseInline(`[누르세요](${href})`);
      expect(links(out)).toEqual([]);
      expect(out).toEqual([{ type: "text", text: `[누르세요](${href})` }]);
    });
  }

  it("<script> 문자열은 HTML이 아닌 일반 텍스트", () => {
    const blocks = parseAnswer("<script>alert(1)</script>\n<img src=x onerror=alert(1)>");
    expect(blocks).toEqual([
      {
        type: "paragraph",
        children: [{ type: "text", text: "<script>alert(1)</script>\n<img src=x onerror=alert(1)>" }],
      },
    ]);
  });

  it("굵게 안의 위험 링크도 일반 텍스트", () => {
    const out = parseInline("**[a](javascript:alert(1))**");
    expect(links(out)).toEqual([]);
  });
});

describe("마크다운 범위 (D-63)", () => {
  it("굵게", () => {
    expect(parseInline("가 **나** 다")).toEqual([
      { type: "text", text: "가 " },
      { type: "bold", children: [{ type: "text", text: "나" }] },
      { type: "text", text: " 다" },
    ]);
  });

  it("닫히지 않은 굵게(스트리밍 도중)는 글자 그대로", () => {
    expect(parseInline("가 **나")).toEqual([{ type: "text", text: "가 **나" }]);
  });

  it("글머리 목록과 문단 분리", () => {
    const blocks = parseAnswer("안내입니다.\n\n- 하나\n- **둘**\n\n끝");
    expect(blocks.map((b) => b.type)).toEqual(["paragraph", "list", "paragraph"]);
    const list = blocks[1];
    expect(list.type === "list" && list.items.length).toBe(2);
  });

  it("빈 문자열은 블록 없음", () => {
    expect(parseAnswer("")).toEqual([]);
    expect(parseInline("")).toEqual([]);
  });

  it("긴 URL 텍스트도 그대로 유지", () => {
    const url = "https://example.go.kr/" + "a".repeat(300);
    expect(parseInline(url)).toEqual([{ type: "text", text: url }]);
  });
});
