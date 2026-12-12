# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: 세션 종료 PROGRESS 갱신과 QUALITY 점검 결과)
- Branch: main (커밋되지 않은 변경: 11개 경로. 수정 REPORT.md, app/globals.css, app/layout.tsx, tasks/README.md, tasks/T-09-app-shell.md / 삭제(staged) app/api/health/route.ts, 기존 app/page.tsx / 신규 app/error.tsx, app/page.tsx, components/, tests/review/t09-messages.test.ts)
- Test status: 358/358 passing (21 파일, 직접 실행)
- Lint: passing (`npm run lint` 출력 없음, 오류 0)
- Build: passing (`npm run build`, T-09 워크플로 cleaner가 직접 실행)
- Workflow: T-09 Loop 1/3에서 verifier가 done 선언(Reviewer 3종 PASS). in-progress task 없음. 다음 task T-10은 todo

## 완성
- [x] T-01 ~ T-08 (tasks/README.md done, REPORT.md 판정 완료)
- [x] T-09 앱 셸 (README done, REPORT.md: 기능 pass 5/5, 완성 기준 PASS 11/11, Loop 1). 390/360/1280/195px 가로 스크롤 없음, 데이터 파일 없음 시 HTTP 200과 안내 문구 확인

## 진행중
- [ ] 없음. T-09는 done이지만 변경(app/, components/, tests/review/t09-messages.test.ts, tasks, REPORT.md)이 아직 커밋되지 않았다.

## 알려진 이슈
- T-09 minor (REPORT.md, COMPOUND.md에는 미기록): (1) app/globals.css:66-69 `.touch-target` 미사용. (2) Geist 폰트 제거는 task에 없는 Generator 판단이고 DECISION 기록이 없다(사용자 확인 권장). (3) app/error.tsx의 오류 경계와 "다시 시도" 버튼 실제 동작은 미확인. (4) 하단 고정 문구는 콘텐츠가 길 때의 위치를 T-12 이후에 확인해야 한다.
- 삭제된 app/api/health/route.ts를 아직 언급하는 문서: CLAUDE.md:36, QUALITY.md:32-33(PROGRESS.md는 이번에 갱신함). CLAUDE.md 수정은 사용자 확인이 필요하다.
- COMPOUND.md 미해결(T-11 연결 전 사용자 결정 필요): T-06 표 없음 상태가 needs-household로 반환됨, 가구원 수 9 이상 안내 문구, 유한하지 않은 값의 "약 NaN만 원", bands 마지막 항목 percent 중복(200), SPEC.md:61 교육청 설명이 D-49와 어긋남, 2027년 noticeTitle 명칭 차이, 빌드 전 tsc LayoutProps 오류(재현 안 됨).
- COMPOUND.md 미해결 minor: T-05 코드 스타일 4건, T-02 캐시 키 ino/ctime 가정은 NTFS에서만 확인.
- T-07 503 메시지 SPEC 7.2 문구 차이 등 REPORT.md의 T-03, T-04, T-07 minor는 완료를 막지 않음.
- 사용자가 결정해야 하는 것: Geist 폰트 제거 승인 여부와 DECISION 기록, T-09 변경 커밋 시점, 위 T-06 minor의 처리 방침.
- T-15는 blocked(D-32 실험과 SPEC 5장 개정 필요).

## 다음 step
1. 사용자에게 T-09 변경을 커밋할지 확인한다(사용자가 시키지 않았으므로 임의 커밋 금지). 확인 후 `bash init.sh clock-out`과 cleaner 점검을 진행한다.
2. 사용자가 요청하면 T-10(`tasks/T-10-profile-form-basic.md`)을 메인 세션이 `in-progress`로 설정하고 planner부터 task-loop를 시작한다(WIP = 1, 루프 최대 3회).
3. T-10 시작 전에 T-09 minor 중 Geist 폰트 제거 승인과 DECISION 기록 여부를 사용자에게 묻는다.
4. T-11 착수 전에 COMPOUND.md의 T-06 미해결 항목(가구원 수 9 이상, 표 없음 상태, 금액 표시 입력 방어)을 사용자와 정한다.
