# T-08 API: POST /api/benefits/[id]
- 상태: done
- 의존: T-07
- 관련 문서: SPEC.md §6.2, §7.1(필드), §7.2, DECISION.md D-17, D-39, FR-05

## 목표
서비스ID와 프로필을 POST로 보내면 목록 필드, 상세, 판정 상태, 판정 근거를 한 번에 받을 수 있고, 없는 ID는 404를 받는다.

## 범위
- 포함: 동적 Route Handler, 요청 zod 검증, 응답(목록 필드 + `detail` + `status` + `reasons`), 404, 로그 금지.
- 제외: 상세 화면(T-13), 화면 표시용 필드 매핑(T-13).
- Next.js 16에서 동적 라우트의 `params` 처리 방식을 설치된 문서로 먼저 확인한다.

## 산출물
- `app/api/benefits/[id]/route.ts`
- `tests/api/` 아래 테스트

## 완성 기준
- [S-1] (Syntax_reviewer) `npm run lint`, `npx tsc --noEmit`, `npm run build`가 통과한다.
- [S-2] (Syntax_reviewer) 핸들러에 프로필, 요청 본문을 `console.*`로 출력하는 코드가 없다.
- [S-3] (Syntax_reviewer) 데이터 접근이 `lib/benefits`를 통해서만 이루어진다.
- [U-1] (Unit_tester) 존재하는 ID와 `{ profile }` 본문에 대해 응답이 목록 필드, `detail`(원본 한글 키 유지), `status`, `reasons` 배열을 포함한다.
- [U-2] (Unit_tester) `reasons`는 5개 구분 항목이며 각 항목이 `{ category, serviceCondition, userValue, result }`를 가진다.
- [U-3] (Unit_tester) `profile: null`이면 `status`가 "추가 확인 필요"에 해당하고 모든 `reasons`의 `result`가 "추가 확인 필요"에 해당한다.
- [U-4] (Unit_tester) 존재하지 않는 ID는 404 응답이고, 본문은 JSON 오류 형태로 프로필 값이 되풀이되지 않는다.
- [U-5] (Unit_tester) `detail`이 null인 서비스(픽스처)는 200 응답이며 `detail: null`로 내려가고 목록 필드와 `status`는 정상이다.
- [U-6] (Unit_tester) 잘못된 프로필 본문과 JSON이 아닌 본문은 400 응답이다. `GET`은 405 응답이다.
- [U-7] (Unit_tester) 지역 필터는 상세 조회에 적용되지 않는다(다른 지역 서비스도 ID로 조회하면 200).
- UI 없음, E2E 해당 없음(화면은 T-13에서 검증).

## 검증 방법
1. `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` 실행.
2. `npm run dev` 후 T-07 검증 방법 2번에서 얻은 `items[0].id`로 `POST /api/benefits/{id}`에 `{"profile":null}`을 호출해 200과 `reasons` 5개를 확인한다. `/api/benefits/__none__` 호출은 404를 확인한다.

## 열린 질문
없음

## 기능별 state
기능 | 내용 | 대응 기준 | State | Loop
F01 | 동적 라우트와 응답 구성(목록 필드, detail 원본 키, status, reasons) | S-3, U-1, U-2 | pass | 1
F02 | profile null 처리(status, reasons 모두 추가 확인 필요) | U-3 | pass | 1
F03 | 404와 오류 본문, 요청 검증 400, GET 405 | U-4, U-6 | pass | 1
F04 | detail null 응답, 지역 필터 미적용 | U-5, U-7 | pass | 1
F05 | 정적 검사, 빌드, 로그 금지 | S-1, S-2 | pass | 1
