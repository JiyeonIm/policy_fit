import { CHAT_RATE_LIMIT_PER_MINUTE, CHAT_RATE_WINDOW_MS } from "./config.ts";

// IP별 분당 요청 수 제한 (D-59 6, D-60). 서버 메모리에만 저장한다(재시작 시 초기화, 인스턴스 간 공유 없음).
// 슬라이딩 윈도우: 최근 CHAT_RATE_WINDOW_MS 안의 요청 시각을 센다.

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSec: number };

export function createRateLimiter(now: () => number = () => Date.now()) {
  const hits = new Map<string, number[]>();

  function prune(t: number) {
    for (const [k, v] of hits) {
      const live = v.filter((x) => t - x < CHAT_RATE_WINDOW_MS);
      if (live.length === 0) hits.delete(k);
      else hits.set(k, live);
    }
  }

  return {
    check(key: string): RateLimitResult {
      const t = now();
      if (hits.size > 1000) prune(t);
      const live = (hits.get(key) ?? []).filter((x) => t - x < CHAT_RATE_WINDOW_MS);
      if (live.length >= CHAT_RATE_LIMIT_PER_MINUTE) {
        hits.set(key, live);
        const retryMs = live[0] + CHAT_RATE_WINDOW_MS - t;
        return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(retryMs / 1000)) };
      }
      live.push(t);
      hits.set(key, live);
      return { allowed: true };
    },
    // 테스트 전용. 운영 코드에서는 쓰지 않는다.
    reset() {
      hits.clear();
    },
  };
}

// 제한 키 (D-61). 기본은 모든 요청을 한 키로 묶는 전체 합산이다.
// trustProxyHeaders가 true일 때만 x-forwarded-for의 첫 값을 IP 키로 쓴다. 헤더가 없거나 비면 한 키로 묶는다.
// 환경변수(TRUST_PROXY_HEADERS)는 이 모듈이 아니라 호출자(라우트)가 읽어 인자로 넘긴다.
export const SHARED_CLIENT_KEY = "shared";

export function clientKey(headers?: Headers, trustProxyHeaders: boolean = false): string {
  if (!trustProxyHeaders) return SHARED_CLIENT_KEY;
  const first = headers?.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first ? `ip:${first}` : SHARED_CLIENT_KEY;
}
