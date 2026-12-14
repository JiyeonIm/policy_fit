import type { Metadata } from "next";
import "./globals.css";
import { FixedNotice } from "../components/FixedNotice";

export const metadata: Metadata = {
  title: "내 혜택 알리미 | PolicyFit",
  description: "AI 맞춤형 정부 혜택 알리미",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>
        <div className="app-shell">
          <main className="app-main">{children}</main>
          <FixedNotice />
        </div>
      </body>
    </html>
  );
}
