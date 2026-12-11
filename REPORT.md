# REPORT
task별 완료 지표와 기능별 state를 Verifier가 기록한다.

## T-01 · 수집 스크립트 (npm run collect)
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 17/17, Reviewer 3종 PASS 3/3

기능 | State | Loop | 비고
F01 | pass | 1 | 문제 없음
F02 | pass | 1 | 문제 없음. minor: 두 파일을 순서대로 rename해 두 번째 실패 시 불일치 가능(가능성 매우 낮음)
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | 문제 없음. minor: benefits.json 약 40.7MB(예상 20MB 안팎, 수십 MB 이하 범위 안)
F06 | pass | 1 | 문제 없음. minor: Node 경고 MODULE_TYPELESS_PACKAGE_JSON

최대 Loop 도달과 compound 호출은 해당 없다.

## T-02 · 데이터 접근 모듈 (lib/benefits)
- 판정: 완료(done)  (Loop 3회차)
- 완료 지표: 기능 pass 4/4, 완성 기준 PASS 8/8, Reviewer 3종 PASS 3/3
- 참고: 기능별 state 표는 verifier의 Loop 1~2 기록이다(선기록 아님). Loop 3 syntax-reviewer는 이를 finding으로 올리지 않았다. 남은 finding은 minor 1건(tests/benefits/real-data.test.ts가 실제 data/를 읽음, 파일이 없으면 skipIf로 건너뜀).

기능 | State | Loop | 비고
F01 | pass | 3 | 문제 없음
F02 | pass | 3 | COMPOUND.md의 "T-02 · 캐시 키가 mtime 하나라 간헐 실패" 참고
F03 | pass | 3 | 문제 없음
F04 | pass | 3 | minor: real-data.test.ts가 실제 data/ 사용. COMPOUND.md의 "T-02 · generator 보고에서 real-data.test.ts 누락" 참고

E2E는 task에 해당 없음으로 명시되어 NOT_VERIFIED 대상이 아니다.

## T-03 · 프로필 스키마와 코드 상수
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 4/4, 완성 기준 PASS 9/9 (S-1, S-2, U-1~U-7), Reviewer 3종 PASS 3/3
- 참고: e2e-tester의 PRD 5장 사용자 시나리오는 NOT_VERIFIED이나 task에 [E-*] 기준이 없고 UI 없음으로 명시되어 판정 대상이 아니다(T-10, T-11 이후 확인). 열린 질문은 D-46으로 해소됨.
- minor 2건(blocker, major 없음): (1) JA0322, JA0410 라벨이 "해당없음"으로 GOV24_CODES.md의 "해당사항없음"과 다르나 SPEC 용어를 따름. (2) 중복 코드를 검증 실패로 처리하는 규칙은 task, SPEC에 없는 Generator의 추가 가정이며 DECISION.md에 기록이 없음. 후속에서 DECISION 기록 권장.

기능 | State | Loop | 비고
F01 | pass | 1 | minor: 중복 코드 거부는 추가 가정(DECISION 미기록)
F02 | pass | 1 | minor: "해당없음" 라벨이 GOV24_CODES.md와 문구 차이(SPEC 용어)
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | 문제 없음

재작업과 compound 호출은 없었다.

## T-04 · 판정 로직 (구분별 판정, 합치기, reasons)
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 15/15 (S-1~S-3, U-1~U-12), Reviewer 3종 PASS 3/3
- 참고: e2e-tester는 시나리오 NOT_VERIFIED이나 task에 [E-*] 기준이 없고 UI 없음으로 명시되어 판정 대상이 아니다. 열린 질문 절은 성별 입력 범위를 정한 결정 문구이며 미해결 질문이 아니다.
- minor 3건(blocker, major 없음): (1) lib/eligibility/evaluate.ts:57 주석이 없는 noneCode 인자를 설명함(stale comment). (2) evaluate.ts:85 연령 시작·종료 중 한쪽만 null이면 추가 확인 필요로 처리하는 것은 SPEC에 없는 Generator의 가정. 규칙 확정은 사용자나 Planner 판단. (3) 실제 data/benefits.json 일괄 판정(선택 항목)은 실행하지 않음.

기능 | State | Loop | 비고
F01 | pass | 1 | minor: 한쪽만 null인 연령 범위는 추가 확인 필요(SPEC에 없는 가정)
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | minor: evaluate.ts:57 주석이 실제 로직과 불일치
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | 문제 없음

재작업과 compound 호출은 없었다.

