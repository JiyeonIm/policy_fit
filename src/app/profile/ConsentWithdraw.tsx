"use client";

import { useState } from "react";
import { clearConsent, readConsent } from "../../lib/consent/index.ts";
import {
  CONSENT_WITHDRAW_LABEL,
  CONSENT_WITHDRAW_TEXT,
  CONSENT_WITHDRAW_TITLE,
} from "../../components/messages";

// 동의 상태일 때만 보인다. 철회해도 프로필은 지우지 않는다 (D-59 6).
// 하이드레이션이 끝난 뒤에만 렌더되므로 초기값에서 저장소를 읽어도 된다.
export function ConsentWithdraw() {
  const [consented, setConsented] = useState(() => readConsent());
  if (!consented) return null;
  return (
    <section className="consent-withdraw" data-testid="consent-withdraw">
      <h2 className="consent-withdraw-title">{CONSENT_WITHDRAW_TITLE}</h2>
      <p>{CONSENT_WITHDRAW_TEXT}</p>
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => {
          clearConsent();
          setConsented(false);
        }}
      >
        {CONSENT_WITHDRAW_LABEL}
      </button>
    </section>
  );
}
