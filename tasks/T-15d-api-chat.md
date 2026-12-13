# T-15d API: POST /api/chat (스트리밍, 검증, 레이트 리밋)
- 상태: done
- 의존: T-15c
- 관련 문서: SPEC.md §5.1, §6.2, §8, DECISION.md D-25, D-39, D-59(3, 6), FR-04
- 결정 완료: 제한 값은 DECISION.md D-60이다(IP당 분당 10회, 메시지 1,000자, `messages` 20개, 본문 20KB, 초과 시 400).

## 목표
클라이언트가 `{ messages, profile, serviceId? }`를 보내면 AI 답변이 일반 텍스트 스트림으로 돌아오고, 잘못된 요청과 과도한 요청과 AI 실패가 구분된 오류로 거절된다.

## 범위
- 포함:
  - `app/api/chat/route.ts`의 `POST`. 요청 본문을 zod로 검증한다(`z.strictObject`). `messages`는 `{ role: "user" | "assistant", content: string }` 배열이며 마지막 메시지는 `user`다. `profile`은 null 가능(`createProfileSchema` 재사용, 다른 API와 같이 출생연도 허용 범위는 요청마다 생성). `serviceId`는 선택.
  - 가구원 수 처리: 프로필 스키마에 `householdSize`가 있어도 서버는 AI 처리 전에 이 값을 제거해 어떤 곳으로도 넘기지 않는다(SPEC 8, D-34).
  - 응답: 성공 시 `Content-Type: text/plain; charset=utf-8` 텍스트 스트림(T-15c 출력). 오류는 기존 API와 같은 `{ error: { code, message } }` JSON과 상태 코드(400 형식 오류, 404 `serviceId` 없음, 429 제한 초과(`Retry-After` 포함), 502/500 AI·서버 오류, 503 API 키 또는 데이터 파일 없음).
  - IP별 분당 요청 수 제한(D-59 6). 횟수는 `lib/ai/config.ts` 설정값 한 곳에서 관리한다. 저장은 서버 메모리다(DB 없음).
  - 프로필 값, 메시지 본문, API 키를 응답 오류 본문과 서버 로그에 남기지 않는다. `GET`은 405.
  - 스트림 시작 전 실패(검증, 제한, 서비스 없음, 키 없음)는 HTTP 오류로, 스트림 도중 실패는 스트림 오류로 클라이언트가 감지할 수 있게 한다(T-15c U-7).
- 제외: 동의 여부 확인(동의는 localStorage이므로 서버가 알 수 없다. 화면이 막는다, T-15e), UI, 평가 스크립트.
- Next.js Route Handler 스트리밍 문서(`node_modules/next/dist/docs/app/api-reference/file-conventions/route.md`, `app/guides/streaming.md`)를 먼저 확인한다. `cacheComponents` 설정이 켜져 있으므로 라우트 동작에 영향이 없는지 확인한다.

## 산출물
- `app/api/chat/route.ts`, 레이트 리밋 구현(`lib/ai/rate-limit.ts` 등, Generator가 결정, 보고에 기록), `lib/ai/config.ts`에 설정값 추가
- `tests/api/chat.test.ts`

