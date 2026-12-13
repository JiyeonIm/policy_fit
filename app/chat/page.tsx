import { Suspense } from "react";
import { Loading } from "../../components/Loading";
import { ChatGate } from "./ChatGate";

// 상담 화면: /chat (D-62). 동의는 브라우저 localStorage에만 있으므로 게이트는 클라이언트에서 판단한다.
// 상세에서 열 때의 serviceId는 쿼리로 받으므로 useSearchParams를 쓰는 컴포넌트를 Suspense로 감싼다.
export default function ChatPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ChatGate />
    </Suspense>
  );
}