## T-05 · 지역 목록, 지역 필터, 정렬, 페이지 검색 서비스
- 판정: 완료(done)  (Loop 3회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 12/12 (S-2, U-10 포함, E2E 해당 없음), Reviewer 3종 PASS 3/3
- 참고: Loop 2 중단 후 사용자 결정(DECISION D-48)에 따라 프로필 null이면 판정 없이 check로 처리하도록 구현됐고, Loop 3에서 lint, tsc, npm test 207건, build가 통과했다. 남은 minor는 SPEC 4.4 교육청 문구("시도명으로 시작")와 U-3 구현(정확히 일치) 불일치로, SPEC 수정은 사용자 결정 대기이며 완료를 막지 않는다. 실제 data/benefits.json 수치(시도 16, 시군구 시도 14, total 1034/934/1246/1120)는 Reviewer가 재현하지 않았고 generator 보고에만 근거가 있다.

기능 | State | Loop | 비고
F01 | pass | 3 | COMPOUND.md의 "T-05 · 코드 스타일 minor 4건" 참고
F02 | pass | 3 | COMPOUND.md의 "T-05 · 교육청 필터"와 "T-05 · SPEC 4.4 교육청 문구와 U-3 구현 불일치" 참고
F03 | pass | 3 | 문제 없음
F04 | pass | 3 | COMPOUND.md의 "T-05 · 코드 스타일 minor 4건" 참고
F05 | pass | 3 | COMPOUND.md의 "T-05 · U-10 문구("모든 항목 check")와 구현 불일치" 참고

## T-06 · 기준 중위소득 데이터와 소득 환산 함수
- 판정: 미완료  (Loop 3회차, 최대 Loop 도달)
- 완료 지표: 기능 pass 5/6, 완성 기준 PASS 7/9 (S-2 FAIL, S-3 NOT_VERIFIED, E2E 해당 없음), Reviewer 3종 PASS 1/3 (syntax-reviewer FAIL, unit-tester FAIL, e2e-tester PASS)
- 중단 사유: Loop 3에서도 S-2, S-3이 PASS가 아니다. syntax-reviewer가 MOHW 페이지와 14개 값 일치를 확인했으나(수치 오류 없음), noticeYear(median-income.ts:23, :31)가 추정값이고 고시 명칭, 번호, 일자와 checkedAt 근거가 없다. 해당 페이지 최종수정일이 2025-09-30이라 2027년 값이 확정 고시인지 확인되지 않는다. 코드로 풀 수 없고 사용자가 고시 번호, 연도, 일자와 2027년 값의 두 번째 출처를 제공해야 한다 (D-44).
- Loop 3 결과: 수치는 MOHW 표와 일치하나 출처 메타데이터가 미확인이다. U-2~U-6은 unit-tester가 npm test 234건 통과와 build 통과로 확인했다.
- 열린 결정: 7인 선택 시에도 "8인 이상" 문구가 붙는다(convert.ts:72-73, :83). 7인과 8인 이상 구분 정책 확인 필요. COMPOUND.md의 "T-06 · 7인 선택 시에도 "8인 이상" 안내 문구가 붙어 7인과 8인 이상을 구분하지 못함" 참고.
- 참고: unit-tester가 MOHW 페이지와 1, 4, 7인 6개 값 일치를 확인했으나, syntax-reviewer는 고시 명칭, 번호, 일자, noticeYear, 확인 일자를 확인하지 못했다. 또 T-06 범위 밖 lib/benefits/search.ts 변경(교육청 분기 startsWith)이 uncommitted로 남아 있다. 사용자 확인이 필요하다.

기능 | State | Loop | 비고
F01 | fail | 3 | S-2 FAIL(median-income.ts:23, :31 noticeYear 추정값, 고시 정보와 checkedAt 근거 없음), S-3 NOT_VERIFIED(2027년 값 최종수정일 2025-09-30, 확정 고시 불명). COMPOUND.md의 "T-06 · 기준 중위소득 표의 출처·확인 일자·고시 정보가 미확인 상태로 기록됨" 참고
F02 | pass | 3 | 문제 없음
F03 | pass | 3 | 문제 없음
F04 | pass | 3 | COMPOUND.md의 "T-06 · 7인 선택 시에도 "8인 이상" 안내 문구가 붙어 7인과 8인 이상을 구분하지 못함" 참고 (minor)
F05 | pass | 3 | COMPOUND.md의 "T-06 · 표가 비었을 때 status가 needs-household로 반환됨" 참고 (minor)
F06 | pass | 3 | 문제 없음

범위 밖 변경: lib/benefits/search.ts, tests/benefits/search.test.ts. COMPOUND.md의 "T-06 · T-06 범위 밖 파일(lib/benefits/search.ts) 변경이 uncommitted로 남음" 참고.
