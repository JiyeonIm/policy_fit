"use client";

import { useEffect, useRef } from "react";
import {
  CONSENT_AGREE_LABEL,
  CONSENT_BODY_OPTIONAL,
  CONSENT_BODY_QUESTION,
  CONSENT_BODY_TRANSFER,
  CONSENT_DECLINE_LABEL,
  CONSENT_TITLE,
} from "../../components/messages";

type Props = { onAgree: () => void; onDecline: () => void };

export function ConsentScreen({ onAgree, onDecline }: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titleRef.current?.focus(); // 화면이 열리면 제목으로 포커스를 옮긴다 (SPEC 7.4)
  }, []);

  return (
    <section className="consent" data-testid="consent-screen">
      <h1 className="page-title" tabIndex={-1} ref={titleRef}>
        {CONSENT_TITLE}
      </h1>
      <p>{CONSENT_BODY_TRANSFER}</p>
      <p>{CONSENT_BODY_QUESTION}</p>
      <p>{CONSENT_BODY_OPTIONAL}</p>
      <div className="consent-actions">
        <button type="button" className="btn btn--block" onClick={onAgree}>
          {CONSENT_AGREE_LABEL}
        </button>
        <button type="button" className="btn btn--block btn--secondary" onClick={onDecline}>
          {CONSENT_DECLINE_LABEL}
        </button>
      </div>
    </section>
  );
}
