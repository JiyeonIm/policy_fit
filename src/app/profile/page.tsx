import { Suspense } from "react";
import { connection } from "next/server";
import { BenefitsDataMissingError, listRegions, type Region } from "../../lib/benefits/index.ts";
import { DataMissing } from "../../components/DataMissing";
import { ErrorNotice } from "../../components/ErrorNotice";
import { Loading } from "../../components/Loading";
import { SiteHeader } from "../../components/SiteHeader";
import { ProfileForm } from "./ProfileForm";

// 지역 목록은 서버에서 수집 데이터로 만들어 폼에 props로 넘긴다 (SPEC 4.4).
async function ProfileContent() {
  await connection(); // 요청 시점에 데이터 파일을 읽고 현재 연도를 정한다
  let regions: Region[];
  try {
    regions = await listRegions();
  } catch (e) {
    if (e instanceof BenefitsDataMissingError) return <DataMissing />;
    return <ErrorNotice />;
  }
  return <ProfileForm regions={regions} currentYear={new Date().getFullYear()} />;
}

export default function ProfilePage() {
  return (
    <>
      <SiteHeader />
      <h1 className="page-title">내 프로필</h1>
      <Suspense fallback={<Loading />}>
        <ProfileContent />
      </Suspense>
    </>
  );
}
