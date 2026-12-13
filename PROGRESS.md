# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-15e in-progress 설정, 동의 화면 문구 확정 D-62)
- Branch: main (커밋되지 않은 변경: 11개 항목. 수정 6개: REPORT.md, app/globals.css, app/profile/ProfileForm.tsx, components/messages.ts, tasks/README.md, tasks/T-15e-consent-gate.md / 새 파일·폴더 5개: app/chat/, app/profile/ConsentWithdraw.tsx, lib/consent/, tests/consent/, tests/review/consent-review.test.ts)
- Test status: 629/631 passing (44 files 통과, 1 file 실패). 실패 2건은 모두 tests/review/consent-review.test.ts: (1) "setItem fails (quota) but getItem works: consent still readable in memory" (expected false to be true), (2) "toChatProfile keeps all other fields incl. arrays" (마지막 줄 `toChatProfile(undefined)`가 TypeError)
- Lint: passing (`npm run lint` 오류 출력 없음). `npx tsc --noEmit`도 출력 없음(통과). `npm run build`는 이번 세션에서 실행하지 않아 미확인(REPORT.md의 verifier 기록은 build exit 0)
- Workflow: T-15e 완료(done), Loop 1/3, 마지막 Verifier 판정 done (기능 pass 6/6, 완성 기준 17/17, Reviewer 3종 PASS)

## 완성
- [x] T-01~T-14 (tasks/README.md와 REPORT.md에서 done)
- [x] T-15a 키워드 검색 함수, T-15b AI 도구·프롬프트, T-15c 대화 루프, T-15d POST /api/chat (REPORT.md done, T-15d는 Loop 6회차)
- [x] T-15e 동의 화면, 상담 진입 게이트, 동의 철회 (tasks/README.md done, REPORT.md Loop 1 done. 단 아래 npm test 실패 2건은 미해결)

## 진행중
- [ ] 없음 (in-progress task 없음). 다음 task는 T-15f(상담 화면)이며 tasks/README.md상 `blocked`(사용자 결정 대기)
- [ ] T-15e 변경 전체가 아직 커밋되지 않음 (커밋은 사용자 요청이 있을 때만)

## 알려진 이슈
- npm test 실패 2건: tests/review/consent-review.test.ts는 unit-tester가 추가한 파일이다. 실패 (1)은 lib/consent/storage.ts:30-52의 minor 결함(setItem만 실패하면 readConsent가 메모리 동의를 반영하지 않아 같은 세션에 동의 화면이 다시 나올 수 있음)을 드러낸다. 실패 (2)는 `toChatProfile(undefined)`가 TypeError인 것(타입상 계약 위반)을 테스트가 undefined 허용처럼 기대해서 생긴다. U-1~U-4 기준과는 무관하나 후속 task 전에 정리해야 한다(근거: REPORT.md T-15e).
- T-15e minor(COMPOUND.md에는 미기록): storage.ts:54-61 removeItem 실패 시 철회가 저장소에 반영되지 않음. app/globals.css:448-452 효과 없는 중복 다크 모드 규칙. T-15f는 `toChatProfile`에 null만 넘길 것.
- T-15e 열린 질문 4(Esc 닫기 요구 없음), 5(동의 여부만 저장)는 "확인 요청(진행 가능)"으로 사용자 확인이 계속 필요.
- 확인하지 못한 것(T-15e): localStorage 불가 브라우저의 E2E, 195px 시각 확인, `/chat?serviceId` 쿼리 동작(T-15f 범위).
- T-15f(blocked): 상담 화면 고정 문구 전부, 429 안내 문구, 답변 마크다운 처리 범위(라이브러리 도입 여부 포함), 하단 고정 문구 표시 여부는 사용자 결정 필요. T-15g(blocked): 메인 상담 진입 버튼 문구와 위치. T-15h(blocked): 평가 질문 세트 구성(21개 유지 여부, 추가 질문, 반복 횟수). (tasks/README.md)
- 기존 미해결 minor는 COMPOUND.md 참고(T-06 표 없음 상태 구분, T-10 resetMemoryProfile export, T-10 CRLF 경고, T-11 REPORT 건수 표기와 Loop 4 예외 기록, T-15a~T-15d의 minor 다수). COMPOUND.md에 T-15e 항목은 아직 없다.
- D-44 한도: T-15e는 Loop 1에 끝나 해당 없음. DECISION.md 2장 미결정은 AI 공급자 비교 실험의 OpenAI 모델 선택과 실행 시점(D-58) 1건.
- 사용자가 결정해야 하는 것: (a) consent-review.test.ts 실패 2건 처리 방식(storage.ts를 고칠지, 해당 테스트를 정리할지, `toChatProfile(undefined)` 처리), (b) T-15f 이후 task의 blocked 항목에 대한 결정.

## 다음 step
1. 사용자 결정: consent-review.test.ts 실패 2건을 어떻게 처리할지(코드 수정 vs 테스트 정리) 확인받는다. 결정 전에는 npm test가 실패 상태다.
2. 사용자가 시키면 T-15e 변경을 커밋한다(커밋 시 npm test가 통과하는 상태인지 먼저 확인).
3. 사용자에게 T-15f 열린 질문(tasks/T-15f-chat-screen.md: 고정 문구, 429 문구, 마크다운 범위, 하단 문구)에 대한 답을 받는다. 답이 오면 task 파일에 기록하고 메인 세션이 상태를 `todo`로 바꾼 뒤 `in-progress`로 설정한다(WIP = 1).
4. T-15f 시작 후 planner → generator 순서로 호출한다(generator는 COMPOUND.md를 먼저 읽는다). 상담 화면은 `/chat?serviceId=서비스ID`, `lib/consent`의 `readConsent`와 `toChatProfile`(householdSize 제외, null만 전달)을 쓴다.
