# T-02 데이터 접근 모듈 (lib/benefits)
- 상태: done
- 의존: T-01
- 관련 문서: SPEC.md §2.2(저장·데이터 파일 없음), §6.1, DECISION.md D-11, D-36, FR-02

## 목표
서버 코드가 저장소 형식을 모른 채 `lib/benefits`의 함수로 혜택 목록 요약과 서비스ID별 상세를 읽을 수 있고, 데이터 파일이 없으면 명확한 오류를 받는다.

## 범위
- 포함: `data/benefits.json` 로딩, 메모리 캐시와 파일 수정 시각 기반 재로딩, 목록 항목(상세 제외) 조회, ID별 전체 레코드 조회, 데이터 파일 없음 오류 타입.
- 제외: 판정, 지역 필터, 정렬, 검색(T-05), API 라우트(T-07, T-08).

## 산출물
- `lib/benefits/` 아래 모듈(예: `index.ts`, `load.ts`): 파일 구성과 함수 이름은 Generator가 결정, 보고에 기록. T-01의 zod 스키마를 재사용한다.
- `tests/benefits/` 아래 단위 테스트와 소형 픽스처 JSON(임시 디렉터리에 쓰는 방식, 실제 `data/` 미사용).

## 완성 기준
- [S-1] (Syntax_reviewer) `npm run lint`와 `npx tsc --noEmit`이 통과한다.
- [S-2] (Syntax_reviewer) `fs`로 `data/benefits.json`을 직접 읽는 코드는 `lib/benefits` 안에만 있다(다른 디렉터리에서 `data/benefits.json`을 참조하는 코드 없음).
- [U-1] (Unit_tester) 목록 조회 함수의 반환 항목에는 `detail` 필드가 없고 `id`, `list`, `conditions`는 있다.
- [U-2] (Unit_tester) ID로 조회하면 `detail`을 포함한 전체 레코드를 반환하고, 없는 ID는 null(또는 명시된 not-found 결과)을 반환하며 예외를 던지지 않는다.
- [U-3] (Unit_tester) 같은 프로세스에서 두 번 호출하면 파일을 한 번만 읽는다(읽기 횟수 스파이 또는 캐시 확인).
- [U-4] (Unit_tester) 파일의 수정 시각이 바뀌면 다음 호출에서 새 내용을 읽는다.
- [U-5] (Unit_tester) 파일이 없으면 구분 가능한 "데이터 파일 없음" 오류를 던지고(타입 또는 코드로 판별), 메시지에 `npm run collect`가 들어 있다.
- [U-6] (Unit_tester) 파일이 zod 스키마에 맞지 않으면 "데이터 파일 없음"과 구분되는 오류를 던진다.
- UI 없음, E2E 해당 없음.

## 검증 방법
1. `npm run lint`, `npx tsc --noEmit`, `npm test` 실행. 기대: 통과.
2. `Grep`으로 `benefits.json` 문자열이 `lib/benefits` 밖에 없는지 확인(`tests/` 제외).
3. 실제 `data/benefits.json`이 있으면 목록 함수 호출 건수가 `meta.json`의 필터 후 건수와 같음을 임시 스크립트나 테스트로 확인한다(없으면 생략하고 보고).

## 열린 질문
없음

## 기능별 state
기능 | 내용 | 대응 기준 | State | Loop
F01 | 목록 요약(detail 제외)과 ID별 전체 레코드 조회 | U-1, U-2 | pass | 3
F02 | 메모리 캐시와 수정 시각 기반 재로딩 | U-3, U-4 | pass | 3
F03 | 데이터 파일 없음과 스키마 불일치 오류 구분 | U-5, U-6 | pass | 3
F04 | lint, tsc 통과와 benefits.json 접근의 lib/benefits 내 한정 | S-1, S-2 | pass | 3
