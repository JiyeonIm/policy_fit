# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: D-53 T-06 minor 처리 규칙, T-11 in-progress 설정)
- Branch: main (커밋되지 않은 변경: 14개 파일. 수정 10개 COMPOUND.md, PROGRESS.md, QUALITY.md, REPORT.md, app/globals.css, app/profile/ProfileForm.tsx, components/messages.ts, lib/profile/index.ts, tasks/README.md, tasks/T-11-...md / 새 파일 4개 lib/profile/toggle.ts, tests/profile/toggle.test.ts, tests/review/t11-roundtrip.test.ts, tests/review/t11-toggle.test.ts)
- Test status: 423/423 passing (26 파일, 실행 확인). REPORT.md의 Loop 4 기록은 419건(25 파일)이며, 이후 파일·테스트가 늘어난 것으로 보이나 원인은 미확인
- Lint: passing (`npm run lint` 출력 오류 없음). `npm run build`는 이번 세션에서 실행하지 않아 미확인(REPORT.md상 Loop 4 syntax-reviewer는 build exit 0)
- Workflow: T-11 done (verifier가 Loop 4에서 done 선언, tasks/README.md와 task 파일 상태 done). 이번 task의 루프 상한은 호출자 전달 기준 6회(원래 D-44는 총 3회). 현재 in-progress task 없음. 마지막 Verifier 판정: Loop 4 PASS (Reviewer 3종 모두 PASS)

## 완성
- [x] T-01 ~ T-10 (tasks/README.md done, REPORT.md 완료 판정)
- [x] T-11 프로필 폼 확장: 가구원 수, 소득 구간 환산표, 대상 특성 17개, 가구 상황 9개 (REPORT.md: 기능 pass 5/5, 완성 기준 PASS 15/15, Reviewer 3종 PASS, Loop 4회차. e2e는 headless Chrome + DevTools Protocol로 390/360/195px 검증)

## 진행중
- [ ] 없음. WIP 0. 다음 task는 T-12(todo)이며 `in-progress` 설정은 메인 세션이 한다.
- [ ] T-11 결과물(위 14개 파일)이 아직 커밋되지 않았다. 커밋 여부는 사용자 지시 필요.

## 알려진 이슈
- 사용자 결정 대기 (T-11 minor, 완료를 막지 않음, COMPOUND.md "T-11 · ..." 항목): (1) 소득 구간 미선택 시 "모르겠음"이 기본 선택으로 보임(ProfileForm.tsx:81,301, 저장값은 null로 동일, D-46). (2) SPEC에 없는 "N인 가구 기준" 문구(ProfileForm.tsx:270). (3) "정확한 기준은 공식 안내에서 확인" 문구가 가구원 수 선택 전에는 안 나옴(:265-273). (4) toggle.ts:13,17 `as unknown as T` 이중 캐스트. (5) components/messages.ts:14 "기준" 중복 문구(문구 변경이라 사용자 확인 필요).
- 문서 정리 필요: COMPOUND.md의 "T-11 · REPORT.md의 npm test 건수..."는 미해결로 남아 있으나 REPORT.md에는 Loop 4 기준 419건으로 정리되어 있다. "T-11 · Loop 4회차 실행이 D-44 한도를 넘음"은 REPORT.md에 예외 사유가 현재 적혀 있다. COMPOUND 항목의 해결 표기는 compound/verifier 소관이다. 또한 이번 실측은 423건이라 REPORT의 419건과 다르다.
- T-06 minor 미해결(COMPOUND.md): 표 없음 상태가 needs-household로 반환, 9 이상 입력 문구, formatWonAsManwon "약 NaN만 원", SPEC.md:61 교육청 설명, 2027년 noticeTitle 명칭 차이, 빌드 전 tsc LayoutProps 오류. D-53이 T-06 minor 처리 규칙이다.
- T-10 minor 미해결(COMPOUND.md): 검증 메시지 messages.ts 밖 하드코딩, "01990" 통과, resetMemoryProfile export 정리 여부, 줄바꿈(LF/CRLF) 경고.
- T-05 minor 미해결: import 확장자 혼용 등 코드 스타일 4건. T-09: `.touch-target` 미사용, Geist 폰트 제거 DECISION 미기록.
- 검증 한계: T-11 e2e는 실기기 터치와 데스크톱 폭을 확인하지 못했다. T-09의 오류 경계(app/error.tsx) 실제 동작 미확인.
- 재발 방지 메모: e2e-tester에 브라우저 MCP가 없으면 NOT_VERIFIED가 반복된다. 설치된 Chrome을 headless로 띄워 CDP로 조작하라고 먼저 지시한다(COMPOUND.md "T-11 · 브라우저 도구가 없어 ...").
- T-15는 D-32 실험과 SPEC 5장 개정 대기(blocked).

## 다음 step
1. 사용자에게 확인: T-11 변경 14개 파일을 커밋할지, 위 T-11 minor 5건(특히 (1)~(3) SPEC 해석)을 어떻게 처리할지. 사용자가 시킨 것 외에는 진행하지 않는다.
2. 사용자 승인 후 메인 세션이 T-12(`tasks/T-12-main-list.md`)를 `in-progress`로 설정하고 task-loop 워크플로로 planner → generator → Reviewer 3종 → compound → verifier 순서로 진행한다(WIP = 1). 의존 T-11은 done이다.
3. T-12 e2e-tester에는 브라우저 조작 방법(설치된 Chrome + CDP)을 처음부터 지시한다. 루프 한도는 D-44(총 3회)가 기본이며 6회 상한은 이번 task 한정으로 호출자가 전달한 값이다. 연장은 사용자 허락이 필요하다.
4. 세션 종료 시 `bash init.sh clock-out` 후 cleaner가 "종료 가능"을 반환하는지 확인한다.
