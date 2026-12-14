import { readdirSync, readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DETAIL_SECTION_KEYS,
  TRAITS_VISIBLE_COUNT,
  isDetailSectionOpenByDefault,
  shouldStartExpanded,
  splitCollapsible,
} from "../../src/components/collapse-defaults.ts";
import { MENU_ITEMS, currentMenuHref } from "../../src/components/menu-items.ts";
import { TRAITS } from "../../src/lib/profile/index.ts";

describe("T-18 review: 상세 기본값", () => {
  it("10개 구역 키, 중복 없음, 펼침은 reasons/deadline뿐", () => {
    expect(new Set(DETAIL_SECTION_KEYS).size).toBe(10);
    expect(DETAIL_SECTION_KEYS.filter(isDetailSectionOpenByDefault)).toEqual(["reasons", "deadline"]);
  });
  it("알 수 없는 키/빈 문자열은 접힘", () => {
    for (const k of ["", " ", "판정 근거", "REASONS", undefined, null] as unknown[]) {
      expect(isDetailSectionOpenByDefault(k as never)).toBe(false);
    }
  });
  it("BenefitDetail의 sectionKey 사용이 키 10개와 일치", () => {
    const src = readFileSync("src/app/benefits/[id]/BenefitDetail.tsx", "utf8");
    for (const k of DETAIL_SECTION_KEYS) expect(src).toContain(`"${k}"`);
  });
});

describe("T-18 review: 더보기", () => {
  const codes = (a: readonly { code: string }[]) => a.map((t) => t.code);
  it("경계: 음수, 소수, NaN, Infinity", () => {
    expect(splitCollapsible(TRAITS, -3).visible).toEqual([]);
    expect(splitCollapsible(TRAITS, 2.9).visible.length).toBe(2);
    const nan = splitCollapsible(TRAITS, NaN);
    expect(nan.visible.length + nan.hidden.length).toBe(TRAITS.length);
    const inf = splitCollapsible(TRAITS, Infinity);
    expect(inf.visible.length + inf.hidden.length).toBe(TRAITS.length);
  });
  it("원본 배열을 변형하지 않는다", () => {
    const before = codes(TRAITS);
    splitCollapsible(TRAITS, 5);
    expect(codes(TRAITS)).toEqual(before);
  });
  it("모든 접힌 코드 각각 단독 선택 시 펼침, 보이는 코드 단독은 접힘", () => {
    const { visible, hidden } = splitCollapsible(TRAITS);
    const hc = codes(hidden);
    for (const c of hc) expect(shouldStartExpanded([c], hc)).toBe(true);
    for (const c of codes(visible)) expect(shouldStartExpanded([c], hc)).toBe(false);
    expect(shouldStartExpanded(["JA9999", "한글", ""], hc)).toBe(false);
    expect(shouldStartExpanded([hc[0]], [])).toBe(false);
  });
  it("배타 코드 JA0322 위치와 TRAITS 중복 없음", () => {
    expect(new Set(codes(TRAITS)).size).toBe(TRAITS.length);
    expect(codes(TRAITS)).toContain("JA0322");
  });
});

describe("T-18 review: 메뉴", () => {
  it("목록 불변, 중복 href 없음, href 실제 라우트", () => {
    expect(MENU_ITEMS.length).toBe(3);
    expect(new Set(MENU_ITEMS.map((m) => m.href)).size).toBe(3);
    for (const m of MENU_ITEMS) expect(existsSync(`src/app${m.href === "/" ? "" : m.href}/page.tsx`)).toBe(true);
  });
  it("currentMenuHref 이상 입력", () => {
    for (const p of ["", " ", "/profile/", "/Profile", "/chat?x=1", "/benefits", "/profile/x", "프로필", undefined]) {
      expect(currentMenuHref(p as never)).toBeNull();
    }
  });
  it("/chat 하위에 SiteHeader 없음, lib 미수정 import", () => {
    const walk = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
    for (const f of walk("src/app/chat")) expect(readFileSync(f, "utf8")).not.toContain("SiteHeader");
    for (const f of ["src/components/collapse-defaults.ts", "src/components/menu-items.ts"])
      expect(readFileSync(f, "utf8")).not.toMatch(/lib\/ai/);
  });
});
