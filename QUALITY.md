# Quality Document
최종 갱신: 2026-12-11

## 수집 스크립트 (T-01: scripts/collect.ts, lib/benefits/collect-core.ts, lib/benefits/schema.ts) (Quality: A)
- Verification passing: Yes (REPORT.md T-01: 기능 pass 6/6, 완성 기준 PASS 17/17, Loop 1, task 파일 state와 일치, build/test/lint/tsc 통과)
- Agent understandable: Yes (로직은 collect-core.ts 467줄 한 파일 + schema.ts 78줄 + 진입점 14줄. 크지만 한 곳에 모여 있음)
- Test stability: Stable (T-01 완료 시점 기준 2회 연속 통과. 이번 세션에서도 2회 연속 94/94 통과)
- Architecture boundaries: Compliant (scripts, lib/benefits에 `@/` alias 없음, grep 확인. 키는 서버/스크립트에서만 사용)
- Code conventions: Followed (npm run lint 출력 없음, npx tsc --noEmit 오류 없음. scripts/collect.ts의 console.log는 집계 보고용 의도된 출력)

## 데이터 접근 모듈 (T-02: lib/benefits/load.ts, lib/benefits/index.ts) (Quality: A)
- Verification passing: Yes (REPORT.md T-02: 기능 pass 4/4, 완성 기준 PASS 8/8, Loop 3, task 파일 state와 일치. 이번 build, npm test 94/94, lint, tsc 통과)
- Agent understandable: Yes (load.ts 92줄 + index.ts 10줄, 오류 클래스와 캐시가 한 파일에 모여 있음)
- Test stability: Stable (npm test 2회 연속 94/94 통과. 캐시 키를 mtime:ctime:size:ino로 바꿔 이전 간헐 실패가 해소됨, load.ts:46. 단 Windows NTFS 외 파일시스템은 미확인. minor: tests/benefits/real-data.test.ts는 실제 data/를 읽고 없으면 skipIf)
- Architecture boundaries: Compliant (lib, scripts에 `@/` alias 없음, grep 확인. data/benefits.json 접근은 lib/benefits에 한정)
- Code conventions: Followed (npm run lint 출력 없음, npx tsc --noEmit 오류 없음)

## 프로필 스키마와 코드 상수 (T-03: lib/profile/schema.ts, constants.ts, index.ts) (Quality: A)
- Verification passing: Yes (REPORT.md T-03: 기능 pass 4/4, 완성 기준 PASS 9/9, Loop 1, task 파일 state와 일치. 이번 build, npm test 120/120, lint, tsc 통과)
- Agent understandable: Yes (schema.ts 100줄 + constants.ts 82줄 + index.ts 2줄. minor: "해당없음" 라벨이 GOV24_CODES.md와 문구 차이, 중복 코드 거부 규칙이 DECISION 미기록)
- Test stability: Stable (npm test 2회 연속 120/120 통과)
- Architecture boundaries: Compliant (lib에 `@/` alias 없음, grep 확인. 서버 저장 없음)
- Code conventions: Followed (npm run lint 출력 없음, npx tsc --noEmit 오류 없음)

## 판정 로직 (T-04: lib/eligibility/evaluate.ts, index.ts) (Quality: A)
- Verification passing: Yes (REPORT.md T-04: 기능 pass 5/5, 완성 기준 PASS 15/15, Loop 1, task 파일 state와 일치. 이번 build, npm test 177/177, lint, tsc 통과)
- Agent understandable: Yes (evaluate.ts 192줄 한 파일 + index.ts 1줄, 테스트 tests/eligibility/evaluate.test.ts 163줄)
- Test stability: Stable (npm test 2회 연속 177/177 통과)
- Architecture boundaries: Compliant (lib/eligibility에 `@/` alias 없음, grep 확인. 외부 호출 없음은 REPORT.md S-1, S-2 PASS)
- Code conventions: Followed (npm run lint 출력 없음, npx tsc --noEmit 오류 없음)

## 초기 검증 페이지 (app/page.tsx, app/api/health/route.ts) (Quality: B)
- Verification passing: Yes (REPORT.md T-01: 기능 pass 6/6, 완성 기준 PASS 17/17, Loop 1, task 파일 state와 일치, build/test/lint/tsc 통과)(임시 페이지라 task 대상 아님. build 통과, dev 서버에서 /api/health 응답 확인, 별도 검증 기록 없음)
- Agent understandable: Yes
- Test stability: Unknown (이 모듈 전용 테스트 없음)
- Architecture boundaries: Compliant (API 키는 서버 route에서만 읽고 값 비노출)
- Code conventions: Followed (lint, tsc 통과)

## 지역 목록, 필터, 정렬, 페이지 검색 (T-05: lib/benefits/search.ts, regions.ts) (Quality: B)
- Verification passing: Yes (REPORT.md T-05: 기능 pass 5/5, 완성 기준 PASS 12/12, Loop 3, task 파일 state와 일치. 이번 build, npm test 207/207, lint, tsc 통과)
- Agent understandable: Yes (search.ts 139줄 + regions.ts 39줄, 테스트 tests/benefits/search.test.ts 235줄)
- Test stability: Stable (npm test 2회 연속 207/207 통과)
- Architecture boundaries: Compliant (lib/benefits에 `@/` alias 없음, grep 확인)
- Code conventions: Partially followed (lint, tsc는 통과. minor: import 확장자 혼용, 테스트 변수 `it`이 vitest `it`을 가림, regions.ts:19 식 안 대입. COMPOUND.md "T-05 · 코드 스타일 minor 4건". 또한 SPEC 4.4 교육청 문구와 구현 불일치로 사용자 결정 대기)

## 기준 중위소득 표와 소득 환산 (T-06: lib/income/median-income.ts, convert.ts, index.ts) (Quality: C)
- Verification passing: Partial (REPORT.md T-06: F01 fail(S-2 noticeYear 추정값·고시 정보 없음, S-3 2027년 값 확정 고시 불명), Loop 3 도달 후 중단, task는 in-progress. 이번 build, npm test 234/234, lint, tsc는 통과)
- Agent understandable: Yes (median-income.ts 46줄 + convert.ts 80줄 + index.ts 2줄, 테스트 tests/income/income.test.ts 118줄)
- Test stability: Stable (npm test 2회 연속 234/234 통과)
- Architecture boundaries: Compliant (lib/income에 `@/` alias 없음, grep 확인). 단 T-06 범위 밖 lib/benefits/search.ts 변경이 uncommitted로 남음(REPORT.md T-06)
- Code conventions: Partially followed (lint, tsc는 통과. minor: 7인에도 "8인 이상" 문구(convert.ts:72-73), 빈 표에서 needs-household 반환. COMPOUND.md "T-06" 항목 참고)
