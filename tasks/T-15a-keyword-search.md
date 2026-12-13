# T-15a 키워드 검색 함수 (lib/benefits)
- 상태: done
- 의존: T-14
- 관련 문서: SPEC.md §5.1(`search_benefits`), §4.4, §6.1, DECISION.md D-59(4), D-37, FR-04

## 목표
AI 상담의 `search_benefits` 도구가 쓸 키워드 검색을 데이터 모듈(`lib/benefits`)에서 제공한다. 사용자 거주지에 맞는 혜택만 키워드 관련도 순으로 돌려준다.

## 범위
- 포함: 캐시된 목록에서 공백으로 구분한 키워드로 검색하는 순수 함수와 파일을 읽는 얇은 래퍼(기존 `searchItems`/`searchBenefits`와 같은 구조), 지역 필터(`matchesResidence`, SPEC 4.4)를 프로필의 거주지로 적용, 결과 상한(`limit`), `lib/benefits/index.ts` export.
- 제외: 도구 정의·스키마·프롬프트(T-15b), AI 호출(T-15c), 판정(`check_eligibility`가 별도로 한다). 검색 결과를 판정 상태로 거르지 않는다(실험과 같은 동작, 아래 열린 질문 1).
- 점수 규칙의 기준은 실험 스크립트 `scripts/ai-experiment.ts`의 `search_benefits` 구현이다(서비스명 5, 서비스목적요약 2, 서비스분야 2, 지원내용 1, 지원대상 1을 키워드마다 합산, 점수 0 제외, 동점은 조회수 내림차순, 상한 8건). 사용자가 이 실험 결과로 공급자를 확정했으므로 같은 규칙을 앱 코드로 옮긴다.

## 산출물
- `lib/benefits/keyword-search.ts`(파일명은 Generator가 결정, 보고에 기록), `lib/benefits/index.ts` export 추가
- `tests/benefits/keyword-search.test.ts`

## 완성 기준
- [S-1] (Syntax_reviewer) `npm run lint`, `npx tsc --noEmit`, `npm run build`가 통과한다.
- [S-2] (Syntax_reviewer) 검색 함수가 `lib/benefits` 안에만 있고 다른 곳에서 `data/benefits.json`을 직접 읽지 않는다(`rg "benefits.json"`으로 `lib/benefits` 밖 앱 코드에 신규 사용이 없음).
- [S-3] (Syntax_reviewer) 새 모듈의 import는 기존 `lib/benefits` 파일처럼 확장자를 포함한 상대 경로다.
- [U-1] (Unit_tester) 서비스명에만 키워드가 있는 항목이 지원대상에만 있는 항목보다 앞에 정렬된다(가중치 규칙 재현).
- [U-2] (Unit_tester) 점수가 같으면 조회수가 큰 항목이 앞에 오고, 조회수도 같으면 서비스ID 오름차순이다.
- [U-3] (Unit_tester) 거주지가 서울특별시 강남구인 프로필에서 다른 시도의 광역시도·시군구 서비스는 결과에 없고, 중앙행정기관·공공기관 서비스는 포함된다. 프로필이 null이면 중앙행정기관·공공기관만 나온다(4.4와 동일, `matchesResidence` 재사용).
- [U-4] (Unit_tester) 빈 문자열, 공백만 있는 문자열, 키워드가 하나도 맞지 않는 질의는 빈 배열을 반환하고 예외를 던지지 않는다.
- [U-5] (Unit_tester) `limit`을 주면 그 건수를 넘지 않는다. 기본 상한은 설정 상수 한 곳에서 관리한다.
- [U-6] (Unit_tester) 반환 항목에는 서비스ID, 서비스명, 요약, 소관기관, 신청기한 원문, 상세조회URL이 있고 `detail` 필드는 없다(6.1: 목록 응답에 detail 미포함).
- [U-7] (Unit_tester) 실제 `data/benefits.json`이 있을 때 "청년 월세"로 검색하면 결과가 1건 이상이고 모든 결과가 거주지 필터를 통과한다(`tests/benefits/real-data.test.ts`처럼 파일이 없으면 건너뛴다).

## 검증 방법
1. `npm run lint`, `npx tsc --noEmit`, `npm run build`.
2. `npm test` (새 테스트 파일 포함 전체 통과). 단위 테스트는 소형 고정 목록(fixture)으로 하고 네트워크와 API 키를 쓰지 않는다. U-7만 `data/benefits.json`이 있을 때 실행한다.
3. Reviewer는 U-3에서 서울특별시, 경기도, 부산광역시 프로필로 각각 호출해 다른 시도 서비스가 섞이지 않는지 확인한다.

## 기능별 state
기능 | 내용 | 대응 기준 | State | Loop
F01 | 키워드 가중치 점수와 정렬(조회수, 서비스ID 타이브레이크) | U-1, U-2 | pass | 1
F02 | 거주지 지역 필터(`matchesResidence` 재사용), 실데이터 검색 | U-3, U-7 | pass | 1
F03 | 빈 질의 처리와 결과 상한(`limit`, 기본 상수) | U-4, U-5 | pass | 1
F04 | 반환 항목 형태(`detail` 미포함) | U-6 | pass | 1
F05 | 모듈 구조(lib/benefits 안, import 규칙, 빌드 통과) | S-1, S-2, S-3 | pass | 1

## 열린 질문
1. 확인 요청(진행 가능): 검색 결과를 판정 상태로 거르지 않는 것으로 해석했다(실험과 동일, D-59 4는 지역 필터만 서버가 적용한다고 함). 미충족 혜택을 제외하려면 알려 달라.
2. 확인 요청(진행 가능): 점수 가중치와 상한 8건은 SPEC에 없고 실험 구현을 그대로 옮긴 값이다.
