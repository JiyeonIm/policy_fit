# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-15f in-progress 설정, 상담 화면 문구와 마크다운 범위 확정 D-63)
- Branch: main (커밋되지 않은 변경: 13개 파일. T-15f 구현물 app/chat/*, lib/chat/, tests/chat/, tests/review/t15f-chat-screen.review.test.ts, components/messages.ts, app/globals.css, COMPOUND.md, REPORT.md, tasks/T-15f-chat-screen.md. 모두 미커밋)
- Test status: 699/699 passing (49개 파일 통과, 실패 없음)
- Lint: passing (오류 0, 경고 1: tests/review/t15f-chat-screen.review.test.ts:52 no-unused-expressions). `npm run build`는 이번에 실행하지 않음(미확인, Loop 1 syntax-reviewer는 통과로 보고)
- Workflow: T-15f in-progress, Loop 2/3에서 중단(generator가 구현 없이 질문 반환). 마지막 Verifier 판정: 미완료(완성 기준 16/17 PASS, E-8 FAIL, F03 fail)

## 완성
- [x] T-01 ~ T-14 (tasks/README.md 상태 done)
- [x] T-15a, T-15b, T-15c, T-15d, T-15e (tasks/README.md 상태 done, T-15e 커밋 319e67f)
- T-15f의 기능 F01, F02, F04, F05, F06은 pass이나 task 전체는 done 아님

## 진행중
- [ ] T-15f 상담 화면: 구현 완료, 기준 17개 중 16개 PASS. 미충족은 E-8(실제 AI 답변의 단계적 표시) 하나. 실제 답변이 약 6.8초간 "불러오는 중…"만 보이다가 634자가 한 번에 나타남(MutationObserver [[114,26],[6806,634]])
  - 막힌 지점: 원인이 `lib/ai/chat.ts` runLoop의 buffered 처리(도구 사용 턴의 텍스트를 모았다가 루프 종료 후 한 번에 emit)다. T-15c/d 범위이고 D-59(3)에서 정한 사항이라 T-15f 산출물(app/chat/, lib/chat/)만으로는 해결 불가. 클라이언트 lib/chat/stream.ts는 가짜 스트림에서 조각별로 정상 갱신됨
  - Loop 2에서 generator가 코드 변경 없이 질문으로 반환했고 실제 Claude 호출은 0회. 사용자 결정 전에는 Loop를 더 소모하지 않는다
- T-15g, T-15h는 blocked(T-15f 선행, WIP = 1)

## 알려진 이슈
- [사용자 결정 필요] E-8 서버 버퍼링: (1) `lib/ai/chat.ts` 버퍼링을 바꿔 도구 턴 텍스트를 바로 흘려보냄. 도구 호출 전 중간 문장(예: "조회해 볼게요") 노출 위험, T-15c/d 테스트와 D-59 갱신 필요, chat.ts 변경을 T-15f 범위로 허용한다는 명시 또는 별도 task/DECISION 필요. (2) 서버 설계 유지하고 E-8 기준 조정(예: 도구 없는 답이나 마지막 턴만 단계적 표시). 완성 기준은 agent가 고칠 수 없음. 근거: REPORT.md T-15f, COMPOUND.md 526~531행
- [사용자 결정 대기] 실패한 질문 뒤 새 질문 전송 시 user 메시지가 연속 전송됨(ChatScreen.tsx:112, 118-119, minor, COMPOUND.md 540행)
- [사용자 결정 대기] 답변 속 맨 URL(공식 URL, bokjiro 주소)을 링크화할지. 현재는 D-63 범위 해석에 따라 마크다운 링크만 변환(minor, COMPOUND.md 554행)
- minor 미해결: 전송 버튼이 disabled가 아닌 aria-disabled만 사용(ChatScreen.tsx:178, 중복 전송은 busy 가드로 막힘), 195px에서 입력란 58px(원인 미확인), parseAnswer가 악의적 긴 입력(약 80KB)에서 3.6초(lib/chat/render.ts:31), lint 경고 1건(tests/review/t15f-chat-screen.review.test.ts:52)
- T-15e minor 미해결(REPORT.md 287행): lib/consent/storage.ts setItem/removeItem 실패 처리, app/globals.css:448-452 중복 규칙. toChatProfile(undefined)은 TypeError이므로 null만 넘겨야 함
- 열린 질문 4(대화 이력은 메모리에만), 6(존재하지 않는 서비스ID 링크는 상세 404로 연결)은 확인 요청 상태이며 진행 가능
- 미확인: localStorage 불가 브라우저 E2E, 195px 시각 확인(수치만), 이번 세션의 `npm run build`

## 다음 step
1. 사용자에게 E-8 결정을 받는다: (1) chat.ts 버퍼링 변경을 허용(T-15f 범위 포함 또는 별도 task/DECISION 신설) 또는 (2) 서버 유지 + E-8 기준 조정. 기준 수정은 사용자가 직접 하거나 명시적으로 지시해야 한다
2. 결정 후 `tasks/T-15f-chat-screen.md`와 COMPOUND.md 526~531행을 읽고 Loop 3(마지막)으로 generator를 호출한다. (1)이면 chat.ts 변경, T-15c/d 테스트와 D-59 갱신을 포함하고 E-8 실제 호출은 최대 2회. 3회째에도 PASS가 아니면 중단하고 REPORT.md에 사유를 쓴다(D-44)
3. 같은 결정 때 위 minor 두 건(연속 user 메시지, 맨 URL 링크화)의 처리 여부도 함께 정한다
4. T-15f가 verifier에 의해 done이 된 뒤에만 T-15g로 넘어간다(T-15g는 메인 상담 진입 버튼 문구와 위치가 사용자 결정 대기)
