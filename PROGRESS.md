# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: Planner task 목록(T-01~T-15) 추가, D-44(재작업 3회)와 D-45(저장 범위) 기록)
- Branch: main (커밋되지 않은 변경: 26개 항목 = 수정 8, 신규(untracked) 18. T-01 구현물 scripts/, lib/benefits/, tests/, 문서·harness 변경 포함, 아직 커밋 안 함)
- Test status: 76/76 passing (Test Files 4/4)
- Lint: passing (eslint 출력 없음)
- Workflow: in-progress task 없음. T-01 done (Loop 1/3, Verifier 판정 done, Reviewer 3종 PASS 3/3). 다음 T-02는 todo. build는 미확인(이번에 실행 생략)
## 완성
- [x] T-01 수집 스크립트 (tasks/README.md done, REPORT.md: 기능 pass 6/6, 완성 기준 PASS 17/17, Loop 1)
## 진행중
- 없음 (WIP = 0). T-02를 시작하려면 메인 세션이 in-progress로 설정해야 한다.
## 알려진 이슈
- T-01 minor(REPORT.md): F02 두 파일을 순서대로 rename해 두 번째 실패 시 불일치 가능(가능성 매우 낮음), F05 benefits.json 약 40.7MB(예상 20MB 안팎), F06 Node 경고 MODULE_TYPELESS_PACKAGE_JSON.
- COMPOUND.md 없음 (재작업이 없어 compound 미호출). Reviewer 미해결 finding은 REPORT.md상 없음.
- lib/benefits/schema.ts는 looseObject라 신청기한·접수기관·지원유형 키가 보존됨이 data/benefits.json에서 확인됨 (호출자 전달, 직접 재확인 안 함). T-01 열린 질문(필드 한글 키)은 이 확인으로 해소된 것으로 보이나 task 파일에는 아직 열린 질문으로 남아 있음.
- T-01 열린 질문 1(benefits.json에 필터 통과 건 9,877만 저장하는 해석)은 task 파일상 사용자 이견 확인 항목이며, 이견 여부는 미확인.
- 사용자 결정 대기: T-01 결과와 문서·harness 변경(CLAUDE.md, DECISION.md, WORKFLOW.md, .claude/ 등)을 커밋할지 여부. 사용자가 아직 커밋을 요청하지 않았다.
- 이후 열린 질문: T-06 2027년 기준 중위소득 공식 값 확인 가능 여부, T-12 AI 상담 진입 버튼은 T-15로 미룸, T-15는 blocked(D-32 실험과 SPEC 9장 8개 항목).
## 다음 step
1. 사용자에게 T-01 결과와 문서·harness 변경의 커밋 여부를 확인한다 (요청 없이 커밋하지 않는다).
2. 사용자 승인 후 메인 세션이 T-02(tasks/T-02-benefits-data-module.md)를 in-progress로 설정하고, generator를 해당 task 파일 경로와 함께 호출한다.
3. 구현 후 syntax-reviewer, unit-tester를 호출한다(T-01~T-08은 UI 없음, E2E 해당 없음). 모두 PASS면 verifier를 task 경로와 Loop 번호와 함께 호출한다. 루프는 최대 3회(D-44).
