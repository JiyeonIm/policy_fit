# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-15 AI 상담을 T-15a~h로 세분화, D-60, T-15a in-progress 설정)
- Branch: main (커밋되지 않은 변경: 7개 파일. 수정 4개 REPORT.md, lib/benefits/index.ts, tasks/README.md, tasks/T-15a-keyword-search.md / 신규 3개 lib/benefits/keyword-search.ts, tests/benefits/keyword-search.test.ts, tests/review/t15a-keyword-search.review.test.ts)
- Test status: 498/498 passing (33 files). `npm test` 직접 실행
- Lint: passing (`npm run lint` 출력 오류 없음). `npm run build`는 직접 실행하지 않아 미확인(REPORT.md상 syntax-reviewer가 통과 확인)
- Workflow: T-15a done (Loop 1/3, verifier 판정 done, 호출자 전달 및 REPORT.md). in-progress task 없음
## 완성
- [x] T-01 ~ T-14 (tasks/README.md 상태 done)
- [x] T-15a 키워드 검색 함수 (tasks/README.md와 task 파일 done, 기능 F01~F05 pass, 완성 기준 10/10, Reviewer 3종 PASS, REPORT.md). 산출물: lib/benefits/keyword-search.ts, tests/benefits/keyword-search.test.ts
## 진행중
- 없음. T-15a가 끝났고 다음 task(T-15b)는 아직 todo이며 in-progress 설정은 메인 세션이 한다.
- T-15a 변경은 아직 커밋되지 않았다.
## 알려진 이슈
- T-15a minor (REPORT.md, COMPOUND.md에는 미기록): (1) lib/benefits/index.ts:31만 `.ts` 확장자 export로 같은 파일의 기존 export와 스타일이 섞임. (2) 같은 키워드를 중복 입력하면 점수가 중복 합산됨(실험 구현과 동일, T-15b에서 결정).
- T-15a 열린 질문 1, 2(확인 요청, 비차단, 사용자 확인 계속 필요): 검색 결과를 판정 상태로 거르지 않음. 점수 가중치와 상한 8건은 실험 구현값.
- T-15a e2e: UI 없는 함수라 vitest로 대체. 화면, 네트워크, 콘솔 시나리오는 T-15b 이후 확인.
- T-14 minor 미해결(기록만, 사용자 결정 2026-12-12): 목록 상태 복원이 라우트 3개까지만 보존됨. 문제가 되면 sessionStorage 방식으로 변경.
- T-12 minor: 목록 링크 프리페치 404는 T-13 이후 재확인이 필요하다고 기록됨(상세 화면은 T-13에서 구현됨, 재확인 여부는 미확인).
- 사용자 결정 대기: T-15e(동의 화면 문구와 라벨, 철회 버튼 문구, 상담 URL), T-15f(상담 화면 문구, 429 안내, 마크다운 범위, 하단 고정 문구), T-15g(진입 버튼 문구와 위치), T-15h(평가 질문 세트 구성). 이 task들은 blocked.
- 비차단 확인 요청: T-15b(프롬프트 항목 수 제한, 도구 5회에 판정 포함), T-15c(1턴 정의, max_tokens, 타임아웃).
## 다음 step
1. 사용자 확인: T-15a 변경 7개 파일 커밋 여부(사용자가 요청할 때만 커밋). 
2. 메인 세션이 tasks/T-15b-ai-tools-prompt.md를 `in-progress`로 설정(tasks/README.md와 task 파일)한 뒤 task-loop로 시작. 착수 전 task 파일의 열린 질문과 위 T-15a minor(중복 키워드 처리)를 읽는다. 사용자 결정 불필요(README 기준).
3. T-15b 이후는 순서대로 T-15c. T-15d(D-60으로 결정됨)는 todo, T-15e 이후는 사용자 결정을 받아야 todo로 바뀐다.
