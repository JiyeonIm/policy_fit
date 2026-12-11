import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { serviceListResponseSchema } from "@/lib/schemas";

type CheckStatus = "ok" | "fail" | "skipped";

type Check = {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
};

const OPEN_API_URL = "https://api.odcloud.kr/api/gov24/v3/serviceList";
const CACHE_DIR = path.join(process.cwd(), ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "healthcheck.json");

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function checkEnvKey(): Promise<Check> {
  const set = Boolean(process.env.DATA_GO_KR_SERVICE_KEY);
  return {
    id: "env",
    label: ".env.local 환경변수 (DATA_GO_KR_SERVICE_KEY)",
    status: set ? "ok" : "fail",
    detail: set ? "서버에서 읽힘 (값은 노출하지 않음)" : "값이 없음",
  };
}

async function checkOpenApi(): Promise<Check> {
  const key = process.env.DATA_GO_KR_SERVICE_KEY;
  const label = "공공서비스 Open API 호출 (서버에서)";
  if (!key) {
    return { id: "openapi", label, status: "skipped", detail: "인증키 없음" };
  }
  try {
    const url = new URL(OPEN_API_URL);
    url.searchParams.set("serviceKey", key);
    url.searchParams.set("page", "1");
    url.searchParams.set("perPage", "1");
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      return { id: "openapi", label, status: "fail", detail: `HTTP ${res.status}` };
    }
    const parsed = serviceListResponseSchema.safeParse(await res.json());
    if (!parsed.success) {
      return {
        id: "openapi",
        label,
        status: "fail",
        detail: `zod 검증 실패: ${parsed.error.issues[0]?.message ?? "알 수 없음"}`,
      };
    }
    return {
      id: "openapi",
      label,
      status: "ok",
      detail: `zod 검증 통과. 전체 ${parsed.data.totalCount}건, 첫 서비스: ${parsed.data.data[0]?.서비스명 ?? "-"}`,
    };
  } catch (error) {
    return { id: "openapi", label, status: "fail", detail: message(error) };
  }
}

async function checkJsonCache(): Promise<Check> {
  const label = "JSON 파일 캐시 (쓰기·읽기)";
  try {
    const payload = { savedAt: new Date().toISOString(), 서비스명: "한글 round-trip" };
    await mkdir(CACHE_DIR, { recursive: true });
    await writeFile(CACHE_FILE, JSON.stringify(payload), "utf-8");
    const back = JSON.parse(await readFile(CACHE_FILE, "utf-8")) as typeof payload;
    await rm(CACHE_FILE);
    const same = back.서비스명 === payload.서비스명;
    return {
      id: "cache",
      label,
      status: same ? "ok" : "fail",
      detail: same ? "한글 포함 JSON을 저장하고 다시 읽음" : "읽은 값이 다름",
    };
  } catch (error) {
    return { id: "cache", label, status: "fail", detail: message(error) };
  }
}

async function checkClaude(): Promise<Check> {
  const label = "Claude API (@anthropic-ai/sdk)";
  let Anthropic: typeof import("@anthropic-ai/sdk").default;
  try {
    Anthropic = (await import("@anthropic-ai/sdk")).default;
  } catch (error) {
    return { id: "claude", label, status: "fail", detail: `SDK 로드 실패: ${message(error)}` };
  }
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      id: "claude",
      label,
      status: "skipped",
      detail: "SDK 로드 성공. ANTHROPIC_API_KEY가 없어 실제 호출은 하지 않음",
    };
  }
  try {
    const client = new Anthropic({ apiKey });
    const res = await client.messages.create({
      model: "claude-sonnet-5-5",
      max_tokens: 16,
      messages: [{ role: "user", content: "ping" }],
    });
    return { id: "claude", label, status: "ok", detail: `응답 수신 (model: ${res.model})` };
  } catch (error) {
    return { id: "claude", label, status: "fail", detail: message(error) };
  }
}

export async function GET() {
  const checks = await Promise.all([
    checkEnvKey(),
    checkOpenApi(),
    checkJsonCache(),
    checkClaude(),
  ]);
  return Response.json({ node: process.version, checks });
}
