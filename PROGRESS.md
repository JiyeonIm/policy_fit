# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-17 서비스 이름 표기를 내 혜택 알리미 | PolicyFit으로 정정 D-68)
- Branch: main (커밋되지 않은 변경: 27개 파일. T-17 구현 결과(app/, components/, design/, tests/ 등)와 COMPOUND.md, DECISION.md, REPORT.md, QUALITY.md, tasks/ 갱신이 모두 미커밋)
- Test status: 837/837 passing (Test Files 59/59). REPORT.md의 "832건"은 Loop 5 시점 수치이고 이번 실행은 837건이다.
- Lint: passing (`npm run lint` 오류 출력 없음)
- Build: 이번 세션에서 미확인 (REPORT.md는 Loop 5에서 S-1 lint, tsc, build PASS로 기록)
- Workflow: T-17 done 선언됨(verifier, Loop 5회차). 루프 상한은 호출자 전달 기준 5회(CLAUDE.md, WORKFLOW.md의 D-44는 3회라 문서와 다름). 마지막 Verifier 판정은 done(기능 pass 5/5, 완성 기준 20/20, Reviewer 3종 PASS)

## 완성
- [x] T-01 ~ T-14 (tasks/README.md done)
- [x] T-15a ~ T-15h (AI 상담 세분화 task 전부 done, T-15는 "세분화 완료")
- [x] T-16 상담 화면 안내문 위아래 고정 (tasks/README.md done, D-67)
- [x] T-17 디자인 1단계 (tasks/README.md와 task 파일 done, REPORT.md 판정 "완료(done) Loop 5회차", F01~F05 pass)

## 진행중
- [ ] 없음. `in-progress` task 없음(WIP = 0). T-17 이후 등록된 task는 없다.

## 알려진 이슈
- (minor) `app/globals.css:957-959`의 `@media (max-width: 200px)`와 주석 "195px 이하"가 D-69 문구와 다르다. 195px은 쿼리에 포함되어 E-7은 충족. 주석, 쿼리, DECISION 중 무엇을 맞출지 메인 세션/사용자 결정 대기. 호출자 전달 없이 repo에서 200px 허용 기록은 확인되지 않았다(COMPOUND.md "200px 미디어 쿼리").
- (minor) 195px 상담에서 입력창 하단 0.7px 가림, 첫 위치에서 footer가 입력창 일부를 가림(스크롤하면 닿음, E-4 허용 상태). 상세 진입 상담(`chat-context` 줄 포함)의 고정 영역 비율은 미측정.
- (한계) E-12 시각 품질과 시안 유사성은 자동 판정하지 않았다. 사용자가 `design/after/` 스크린샷(라이트·다크 20개, 390px)으로 확인해야 한다. 다크 모드는 OS `prefers-color-scheme`이 아니라 CSS 규칙 에뮬레이션으로 검증했다. E-6은 변경 전 빌드와 직접 비교하지 못하고 DOM 순서와 첫 정지점만 확인했다.
- (minor) 체크된 체크박스의 표시가 상자 중앙에서 왼쪽 위로 치우쳐 보인다는 Loop 1 e2e 보고(시각 확인은 사용자).
- 미추적 임시 파일: `COMPOUND.md.tmp-noop`, `COMPOUND.md.append-skip`은 이번 확인에서 루트에 없다(미존재 확인). `experiments/ai-eval/RESULT.md`는 여전히 untracked이며 처리 여부는 cleaner와 메인 세션 판단.
- 문서 불일치: WORKFLOW.md/CLAUDE.md/D-44의 루프 상한은 3회, T-17은 5회까지 진행됨(Loop 4, 5는 사용자 결정 D-69와 호출자 지시로 진행). 상한 기록 정리는 사용자 결정 필요(미확인: DECISION에 5회 허용 기록이 있는지).
- 사용자 결정 대기: (1) 200px 미디어 쿼리 처리, (2) 루프 상한 문서 정리, (3) 2단계(접기 UI, 알림, 관심 혜택 저장, 햄버거, 상단 메뉴, 프로필 동의 토글) 범위. 알림 벨, "저장" 버튼은 기능이 생기기 전까지 넣지 않기로 결정됨(D-68). 상담 위 안내문은 접지 않음(D-67 유지).

## 다음 step
1. 사용자가 `design/after/` 스크린샷을 확인하고 T-17 시각 결과를 승인한다. 수정 요청이 있으면 사용자 지시에 따라 새 task로 만든다.
2. cleaner를 호출해 Session Exit Checklist를 확인한다(untracked `experiments/ai-eval/RESULT.md` 처리, 미커밋 27개 파일 상태 점검).
3. 사용자가 커밋을 요청하면 T-17 변경(코드, 문서, 스크린샷, 테스트)을 커밋한다. 요청 전에는 커밋하지 않는다.
4. 사용자에게 200px 쿼리와 루프 상한 문서 정리 방법을 묻는다.
5. 2단계 범위는 사용자가 정한 뒤 planner를 호출해 T-18 이후 task를 작성한다(`tasks/T-17-design-phase1.md`의 열린 질문 3 참고). 사용자가 시키기 전에는 시작하지 않는다.
