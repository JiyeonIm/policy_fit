import Link from "next/link";

// 서비스 로고 (D-68). 목록, 프로필, 상세 화면 맨 위에만 둔다. 상담과 동의 화면(/chat)은 전체 화면이라 두지 않는다.
export function SiteHeader() {
  return (
    <header className="site-header">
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
    </header>
  );
}
