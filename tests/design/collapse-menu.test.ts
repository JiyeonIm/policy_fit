import { existsSync } from "node:fs";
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

// T-18 U-2: 상세 접기 기본값
describe("상세 구역 기본 펼침", () => {
  it("판정 근거와 신청기한만 펼친다", () => {
    expect(isDetailSectionOpenByDefault("reasons")).toBe(true);
    expect(isDetailSectionOpenByDefault("deadline")).toBe(true);
  });
  it("나머지 8개 구역은 접는다", () => {
    for (const k of ["support", "target", "criteria", "method", "documents", "agency", "contact", "laws"] as const) {
      expect(isDetailSectionOpenByDefault(k)).toBe(false);
    }
  });
  it("펼치는 구역은 정확히 2개다", () => {
    expect(DETAIL_SECTION_KEYS.filter((k) => isDetailSectionOpenByDefault(k))).toEqual(["reasons", "deadline"]);
  });
});

// T-18 U-3: 프로필 더보기
describe("프로필 대상 특성 더보기", () => {
  const { visible, hidden } = splitCollapsible(TRAITS, TRAITS_VISIBLE_COUNT);
  const hiddenCodes = hidden.map((t) => t.code);

  it("보이는 영역과 접힌 영역을 합치면 TRAITS와 같고 순서가 같다", () => {
    expect([...visible, ...hidden]).toEqual([...TRAITS]);
    expect(visible.length).toBe(TRAITS_VISIBLE_COUNT);
    expect(hidden.length).toBeGreaterThan(0);
  });
  it("접힌 영역에 선택값이 하나라도 있으면 펼친 채 시작한다", () => {
    expect(shouldStartExpanded([hiddenCodes[0]], hiddenCodes)).toBe(true);
    expect(shouldStartExpanded([visible[0].code, hiddenCodes[hiddenCodes.length - 1]], hiddenCodes)).toBe(true);
  });
  it("선택이 비었거나 보이는 영역만 선택되어 있으면 접힌 채 시작한다", () => {
    expect(shouldStartExpanded([], hiddenCodes)).toBe(false);
    expect(shouldStartExpanded(null, hiddenCodes)).toBe(false);
    expect(shouldStartExpanded(undefined, hiddenCodes)).toBe(false);
    expect(shouldStartExpanded([visible[0].code], hiddenCodes)).toBe(false);
  });
  it("경계값: 0개, 전체 개수, 초과 개수", () => {
    expect(splitCollapsible(TRAITS, 0).visible).toEqual([]);
    expect(splitCollapsible(TRAITS, TRAITS.length).hidden).toEqual([]);
    expect(splitCollapsible(TRAITS, 999).hidden).toEqual([]);
    expect(splitCollapsible([], 9)).toEqual({ visible: [], hidden: [] });
  });
});

// T-18 U-4: 메뉴 항목
describe("메뉴 항목", () => {
  it("정확히 3개이고 라벨과 링크가 맞다", () => {
    expect(MENU_ITEMS.map((m) => [m.label, m.href])).toEqual([
      ["맞춤 혜택", "/"],
      ["내 프로필", "/profile"],
      ["AI 상담", "/chat"],
    ]);
  });
  it("저장, 알림, 혜택 찾기 항목이 없다", () => {
    for (const m of MENU_ITEMS) {
      expect(m.label).not.toMatch(/저장|알림|혜택 찾기/);
      expect(m.href).not.toMatch(/saved|notif|search|find/);
    }
  });
  it("링크가 실제 app 라우트와 일치한다", () => {
    for (const m of MENU_ITEMS) {
      const dir = m.href === "/" ? "src/app" : `src/app${m.href}`;
      expect(existsSync(new URL(`../../${dir}/page.tsx`, import.meta.url))).toBe(true);
    }
  });
  it("현재 화면: 상세와 알 수 없는 경로는 현재 링크가 없다", () => {
    expect(currentMenuHref("/")).toBe("/");
    expect(currentMenuHref("/profile")).toBe("/profile");
    expect(currentMenuHref("/chat")).toBe("/chat");
    expect(currentMenuHref("/benefits/123")).toBeNull();
    expect(currentMenuHref(null)).toBeNull();
  });
});
