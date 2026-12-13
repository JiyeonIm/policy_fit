# T-15c 대화 루프와 Claude 연동 (lib/ai)
- 상태: done
- 의존: T-15b
- 관련 문서: SPEC.md §5.1, §8, DECISION.md D-08, D-32, D-59(3), FR-04, `@anthropic-ai/sdk`(설치됨), 실험 구현 `scripts/ai-experiment.ts`(`runClaude`)

## 목표
서버 코드가 대화 이력, 프로필, 선택적 `serviceId`를 넣으면 Claude Sonnet이 도구를 최대 5회까지 써서 만든 답변을 일반 텍스트 스트림으로 돌려받을 수 있다.

## 범위
- 포함:
  - Claude 호출 클라이언트 어댑터(`ChatModelClient` 같은 좁은 인터페이스). SDK 호출은 이 어댑터 한 곳에 둔다. 테스트는 이 인터페이스를 가짜로 바꿔 쓴다. API 키는 어댑터 생성 시 서버에서 `process.env.ANTHROPIC_API_KEY`로만 읽는다.
  - 대화 루프: 모델이 도구를 요청하면 T-15b 도구를 실행해 결과를 돌려주고 반복. 한 답변에서 도구 호출은 합계 최대 5회(D-59). 5회에 도달하면 도구 사용을 막고(실험처럼 `tool_choice: none`) 지금까지의 결과로 답하게 한다.
  - 이력 자르기: 최근 10턴만 모델에 보낸다(D-59). "턴"의 정의는 아래 열린 질문 1.
  - 일반 텍스트 스트림 출력: 최종 답변 텍스트 조각을 `ReadableStream<Uint8Array>`(UTF-8)나 `AsyncIterable<string>`으로 흘려 보낸다. 도구 호출 중간 과정은 스트림에 싣지 않는다. 형식은 Generator가 결정하되 T-15d가 그대로 응답 본문으로 쓸 수 있어야 한다.
  - 호출 실패(네트워크, 429, 5xx, 타임아웃)를 구분 가능한 오류로 던지고, 오류 객체와 로그에 프로필 값, 메시지 본문, API 키를 넣지 않는다.
- 제외: HTTP 라우트(T-15d), 레이트 리밋(T-15d), UI. 실제 API를 부르는 자동 테스트는 만들지 않는다.
- Next.js 사용 시 스트리밍 관련 문서(`node_modules/next/dist/docs/app/guides/streaming.md`, `app/api-reference/file-conventions/route.md`)를 먼저 확인한다(스트림 형식 결정에 필요).

## 산출물
- `lib/ai/chat.ts`, `lib/ai/client.ts`(Anthropic SDK 어댑터), `lib/ai/index.ts` 갱신(파일 구성은 Generator가 결정, 보고에 기록)
- `tests/ai/chat-loop.test.ts`(가짜 클라이언트 사용)

