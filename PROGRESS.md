# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-14 in-progress 설정)
- Branch: main (커밋되지 않은 변경: 7개 파일. 수정 6개 REPORT.md, app/MainList.tsx, app/benefits/[id]/BenefitDetail.tsx, app/globals.css, tasks/README.md, tasks/T-14-navigation-a11y.md + 신규 1개 tests/review/t14-static.test.ts). T-14 구현과 done 선언이 아직 커밋되지 않았다.
- Test status: 462/462 passing (31 files, `npm test` 직접 실행)
- Lint: passing (`npm run lint` 출력 오류 없음). `npm run build`는 실행하지 않아 미확인(REPORT.md상 Reviewer는 T-14 Loop 1에서 build exit 0 확인, 호출자 전달·파일 근거)
- Workflow: T-14 완료(done), Loop 1/3, 마지막 Verifier 판정 done (REPORT.md, tasks/README.md, T-14 파일 F01~F06 pass로 확인)
## 완성
- [x] T-01~T-13 (tasks/README.md 상태 done, REPORT.md에 판정 기록)
- [x] T-14 뒤로 가기 상태 유지와 접근성 종합 점검 (Loop 1, 기능 pass 6/6, 완성 기준 12/12, Reviewer 3종 PASS, REPORT.md)
## 진행중
- [ ] 없음 (in-progress task 없음). T-15는 blocked(D-32 실험과 SPEC 5장 개정 대기)
## 알려진 이슈
- 해결(T-14 minor, 2026-12-12): 상세 로딩·데이터 없음·오류·404 화면은 기존 안내 문구를 h1로 올려 해결했고, "더 보기" 포커스 문제는 aria-disabled로 해결했다. 목록 상태 복원이 라우트 3개까지만 보존되는 한계는 MVP에서 받아들이고 COMPOUND.md에 기록했다(문제가 되면 sessionStorage 방식으로 변경).
- T-14에서 확인하지 못한 것: 실제 브라우저 줌 200%와 Alt+Left, 데스크톱 폭, 스크린 리더 음성 출력, 컴포넌트 렌더링 단위 테스트(jsdom 없음).
- T-13 minor (사용자 확인 권장, COMPOUND.md 미기록): 신청기한 list 폴백이 SPEC 7.1에 없음, 상세 API 응답의 `list` 키 추가(SPEC 6.2 반영 또는 DECISION 기록 필요, D-57 관련 여부는 미확인), SPEC에 없는 라벨("목록으로", "판정 근거" 등)이 D-21 체계와 다름.
- 미해결 minor(COMPOUND.md): T-12 항목 링크 접근성 이름이 김, T-12 로딩·손상 안내에 h1 없음, T-12 신청기한 라벨이 2줄 clamp에 포함, T-10 검증 메시지 messages.ts 밖 하드코딩, T-10 "01990" 통과, T-10 resetMemoryProfile export 정리, T-10 줄바꿈(LF/CRLF) 경고(현재도 git 경고 발생), T-11 toggle.ts 이중 캐스트(D-54로 T-12 이후 정리 보류), T-06 표 없음 상태 구분·NaN 문구·percent 중복·SPEC.md:61 교육청 설명·2027 noticeTitle 명칭·빌드 전 tsc LayoutProps 오류, T-05 코드 스타일 4건.
- COMPOUND.md 정리 필요: T-11 "Loop 4회차 실행이 D-44 한도를 넘음"의 REPORT.md 예외 사유 기록은 REPORT.md에 이미 반영(T-11 항목)되어 있어 COMPOUND 항목의 "미해결" 표기가 낡았다. T-12 "/benefits/* 프리페치 404"는 T-13에서 사라졌다(REPORT.md T-13 근거)고 하나 COMPOUND.md에는 해소 기록이 없다.
- 사용자가 결정해야 하는 것: T-15 착수 전 D-32(AI 공급자 비교 실험 방법과 시점)와 SPEC 5장 개정. (T-13 미반영 항목은 D-57로 반영됨)
## 다음 step
1. 사용자에게 T-14 결과 보고 후 커밋 여부 확인(커밋은 사용자가 시킬 때만). 커밋 대상: app/MainList.tsx, app/benefits/[id]/BenefitDetail.tsx, app/globals.css, REPORT.md, tasks/README.md, tasks/T-14-navigation-a11y.md, tests/review/t14-static.test.ts.
2. T-15(tasks/T-15-ai-consult.md)는 blocked다. 사용자가 D-32 실험 진행과 SPEC 5장 개정을 지시하면 Planner가 task를 세분화한다. 사용자가 시키기 전에는 시작하지 않는다(WIP = 1, in-progress 설정은 메인 세션).
3. T-15 착수는 D-32 실험과 SPEC 5장 개정 후 Planner가 세분화한다(사용자 결정 필요).
4. (선택, 사용자 지시 시) 세션 종료 시 `bash init.sh clock-out`과 cleaner의 Session Exit Checklist 확인.
