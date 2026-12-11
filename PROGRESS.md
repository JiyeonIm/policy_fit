# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-03 결과 기록(REPORT, QUALITY, PROGRESS)과 D-46 추가)
- Branch: main (커밋되지 않은 변경: 6개 경로. 수정 3개 REPORT.md, tasks/README.md, tasks/T-04-eligibility.md. 신규 3개 lib/eligibility/, tests/eligibility/, tests/review/eligibility.review.test.ts)
- Test status: 177/177 passing (Test Files 11/11)
- Lint: passing (`npm run lint` 오류·경고 출력 없음)
- Build: 미확인 (이번 조사에서 실행하지 않음)
- Workflow: 진행 중인 task 없음. T-04는 Loop 1/3에서 verifier가 done 선언(Reviewer 3종 PASS 3/3). 재작업·compound 호출 없음.

## 완성
- [x] T-01 수집 스크립트 (Loop 1, 기능 6/6, 기준 17/17)
- [x] T-02 데이터 접근 모듈 lib/benefits (Loop 3, 기능 4/4, 기준 8/8)
- [x] T-03 프로필 스키마와 코드 상수 (Loop 1, 기능 4/4, 기준 9/9)
- [x] T-04 판정 로직 lib/eligibility (Loop 1, 기능 5/5, 기준 15/15. 근거: REPORT.md, tasks/README.md 상태 done)

## 진행중
- [ ] 없음 (WIP = 0). 다음 task T-05는 todo.
- T-04 산출물(lib/eligibility/, tests/eligibility/, tests/review/eligibility.review.test.ts, 문서 3개 수정)은 아직 커밋되지 않았다.

## 알려진 이슈
- T-04 minor (REPORT.md): (1) lib/eligibility/evaluate.ts:57 주석이 없는 noneCode 인자를 설명함(stale comment). (2) evaluate.ts:85 연령 시작·종료 중 한쪽만 null이면 추가 확인 필요로 처리. SPEC에 없는 Generator의 가정이라 규칙 확정은 사용자나 Planner 판단 필요. (3) 실제 data/benefits.json 일괄 판정은 실행하지 않음.
- T-04 e2e 시나리오는 NOT_VERIFIED이나 task에 [E-*] 기준이 없고 UI 없음이라 판정 대상 아님. T-04 "열린 질문"은 성별 입력 범위를 정한 결정 문구이며 미해결 아님.
- T-03 minor (REPORT.md): 중복 코드를 검증 실패로 처리하는 규칙이 DECISION.md에 기록되지 않음(기록 권장). JA0322, JA0410 라벨이 GOV24_CODES.md와 다름(SPEC 용어를 따름).
- T-02 미해결 (COMPOUND.md): task 파일 state 표를 누가 선기록했는지 미확인. 캐시 키의 ino/ctime 가정은 NTFS에서만 확인. real-data.test.ts는 실제 data/를 읽음(없으면 skipIf).
- 사용자 결정 대기: (a) 한쪽만 null인 연령 범위 처리 규칙을 DECISION에 확정할지, (b) T-03의 중복 코드 거부 규칙을 DECISION에 기록할지. 둘 다 호출자 전달 없이 파일에서 확인된 항목이며 승인 필요 여부는 사용자 판단.
- T-06은 공식 기준 중위소득 확인이 필요(확인 불가 시 blocked). T-15는 D-32 실험 전까지 blocked.

## 다음 step
1. T-04 산출물과 문서 변경을 커밋할지 사용자에게 확인한다 (사용자가 요청할 때만 커밋).
2. 위 사용자 결정 대기 항목(연령 범위 규칙, 중복 코드 규칙)을 사용자에게 묻는다.
3. 사용자가 진행을 지시하면 메인 세션이 tasks/T-05-region-sort-search.md를 in-progress로 설정하고(tasks/README.md), generator를 task 파일 경로와 함께 호출한다. WIP = 1, 루프 최대 3회(D-44).
