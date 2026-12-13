# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-15g in-progress 설정, 상담 진입 버튼 문구와 위치 확정 D-65)
- Branch: main (커밋되지 않은 변경: 15개 파일. T-15g 구현·테스트·문서, 아직 커밋 전)
- Test status: 712/712 passing (52개 파일, `npm test` 직접 실행)
- Lint: passing (`npm run lint` 오류 출력 없음). `npm run build`는 시간 관계로 미확인(REPORT.md상 S-1 PASS)
- Workflow: T-15g 완료(done), Loop 2/3, 마지막 Verifier 판정 done (호출자 전달, tasks/README.md와 T-15g 파일 상태 done으로 확인). 현재 in-progress task 없음

## 완성
- [x] T-01~T-14 (tasks/README.md done)
- [x] T-15a~T-15f (tasks/README.md done)
- [x] T-15g 진입 버튼(상세, 메인)과 AI 상담 통합 점검 (done, 기능 pass 7/7, 완성 기준 14/14, Reviewer 3종 PASS, REPORT.md). Loop 1 blocker(/api/chat 400)와 major(대화 섞임)는 Loop 2에서 해결

## 진행중
- 없음. T-15g는 done이지만 변경이 커밋되지 않았다(미커밋 15개 파일).

## 알려진 이슈
- 사용자 결정 대기: 메인 "AI 상담"이 `<Link>`(링크 모양)이고 D-65는 "버튼"이라 썼다. 버튼 형태로 바꿀지, D-65를 "링크"로 정정할지 결정 필요 (COMPOUND.md "메인 AI 상담이 D-65의 버튼이 아니라 링크 모양").
- 사용자 결정 대기: T-15f 답변 속 맨 URL(공식·bokjiro 주소) 링크화 여부 (D-63 범위는 마크다운 링크만 변환). 195px에서 입력란 58px 문제는 원인 미확인.
- 사용자 결정 대기: T-15h는 blocked. 평가 질문 세트 최종 구성(21개 유지 여부, 추가 질문, 반복 횟수) 필요 (tasks/README.md).
- minor(차단 아님): `lib/chat/entry.ts:3`가 공백만 있는 serviceId를 인코딩, `BenefitDetail.tsx`가 경로 id가 아니라 `data.id` 사용, `components/messages.ts:62` 주석 표현.
- minor: `/chat`에서 목록으로 돌아오면 숨은 상담 DOM이 남는다(시각 영향 없음).
- minor: 프로필 저장 직후 `/profile`의 "메인으로"가 첫 클릭에 이동하지 않음(기존 동작으로 추정, 원인 미확인).
- 범위 확대 메모: `app/chat/ChatGate.tsx`(T-15e 산출물)에 `key={serviceId ?? ""}` 추가, `app/api/chat/route.ts`(T-15d)의 profile 스키마를 `z.preprocess`로 수정.
- 다음 task 전 비차단 확인 요청: T-15a~T-15c 항목(tasks/README.md 하단).

## 다음 step
1. 사용자에게 T-15g 변경(15개 파일)의 커밋 여부를 확인한다(사용자가 시키기 전에는 커밋하지 않는다).
2. 사용자에게 위 결정 대기 항목(메인 AI 상담 버튼 형태, 맨 URL 링크화)을 묻는다.
3. T-15h는 blocked다. 사용자가 `tasks/T-15h-ai-eval.md`의 열린 질문에 답하면 상태를 `todo`로 바꾸고 `in-progress`로 설정한 뒤 planner부터 task-loop로 진행한다(WIP=1, 루프 최대 3회).
4. 세션 종료 시 `bash init.sh clock-out` 후 cleaner로 Session Exit Checklist를 확인한다.
