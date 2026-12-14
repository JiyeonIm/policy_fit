"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { readConsent, writeConsent } from "../../lib/consent/index.ts";
import { Loading } from "../../components/Loading";
import { ConsentScreen } from "./ConsentScreen";
import { ChatScreen } from "./ChatScreen";

const subscribeNothing = () => () => {};

export function ChatGate() {
  // 서버 렌더와 첫 클라이언트 렌더는 같은 로딩 화면이고, 이후에 저장소를 읽는다.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  if (!hydrated) return <Loading />;
  return <Gate />;
}

function Gate() {
  const router = useRouter();
  const params = useSearchParams();
  const [consented, setConsented] = useState(() => readConsent());

  // serviceId가 바뀌면 대화 상태를 새로 시작한다(상세에서 연 대화가 다른 진입과 섞이지 않게).
  if (consented) return <ChatScreen key={params.get("serviceId")?.trim() ?? ""} />;

  return (
    <ConsentScreen
      onAgree={() => {
        writeConsent();
        setConsented(true);
      }}
      onDecline={() => {
        // 이전 화면(메인 또는 상세)으로 돌아간다. 기록이 없으면 메인으로 간다.
        if (window.history.length > 1) router.back();
        else router.replace("/");
      }}
    />
  );
}
