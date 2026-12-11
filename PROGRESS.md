# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-04 결과 기록(REPORT, QUALITY, PROGRESS))
- Branch: main (커밋되지 않은 변경: 12개 파일. 수정 8: COMPOUND.md, DECISION.md, PROGRESS.md, QUALITY.md, REPORT.md, lib/benefits/index.ts, tasks/README.md, tasks/T-05-region-sort-search.md. 신규 4: lib/benefits/regions.ts, lib/benefits/search.ts, tests/benefits/search.test.ts, tests/review/t05-search.test.ts). T-05 결과가 아직 커밋되지 않았다.
- Test status: 207/207 passing (13 files, `npm test` 직접 실행)
- Lint: passing (`npm run lint` 직접 실행, 오류 출력 없음)
- Build: 미확인(직접 실행하지 않음). REPORT.md에는 Loop 3에서 tsc, build 통과로 기록됨
- Workflow: T-05 done (verifier Loop 3/3에서 선언, tasks/README.md done). 마지막 Verifier 판정(REPORT.md): 기능 pass 5/5, 완성 기준 PASS 12/12, Reviewer 3종 PASS 3/3. 현재 in-progress task 없음

## 완성
- [x] T-01 수집 스크립트 (Loop 1, done)
- [x] T-02 데이터 접근 모듈 (Loop 3, done)
- [x] T-03 프로필 스키마와 코드 상수 (Loop 1, done)
- [x] T-04 판정 로직 (Loop 1, done)
- [x] T-05 지역 목록, 지역 필터, 정렬, 페이지 검색 서비스 (Loop 3, done). U-10은 D-48(프로필 null이면 전부 check)에 따라 구현. E2E는 task에 해당 없음

## 진행중
- [ ] 없음 (WIP = 0). 다음 task는 T-06(todo)이며 사용자 지시 후 착수한다.

## 알려진 이슈
- [사용자 결정 대기] SPEC 4.4 교육청 문구("소관기관명이 시도명으로 시작할 때만 포함")와 구현·task U-3(`name === 시도명+"교육청"` 정확 일치), DECISION.md 문구("일치할 때만")가 서로 다르다. SPEC 수정 여부는 사용자 결정. 완료를 막지 않음. 근거: COMPOUND.md "T-05 · SPEC 4.4 교육청 문구와 U-3 구현 불일치".
- minor(미수정): lib/benefits/search.ts의 import 확장자 혼용, 테스트 변수 `it`이 vitest `it`을 가림(tests/benefits/search.test.ts:192), `agency`가 asText를 거치지 않음, regions.ts:19 식 안 대입. 근거: COMPOUND.md "T-05 · 코드 스타일 minor 4건".
- 실제 data/benefits.json 기준 수치(시도 16, 시군구 시도 14, total 1034/934/1246/1120)는 Reviewer가 재현하지 않았고 generator 보고에만 근거가 있다(미확인).
- COMPOUND.md "T-05 · verifier 전용 기능별 state를 task 파일에 선기록": generator/reviewer는 task 파일 state 표를 건드리지 않는다는 교훈.
- 이전 task의 minor 잔존: T-03 중복 코드 거부 규칙 DECISION 미기록 권장, T-04 연령 범위 한쪽만 null이면 추가 확인 필요(SPEC에 없는 가정), T-04 evaluate.ts:57 stale 주석, T-02 real-data.test.ts가 실제 data/ 사용.
- T-06은 공식 고시로 확인한 2026, 2027 기준 중위소득이 필요하다. 확인 불가 시 blocked로 바꿔 사용자에게 값을 받는다(tasks/README.md). T-15는 blocked(D-32 실험 필요).

## 다음 step
1. 사용자에게 T-05 결과 커밋 여부와 SPEC 4.4 교육청 문구 처리(SPEC을 정확 일치로 수정할지, 현 상태 유지할지)를 확인한다. 커밋은 사용자가 요청할 때만 한다.
2. 사용자가 진행을 지시하면 T-06 (tasks/T-06-income-table.md)을 메인 세션이 in-progress로 바꾸고 `generator`를 해당 task 파일 경로로 호출한다(WIP = 1, 루프 최대 3회, D-44).
3. 이후 Reviewer 3종(syntax-reviewer, unit-tester, e2e-tester는 T-08까지 UI 없음) -> 필요 시 compound -> verifier 순서를 따른다.
