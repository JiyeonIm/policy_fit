# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: 발표용 PPT 추가, 현재 프롬프트 기준 AI 환각 평가 결과 갱신 (25문항, 위반 0건)) — d7c34f4, main = origin/main (호출자 전달)
- Branch: main (커밋되지 않은 변경: 0개 파일, git status 깨끗)
- Test status: 858/858 passing (61 파일 통과, 실패 없음, 이번에 직접 실행)
- Lint: passing (오류 0, 경고 1: `tests/review/t18-collapse-menu.test.ts` 5행 `TRAITS_VISIBLE_COUNT` 미사용 변수)
- Build: 이번 세션 직접 실행은 생략(미확인). 호출자 전달: T-18 검증 시 tsc, build 통과. REPORT.md도 Reviewer의 build 통과를 기록
- Workflow: in-progress task 없음. 마지막 task T-18은 Loop 1/3에서 Verifier가 done 선언(Reviewer 3종 PASS, REPORT.md). 참고: T-17은 Loop 5회차에 done(D-44 3회 상한의 예외)

## 완성
- [x] T-01 ~ T-14 (tasks/README.md done)
- [x] T-15a ~ T-15h AI 상담 전체 (T-15는 세분화 완료, README done)
- [x] T-16 상담 화면 안내문 위아래 고정 (Loop 3, 사용자가 E-4 195px 허용)
- [x] T-17 디자인 1단계 (Loop 5, 완성 기준 20/20)
- [x] T-18 접기 UI(상세 아코디언, 프로필 더보기)와 메뉴 (Loop 1, 완성 기준 25/25)
- [x] AI 환각 평가 재실행 (현재 프롬프트 기준 25문항 1회: 위반 0, 오류 0(Q23은 기대한 오류), 입력 196,597 / 출력 19,855 토큰). `experiments/ai-eval/RESULT.md` 커밋됨, 사람 판정 칸은 비어 있음 (호출자 전달)
- [x] 발표 자료: `presentation/PRESENTATION.md`(5분 대본, Claude vs OpenAI 비교, 정부24 차별점, 한계, 예상 질문 15개), `presentation/screenshots/` 4장(01-profile, 02-list, 03-detail, 04-chat-real-answer), `presentation/PolicyFit-발표.pptx` (파일 존재 확인. 8장, 발표자 노트 포함은 호출자 전달)

## 진행중
- [ ] 없음 (WIP = 0). 다음 task는 아직 정해지지 않음

## 알려진 이슈
- 사용자가 결정해야 하는 것
  - MVP 추가 기능 3가지(관심 혜택 저장, 알림, 자동 재추천) 미구현. 자동 재추천은 필요하다는 사용자 의견, 저장/알림은 저장소가 필요해 보류 (호출자 전달). 범위 결정 필요
  - 루프 한도 문서: D-44는 3회, T-17은 5회로 예외 진행. D-44/WORKFLOW 갱신 여부 미결
  - planner가 제안한 SPEC 7.3/7.4/8 갱신이 적용되지 않음. 적용 여부 결정 필요
  - T-17의 `app/globals.css:959` `@media (max-width: 200px)`와 D-69의 "195px 이하" 표현 불일치(195px은 쿼리에 포함되어 동작은 충족). 문구 정리 방향 미결
- 발표 관련
  - 발표는 2026-12-14 이후 노트북에서 캡처 위주로 진행 예정. 노트북에는 `data/benefits.json`과 `.env.local`이 없어 라이브 시연 불가(옮겨야 함)
  - 보조금24가 판정 근거를 보여 주는지 미확인이라 발표에서 단정하지 말 것
  - 정부24 관련 사실은 검색 요약 기반이라 발표 전 누리집에서 재확인 필요
- 문서·품질
  - `COMPOUND.md`에 T-18 항목 없음(grep 0건 확인). REPORT.md의 T-18 minor 7건이 기록되지 않음
  - T-18 minor: 1280px `/profile` 가로 스크롤 미측정, 다크 모드 대비는 계산값, 프로필 저장 후 자동 이동 없음(기존 동작), 목록에서 상세 이동 시 이전 헤더가 display:none으로 DOM에 남음
  - lint 경고 1건(위 미사용 변수 `TRAITS_VISIBLE_COUNT`)
  - 앱 아이콘/favicon 미제작, Pretendard 미적용, `npm run dev` 기동 경로 미확인
  - 실기기, 스크린리더, 실제 OS 다크모드 미확인. 사용자 테스트 미실시
  - 목록에서 마감 지난 혜택(예: 상생페이백 2025.x)이 보일 수 있음(마감 판정을 계산하지 않기로 한 설계)
- 확인 필요(문서 간 어긋남): 이번 조사에서 호출자 전달 내용과 REPORT.md, tasks/README.md가 어긋나는 곳은 찾지 못함. REPORT.md의 T-18 근거에는 "RESULT.md는 T-18 커밋 범위에서 제외"라고 되어 있으나 현재 커밋되어 있음(별도 커밋이라 모순은 아님). DECISION.md는 D-69까지 확인했고 이후 D-70 이상 항목은 없음

## 다음 step
1. 사용자와 발표 후 피드백 확인. 발표 전이면 노트북으로 캡처 자료(`presentation/`)를 옮기고 정부24, 보조금24 사실을 재확인
2. MVP 추가 기능 범위 결정(자동 재추천 우선, 저장/알림은 저장소 문제로 보류 상태). 결정되면 planner를 호출해 새 task 작성 후 메인 세션이 `in-progress` 설정(WIP = 1)
3. 미해결 문서 정합성 정리를 사용자 승인 후 진행: D-44 루프 한도 문구, SPEC 7.3/7.4/8, D-69 195px 표현, COMPOUND.md의 T-18 항목
4. (선택, 사용자 지시 시) lint 경고 `TRAITS_VISIBLE_COUNT` 제거, favicon 제작
5. (후보, 발표 후 사용자 결정) 상담 화면(`/chat`)에도 로고와 메뉴를 보여 화면 간 일관성을 높이기. 지금은 D-59(상담은 전체 화면)와 `SiteHeader` 주석에 따라 의도적으로 숨겨 둠. 방식은 로고만 있는 얇은 줄 또는 전체 메뉴 중 실제 화면을 보고 정함. 상담 화면의 고정 안내문과 대화 영역 최소 높이 기준(T-16, 195px)에 영향이 있어 새 task와 Reviewer 검증이 필요하고, D-59 갱신 여부도 정해야 함 (2026-12-14 사용자 제안)
