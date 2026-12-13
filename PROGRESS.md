# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-18 in-progress 설정, 접기 UI와 메뉴 범위 확정)
- Branch: main (커밋되지 않은 변경: 21개 파일. 수정 8개, 미추적 13개 항목)
- Test status: 858/858 passing (61 파일 통과, 실패 없음)
- Lint: passing (오류 0, 경고 1: `tests/review/t18-collapse-menu.test.ts` 5행 `TRAITS_VISIBLE_COUNT` 미사용 import)
- Build: 미확인 (이번 세션에서 실행하지 않음. REPORT.md상 Reviewer가 T-18 Loop 1에서 build 통과 확인)
- Workflow: T-18 done 선언됨, Loop 1/3, 마지막 Verifier 판정 완료(done). Reviewer 3종 PASS (REPORT.md 기준)

## 완성
- [x] T-01~T-14 (tasks/README.md done)
- [x] T-15a~T-15h (AI 상담 세분화 task 전부 done. T-15 본 항목은 "세분화 완료")
- [x] T-16 상담 화면 안내문 고정 (README done)
- [x] T-17 디자인 1단계 (README done, 커밋 5c3566a)
- [x] T-18 접기 UI(상세 아코디언, 프로필 "더보기")와 메뉴(햄버거, 데스크톱 상단 메뉴) (README, task 파일 done, F01~F05 pass, Loop 1, 완성 기준 25/25, REPORT.md). 단 구현과 스크린샷은 아직 커밋되지 않음

## 진행중
- [ ] 없음 (WIP = 0). T-18은 done이지만 변경이 커밋되지 않았고 `tasks/README.md`, `tasks/T-18-collapse-menu.md`, `REPORT.md`의 수정도 미커밋

## 알려진 이슈
- T-18 minor (REPORT.md, COMPOUND.md에는 미기록): 1280px `/profile` 가로 스크롤 미측정, 다크 대비는 토큰 계산값이고 실제 렌더링 측정 아님, 프로필 저장 후 자동 이동 없음(기존 동작), 목록에서 상세 이동 시 이전 헤더가 display:none으로 DOM에 남음, `.more-toggle`은 font: inherit
- 린트 경고 1건: `tests/review/t18-collapse-menu.test.ts` 미사용 `TRAITS_VISIBLE_COUNT` (오류 아님)
- T-18 열린 질문 1~6은 "확인 요청(진행 가능)"이며 사용자 확인 필요: 프로필 처음 보일 개수, 접기 구현 방식, 메뉴 모양, 근거 법령 기본 접힘, 빈 구역 숨김과 접수기관·문의처 분리, 상세의 aria-current 규칙(`tasks/T-18-collapse-menu.md` 열린 질문)
- T-17 미해결 minor (COMPOUND.md): `app/globals.css`의 `@media (max-width: 200px)`가 D-69 "195px 이하"와 다름. 주석, 쿼리, DECISION 중 무엇을 맞출지 사용자/메인 세션 결정 대기
- 미추적 파일 정리 대기: `experiments/ai-eval/RESULT.md`(T-18 변경 아님, 커밋 범위 제외 권고), `presentation/`. 루트의 `COMPOUND.md.tmp-noop`, `COMPOUND.md.append-skip`은 이번 git status에 없음
- 시각 품질은 사용자가 `design/after/` 스크린샷으로 확인해야 함 (T-18 E-15, T-17 E-12)
- COMPOUND.md에 T-18 항목이 없음 (확인한 마지막 항목은 T-17)

## 다음 step
1. 사용자에게 T-18 변경 커밋 여부를 확인한다(사용자가 시키지 않으면 커밋하지 않는다). 커밋한다면 `experiments/ai-eval/RESULT.md`는 범위에서 제외한다.
2. 사용자가 T-18 열린 질문 1~6과 T-17의 200px 쿼리 vs D-69 195px 불일치를 어떻게 처리할지 결정한다. 메인 세션이 DECISION.md에 기록한다.
3. `design/after/`의 T-18 스크린샷을 사용자가 확인한다.
4. `tasks/README.md`에 T-18 다음 task가 없다. 새 task는 사용자가 범위를 정해 주면 planner로 만든다. 알림, 저장, 프로필 AI 동의 토글은 이번 범위에서 제외됐다.
5. cleaner로 Session Exit Checklist를 확인하고 미사용 import 경고와 미추적 파일 정리를 판단한다.
