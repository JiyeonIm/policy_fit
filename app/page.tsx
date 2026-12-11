"use client";

import { useEffect, useState } from "react";

type CheckStatus = "ok" | "fail" | "skipped";

type Check = {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
};

type HealthResponse = { node: string; checks: Check[] };

const MARK: Record<CheckStatus, string> = { ok: "✅", fail: "❌", skipped: "⏭️" };

function checkLocalStorage(): Check {
  const label = "localStorage 프로필 저장 (브라우저)";
  try {
    const key = "policy-fit:init-check";
    const profile = { 출생연도: 1995, 거주지: "서울특별시 광진구" };
    window.localStorage.setItem(key, JSON.stringify(profile));
    const back = JSON.parse(window.localStorage.getItem(key) ?? "null") as typeof profile | null;
    window.localStorage.removeItem(key);
    const same = back?.거주지 === profile.거주지;
    return {
      id: "localstorage",
      label,
      status: same ? "ok" : "fail",
      detail: same ? "한글 포함 객체를 저장하고 다시 읽음" : "읽은 값이 다름",
    };
  } catch (error) {
    return {
      id: "localstorage",
      label,
      status: "fail",
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

export default function Home() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [local, setLocal] = useState<Check | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const localResult = checkLocalStorage();
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as HealthResponse;
        if (!cancelled) {
          setLocal(localResult);
          setHealth(body);
        }
      } catch (e) {
        if (!cancelled) {
          setLocal(localResult);
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  const checks: Check[] = [
    {
      id: "render",
      label: "Next.js + TypeScript 렌더링",
      status: "ok",
      detail: "이 페이지가 클라이언트에서 실행됨",
    },
    ...(local ? [local] : []),
    ...(health?.checks ?? []),
  ];
  const failed = checks.filter((c) => c.status === "fail").length;
  const done = Boolean(health && local) && !error;

  return (
    <main style={{ maxWidth: 520, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>policy_fit 초기 검증</h1>
      <p style={{ color: "#555", marginTop: 0, fontSize: 14 }}>
        정해진 Tech Stack이 이 환경에서 동작하는지 확인하는 임시 페이지입니다.
      </p>
      {error && <p style={{ color: "#b00020" }}>/api/health 호출 실패: {error}</p>}
      {!done && !error && <p>확인 중…</p>}
      <ul style={{ listStyle: "none", padding: 0 }}>
        {checks.map((c) => (
          <li key={c.id} data-status={c.status} style={{ padding: "10px 0", borderBottom: "1px solid #eee" }}>
            <div>
              {MARK[c.status]} <strong>{c.label}</strong>
            </div>
            <div style={{ color: "#555", fontSize: 13, marginLeft: 26 }}>{c.detail}</div>
          </li>
        ))}
      </ul>
      {done && (
        <p data-testid="summary" style={{ fontWeight: 600 }}>
          {failed === 0 ? "검증 완료: 실패 항목 없음" : `실패 ${failed}건`}
          {health ? ` (Node ${health.node})` : ""}
        </p>
      )}
    </main>
  );
}
