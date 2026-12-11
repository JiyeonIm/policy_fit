# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-08 in-progress 설정)
- Branch: main (커밋되지 않은 변경: 8개 파일 — 수정 5: REPORT.md, lib/benefits/index.ts, lib/benefits/search.ts, tasks/README.md, tasks/T-08-api-detail.md / 신규 3: app/api/benefits/[id]/, tests/api/detail.test.ts, tests/review/detail-review.test.ts)
- Test status: 355/355 passing (20 파일). 직접 실행 결과이며 Verifier 보고는 349건(19 파일)이었다. 차이는 Verifier 이후 추가된 tests/review/detail-review.test.ts로 추정(미확인).
- Lint: failing (직접 실행: 1 error, 1 warning. 둘 다 tests/review/detail-review.test.ts — 37:33 no-explicit-any error, 10:7 'cond' 미사용 warning). Verifier는 lint 통과로 보고했으므로 이 파일은 이후 추가된 것으로 보인다(미확인).
- Build: 이번 세션에서 실행하지 않음(미확인). Verifier는 통과로 보고.
- Workflow: T-08 done 선언(tasks/README.md, task 파일 모두 done), Loop 1/3, 마지막 Verifier 판정 완료(done). 현재 in-progress task 없음.
## 완성
- [x] T-01 ~ T-07 (tasks/README.md done, REPORT.md 기록)
- [x] T-08 API: POST /api/benefits/[id] (Loop 1, 기능 pass 5/5, 완성 기준 PASS 10/10, Reviewer 3종 PASS, REPORT.md 근거). 단, 구현 파일이 아직 커밋되지 않았다.
## 진행중
- [ ] 없음. T-08은 검증 완료이나 커밋 전이다. 다음 task T-09는 todo.
## 알려진 이슈
- lint error: tests/review/detail-review.test.ts:37 `any` 사용(error), :10 `cond` 미사용(warning). T-08 S-1(`npm run lint` 통과) 기준과 어긋나므로 커밋 전에 정리가 필요하다. 이 파일을 커밋에 포함할지도 결정이 필요하다(tests/review/는 Reviewer가 만든 임시 테스트일 가능성, 미확인).
- T-08 minor: app/api/benefits/[id]/route.ts:66 503 메시지에 마침표 없음. COMPOUND.md 미기록(REPORT.md 기준).
- T-08 미확인: 실제 data/benefits.json에 유효한 프로필을 넣은 서버 직접 호출, detail null, 타 지역 서비스(단위 테스트 근거만).
- T-07 minor(COMPOUND.md 미기록): route.ts:11 D-39 주석 인용, 503 문구가 SPEC 7.2와 다름, 스키마 요청마다 생성. (커밋 8aae59d "T-07 route.ts 주석 근거, 503 문구, 스키마 생성 사유 정리"로 처리된 것으로 보이나 재확인 안 함)
- T-06 minor 미해결(COMPOUND.md): 표 없음 상태 구분, 9 이상 가구원 수 안내 문구, "약 NaN만 원", bands 마지막 percent 중복, 2027 noticeTitle 명칭, 빌드 전 tsc LayoutProps 오류. 앞의 두 가지와 SPEC.md:61 교육청 설명은 T-11 연결 전 사용자 결정 필요(사용자 승인 필요).
- T-05 미해결: SPEC 4.4 교육청 문구와 U-3 구현 불일치(SPEC 수정은 사용자 결정 대기).
- T-04 minor: 한쪽만 null인 연령 범위는 추가 확인 필요로 처리(SPEC에 없는 가정). T-03 minor: 중복 코드 거부 규칙 DECISION 미기록.
- DECISION.md 3장 "프로젝트 초기 세팅 중 Claude가 고른 옵션"은 사용자 확인 대기 항목으로 남아 있다(내용 미검토).
- T-15는 D-32 실험과 SPEC 5장 개정 전까지 blocked.
## 다음 step
1. 사용자 확인 필요: T-08 결과 반영 커밋 여부와 tests/review/detail-review.test.ts 처리(lint error 수정 후 포함 또는 제외). 사용자가 커밋을 요청하기 전에는 커밋하지 않는다.
2. lint 정리 후 `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`를 다시 실행해 통과를 확인한다.
3. 사용자가 진행을 지시하면 메인 세션이 tasks/T-09-app-shell.md를 in-progress로 설정하고(WIP = 1) Planner 산출물 확인 후 Generator를 호출한다. 이때 첫 UI 검증이므로 E2E 기준이 포함된다.
4. T-11 착수 전에 T-06 minor(표 없음 상태, 9 이상 입력 문구)와 SPEC.md:61 교육청 설명에 대한 사용자 결정을 받는다.
