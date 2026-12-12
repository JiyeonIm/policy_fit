# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-13 in-progress 설정)
- Branch: main (커밋되지 않은 변경: 11개 항목 = 수정 7개 + 신규 4개. 수정: REPORT.md, app/api/benefits/[id]/route.ts, app/globals.css, components/messages.ts, tasks/README.md, tasks/T-13-benefit-detail.md, tests/api/detail.test.ts. 신규: app/benefits/, lib/benefits/detail-view.ts, tests/benefits/detail-view.test.ts, tests/review/t13-detail-view.test.ts)
- Test status: 457/457 passing (30 files, `npm test` 직접 실행)
- Lint: passing (`npm run lint` 출력 오류 없음)
- Workflow: T-13 완료(done), Loop 1/3, 마지막 Verifier 판정 done (REPORT.md: 기능 pass 6/6, 완성 기준 PASS 20/20). 현재 in-progress task 없음. `npm run build`는 이번에 실행하지 않아 미확인(REPORT.md 기준 Reviewer가 exit 0 확인)

## 완성
- [x] T-01 ~ T-12 (tasks/README.md 상태 done, REPORT.md 판정 완료)
- [x] T-13 상세 화면 /benefits/[id] (tasks/README.md done, REPORT.md Loop 1 완료. S-1~S-5, U-1~U-4, E-1~E-11 PASS)

## 진행중
- [ ] 없음. T-13이 done이고 T-14(todo)는 아직 in-progress로 설정되지 않았다. 변경 11개 항목은 아직 커밋되지 않았다.

## 알려진 이슈
- 해결(T-13 minor 1~3, 2026-12-12, D-57): 신청기한 `list` 폴백, 상세 API 응답의 `list` 키, 상세 화면 라벨을 SPEC 6.2/7.1과 DECISION.md D-57에 반영했다. 4번(프로필이 없을 때 "목록으로"가 `/profile`로 이동)은 T-12의 의도된 동작이다.
  - (4) 프로필이 없을 때 404의 "목록으로"가 `/profile`로 이동한다(T-12 동작, 의도됨).
- T-13 미확인: 스크린 리더, 실제 모바일 기기, 데스크톱 폭. "물어보기" 버튼은 T-15, 뒤로 가기 상태 유지는 T-14 범위.
- T-12 minor(미해결): 로딩·손상 안내 화면에 h1 없음, 신청기한 라벨이 2줄 clamp에 포함, 항목 링크 접근성 이름이 김, 더 보기 실패 경로 미확인, `.btn` 터치 영역 44px 미지정(COMPOUND.md T-12 항목). /benefits/* 프리페치 404는 T-13 Reviewer가 사라졌다고 확인.
- 이전 task의 미해결 minor는 COMPOUND.md와 REPORT.md에 있다: T-06 소득 환산 함수(표 없음 상태 구분, 9 이상 입력 문구, NaN, bands percent 중복, SPEC.md:61 교육청 설명, 빌드 전 tsc LayoutProps 오류), T-10(검증 메시지 하드코딩, "01990" 통과, CRLF 경고), T-11(toggle.ts 이중 캐스트는 D-54로 T-12 이후 정리하기로 보류, REPORT.md 건수 표기), T-09(Geist 폰트 제거 DECISION 미기록, .touch-target 미사용).
- T-15는 blocked(D-32 실험과 SPEC 5장 개정, SPEC 9장 8개 항목 필요). 사용자 결정 대기.
- COMPOUND.md는 343줄 중 앞 246줄과 T-12·T-13 헤더만 확인했다. 247~343줄(T-11 후반~T-12 본문)은 전부 읽지 않았다. T-13 항목은 COMPOUND.md에 없다.

## 다음 step
1. (완료) T-13 커밋과 push, T-13 minor 1~3의 SPEC 반영(D-57). 다음은 T-14(뒤로 가기 상태 유지와 접근성 종합 점검).
2. 사용자가 진행을 지시하면 T-14(`tasks/T-14-navigation-a11y.md`, 뒤로 가기 상태 유지와 접근성 종합 점검)를 메인 세션이 in-progress로 설정(WIP = 1)한 뒤 task-loop로 planner부터 시작한다. T-13이 done이라 의존은 충족됐다. 루프는 총 3회(D-44).
3. T-14 착수 시 e2e-tester는 브라우저 MCP가 없으면 설치된 Chrome headless와 CDP로 수행한다(COMPOUND.md "T-11 · 브라우저 도구가 없어" Loop 4 교훈, T-13 Reviewer도 headless Chrome 사용).
4. T-15는 D-32 실험과 SPEC 5장 개정 후 Planner가 세분화한다. 그 전에는 시작하지 않는다.
