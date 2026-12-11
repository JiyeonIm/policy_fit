# Project Progress
(작성: 2026-12-11, T-06 완료 후 사용자 결정 반영 시점. 이 파일을 먼저 읽을 것)

## 현재 상태
- Latest commit: cbbdd28 (feat: T-06 기준 중위소득 출처 기록과 8인 이상 처리 완료 (D-50)), origin/main에 push됨. 이후 D-51, SPEC.md:61, tasks/README.md 정리를 별도 문서 커밋으로 반영했다.
- Branch: main
- Test status: 322/322 passing (16개 파일, 직접 실행, 실패 없음). `npm run build`는 미확인(이번에 실행하지 않음. REPORT.md상 Loop 4의 unit-tester와 e2e-tester는 build 통과 보고).
- Lint: passing (`npm run lint` 종료 코드 0, 오류·경고 출력 없음)
- Workflow: in-progress task 없음. T-06은 Loop 4에서 종료(D-44의 3회를 넘겼으나 사용자가 상한을 다시 허용, 이번 재개의 상한은 Loop 6: tasks/T-06-income-table.md, REPORT.md). 마지막 Verifier 판정 "완료(done)", 기능 pass 6/6, 완성 기준 10/10, Reviewer 3종 PASS.

## 완성
- [x] T-01 수집 스크립트 (tasks/README.md done)
- [x] T-02 데이터 접근 모듈 (done)
- [x] T-03 프로필 스키마와 코드 상수 (done. U-6은 D-50으로 변경됐고 변경분은 T-06 U-7로 재검증됨)
- [x] T-04 판정 로직 (done)
- [x] T-05 지역 목록, 지역 필터, 정렬, 페이지 검색 서비스 (done, REPORT.md Loop 3. D-49 변경(커밋 15d994f)은 T-06 Loop 4에서 재검증 통과)
- [x] T-06 기준 중위소득 데이터(2026, 2027)와 소득 환산 함수 (done, REPORT.md Loop 4. 14개 값을 고시 원문 PDF 제2025-135호, 제2026-157호와 대조, D-50 "8인 이상" 처리 포함)

## 진행중
- [ ] 없음. 다음 순서는 T-07(todo)이며 아직 `in-progress`로 설정되지 않았다(설정은 메인 세션이 한다).
- [x] T-06 산출물과 문서 변경은 커밋과 push가 끝났다.

## 알려진 이슈
- [해결, D-51] 표가 비었을 때 `convertIncome`이 `needs-household`를 반환하는 동작은 그대로 둔다. T-11에서 이 경로가 노출되면 재검토.
- [해결, D-51] 가구원 수 9 이상은 "8인 이상"(저장 값 8)이 포함하므로 코드를 바꾸지 않는다. 스키마가 1~8만 허용한다.
- [해결, D-51] SPEC.md:61 교육청 설명을 D-49(시도명으로 시작)에 맞춰 고쳤다.
- minor 미해결(T-11 구현 시 주의): `formatWonAsManwon`이 NaN, Infinity, 음수에서 "약 NaN만 원" 등을 만든다. 7개 미만 표를 주입하면 `convertIncome`도 NaN 문구를 낸다. 유한한 양수만 넘길 것(COMPOUND.md).
- minor 미해결(T-11 구현 시 주의): `bands` 마지막 항목("200% 초과")의 `percent`가 앞 항목과 같은 200이다. `percent`를 key로 쓰지 말 것(COMPOUND.md).
- minor 미해결: 2027년 `noticeTitle`(lib/income/median-income.ts:43)은 고시 PDF 표지 명칭이라 보건복지부 페이지 제목과 다르다. task "출처 확인 기록"과는 일치. 기록을 남길지 미정.
- minor 미해결: 빌드 전 `npx tsc --noEmit`이 `app/layout.tsx(20,50) TS2304 LayoutProps` 오류를 냈다는 generator 보고. `npm run build` 뒤에는 통과. Reviewer는 재현 못 함, 원인 미확인.
- 미확인: 보도자료 URL 2건은 Reviewer가 열지 않았다(수치와 시행일은 고시 원문 PDF로 확인, REPORT.md).
- 미확인: 이번 실행에 전달된 사용자 요청 "1은 (a)로 하고, 2는 그렇게 진행해"의 1, 2, (a)가 가리키는 선택지는 저장소 파일에서 확인되지 않는다(호출자 전달, 원문만 기록).
- 루프 상한: 기본은 3회(D-44)다. T-06의 상한 Loop 6은 이번 재개에만 적용된 사용자 허용이며 DECISION.md에는 별도 결정으로 기록되어 있지 않다. 다른 task에 적용할지는 사용자 확인이 필요하다.
- 워크플로 실행(Workflow 도구)은 사용자가 명시적으로 요청해야만 한다. 임의로 시작하지 말 것.
- T-15는 D-32 실험 전까지 blocked. `ANTHROPIC_API_KEY`는 T-15 전에는 불필요. `DATA_GO_KR_SERVICE_KEY`는 `.env.local`에 사용자가 직접 넣는다(값을 문서에 쓰지 않는다).
- 참고: tests/benefits/real-data.test.ts는 실제 `data/`를 읽고 없으면 skipIf로 건너뛴다. `data/`는 git에 없다(D-36).

## 다음 step
1. (완료) T-06 커밋, 사용자 결정 1~3 처리(D-51). T-07 착수 지시를 받았다.
2. 사용자가 T-07 시작을 지시하면 `tasks/T-07-api-search.md`(POST /api/benefits/search, 의존 T-06, 열린 질문 없음)를 읽고, 메인 세션이 task 파일과 `tasks/README.md`의 상태를 `in-progress`로 설정한다(WIP = 1).
3. 사용자가 Workflow 실행을 명시적으로 요청하면 `.claude/workflows/task-loop.js`를 실행한다. args: `{ taskPath: "tasks/T-07-api-search.md" }` (기본 maxLoops 3, D-44. 필요하면 `context`로 사용자 결정 사항 전달). 순서는 generator → syntax-reviewer → unit-tester → e2e-tester → compound → verifier → progress-tracker → cleaner. T-07은 UI 없는 API 단계라 E2E 해당 없음(tasks/README.md).
4. T-07이 Verifier에서 done이 되면 다음은 T-08(todo)이며 같은 방식으로 사용자 지시에 따라 진행한다.
5. 세션을 끝낼 때 `bash init.sh clock-out` 후 cleaner의 Session Exit Checklist("종료 가능")를 확인한다. 이때 `npm run build`를 실행해 미확인 항목을 채운다.
