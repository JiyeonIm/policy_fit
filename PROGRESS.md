# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: 에이전트 워크플로 확장과 문서 구조 개편)
- Branch: main (커밋되지 않은 변경: 11개 항목. 수정 6개: .claude/workflows/task-loop.js, PROGRESS.md, QUALITY.md, REPORT.md, tasks/README.md, tasks/T-02-benefits-data-module.md. 신규 5개: COMPOUND.md, lib/benefits/index.ts, lib/benefits/load.ts, tests/benefits/, tests/review/benefits-load.review.test.ts)
- Test status: 94/94 passing (Test Files 7 passed)
- Lint: passing (`npm run lint` 출력 오류 없음). `npm run build`, `npx tsc --noEmit`은 이번에 실행하지 않아 미확인(Loop 3 리뷰어 판정은 REPORT.md 기준 PASS)
- Workflow: 진행 중 task 없음. T-02가 Loop 3/3에서 verifier에 의해 done 선언됨 (Reviewer 3종 PASS 3/3). 다음 task T-03은 todo
## 완성
- [x] T-01 수집 스크립트 (done, Loop 1, 기능 pass 6/6, 완성 기준 17/17: REPORT.md)
- [x] T-02 데이터 접근 모듈 lib/benefits (done, Loop 3, 기능 pass 4/4, 완성 기준 8/8: REPORT.md, tasks/README.md)
## 진행중
- 없음 (WIP = 0). T-02 결과물(lib/benefits, tests)은 아직 커밋되지 않았다.
## 알려진 이슈
- minor: tests/benefits/real-data.test.ts가 실제 data/를 읽는다(파일 없으면 skipIf). 산출물 기준("실제 data/ 미사용")과 어긋날 여지가 있어 파일 상단에 사유 주석을 남기는 것이 기대 상태이나 아직 안 했다 (REPORT.md, COMPOUND.md).
- minor: lib/benefits/load.ts 캐시 키(mtime:ctime:size:ino)의 재작성 감지는 Windows NTFS에서만 확인했고 다른 파일시스템은 미확인 (COMPOUND.md).
- 미해결: tasks/T-02 파일의 기능별 state 표가 verifier의 Loop 3 기록 전에 선기록된 경위가 확인되지 않았다. REPORT.md는 표가 verifier의 Loop 1~2 기록이라고 적었다. 원인 미확인이며 generator·reviewer가 state 표를 건드리지 않도록 주의 (COMPOUND.md).
- T-01 minor: benefits.json 약 40.7MB, 두 파일 rename 비원자성, Node 경고 MODULE_TYPELESS_PACKAGE_JSON (REPORT.md).
- 사전 열린 질문(tasks/README.md): T-06 2027년 기준 중위소득 공식 값 확인 가능 여부, T-12 AI 상담 진입 버튼은 T-15로 미룸, T-15는 D-32 실험과 SPEC 5장 개정 필요(blocked).
- 사용자 결정 대기: 호출자 전달 내용 외에 확인된 것은 없다. T-02 결과물 커밋 여부는 사용자 지시 필요.
## 다음 step
1. 사용자에게 T-02 결과물 커밋 여부와 다음 task(T-03) 착수 여부를 확인한다. 사용자 지시 없이 착수하지 않는다.
2. 사용자가 승인하면 메인 세션이 tasks/README.md와 tasks/T-03-profile-schema.md의 상태를 in-progress로 바꾸고, generator를 task 파일 경로(tasks/T-03-profile-schema.md)와 함께 호출한다 (WIP = 1, 루프 최대 3회, D-44).
3. 필요하면 real-data.test.ts 상단 사유 주석 추가 여부를 사용자에게 묻는다(minor).
4. T-06 착수 전 2027년 기준 중위소득 공식 값 확인 가능 여부를 점검한다. 불가하면 T-06을 blocked로 바꿔 사용자에게 값을 요청한다.
