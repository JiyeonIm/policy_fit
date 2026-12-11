# WORKFLOW — 에이전트 워크플로와 세션 루틴

CLAUDE.md에서 분리한 문서다. 에이전트 정의는 `.claude/agents/`에, 자동 실행 스크립트는 `.claude/workflows/task-loop.js`에 있다 (DECISION D-33).

## 1. 에이전트 순서와 종료 조건

1. `planner` : PRD, SPEC, DECISION을 읽고 `tasks/T-NN-*.md`(완성 기준 [S]/[U]/[E] 포함)를 만든다. SPEC은 수정하지 않고 보완 제안만 한다.
2. `generator` : task 하나를 완성 기준까지 구현한다. task 파일 경로를 함께 넘겨 호출한다. 시작 전에 `COMPOUND.md`를 읽는다.
3. Reviewer 3종 (코드를 수정하지 않고, 객관적이고 의심 많게 PASS/FAIL과 근거를 구조화해 반환):
   - `syntax-reviewer` : lint, tsc, 맞춤법, 프로젝트 지침 (haiku)
   - `unit-tester` : 테스트, 빌드, 경계값 검증 (`tests/review/`에 검증 테스트 추가 가능)
   - `e2e-tester` : Playwright MCP로 사용자 시나리오를 처음부터 끝까지 수행
4. 세 Reviewer가 **모두 PASS**여야 task가 `done` 후보가 된다. 하나라도 FAIL이면 리뷰를 generator에 전달해 고친 뒤 다시 검증한다. 루프는 task당 첫 시도를 포함해 총 3회까지이며(재작업 최대 2회), 3회째에도 PASS가 아니면 중단하고 `REPORT.md`에 사유를 적어 사용자에게 보고한다 (DECISION D-44).
5. `compound` : Reviewer가 FAIL을 냈거나 재작업이 있었던 task가 끝나면, task 파일 경로와 Reviewer 결과, generator의 수정 내용을 넘겨 호출한다. 문제·원인·해결(Task#, Function#, ERROR, WHY, FIX)을 `COMPOUND.md`에 기록한다. 코드는 수정하지 않는다.
6. `verifier` : Reviewer 3종(와 Compound)의 기록을 근거로 task의 모든 요구사항이 충족되었는지 판정한다. task 파일 경로, 검증 회차(Loop), Reviewer 결과를 넘겨 호출한다. **task의 종료(`done`) 선언과 task.md의 기능별 state 변경은 verifier만 할 수 있다.** 결과는 task.md의 기능별 state 표와 `REPORT.md`에 기록한다. 코드는 수정하지 않는다.
7. `progress-tracker` : 세션을 끝내거나 중단하기 전(또는 task가 done·중단된 뒤), 진행 상황·이슈·다음 step을 정리해 다음 세션의 agent에게 넘기는 `PROGRESS.md`를 작성한다. 코드와 다른 문서는 수정하지 않는다.

8. `cleaner` : 워크플로의 마지막 단계. 세션 종료 전에 아래를 한다. 코드는 수정하지 않는다. 세션 종료는 `cleaner`가 "종료 가능"을 반환한 뒤 메인 세션이 한다.
   - **Session Exit Checklist** : build pass, 모든 test pass, Feature list(기능별 state) 업데이트, 버그 없음(console.log, debugger, TODO), start up path(init.sh, npm run dev) 준비를 증거로 점검한다. 하나라도 미완료면 "종료 불가"와 사유를 반환한다.
   - **Quality Document** : 사람이 기능별 품질을 확인하는 `QUALITY.md`를 작성·갱신한다 (모듈별 Quality A~D, Verification passing, Agent understandable, Test stability, Architecture boundaries, Code conventions).
   - **즉시 정리** : 이후 세션에 필요 없는 임시 데이터·스크린샷·테스트 데이터를 허용 목록 안에서 삭제한다 (`data/`, `tests/fixtures/`, git 추적 파일은 삭제하지 않는다).
   - **주기적 정리** (`mode: periodic`으로 호출될 때만) : 누적된 구조적 이슈를 정리 목록으로 만들고, `QUALITY.md`를 갱신하고, harness별 benchmark를 진행한다. 품질이 저하되지 않는 harness는 **삭제 후보**로만 올리며, 삭제는 사용자의 명시적 승인 후에만 한다. benchmark 방법이 정해지지 않았으면 사용자에게 묻는다.

## 2. WIP = 1 (DECISION D-43)

`in-progress` task는 한 번에 **하나**다. 현재 task가 `done`이 되기 전에는 다음 task를 시작하지 않는다. task 상태(`todo` / `blocked` / `in-progress` / `done`)는 `tasks/README.md`와 각 task 파일에 기록하고, `in-progress` 설정은 메인 세션(호출자)이, `done` 선언은 `verifier`만 한다. generator를 여러 개 동시에 돌리지 않는다.

## 3. 자동 실행 (`task-loop`)

`.claude/workflows/task-loop.js`가 generator → syntax-reviewer → unit-tester → e2e-tester → compound → verifier → progress-tracker → cleaner 순서로 task 하나를 돌리고, 미완료면 오답 노트(`COMPOUND.md`)를 보고 generator로 되돌아간다(최대 3회). 실행 전에 메인 세션이 task를 `in-progress`로 설정해야 한다. 인자: `{ taskPath: "tasks/T-NN-....md", maxLoops?: 3, startAt?: "review" }` (`startAt: "review"`는 이미 구현된 task의 첫 회차에서 generator를 건너뛴다).

## 4. 세션 루틴 (`init.sh`)

`init.sh`는 루틴 안내를 출력하는 스크립트다 (파일을 수정하지 않는다). 세션을 시작하고 끝낼 때 에이전트가 반드시 실행한다.

**clock in** (세션 시작): `bash init.sh clock-in`
1. `PROGRESS.md`를 읽고 현재 상태를 확인한다.
2. `DECISION.md`를 읽고 중요 사항에 대한 결정 결과를 확인한다.
3. `PROGRESS.md`의 "다음 step"을 확인하고 여기서부터 시작한다.

**clock out** (세션 종료): `bash init.sh clock-out`
1. `PROGRESS.md`를 업데이트한다 (`progress-tracker`).
2. 모든 상태(커밋, 테스트, task 상태, 이슈)가 맞는지 다시 한 번 검수한다.

## 5. 산출 문서

| 문서 | 작성자 | 내용 |
|---|---|---|
| `tasks/` | planner | task 목록(`tasks/README.md`)과 완성 기준 |
| `COMPOUND.md` | compound | Reviewer가 찾은 문제·원인·해결 (오답 노트) |
| `REPORT.md` | verifier | task 완료 지표, 기능별 state, 중단 사유 |
| `PROGRESS.md` | progress-tracker | 다음 세션으로 넘기는 현재 상태와 다음 step |
| `QUALITY.md` | cleaner | 사람이 기능별 품질을 확인하는 Quality Document |
