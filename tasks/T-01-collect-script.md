# T-01 수집 스크립트 (npm run collect)
- 상태: done
- 의존: 없음
- 관련 문서: SPEC.md §2.1, §2.2, §2.3, DECISION.md D-07, D-12, D-18, D-20, D-31, D-35, D-36, D-38, GOV24_CODES.md, FR-02

## 목표
개발자가 `npm run collect` 한 번으로 공공서비스 3개 엔드포인트를 전부 받아 서비스ID로 병합한 `data/benefits.json`과 `data/meta.json`을 만들고, 집계 보고로 SPEC 2.3의 수치와 GOV24_CODES.md의 Y/빈 값 해석이 전체 데이터에서 유지되는지 확인할 수 있다.

## 범위
- 포함: `scripts/collect.ts`, `package.json`의 `collect` 스크립트, 병합 레코드·응답 zod 스키마, 재시도, 원자적 교체, 병합 규칙, 대상 필터, 집계 보고, `data/` 의 `.gitignore` 등록.
- 제외: 앱의 데이터 읽기(T-02), 판정, 자동 갱신(2단계), `serviceDetail` 요청 시 호출 전환(D-20 재검토는 이 task의 실행 결과를 보고 별도 결정).

## 산출물
- `scripts/collect.ts` (실행: `node --env-file=.env.local scripts/collect.ts`, `@/*` alias 사용 불가, 상대 경로에 확장자 포함)
- `package.json`의 `"collect"` 스크립트
- zod 스키마(응답 3종, 병합 레코드, meta): 위치는 Generator가 결정(스크립트와 T-02가 함께 쓰므로 `lib/benefits/schema.ts` 권장), 보고에 기록
- 재시도·병합·필터·집계 로직을 테스트할 수 있게 분리한 순수 함수와 `tests/` 아래 단위 테스트, 테스트용 픽스처
- `.gitignore`에 `data/` 추가(이미 있으면 확인만)

## 완성 기준
- [S-1] (Syntax_reviewer) `npm run lint`와 `npx tsc --noEmit`이 통과한다.
- [S-2] (Syntax_reviewer) `scripts/collect.ts`가 `@/*` alias 없이 확장자를 포함한 상대 경로로만 import한다.
- [S-3] (Syntax_reviewer) 소스, 문서, 출력 로그에 `DATA_GO_KR_SERVICE_KEY` 값이 하드코딩되어 있지 않고, 스크립트가 키 값을 콘솔에 출력하지 않는다. `NEXT_PUBLIC_` 접두사를 쓰지 않는다.
- [S-4] (Syntax_reviewer) `.gitignore`에 `data/`가 포함되어 있고 `data/` 아래 파일이 git 추적 대상이 아니다.
- [U-1] (Unit_tester) 목 fetch로 네트워크 오류, HTTP 5xx, HTTP 429를 각각 1회 낸 뒤 성공하면 수집이 성공하고, 대기 시간이 1초, 2초, 4초 순서로 호출된다(대기 함수 주입 또는 가짜 타이머).
- [U-2] (Unit_tester) 목 fetch가 같은 요청에 4회 연속 일시 오류를 내면 재시도는 3회에서 멈추고(총 시도 4회), 수집 함수가 실패를 반환하거나 던진다.
- [U-3] (Unit_tester) 임시 디렉터리에 기존 `benefits.json`을 만들어 두고 수집을 (a) 최종 실패, (b) `totalCount`와 수신 건수 불일치, (c) zod 검증 실패 상태로 실행하면 종료 코드 1이고 기존 `benefits.json`과 `meta.json`의 내용이 바이트 단위로 변하지 않는다.
- [U-4] (Unit_tester) 성공 시 임시 파일에 쓴 뒤 교체하며, 교체 후 `.tmp` 같은 임시 파일이 남지 않는다.
- [U-5] (Unit_tester) 병합 규칙: (a) `supportConditions`가 없는 ID는 `conditions: null`, (b) `serviceDetail`이 없는 ID는 `detail: null`, (c) `serviceList`에 없는 ID는 결과에서 빠지고 병합 누락 집계에 잡힌다, (d) 레코드는 `{ id, list, conditions, detail }`이고 원본 한글 키가 줄거나 바뀌지 않는다.
- [U-6] (Unit_tester) 연령 정규화: JA0110, JA0111이 숫자 문자열이면 숫자로, 빈 값이면 null로, `0`과 `120`은 그대로 숫자로 저장된다.
- [U-7] (Unit_tester) 대상 필터: `사용자구분`이 "개인", "가구", "개인||가구", "개인||법인/시설/단체"이면 남고, "소상공인", "법인/시설/단체", "소상공인||법인/시설/단체"이면 제외된다. "개인정보" 같은 부분 문자열은 일치로 보지 않는다(토큰 정확 일치).
- [U-8] (Unit_tester) 집계 보고 함수가 픽스처 입력에 대해 총 건수, 필터 후 건수, `사용자구분`·`소관기관유형` 고유 값, 병합 누락, 코드별 Y 건수, 구분별(성별·소득·대상 특성·가구 상황) 전부 빈 값 건수, 연령 시작·종료 동시 null 건수를 픽스처에서 손으로 센 값과 같게 낸다.
- [U-9] (Unit_tester) 수집 대상 호출은 `perPage=1000`으로 페이지를 순차 호출하고 `serviceList`, `supportConditions`, `serviceDetail` 각각 전 페이지를 받는다(목 fetch로 호출 순서와 파라미터 확인).
- [U-10] (Unit_tester) 실제 전체 수집 결과(`data/benefits.json`)를 읽어 `data/meta.json`의 건수와 파일 내 레코드 수가 같고, 레코드가 병합 레코드 zod 스키마를 통과한다. (실제 키 필요, 아래 검증 방법 참고)
- [U-11] (Unit_tester) 실제 전체 수집의 집계 보고가 SPEC 2.3과 GOV24_CODES.md의 수치와 일치한다. 일치 대상: 총 10,872, 서비스ID 불일치 0, `사용자구분` 토큰 개인 9,430 / 가구 734 / 소상공인 371 / 법인·시설·단체 1,055, 필터 후 9,877, 개인·법인 복합 280, 대상 서비스에서 전부 빈 값 성별 26 / 소득 30 / 대상 특성 12 / 가구 상황 13, 연령 시작·종료 동시 null 46, 시작 > 종료 0, `조회수` 없음 0, `소관기관유형` 분포(시군구 6,225 / 광역시도 1,267 / 중앙행정기관 743 / 지방공기업 539 / 지방출자_출연기관 467 / 공공기관 377 / 교육청 259). 하나라도 다르면 값과 차이를 보고하고 PASS하지 않는다(SPEC 재검토 필요).
- [U-12] (Unit_tester) 실제 전체 수집의 집계 보고로 Y/빈 값 해석을 재검증한다: (a) 코드 값이 `Y`와 빈 값 외의 것이 있으면 연령 코드를 제외하고 고유 값 목록으로 보고된다(없어야 정상), (b) 코드가 GOV24_CODES.md의 48개 외에 있으면 보고된다(없어야 정상), (c) 성별 둘 다 Y, 연령 0~120, JA0322 Y, JA0410 Y 건수가 보고된다, (d) 모든 코드 Y 건수(소득 5구간 전부 Y, 대상 특성 17개 전부 Y, 가구 상황 9개 전부 Y)가 보고된다. 해석과 어긋나는 사례(Y/빈 값 외의 값, 표에 없는 코드)가 있으면 사례 ID와 함께 보고한다.
- [U-13] (Unit_tester) 정상 종료 시 종료 코드 0이고 `data/meta.json`에 수집 시각, 엔드포인트별 수신 건수, 병합 건수, 필터 후 건수가 들어 있다.
- UI 없음, E2E 해당 없음.

