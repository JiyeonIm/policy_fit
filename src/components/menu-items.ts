import { MENU_CHAT_LABEL, MENU_HOME_LABEL, MENU_PROFILE_LABEL } from "./messages";

// 상단 메뉴 항목 (T-18). 지금 구현된 화면 3개만 둔다. 저장, 알림, 혜택 찾기는 없는 기능이라 넣지 않는다.
export const MENU_ITEMS = [
  { label: MENU_HOME_LABEL, href: "/" },
  { label: MENU_PROFILE_LABEL, href: "/profile" },
  { label: MENU_CHAT_LABEL, href: "/chat" },
] as const;

// 현재 화면 링크. 상세(/benefits/[id])는 어떤 항목도 현재로 보지 않는다.
export function currentMenuHref(pathname: string | null): string | null {
  if (pathname === null) return null;
  const found = MENU_ITEMS.find((m) => m.href === pathname);
  return found ? found.href : null;
}
