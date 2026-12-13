"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { MENU_ITEMS, currentMenuHref } from "./menu-items";
import { MENU_CLOSE_LABEL, MENU_NAV_LABEL, MENU_OPEN_LABEL } from "./messages";

// 서비스 로고와 메뉴 (D-68, T-18). 목록, 프로필, 상세 화면 맨 위에만 둔다. 상담과 동의 화면(/chat)은 전체 화면이라 두지 않는다.
// 1024px 미만은 햄버거 버튼과 펼침 메뉴, 1024px 이상은 상단 가로 메뉴 (CSS로 전환).
export function SiteHeader() {
  // usePathname은 동적 경로(/benefits/[id])를 미리 그릴 때 Suspense 경계가 필요하다. 경로를 알기 전에는 현재 링크 표시만 없다.
  return (
    <Suspense fallback={<HeaderView current={null} />}>
      <HeaderWithPath />
    </Suspense>
  );
}

function HeaderWithPath() {
  return <HeaderView current={currentMenuHref(usePathname())} />;
}

function HeaderView({ current }: { current: string | null }) {
  const menuId = useId(); // 같은 화면이 숨겨진 채 하나 더 남아 있어도 id가 겹치지 않게 한다
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!open) return;
    // 메뉴를 열면 포커스를 첫 링크로 옮긴다 (SPEC 7.4)
    firstLinkRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus(); // 닫으면 포커스는 햄버거 버튼으로 돌아간다
    }
    function onPointerDown(e: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <header className="site-header" ref={headerRef}>
      <div className="site-header-bar">
        <Link
          href="/"
          className="site-logo"
          aria-label="내 혜택 알리미 (PolicyFit) 메인"
        >
          <svg
            className="site-logo-mark"
            viewBox="0 0 32 32"
            aria-hidden="true"
            focusable="false"
          >
            <rect width="32" height="32" rx="8" fill="currentColor" />
            <g fill="#ffffff">
              <path d="M16 6l9 4.5v1.5H7v-1.5z" />
              <rect x="9" y="13.5" width="2.5" height="8" />
              <rect x="14.75" y="13.5" width="2.5" height="8" />
              <rect x="20.5" y="13.5" width="2.5" height="8" />
              <rect x="7" y="23" width="18" height="2.5" />
            </g>
          </svg>
          <span>PolicyFit</span>
        </Link>
        <button
          type="button"
          ref={buttonRef}
          className="menu-toggle"
          aria-label={open ? MENU_CLOSE_LABEL : MENU_OPEN_LABEL}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
        <nav
          id={menuId}
          className={open ? "site-menu site-menu--open" : "site-menu"}
          aria-label={MENU_NAV_LABEL}
        >
          <ul>
            {MENU_ITEMS.map((m, i) => (
              <li key={m.href}>
                <Link
                  href={m.href}
                  ref={i === 0 ? firstLinkRef : undefined}
                  className="site-menu-link"
                  aria-current={current === m.href ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
