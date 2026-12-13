# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-15c in-progress 설정)
- Branch: main (커밋되지 않은 변경: 12개 파일. 수정 6개 COMPOUND.md, REPORT.md, lib/ai/config.ts, lib/ai/index.ts, tasks/README.md, tasks/T-15c-ai-chat-loop.md / 새 파일 6개 lib/ai/chat.ts, client.ts, errors.ts, model-types.ts, tests/ai/chat-loop.test.ts, tests/review/t15c-chat-review.test.ts)
- Test status: 583/583 passing (38 파일, `npm test` 직접 실행)
- Lint: passing (`npm run lint` 출력 오류 없음). `npm run build`, `npx tsc --noEmit`은 이번에 실행하지 않아 미확인(REPORT.md에는 Loop 2에서 통과로 기록됨)
- Workflow: T-15c done(verifier가 Loop 2/3에서 선언, REPORT.md와 tasks/README.md 기록 확인). 진행 중 task 없음(in-progress 0건). 마지막 Verifier 판정: T-15c 완료, 기능 6/6 pass, 완성 기준 12/12 PASS, Reviewer 3종 PASS

## 완성
- [x] T-01~T-14 (tasks/README.md done, REPORT.md 판정 완료)
- [x] T-15a 키워드 검색 함수 (Loop 1, REPORT.md)
- [x] T-15b AI 도구 3개와 시스템 프롬프트 (Loop 2, REPORT.md)
- [x] T-15c 대화 루프와 Claude 연동 (Loop 2, 기능 F01~F06 pass, npm test 583건, 근거 REPORT.md). 산출물은 아직 커밋되지 않았다
- T-15는 T-15a~h로 세분화되어 직접 진행하지 않는다(tasks/README.md "세분화 완료")

## 진행중
- 없음. in-progress task 없음(WIP = 1). T-15d는 `todo` 상태이며 아직 시작하지 않았다(in-progress 설정은 메인 세션이 한다)

## 알려진 이슈
- T-15c 선택 확인(라이브 Claude 호출)은 Loop 2에서 실행하지 않았다. Loop 1 generator가 serviceId `161300000099`로 1회 호출했고 조각 1개, 약 5.8초였다(COMPOUND.md). 자동 통과 조건은 아니다.
- T-15c minor 미해결(COMPOUND.md "T-15c · ..."):
  - streamChat의 `getBenefitById`/`buildSystemPrompt` 예외가 ChatError로 변환되지 않음(lib/ai/chat.ts:149, 153). T-15d에서 정함
  - `toChatError`가 모든 TypeError를 network로 분류함(lib/ai/errors.ts:52). 분류 기준은 호출자 결정
  - 빈 messages 미검증(chat.ts:154). T-15d zod에서 막을 예정
  - 도구가 열린 요청의 텍스트를 한 번에 내보내 첫 글자 지연이 큼(chat.ts:81-90). 사용자 결정 대기
  - `CHAT_MAX_RETRIES=1`과 도구 실행 예외를 오류 결과로 돌려주는 처리는 SPEC에 없는 generator 결정. 사용자 승인 필요
  - U-4 모델 ID 정확 일치가 정규식 검사로 약화됨(T-15b에서 이월). 고정하려면 task에 tests 예외 명시가 필요(사용자 결정)
  - tests/review/t15c-chat-review.test.ts:104의 가짜 키가 `sk-ant-` 접두사를 가짐(시크릿 스캐너에 걸릴 수 있음). 접두사 없는 값으로 바꾸는 것이 기대 상태
- T-15 계열 열린 질문(확인 요청, 비차단, 사용자 확인 계속 필요): T-15a(판정으로 거르지 않음, 점수 가중치), T-15b(프롬프트 항목 수 제한, 도구 5회에 판정 포함), T-15c(1턴 = 사용자·어시스턴트 쌍, 존재하지 않는 serviceId는 오류, max_tokens 2000과 타임아웃 180초)
- T-15b 이월 minor: 도구 오류 문구 문체 혼용, tests/review/t15b-ai.review.test.ts:87 한 줄 다중 expect, 프롬프트 가드레일 10개 vs SPEC 5.2의 6개(COMPOUND.md)
- T-15e~h는 `blocked`. 사용자 결정 필요 항목: T-15e(동의 화면 문구, 버튼 라벨, 철회 문구, 상담 URL), T-15f(상담 화면 고정 문구, 429 안내, 마크다운 처리 범위, 하단 문구), T-15g(진입 버튼 문구와 위치), T-15h(평가 질문 세트, 반복 횟수). 상세는 tasks/README.md
- 이전 task의 미해결 minor는 COMPOUND.md와 REPORT.md에 남아 있다(T-06, T-10, T-11, T-12, T-13, T-14: 사용자 결정 대기 포함). T-11 toggle.ts 이중 캐스트는 "T-12 이후 정리"로 보류(D-54)
- 확인하지 못한 것: DECISION.md는 이번에 읽지 않았다(D-59, D-60은 tasks/README.md와 task 파일에서 인용됨). `npm run build`, `npx tsc --noEmit` 미실행

## 다음 step
1. 사용자 확인: 위 T-15c 산출물(12개 파일)이 커밋되지 않은 상태다. 커밋 여부는 사용자가 시킬 때만 진행한다. 아울러 COMPOUND.md의 "사용자 결정 대기" 항목(CHAT_MAX_RETRIES, 정규식 약화, 첫 글자 지연)에 대한 결정을 받는다
2. T-15d 시작 전: 메인 세션이 `tasks/T-15d-api-chat.md`를 `in-progress`로 설정한다(tasks/README.md 상태 `todo`, 의존 T-15c 충족, D-60으로 레이트 리밋 값 결정됨). 이후 `.claude/workflows/task-loop.js`로 planner → generator를 실행한다(WIP = 1, 루프 최대 3회 D-44)
3. T-15d generator는 시작 전에 COMPOUND.md의 "T-15c · ..." 항목, 특히 예외 변환(streamChat 데이터 조회), 빈 messages zod 검증, TypeError 분류를 반영한다
4. T-15e 이후는 blocked이므로 사용자 결정(tasks/README.md "착수 전 확인이 필요한 열린 질문 요약")을 받은 뒤에만 `todo`로 바꾼다
