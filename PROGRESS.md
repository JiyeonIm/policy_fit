# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-02 결과 기록(COMPOUND, REPORT, QUALITY, PROGRESS)과 task-loop 재개 인자 추가)
- Branch: main (커밋되지 않은 변경: 7개 경로. 수정 4개 DECISION.md, REPORT.md, tasks/README.md, tasks/T-03-profile-schema.md. 신규 3개 lib/profile/, tests/profile/, tests/review/profile-schema.review.test.ts)
- Test status: 120/120 passing (Test Files 9/9)
- Lint: passing (eslint 출력 없음). `npm run build`는 실행하지 않아 미확인
- Workflow: T-03 완료(done), Loop 1/3, Verifier 판정 done (REPORT.md). 현재 in-progress task 없음

## 완성
- [x] T-01 수집 스크립트 (Loop 1, REPORT.md, tasks/README.md done)
- [x] T-02 데이터 접근 모듈 lib/benefits (Loop 3, REPORT.md done)
- [x] T-03 프로필 스키마와 코드 상수 (Loop 1, 기능 4/4 pass, 완성 기준 9/9, Reviewer 3종 PASS, REPORT.md done). 산출물은 lib/profile/, tests/profile/. 열린 질문은 DECISION D-46으로 해소(모르겠음과 미입력 모두 null)

## 진행중
- 없음. T-04 이후 모두 todo, T-15는 blocked (tasks/README.md)

## 알려진 이슈
- T-03 minor 1: JA0322, JA0410 라벨이 "해당없음"이라 GOV24_CODES.md의 "해당사항없음"과 다르다 (SPEC 용어를 따름, REPORT.md)
- T-03 minor 2: 중복 코드를 검증 실패로 처리하는 규칙은 task, SPEC에 없는 Generator의 추가 가정이며 DECISION.md에 기록이 없다. 후속에서 DECISION 기록 권장 (사용자 결정 필요)
- T-03 e2e의 PRD 5장 시나리오는 NOT_VERIFIED. UI가 없어 판정 대상이 아니며 T-10, T-11 이후 확인
- T-02 minor: tests/benefits/real-data.test.ts가 실제 data/를 읽음 (없으면 skipIf). COMPOUND.md에 T-02 항목 3건 있고 T-03 항목은 없음(재작업 없음)
- 열린 질문: T-06 2027년 기준 중위소득 공식 값 확인 가능 여부(불가 시 blocked, 사용자에게 값 요청), T-12 AI 상담 진입 버튼은 T-15로 미룸, T-15는 D-32 실험과 SPEC 5장 개정 필요
- T-03 변경분이 아직 커밋되지 않았다. 호출자 전달 요청 "시작하고 푸시해"의 범위(커밋과 push, T-04 시작 여부)는 파일로 확인되지 않았고 push는 실행하지 않았다

## 다음 step
1. 사용자 확인: T-03 변경분 커밋과 push 여부, D-46 외에 중복 코드 거부 규칙을 DECISION.md에 기록할지 결정 (호출자 전달 요청을 바탕으로 사용자가 지시한 범위만 수행)
2. 메인 세션이 tasks/README.md와 tasks/T-04-eligibility.md를 in-progress로 바꾼 뒤 generator를 T-04 파일 경로와 함께 호출 (WIP = 1, 루프 최대 3회, D-44). T-04는 T-03의 lib/profile/ 스키마와 상수를 사용
3. T-06 착수 전 2027년 기준 중위소득 공식 값을 확인하고, 불가하면 사용자에게 값을 요청
