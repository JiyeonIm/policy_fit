# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-15h in-progress 설정, 평가 질문 세트 25개와 반복 횟수 확정 D-66)
- Branch: main (커밋되지 않은 변경: 수정 4개 COMPOUND.md, REPORT.md, package.json, tasks/T-15h-ai-eval.md + 신규 8개 항목 COMPOUND.md.tmp-noop, experiments/ai-eval/, scripts/ai-eval-checks.ts, ai-eval-questions.ts, ai-eval-run.ts, ai-eval.ts, tests/ai/eval-checks.test.ts, tests/review/ai-eval-edge.test.ts)
- Test status: 742/742 passing (54개 파일, 이번 세션 직접 실행)
- Lint: passing (`npm run lint` 출력 없음). build는 이번 세션 미확인(REPORT/COMPOUND상 Loop 3 syntax-reviewer가 lint, tsc, build 통과 확인)
- Workflow: T-15h in-progress, Loop 3/3(상한 도달), 마지막 Verifier 판정 = 미완료(done 선언 안 함). REPORT.md: 기능 pass 4/4, 완성 기준 8/8, Reviewer 3종 PASS
## 완성
- [x] T-01 ~ T-15g (tasks/README.md에서 모두 done). T-15는 T-15a~h로 세분화되어 직접 진행하지 않음
## 진행중
- [ ] T-15h 환각 평가 세트와 실행 스크립트: 코드와 검증은 끝남(F01~F04 pass, 4개 질문 실제 호출 Q03,Q06,Q20,Q21 위반 0건, 오류 0건). 막힌 지점은 task 파일 "열린 질문" 2번, 3번이 해소 표시 없이 남아 있어 verifier가 done을 선언하지 않은 것이다.
## 알려진 이슈
- 사용자 확인 대기, 열린 질문 2: 자동 검사의 전화번호 패턴을 Generator가 정하고 보고에 기록하는 방식(`scripts/ai-eval-checks.ts`)으로 진행해도 되는지(확인 요청).
- 사용자 확인 대기, 열린 질문 3: 실험 프롬프트가 아니라 앱 실제 프롬프트(T-15b)로 평가해도 되는지. 가구원 수 제외와 가독성 지시 때문에 실험(`experiments/ai-provider/RESULT.md`)과 결과가 다를 수 있다(확인 요청).
- 열린 질문 1은 D-66으로 결정됨(25개, 기본 1회, 위반 질문만 3회 재실행). task 파일에 결정 표시는 있음.
- minor 미해결(차단 아님, COMPOUND.md "T-15h · 평가 스크립트 주석의 괄호 오탈자와 "턴" 용어 혼용"): `scripts/ai-eval-checks.ts:89` 닫는 괄호 하나 많음, `scripts/ai-eval-questions.ts:92` "턴" 용어 혼용.
- 이전 Loop 해결 건(COMPOUND.md): checkSecrets 빈 비밀값, lib/benefits 범위 밖 변경 원복(`registerHooks` 훅으로 해결, 디렉터리 import 미지원 한계), 키 없을 때 지연 클라이언트 생성, 보간 없는 템플릿 리터럴.
- T-15g 기존 minor(COMPOUND.md): localStorage 비운 뒤 `/profile` 저장 후 "메인으로" 첫 클릭 시 `/profile`에 머무름. 원인 미확인, T-15h와 무관.
- 정리 대상 후보: `COMPOUND.md.tmp-noop`(untracked, 용도 미확인). 커밋되지 않은 T-15h 산출물 전체가 아직 커밋 전이다.
- 전체 25개 질문 실행(`experiments/ai-eval/RESULT.md`)은 Reviewer 범위가 아니고 사용자가 결과를 읽을 때 한다(task 검증 방법 2). 실행 여부 미확인.
## 다음 step
1. 사용자에게 T-15h 열린 질문 2, 3의 확인을 받는다(진행해도 되는지). 사용자 확인 없이 임의로 해소 표시하지 않는다.
2. 확인되면 `tasks/T-15h-ai-eval.md`의 열린 질문 2, 3에 해소를 기록한 뒤 verifier를 호출해 done 선언을 받는다. 추가 코드 작업은 필요 없다(REPORT.md 기준). 루프 상한(3회)이 소진되었으므로 재개 방식(새 루프 허용 여부)은 사용자에게 묻는다.
3. done 후 `tasks/README.md`의 T-15h 상태를 갱신하고(메인 세션), 미커밋 변경을 사용자 요청에 따라 커밋한다.
4. 선택: minor 주석 2건 수정, `COMPOUND.md.tmp-noop` 처리는 사용자 지시가 있을 때만.