## 완성 기준
- [S-1] (Syntax_reviewer) `npm run lint`, `npx tsc --noEmit`, `npm run build`가 통과한다.
- [S-2] (Syntax_reviewer) `@anthropic-ai/sdk` import와 `ANTHROPIC_API_KEY` 참조가 `lib/ai/client.ts`(어댑터) 한 곳에만 있고, `NEXT_PUBLIC_`가 코드 어디에도 없다. `app/`의 클라이언트 컴포넌트(`"use client"`)가 `lib/ai`를 import하지 않는다.
- [S-3] (Syntax_reviewer) `lib/ai`에 `console.log`/`console.error` 등 로깅 호출이 없거나, 있다면 프로필·메시지·키를 출력하지 않음이 코드로 확인된다. `.env.local` 값이 코드·문서·테스트에 없다.
- [S-4] (Syntax_reviewer) 모델 ID를 `lib/ai/config.ts`에서만 가져온다(리터럴 중복 없음).
- [U-1] (Unit_tester) 가짜 클라이언트가 "도구 요청 1회 → 최종 텍스트"를 돌려주면 루프가 도구를 실행하고 결과를 다음 요청에 넣어, 최종 텍스트가 스트림으로 나온다. 스트림 조각을 이어 붙인 문자열이 가짜 클라이언트의 최종 텍스트와 같다.
- [U-2] (Unit_tester) 가짜 클라이언트가 계속 도구를 요청하면 도구 실행은 5회에서 멈추고, 6번째 요청부터는 도구 사용이 막힌 상태(`tool_choice` none 또는 동등한 방식)로 호출되며, 한 응답에서 도구를 여러 개 동시에 요청해도 합계가 5회를 넘지 않는다(초과분은 실행하지 않고 오류 결과를 돌려준다).
- [U-3] (Unit_tester) 이력이 10턴을 넘으면 모델 요청에 최근 10턴만 들어가고 가장 오래된 메시지가 빠진다. 10턴 이하면 모두 들어간다. 잘린 이력의 첫 메시지는 사용자 메시지다(역할 순서가 깨지지 않는다).
- [U-4] (Unit_tester) 모델 요청의 시스템 프롬프트와 도구 정의가 T-15b 출력과 같고, 모델 ID가 설정값이며 `claude-sonnet-5-5`다.
- [U-5] (Unit_tester) `check_eligibility`를 모델이 `profile` 인자와 함께 요청해도 실행에는 호출자가 넘긴 프로필이 쓰인다(요청 본문 프로필 주입, D-59 5).
- [U-6] (Unit_tester) 가짜 클라이언트가 429, 5xx, 타임아웃으로 실패하면 구분 가능한 오류 종류로 던지고, 그 오류의 `message`와 직렬화 결과에 프로필 값(예: 출생연도 문자열), 메시지 본문, API 키 값이 포함되지 않는다.
- [U-7] (Unit_tester) 스트림 중간에서 가짜 클라이언트가 실패하면 스트림 소비자가 오류를 감지할 수 있다(스트림이 정상 종료된 것처럼 보이지 않는다).
- [U-8] (Unit_tester) `serviceId`가 전달되면 시스템 프롬프트에 해당 혜택 맥락이 들어가고, 존재하지 않는 `serviceId`면 맥락 없이 일반 질문으로 처리하거나 구분 가능한 오류를 낸다(어느 쪽인지는 열린 질문 2의 답을 따른다).
- [E-1] 해당 없음(UI 없음). 이 task는 E2E 기준이 없다.

## 검증 방법
1. `npm run lint`, `npx tsc --noEmit`, `npm run build`.
2. `npm test`. 단위 테스트는 가짜 `ChatModelClient`만 쓰고 실제 Anthropic API, 네트워크, API 키를 쓰지 않는다.
3. 선택 확인(자동 통과 조건이 아님, 비용 있음): Reviewer가 `.env.local`에 `ANTHROPIC_API_KEY`가 있으면 소형 점검 스크립트로 질문 1~2개("청년 월세 지원이 뭐가 있어요?" 등)를 실제 호출해 (a) 스트림으로 텍스트가 나오고 (b) 도구가 1회 이상 호출되며 (c) 답변에 `/benefits/` 링크나 공식 URL이 있는지 본다. 실험 때 질문당 입력 약 1.5천~1.6만, 출력 약 0.5천~2.2천 토큰이 들었으므로(`experiments/ai-provider/RESULT.md`) 1~2회면 비용은 작다. 키가 없으면 "라이브 확인 생략"으로 보고한다. 점검 스크립트는 `scripts/`나 `tests/review/`에 두고 키 값을 출력하지 않는다.

## 기능별 state
기능 | 내용 | 대응 기준 | State | Loop
F01 | Claude 어댑터와 설정(키·모델 ID 격리, 시스템 프롬프트·도구 정의 전달) | S-2, S-3, S-4, U-4 | pass | 2
F02 | 도구 루프(실행 5회 상한, tool_choice none, 프로필 주입) | U-1, U-2, U-5 | pass | 2
F03 | 이력 자르기(최근 10턴, 첫 메시지 user) | U-3 | pass | 2
F04 | 호출 실패 분류와 정보 비노출, 스트림 중간 실패 전파 | U-6, U-7 | pass | 2
F05 | serviceId 맥락 처리 | U-8 | pass | 2
F06 | 정적 검사(lint, tsc, build) | S-1 | pass | 2

## 열린 질문
1. 확인 요청(진행 가능): D-59의 "최근 10턴"에서 1턴을 "사용자 메시지 1개와 그에 대한 어시스턴트 답변 1개의 쌍"으로 해석한다(최대 메시지 20개). 다른 정의가 필요하면 알려 달라.
2. 확인 요청(진행 가능): 존재하지 않는 `serviceId`의 처리(맥락 없이 진행 vs 오류)는 SPEC에 없다. 상세 API와 일관되게 T-15d에서 404 계열로 처리하는 방향을 제안한다. T-15c에서는 구분 가능한 오류로 던지는 쪽으로 해석한다.
3. 확인 요청(진행 가능): `max_tokens`(실험 2000)와 요청 타임아웃(실험 180초)은 SPEC에 없다. 실험 값을 초기값으로 설정 한 곳에 둔다. `temperature`는 실험처럼 지정하지 않는다.
