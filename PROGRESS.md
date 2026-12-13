# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-15d in-progress 설정)
- Branch: main (커밋되지 않은 변경: 17개 파일. 수정 11개와 미추적 6개 경로: app/api/chat/, lib/ai/rate-limit.ts, tests/api/chat.test.ts, tests/review/t15d-*.test.ts 3개)
- Test status: 612/612 passing (42 files, 직접 실행)
- Lint: passing (`npm run lint` 출력 오류 없음)
- Build: 미확인 (이번 세션에서 실행하지 않음. REPORT.md상 Loop 4에서 통과)
- Workflow: T-15d in-progress, 워크플로 상한(6회) 도달로 중단. Loop 5는 generator가 구현 없이 질문만 반환(코드 변경 없음). 마지막 Verifier 판정(Loop 4): 코드·테스트 기준 충족, done 보류. 출처: REPORT.md, 호출자 전달

## 완성
- [x] T-01 ~ T-14 (tasks/README.md 상태 done)
- [x] T-15a 키워드 검색 함수 (done)
- [x] T-15b AI 도구 3개와 시스템 프롬프트 (done, Loop 2)
- [x] T-15c 대화 루프와 Claude 연동 (done, Loop 2)

## 진행중
- [ ] T-15d API: POST /api/chat (tasks/T-15d-api-chat.md, in-progress)
  - REPORT.md 기준: 기능 F01~F05 pass(Loop 4), 완성 기준 S-1~3, U-1~9 PASS, E-1 해당 없음, Reviewer 3종 PASS, blocker·major 없음. 코드 기준은 모두 충족.
  - 막힌 지점: 사용자 확인 두 가지(아래)가 없어 verifier가 done을 선언하지 못함. 코드·테스트·변경분은 아직 커밋되지 않음.
- T-15e ~ T-15h는 blocked (T-15d가 done이 되기 전에는 시작하지 않음, WIP = 1)

## 알려진 이슈
- 사용자 결정 대기 1: tasks/T-15d-api-chat.md:58 열린 질문 5의 라벨 "(결정됨, D-61)"과 본문 "(사용자 확인 대기)"가 모순된다. 질문은 "메시지 본문도 서버 로그와 오류 본문에 남기지 않는다"이며 DECISION.md D-61 (3)도 "사용자 확인 대기"다. 사용자 확인 뒤 planner가 라벨을 정리해야 한다. (COMPOUND.md "T-15d · task 파일의 열린 질문 5 라벨과 본문 모순")
- 사용자 결정 대기 2 (minor): 환경변수 `TRUST_PROXY_HEADERS`(app/api/chat/route.ts:48, D-61 (1))를 CLAUDE.md 환경변수 목록에 추가할지. 승인 전에는 CLAUDE.md를 수정하지 않는다. (COMPOUND.md "T-15d · TRUST_PROXY_HEADERS가 CLAUDE.md 환경변수 목록에 없음")
- 열린 질문 4(서버 메모리 레이트 리밋 한계)는 task에 "확인됨, D-60"으로 기록됨.
- 루프 상한: 이번 워크플로는 6회이며 모두 소진됨. D-44 기본 한도(3회)는 사용자가 이미 넘겨 허용한 상태. 추가 Loop가 필요하면 사용자 허용이 필요하다.
- COMPOUND.md의 T-15d 항목: reset() 미사용 메서드, errors.ts 문구와 라우트 응답 문구 불일치, 코드 주석 낡은 참조 등 minor. 해결 여부는 항목별로 미확인. T-15c 이월 minor(데이터 조회 예외 미변환, toChatError의 TypeError 오분류, 첫 글자 지연, CHAT_MAX_RETRIES=1 승인 등)도 미해결.
- COMPOUND.md가 작업 중 0줄로 비워진 사고가 있었다(COMPOUND.md "T-15d · 작업 중 COMPOUND.md가 0줄로 비워짐"). 커밋 전에 이전 항목이 보존됐는지 `git diff COMPOUND.md`로 확인해야 한다.
- 라이브 Claude 호출(선택 확인)은 미확인이거나 부분 수행. COMPOUND.md "한글 curl 본문이 깨짐" 항목은 서버 문제 아님으로 기록됨.

## 다음 step
1. 사용자에게 두 가지를 확인받는다: (a) 열린 질문 5(메시지 본문 로그·오류 본문 금지)를 확정할지, (b) `TRUST_PROXY_HEADERS`를 CLAUDE.md 환경변수 목록에 추가할지.
2. 확인되면 planner로 tasks/T-15d-api-chat.md:58의 라벨을 정리하고 DECISION.md D-61 (3) 상태를 사용자 지시대로 반영한다. (b)를 승인하면 CLAUDE.md에 추가한다. 승인된 범위 밖은 건드리지 않는다.
3. 코드 변경 없이 verifier를 T-15d 인자로 다시 호출해 done을 판정받는다. 루프 상한 소진 상태이므로 재호출 허용 여부도 사용자에게 확인한다.
4. done 후 메인 세션이 변경분을 커밋하고(COMPOUND.md 보존 확인), tasks/README.md 상태를 갱신한다. T-15e는 README상 사용자 결정(동의 화면 문구 등)을 받아야 todo가 될 수 있다.
