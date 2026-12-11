# T-07 API: POST /api/benefits/search
- 상태: done
- 의존: T-06
- 관련 문서: SPEC.md §6.2, §7.2(데이터 파일 없음), §8, DECISION.md D-36, D-39, FR-03

## 목표
프로필과 페이지 정보를 POST로 보내면 맞춤 혜택 목록 한 페이지를 JSON으로 받을 수 있다.

## 범위
- 포함: Route Handler, 요청 zod 검증, 응답 형태, 오류 응답(400, 데이터 파일 없음, 500), 프로필 값 로그 금지.
- 제외: 화면(T-12), 다른 라우트.
- Next.js 16 Route Handler 문서(`node_modules/next/dist/docs/`)를 먼저 확인한다.

## 산출물
- `app/api/benefits/search/route.ts`
- `tests/api/` 아래 테스트(핸들러 함수를 직접 호출하거나 요청 객체 사용; 방식은 Generator가 결정)

## 완성 기준
- [S-1] (Syntax_reviewer) `npm run lint`, `npx tsc --noEmit`, `npm run build`가 통과한다.
- [S-2] (Syntax_reviewer) 핸들러 코드에 프로필, 요청 본문을 `console.*`로 출력하는 코드가 없다.
- [S-3] (Syntax_reviewer) 혜택 데이터 접근이 `lib/benefits`를 통해서만 이루어지고 `data/` 경로 문자열이 핸들러에 없다.
- [U-1] (Unit_tester) 유효한 본문 `{ profile, page: 1, pageSize: 20 }`에 대해 응답이 `{ items, page, pageSize, total }` 형태이고 각 항목 키가 `id, name, summary, supportType, deadlineText, agency, status`이며 `detail`이 없다.
- [U-2] (Unit_tester) `profile: null`을 허용하고 응답 status가 모두 "추가 확인 필요"에 해당하는 값이다.
- [U-3] (Unit_tester) `pageSize`를 생략하면 20, 51이면 400 응답, `page`가 0이거나 음수이거나 정수가 아니면 400 응답이다. `includeUnmet` 생략 시 false로 동작한다.
- [U-4] (Unit_tester) 프로필 스키마에 맞지 않는 본문(출생연도 문자열, 알 수 없는 코드)은 400 응답이고 오류 본문에 프로필 값이 그대로 되풀이되지 않는다.
- [U-5] (Unit_tester) JSON이 아닌 본문은 400 응답이다.
- [U-6] (Unit_tester) 데이터 파일이 없을 때 응답 오류 구분이 일반 500과 구분되며(상태 코드 또는 오류 코드), 본문 메시지에 `npm run collect`가 들어 있다.
- [U-7] (Unit_tester) `GET` 요청은 405 응답이다(프로필을 URL로 받지 않는다).
- UI 없음, E2E 해당 없음(화면은 T-12에서 검증).

## 검증 방법
1. `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` 실행. 기대: 통과.
2. `npm run dev` 후 `curl`(또는 PowerShell `Invoke-RestMethod`)로 `POST http://localhost:3000/api/benefits/search`에 본문 `{"profile":null,"page":1}`을 보내 200과 `items` 길이 ≤ 20을 확인한다. 서버 콘솔 로그에 프로필 값이 찍히지 않음을 확인한다. `data/benefits.json`이 없는 상태에서도 한 번 호출해 U-6을 확인한다.
3. 프로필 예: `{"version":1,"birthYear":1995,"gender":"여","residence":{"sido":"서울특별시"},"householdSize":1,"incomeBand":null,"traits":[],"household":[]}` — 실제 데이터의 시도 이름은 T-05 보고에서 확인한 값을 쓴다.

## 열린 질문
없음

## 기능별 state
기능 | 내용 | 대응 기준 | State | Loop
F01 | 응답 형태, 페이지, profile null, includeUnmet 기본값, 빌드 | S-1, U-1, U-2, U-3 | pass | 1
F02 | 요청 검증 오류(400 스키마, JSON 아님)와 GET 405 | U-4, U-5, U-7 | pass | 1
F03 | 데이터 파일 없음/손상 오류 구분과 npm run collect 안내 | U-6 | pass | 1
F04 | 프로필 로그 금지, lib/benefits 경유 접근 | S-2, S-3 | pass | 1
