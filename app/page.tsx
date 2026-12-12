import { Suspense } from "react";
import { connection } from "next/server";
import { BenefitsDataMissingError, listBenefits } from "../lib/benefits/index.ts";
import { DataMissing } from "../components/DataMissing";
import { ErrorNotice } from "../components/ErrorNotice";
import { Loading } from "../components/Loading";

type DataState = { kind: "ok"; count: number } | { kind: "missing" } | { kind: "error" };

async function readState(): Promise<DataState> {
  try {
    const items = await listBenefits();
    return { kind: "ok", count: items.length };
  } catch (e) {
    if (e instanceof BenefitsDataMissingError) return { kind: "missing" };
    return { kind: "error" };
  }
}

// 임시 자리표시 홈. T-12에서 맞춤 혜택 목록으로 교체한다.
async function DataStatus() {
  await connection(); // 요청 시점에 데이터 파일 상태를 읽는다 (빌드 시 파일 유무와 무관)
  const state = await readState();
  if (state.kind === "missing") return <DataMissing />;
  if (state.kind === "error") return <ErrorNotice />;
  return <p>혜택 데이터 {state.count.toLocaleString("ko-KR")}건을 불러왔습니다.</p>;
}

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <DataStatus />
    </Suspense>
  );
}