## 검증 방법
1. `npm run lint`, `npx tsc --noEmit`, `npm test` 실행. 기대: 모두 통과.
2. 단위 테스트는 네트워크 없이 목 fetch와 임시 디렉터리로 실행한다(U-1~U-9). 시간 대기는 주입 가능한 sleep으로 처리해 테스트가 4초 이상 걸리지 않게 한다.
3. 실제 수집: `.env.local`에 `DATA_GO_KR_SERVICE_KEY`가 있는 환경에서 `npm run collect`. 기대: 종료 코드 0, `data/benefits.json`(수십 MB 이하, 대략 20MB 안팎)과 `data/meta.json` 생성, 집계 보고 출력. 보고 값을 U-11, U-12 목록과 항목별로 대조해 표로 기록한다.
4. 실패 시 보존: 잘못된 키 또는 네트워크 차단 상태로 `npm run collect`를 다시 실행해 종료 코드 1이고 3번에서 만든 파일의 해시가 변하지 않음을 확인한다.
5. 실제 키가 없는 환경이면 U-10~U-12는 "검증 불가"로 보고하고 PASS하지 않는다.

## 기능별 state
기능 | 내용 | 대응 기준 | State | Loop
F01 | 재시도(1/2/4초, 최대 3회)와 실패 처리 | U-1, U-2 | pass | 1
F02 | 원자적 교체와 실패 시 기존 파일 보존 | S-4, U-3, U-4 | pass | 1
F03 | 3개 엔드포인트 전 페이지 수집과 서비스ID 병합 | U-5, U-9 | pass | 1
F04 | 연령 정규화와 대상 필터 | U-6, U-7 | pass | 1
F05 | 집계 보고와 SPEC 2.3 실데이터 재검증 | U-8, U-10, U-11, U-12, U-13 | pass | 1
F06 | 코드 품질과 키 보안 (lint, tsc, 상대 import, 키 비노출) | S-1, S-2, S-3 | pass | 1

## 열린 질문
- SPEC 2.2는 "대상 필터"를 설명하고 meta에 "필터 건수"를 두지만, `benefits.json`에 **필터 통과 건만 저장하는지 전체를 저장하는지** 명시하지 않는다. 이 task는 "필터 통과 건만 저장(9,877건)"으로 해석해 작성했다. 이견이 있으면 착수 전에 알려 달라. (착수 전 확인 사항이며 다른 모든 task가 이 해석을 전제한다.)
- 실제 응답의 필드 구조(`data` 배열, `totalCount` 등), `serviceList`의 지원유형·신청기한·접수기관 필드의 정확한 한글 키는 SPEC에 없다. Generator가 실제 호출로 확인해 보고에 기록한다(이후 task가 이 키를 참조한다).
