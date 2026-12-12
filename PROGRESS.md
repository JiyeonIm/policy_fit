# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-12 in-progress 설정)
- Branch: main (커밋되지 않은 변경: 15개 파일. 수정 11개: COMPOUND.md, DECISION.md, PROGRESS.md, QUALITY.md, REPORT.md, SPEC.md, app/globals.css, app/page.tsx, components/messages.ts, tasks/README.md, tasks/T-12-main-list.md / 신규 4개: app/MainList.tsx, components/benefit-status.ts, tests/review/t12-status.test.ts, tests/ui/)
- Test status: 433/433 passing (28 files, `npm test` 직접 실행)
- Lint: passing (`npm run lint` 오류 출력 없음). `npm run build`는 이번에 실행하지 않아 미확인 (verifier/Reviewer Loop 4에서 통과했다는 보고는 REPORT.md에 있음)
- Workflow: T-12 done (verifier가 Loop 4에서 선언, 루프 상한 6회로 상향됨(호출자 전달), 재작업 없음). 마지막 Verifier 판정: done, 기능 pass 7/7, 완성 기준 PASS 16/16, Reviewer 3종 PASS. 현재 in-progress task 없음
## 완성
- [x] T-01 ~ T-11 (tasks/README.md 상태 done, REPORT.md에 판정 기록)
- [x] T-12 메인 화면: 맞춤 혜택 목록 (Loop 4, REPORT.md 기능 F01~F07 pass, tasks/README.md done)
## 진행중
- [ ] 없음 (WIP = 0). T-12 변경분은 아직 커밋되지 않았다(위 15개 파일).
## 알려진 이슈
- 사용자 결정 대기: T-12 변경 커밋 여부와 시점 (사용자가 시킨 적 없음, 커밋은 사용자 요청 시에만).
- T-12 미해결 minor (완료를 막지 않음, COMPOUND.md "T-12 · ..." 참고):
  - 로딩, 리다이렉트 중, 손상 안내 화면에 h1 없음. 신청기한 라벨이 2줄 clamp에 포함됨.
  - 항목 전체가 하나의 링크라 접근성 이름이 김(app/MainList.tsx, 구조 개선 여부는 사용자 결정).
  - 목록 항목 링크의 /benefits/* 프리페치가 404 (T-13 구현 후 재확인 필요).
  - 메인의 AI 상담 진입 버튼은 task 열린 질문대로 T-15로 미룸(tasks/README.md).
- T-11 이후 보류: lib/profile/toggle.ts:13,17 `as unknown as T` 이중 캐스트 (D-54로 "T-12 이후 정리", 동작 영향 없음).
- COMPOUND.md 미해결 항목(이전 task): T-11 Loop 4가 D-44 3회 한도를 넘은 예외 사유가 REPORT.md에 기록되지 않음, T-10 검증 메시지 messages.ts 밖 하드코딩, "01990" 입력 통과, resetMemoryProfile export 정리, T-10 줄바꿈 경고, T-06 minor들(표 없음 상태, NaN 금액, percent 중복, SPEC.md:61 교육청 설명, 2027 noticeTitle, 빌드 전 tsc LayoutProps 오류), T-05 코드 스타일 minor, T-02 mtime 한계.
- T-15는 D-32 실험과 SPEC 5장 개정 전까지 blocked.
- 실제 data/benefits.json 일괄 판정, 실기기 터치, 스크린리더 실측은 미확인.
## 다음 step
1. (사용자 지시가 있을 때) T-12 변경분 커밋. 사용자가 요청하기 전에는 커밋하지 않는다.
2. 사용자가 진행을 지시하면 `bash init.sh clock-in` 후 tasks/T-13-benefit-detail.md를 읽는다. 메인 세션이 T-13을 in-progress로 설정한 뒤 planner → generator → Reviewer 3종 → compound → verifier 순으로 호출한다(WIP = 1, 루프 상한은 사용자가 6회로 허용한 값이 T-12에 적용된 것이므로 T-13에도 적용되는지 확인).
3. T-13 구현 시 SPEC에 없는 화면 문구는 구현 전에 사용자에게 묻고 SPEC/DECISION에 등록한다(COMPOUND.md "T-12 · SPEC에 없는 화면 문구 4종" 교훈). e2e-tester에는 Chrome headless + CDP 방식을 지시한다(COMPOUND.md T-11, T-12 항목).
4. T-13 완료 후 목록 항목 링크 /benefits/* 프리페치 404가 해소되었는지 재확인한다.
