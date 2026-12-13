import { ChatGate } from "./ChatGate";

// 상담 화면: /chat (D-62). 동의는 브라우저 localStorage에만 있으므로 게이트는 클라이언트에서 판단한다.
export default function ChatPage() {
  return <ChatGate />;
}
