# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-16 in-progress 설정, 상담 화면 안내문 위아래 고정과 프롬프트 변경 확정 D-67)
- Branch: main (커밋되지 않은 변경: 12개 파일. 수정 8개: COMPOUND.md, REPORT.md, app/chat/ChatScreen.tsx, app/globals.css, experiments/ai-eval/RESULT.partial.md, lib/ai/prompt.ts, tasks/T-16-chat-fixed-notice.md, tests/ai/prompt.test.ts / 미추적 4개: COMPOUND.md.append-skip, COMPOUND.md.tmp-noop, experiments/ai-eval/RESULT.md, tests/review/t16-prompt.review.test.ts)
- Test status: 749/749 passing (55개 파일 모두 통과, 직접 실행)
- Lint: passing (`npm run lint` 출력 오류 없음). `npm run build`는 이번 세션에서 미확인(REPORT.md상 Loop 3 S-1 PASS)
- Workflow: T-16 in-progress, Loop 3/3 소진(중단됨). 마지막 Verifier 판정: done 선언 안 함(E-4 미충족, 열린 질문 1~5 대기)

## 완성
- [x] T-01 ~ T-15h (tasks/README.md 기준 done, T-15h는 REPORT.md에 4개 질문 실제 호출 위반 0건 기록)
- T-16은 완성이 아니다(아래 진행중). 기능별 state는 F01, F03, F04, F05 pass이다.

## 진행중
- [ ] T-16 상담 화면 안내문 위아래 고정과 프롬프트의 안내 되풀이 줄이기 (`tasks/T-16-chat-fixed-notice.md`, 상태 in-progress)
  - 완성 기준 PASS 16/17, Reviewer 3종 PASS 3/3 (REPORT.md). 기능 pass 4/5.
  - F02(좁은 화면, 키보드, 확대, 접근성)만 not_verified. E-3, E-5, E-6은 PASS.
  - 막힌 지점: E-4. 195x600에서 입력창과 "보내기" 버튼이 스크롤 전에는 footer에 가려지고 main을 스크롤해야 닿는다. 위쪽 고정 영역은 171px(28.5%)이고 가로 스크롤은 없다. 기준은 "화면에 보이거나 스크롤 없이 닿을 수 있다"이고 한계 수치는 사용자 판단 대상(열린 질문 5)이라 verifier가 PASS로 단정하지 않았다.
  - 루프 상한(D-44) 3회에 도달해 중단했다. 중단 사유는 REPORT.md 345행 이하에 있다.

## 알려진 이슈
- [사용자 결정 필요] E-4 / 열린 질문 5: 195px(200% 확대)에서 스크롤 전 입력창 가림을 허용할지, 레이아웃을 바꿀지(`app/chat/ChatScreen.tsx`, `app/globals.css`). 높이 상한(390/360px 25%, 195px 50%)은 Planner의 임시 기준이다. 낮은 화면(max-height 520px 이하)에서는 footer를 고정하지 않으므로 D-67 "위아래 고정"과 맞는지도 이 결정에 포함된다(COMPOUND.md "T-16 · 낮은 뷰포트...").
- [사용자 확인 대기] 열린 질문 1(위쪽 문구를 아래쪽과 같은 문장으로 해석), 2(스크린리더 중복 낭독은 숨기지 않고 역할 구분), 3(평가 질문 Q05·Q09의 되풀이 금지 기대 행동·자동 검사 추가 여부, 지금은 미포함), 4(SPEC 7.3과 8장에 위아래 고정 한 줄 반영 제안). 완료 조건은 열린 질문이 없는 것이다.
- [사용자 결정 필요, 비용] 평가 세트 25개 전체 실행은 실제 Claude 호출(입력 약 17.6만 토큰)이다. 사용자가 허용할 때만 한다. 이번 요청 "실행해줘, 실제 호출 허용"의 적용 범위는 호출자 전달이며, 이 세션에서 전체 25개 실행 여부는 확인하지 못했다. U-4, E-8은 1회 표본이라 `--repeat`로 반복 확인하지 않았다(COMPOUND.md).
- minor 미해결: `scripts/ai-experiment.ts:189`에 옛 프롬프트 4번 문장이 남음. 범위 밖이라 미수정, 동작 영향 없음(COMPOUND.md).
- minor 미해결: 미추적 `COMPOUND.md.append-skip`, `COMPOUND.md.tmp-noop`, `experiments/ai-eval/RESULT.md`와 `tests/review/t16-prompt.review.test.ts`(`fs.mkdtemp` 임시 디렉터리 정리 누락, 최종 산출물 포함 여부 미정)는 메인 세션 결정 대기. `RESULT.partial.md`는 실행자마다 덮어써진다.
- minor 미해결: 이전 task 주석의 턴 상한 단위(질문 수 대 질문·답변 쌍) 불일치(COMPOUND.md 628행 부근). 동작 영향 없음.
- 해결된 것(참고): `.chat`에 `min-height: 0` 추가로 대화 영역 내부 스크롤 복구(E-1, E-2), 낮은 화면 `.chat-log` max-height를 24dvh로 줄여 390x420 입력창 노출(E-5), 프롬프트 4번에 비해당 질문 되풀이 금지 문구 추가(E-8).
- D-67 기록은 task 문서상 메인 세션 몫이다. 현재 git log의 마지막 커밋 메시지에 D-67이 언급되어 있다.

## 다음 step
1. 사용자에게 E-4 판단을 먼저 받는다. 선택지: (a) 195px 스크롤 전 가림을 허용하고 열린 질문 5 해소, (b) `app/chat/ChatScreen.tsx`, `app/globals.css`를 바꿔 195px에서 스크롤 없이 입력창이 닿게 함(작은 글자 불가, 접기·스크롤 영역 안으로 이동 등).
2. 열린 질문 1~4의 답을 받는다(특히 3: 평가 기대 행동 추가 여부, 4: SPEC 7.3·8장 반영). 사용자가 시키기 전에는 SPEC, PRD를 고치지 않는다.
3. 사용자 결정이 나오면 `tasks/T-16-chat-fixed-notice.md`의 열린 질문을 정리한 뒤, 레이아웃을 바꿀 때만 generator, Reviewer 3종, verifier를 다시 돌린다. Loop 상한 3회는 소진됐으므로 재개 방식(새 루프 허용 여부)도 사용자가 정한다(D-44). F02만 재검증하면 된다. `in-progress` 설정은 메인 세션이 한다.
4. 사용자가 허용하면 `node --env-file=.env.local scripts/ai-eval.ts` 전체 25개 또는 `--only Q05,Q06,Q09,Q20 --repeat 3`로 반복 확인한다. 키 값은 기록하지 않는다.
5. cleaner에서 미추적 파일 4개와 `scripts/ai-experiment.ts` 옛 문장 처리를 사용자와 정한다(삭제는 임의로 하지 않는다).
6. T-16이 done이 되기 전에는 다음 task를 시작하지 않는다(WIP = 1, D-43).
