import { runCollect } from "../src/lib/benefits/collect-core.ts";
import path from "node:path";

// 실행: npm run collect (node --env-file=.env.local scripts/collect.ts)
// 인증키 값은 어디에도 출력하지 않는다.
const code = await runCollect({
  fetch: (url) => fetch(url, { cache: "no-store" }),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  key: process.env.DATA_GO_KR_SERVICE_KEY ?? "",
  dataDir: path.join(process.cwd(), "data"),
  log: (m) => console.log(m),
  logError: (m) => console.error(m),
});
process.exitCode = code;
