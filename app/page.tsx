import { MainList } from "./MainList";
import { SiteHeader } from "../components/SiteHeader";

// 메인: 맞춤 혜택 목록. 프로필은 브라우저에만 있으므로 목록은 클라이언트에서 불러온다.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <MainList />
    </>
  );
}
