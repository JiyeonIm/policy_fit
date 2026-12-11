# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-09 in-progress 설정) eda49a7. 이 세션의 마지막 push는 802f86b까지이며, ecef664(T-07 503 메시지 마침표)와 eda49a7은 push 전이다(호출자 전달, 메인 세션이 이 문서 갱신 후 커밋과 push 예정).
- Branch: main (이 PROGRESS.md와 QUALITY.md 갱신분을 커밋하면 변경 없음. 커밋 ecef664, eda49a7과 함께 push)
- Test status: 355/355 passing (20 파일, 직접 실행). tsc --noEmit 오류 없음(호출자 전달).
- Lint: passing (직접 실행, eslint 출력 없음)
- Build: passing (`npm run build`, cleaner가 세션 종료 시 직접 실행, 라우트 /, /api/benefits/[id], /api/benefits/search, /api/health)
- Workflow: in-progress는 T-09(앱 셸). 상태만 in-progress로 설정했고 task-loop는 아직 실행하지 않음(Loop 0/3, Verifier 판정 없음). 마지막 완료 task는 T-08(Loop 1/3, done).
## 완성
- [x] T-01 ~ T-08 (tasks/README.md done, REPORT.md 기록). T-07 커밋 0a4a15d, 8aae59d, T-08 커밋 802f86b. T-07, T-08 minor는 모두 처리됨(lint 오류, 503 마침표 포함).
## 진행중
- [ ] T-09 앱 셸(tasks/T-09-app-shell.md): 상태만 in-progress, 구현 시작 전. 사용자가 task-loop 실행을 요청해야 한다.
## 알려진 이슈
- T-09는 첫 UI 단계라 E2E가 실제로 동작한다. 완성 기준 E-4가 data/benefits.json을 임시로 옮겼다가 원위치한다(호출자 전달). 렌더 테스트 환경 도입에 라이브러리 추가가 필요하면 사용자 확인 대상이다.
- 미확인: 실데이터에 유효한 프로필을 넣은 T-08 서버 직접 호출, 데이터 파일 없음(503) 서버 직접 호출. (`npm run dev` 기동과 T-07 검색 API 응답은 세션 종료 시 확인함)
- COMPOUND.md 미해결 minor: formatWonAsManwon 비정상 입력("약 NaN만 원"), bands 마지막 percent 중복, 2027 noticeTitle 표기, 빌드 전 tsc LayoutProps 보고.
- 해결됨: 소득표 빈 경우와 9인 이상 입력은 D-51로 코드 변경 없음, SPEC.md:61을 D-49에 맞게 수정, tasks/README.md 정리(호출자 전달). T-05 SPEC 4.4 교육청 문구 불일치도 SPEC.md:61 수정으로 정리된 것으로 보이나 재확인 안 함.
- T-04 minor: 한쪽만 null인 연령 범위는 추가 확인 필요로 처리(SPEC에 없는 가정). T-03 minor: 중복 코드 거부 규칙 DECISION 미기록.
- DECISION.md 3장 "프로젝트 초기 세팅 중 Claude가 고른 옵션"은 사용자 확인 대기 항목으로 남아 있다(내용 미검토).
- T-15는 D-32 실험과 SPEC 5장 개정 전까지 blocked.
## 다음 step
1. `bash init.sh clock-in`으로 시작하고 PROGRESS.md, DECISION.md를 읽는다.
2. 사용자에게 T-09 task-loop 실행 여부를 확인한다. 실행하면 args { taskPath: "tasks/T-09-app-shell.md" }로 호출한다(사용자가 시키지 않으면 진행하지 않음).
3. T-09가 done이 되면 다음은 T-10(tasks/T-10-profile-form-basic.md).
4. 세션 종료 시 clock-out, cleaner 점검(`npm run build`, `npm run dev` 기동 포함).