## 완성 기준
- [S-1] (Syntax_reviewer) `npm run lint`, `npx tsc --noEmit`, `npm run build`가 통과한다.
- [S-2] (Syntax_reviewer) 라우트 코드에 `console.*` 호출로 `request` 본문, `profile`, `messages`, 키를 출력하는 곳이 없다. `NEXT_PUBLIC_`가 코드 어디에도 없다. `ANTHROPIC_API_KEY` 참조는 앱 코드(`app/`, `lib/`)에서 T-15c 어댑터 한 곳뿐이다(`scripts/`와 테스트는 제외, D-61).
- [S-3] (Syntax_reviewer) 요청 본문 스키마가 `z.strictObject`이고 `app/api/benefits` 라우트와 같은 오류 응답 형태를 쓴다. 분당 제한 값이 코드에 리터럴로 흩어지지 않고 설정 한 곳에만 있다.
- [U-1] (Unit_tester) 가짜 AI 클라이언트로 유효한 요청을 보내면 200, `text/plain` 스트림이 오고 이어 붙인 본문이 가짜 응답과 같다.
- [U-2] (Unit_tester) JSON이 아닌 본문, `messages` 누락·빈 배열, 마지막 메시지가 `assistant`, 잘못된 `role`, 알 수 없는 추가 필드, 형식이 틀린 프로필은 400이며 응답 본문에 요청에 있던 프로필 값과 메시지 내용이 되풀이되지 않는다.
- [U-3] (Unit_tester) 존재하지 않는 `serviceId`는 404 `NOT_FOUND`다. `serviceId` 없이도 정상 동작한다. `profile`이 null이어도 정상 동작한다.
- [U-4] (Unit_tester) 같은 IP로 제한 횟수 + 1번째 요청은 429와 `Retry-After`가 오고 AI 클라이언트는 호출되지 않는다. 시간이 1분 지나면(가짜 시계) 다시 허용된다. 다른 IP는 영향을 받지 않는다.
- [U-5] (Unit_tester) 프로필에 `householdSize`가 있는 요청을 보내도 가짜 AI 클라이언트가 받은 시스템 프롬프트와 도구 컨텍스트에 그 값이 없다.
- [U-6] (Unit_tester) 로그 스파이(`console.log/info/warn/error` 감시)가 요청 처리 전체에서 프로필 값(예: 출생연도 문자열), 메시지 본문을 받은 적이 없다(성공, 400, 429, AI 실패 경로 모두).
- [U-7] (Unit_tester) 가짜 AI 클라이언트가 호출 전에 실패하면 502(또는 500), API 키 환경변수가 없으면 503이며 응답 본문에 키 값이나 환경변수 값이 없다. 스트림 도중 실패하면 응답 본문 스트림 읽기가 오류로 끝난다.
- [U-8] (Unit_tester) `GET /api/chat`은 405와 `Allow: POST`다.
- [U-9] (Unit_tester) 목록·상세 API(`/api/benefits/search`, `/api/benefits/[id]`)의 기존 테스트가 그대로 통과한다(AI 실패가 목록·상세에 영향 없음, SPEC 8).
- [E-1] 해당 없음(화면 없음, T-15f에서 검증).

## 검증 방법
1. `npm run lint`, `npx tsc --noEmit`, `npm run build`.
2. `npm test`. 라우트 핸들러 `POST`를 `new Request(...)`로 직접 호출하고 AI 어댑터는 가짜로 바꾼다(`vi.mock` 등). 실제 Anthropic API와 네트워크를 쓰지 않고 비용이 없다.
3. 선택 확인(비용 소액): `.env.local`에 키가 있으면 `npm run dev` 후 `curl -N -X POST http://localhost:3000/api/chat -H "content-type: application/json" -d '{"messages":[{"role":"user","content":"청년 월세 지원 알려줘"}],"profile":null}'`로 스트림이 오는지, 같은 요청을 제한 횟수 + 1번 빠르게 보내 429가 오는지 확인한다. 키가 없으면 생략하고 보고한다.

## 기능별 state
기능 | 내용 | 대응 기준 | State | Loop
F01 | 요청 본문 검증(strictObject, 크기·개수 한도, 오류 형태, 404 serviceId) | S-3, U-2, U-3 | pass | 4
F02 | 텍스트 스트림 응답과 AI 실패 구분(502/503, 스트림 도중 실패), GET 405 | U-1, U-7, U-8 | pass | 4
F03 | IP별 분당 요청 제한(설정 한 곳, Retry-After) | S-3, U-4 | pass | 4
F04 | 프라이버시(householdSize 제거, 로그·키 노출 금지) | S-2, U-5, U-6 | pass | 4
F05 | 빌드 통과와 기존 API 회귀 없음 | S-1, U-9 | pass | 4

## 열린 질문
1. (결정됨, D-60) `/api/chat`의 분당 요청 제한은 IP당 10회다.
2. (결정됨, D-60) 요청 크기 상한은 메시지 한 개 1,000자, `messages` 20개, 본문 20KB이며 넘으면 400으로 거절한다(자르지 않는다).
3. (결정됨, D-61) 기본은 모든 요청을 한 키로 묶는 전체 합산이다. 환경변수 `TRUST_PROXY_HEADERS=true`일 때만 `x-forwarded-for` 첫 값을 IP로 쓰고, 헤더가 없으면 한 키로 묶는다.
4. (확인됨, D-60) 서버 메모리 레이트 리밋은 서버 재시작 시 초기화되고 여러 인스턴스 사이에 공유되지 않는다(DB 없음 제약). MVP 한계로 받아들이는지 확인한다.
5. (결정됨, D-61) 메시지 본문도 서버 로그와 오류 본문에 남기지 않는다(사용자 확정).
