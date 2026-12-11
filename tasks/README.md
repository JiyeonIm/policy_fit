# tasks 목록

WIP = 1 (DECISION D-43): `in-progress`는 한 번에 하나만 둔다. 아래 번호 순서가 곧 진행 순서이며, 앞 task가 `done`(Reviewer 3종 모두 PASS)이 되기 전에는 다음 task를 시작하지 않는다. `in-progress`와 `done`은 메인 세션이 설정한다.

| ID | 제목 | 의존 | 상태 |
|---|---|---|---|
| [T-01](T-01-collect-script.md) | 수집 스크립트 (npm run collect, 집계 보고, SPEC 2.3 재검증) | 없음 | done |
| [T-02](T-02-benefits-data-module.md) | 데이터 접근 모듈 (lib/benefits) | T-01 | done |
| [T-03](T-03-profile-schema.md) | 프로필 스키마와 코드 상수 | T-02 | done |
| [T-04](T-04-eligibility.md) | 판정 로직 (구분별 판정, 합치기, reasons) | T-03 | done |
| [T-05](T-05-region-sort-search.md) | 지역 목록, 지역 필터, 정렬, 페이지 검색 서비스 | T-04 | done |
| [T-06](T-06-income-table.md) | 기준 중위소득 데이터(2026, 2027)와 소득 환산 함수 | T-05 | in-progress |
| [T-07](T-07-api-search.md) | API: POST /api/benefits/search | T-06 | todo |
| [T-08](T-08-api-detail.md) | API: POST /api/benefits/[id] | T-07 | todo |
| [T-09](T-09-app-shell.md) | 앱 셸 (레이아웃, 고정 문구, 데이터 없음 화면, 공용 상태 컴포넌트) | T-08 | todo |
| [T-10](T-10-profile-form-basic.md) | 프로필 저장소와 기본 폼 (출생연도, 성별, 거주지) | T-09 | todo |
| [T-11](T-11-profile-form-income-traits.md) | 프로필 폼 확장 (가구원 수, 소득 환산표, 대상 특성, 가구 상황) | T-10 | todo |
| [T-12](T-12-main-list.md) | 메인 화면: 맞춤 혜택 목록 | T-11 | todo |
| [T-13](T-13-benefit-detail.md) | 상세 화면 (/benefits/[id]) | T-12 | todo |
| [T-14](T-14-navigation-a11y.md) | 뒤로 가기 상태 유지와 접근성 종합 점검 | T-13 | todo |
| [T-15](T-15-ai-consult.md) | AI 상담 (D-32 실험 후 세분화) | T-14, D-32 | blocked |

## 권장 진행 순서
T-01 → T-02 → ... → T-14 (번호 순). T-15는 D-32 실험 완료와 SPEC 5장 개정 후 Planner가 세분화한다.

- T-01~T-08은 UI 없는 데이터·로직·API 단계다(E2E 해당 없음). 첫 화면 검증은 T-09부터 시작한다.
- T-01의 실제 수집 결과(`data/`)는 이후 T-02, T-05, T-10~T-14의 검증에 쓰인다. 실제 API 키(`.env.local`)가 필요하다.
- T-06은 공식 고시로 확인한 기준 중위소득이 필요하다. 확인 불가 시 해당 task를 `blocked`로 바꿔 사용자에게 값을 받는다.

## 착수 전 확인이 필요한 열린 질문 요약
- T-01: `benefits.json`에 필터 통과 건(9,877)만 저장한다고 해석함.
- T-06: 2027년 기준 중위소득 공식 값 확인 가능 여부.
- T-12: 메인의 AI 상담 진입 버튼은 T-15로 미룸.
- T-15: D-32와 SPEC 9장 8개 항목.
