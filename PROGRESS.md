# Project Progress
(집 컴퓨터에서 git pull 뒤 이어서 작업하는 것을 전제로 작성. 이 파일을 먼저 읽을 것)

## 현재 상태
- Latest commit: JiyeonIm (docs: T-05 결과 기록(COMPOUND, REPORT, QUALITY, PROGRESS)과 D-47, D-48 추가), cd9f66f. 이 파일 작성 시점에는 T-06 변경이 아직 커밋 전이다. 호출자가 곧 커밋·push할 예정(호출자 전달)이며, push 뒤 `git log -1`로 최신 해시를 확인할 것.
- Branch: main (커밋되지 않은 변경: 수정 10개, 신규 3개 경로. 수정: .claude/workflows/task-loop.js, COMPOUND.md, DECISION.md, PROGRESS.md, QUALITY.md, REPORT.md, lib/benefits/search.ts, tasks/README.md, tasks/T-06-income-table.md, tests/benefits/search.test.ts. 신규: lib/income/, tests/income/, tests/review/income-review.test.ts)
- Test status: 234/234 passing (15개 파일, 직접 실행). `npm run build`는 미확인(이번 세션에서 실행하지 않음. REPORT.md상 Loop 3의 unit-tester는 build 통과 보고).
- Lint: passing (`npm run lint` 출력 오류 없음)
- Workflow: T-06 in-progress 유지, Loop 3/3에서 중단(D-44), 마지막 Verifier 판정 "미완료". F01 fail, F02~F06 pass (tasks/T-06-income-table.md, REPORT.md)

## 완성
- [x] T-01 수집 스크립트 (tasks/README.md done)
- [x] T-02 데이터 접근 모듈 (done)
- [x] T-03 프로필 스키마와 코드 상수 (done)
- [x] T-04 판정 로직 (done)
- [x] T-05 지역 목록, 지역 필터, 정렬, 페이지 검색 서비스 (done, REPORT.md Loop 3 판정 완료)

## 진행중
- [ ] T-06 기준 중위소득 데이터와 소득 환산 함수 (in-progress, Loop 3 중단). 코드·테스트는 구현됨(lib/income/, tests/income/). 수치 14개는 MOHW 페이지와 일치(Reviewer 확인). 막힌 지점은 출처 메타데이터: S-2 FAIL(lib/income/median-income.ts:23, :31의 noticeYear가 추정값, 고시 명칭·번호·일자·checkedAt 근거 없음), S-3 NOT_VERIFIED(2027년 값 확정 고시 여부 불명, 해당 페이지 최종수정일 2025-09-30).

## 알려진 이슈
- [사용자 결정 대기 1] S-2: 2026, 2027 각 표의 고시 명칭, 번호, 일자, noticeYear, 확인 일자를 사용자가 제공해야 한다. (REPORT.md T-06, COMPOUND.md "기준 중위소득 표의 출처·확인 일자·고시 정보가 미확인 상태로 기록됨")
- [사용자 결정 대기 2] S-3: 2027년 값의 두 번째 출처(확정 고시 확인)를 사용자가 제공해야 한다. 확인 못 하면 T-06은 PASS가 아니라 보류(blocked 전환 여부는 사용자와 결정).
- [사용자 결정 대기 3] 7인과 8인 이상 문구 구분 정책: 7인 선택에도 "8인 이상" 안내가 붙는다(lib/income/convert.ts:72-73, :83). COMPOUND.md "7인 선택 시에도 8인 이상 안내 문구가 붙어..." 참고(minor).
- [후속 검증 필요 4] 교육청 필터: 사용자가 "시도명으로 시작"으로 결정해 DECISION D-49로 기록했고, 호출자가 lib/benefits/search.ts와 tests/benefits/search.test.ts를 고쳤다(호출자 전달). 이 변경은 Reviewer 검증을 거치지 않았다. T-05의 done 판정(Loop 3)은 "정확히 일치" 구현 기준이었다. 해당 파일 재검증 필요(syntax-reviewer, unit-tester).
- [정리 불필요 5] SPEC과 DECISION 정리는 필요 없다고 사용자가 확인함(호출자 전달).
- 참고 minor: 표가 비었을 때 status가 needs-household로 반환됨(COMPOUND.md T-06 항목). tests/benefits/real-data.test.ts는 실제 data/를 읽고 없으면 skipIf로 건너뜀.
- 워크플로 실행(Workflow 도구)은 사용자가 명시적으로 요청해야만 할 수 있다. 임의로 시작하지 말 것.
- T-15는 D-32 실험 전까지 blocked. ANTHROPIC_API_KEY는 T-15 전에는 불필요.

## 다음 step
0. 집 컴퓨터 준비 (순서대로)
   1. `git pull`
   2. `npm install`
   3. `.env.local` 만들기: `DATA_GO_KR_SERVICE_KEY`는 사용자가 직접 넣는다(값을 문서나 채팅에 쓰지 말 것). `ANTHROPIC_API_KEY`는 T-15 전에는 불필요.
   4. `npm run collect`로 `data/` 생성 (data/는 git에 없음, D-36)
   5. `npm test`와 `npm run lint`로 현재 상태 확인 (기준: 테스트 234/234, lint 통과)
   6. `bash init.sh clock-in`
1. T-06 결정 대기 항목(위 이슈 1~3)을 사용자에게 묻고 값과 출처를 받는다. 값을 임의로 만들지 않는다. 사용자가 시킨 범위만 진행한다.
2. 사용자가 Workflow 실행을 명시적으로 요청하면 `.claude/workflows/task-loop.js`를 재개한다. args 예: `{ taskPath: "tasks/T-06-income-table.md", startLoop: <사용자와 정한 회차>, feedback: "<REPORT.md T-06의 미충족 보고 요약>", context: "<사용자가 제공한 고시 명칭·번호·일자·noticeYear·확인 일자, 2027년 두 번째 출처, 7인/8인 이상 문구 정책>" }`. startLoop는 이미 진행한 회차 다음부터 재개하는 값, feedback은 generator에 전달할 미충족 보고, context는 모든 generator 호출에 덧붙는 호출자 제공 정보다(task-loop.js:26-29, :80). 루프 상한(3회, D-44)을 다시 허용할지는 사용자에게 확인한다(maxLoops 인자 있음).
3. T-06 재검증 때 lib/benefits/search.ts의 D-49 변경(교육청 "시도명으로 시작")과 tests/benefits/search.test.ts도 Reviewer 검증 범위에 포함한다(호출 시 context에 명시).
4. T-06이 Verifier에서 done이 되면 tasks/README.md 갱신 뒤 다음 task T-07(todo)을 사용자 지시에 따라 시작한다(WIP = 1).
