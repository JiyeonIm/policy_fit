import { Suspense } from "react";
import { BenefitDetail } from "./BenefitDetail";
import { Loading } from "../../../components/Loading";
import { SiteHeader } from "../../../components/SiteHeader";

// 상세: /benefits/[id]. 프로필은 브라우저에만 있으므로 상세 조회는 클라이언트에서 POST로 한다 (D-39).
// params는 요청 시점 데이터라 Suspense 안에서 읽는다.
async function Resolved({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BenefitDetail id={id} />;
}

export default function BenefitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<Loading />}>
        <Resolved params={params} />
      </Suspense>
    </>
  );
}
