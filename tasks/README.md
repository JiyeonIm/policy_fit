# tasks 목록

WIP = 1 (DECISION D-43): `in-progress`는 한 번에 하나만 둔다. 아래 번호 순서가 곧 진행 순서이며, 앞 task가 `done`(Reviewer 3종 모두 PASS)이 되기 전에는 다음 task를 시작하지 않는다. `in-progress`와 `done`은 메인 세션이 설정한다.

| ID | 제목 | 의존 | 상태 |
|---|---|---|---|
| [T-01](T-01-collect-script.md) | 수집 스크립트 (npm run collect, 집계 보고, SPEC 2.3 재검증) | 없음 | done |
| [T-02](T-02-benefits-data-module.md) | 데이터 접근 모듈 (lib/benefits) | T-01 | done |
| [T-03](T-03-profile-schema.md) | 프로필 스키마와 코드 상수 | T-02 | done |
| [T-04](T-04-eligibility.md) | 판정 로직 (구분별 판정, 합치기, reasons) | T-03 | done |
| [T-05](T-05-region-sort-search.md) | 지역 목록, 지역 필터, 정렬, 페이지 검색 서비스 | T-04 | done |
| [T-06](T-06-income-table.md) | 기준 중위소득 데이터(2026, 2027)와 소득 환산 함수 | T-05 | done |
| [T-07](T-07-api-search.md) | API: POST /api/benefits/search | T-06 | done |
| [T-08](T-08-api-detail.md) | API: POST /api/benefits/[id] | T-07 | done |
| [T-09](T-09-app-shell.md) | 앱 셸 (레이아웃, 고정 문구, 데이터 없음 화면, 공용 상태 컴포넌트) | T-08 | done |
| [T-10](T-10-profile-form-basic.md) | 프로필 저장소와 기본 폼 (출생연도, 성별, 거주지) | T-09 | done |
| [T-11](T-11-profile-form-income-traits.md) | 프로필 폼 확장 (가구원 수, 소득 환산표, 대상 특성, 가구 상황) | T-10 | done |
| [T-12](T-12-main-list.md) | 메인 화면: 맞춤 혜택 목록 | T-11 | done |
| [T-13](T-13-benefit-detail.md) | 상세 화면 (/benefits/[id]) | T-12 | done |
| [T-14](T-14-navigation-a11y.md) | 뒤로 가기 상태 유지와 접근성 종합 점검 | T-13 | done |
| [T-15](T-15-ai-consult.md) | AI 상담 (T-15a~T-15h로 세분화 완료, 이 항목은 직접 진행하지 않음) | T-14 | 세분화 완료 |
| [T-15a](T-15a-keyword-search.md) | 키워드 검색 함수 (lib/benefits) | T-14 | done |
| [T-15b](T-15b-ai-tools-prompt.md) | AI 도구 3개와 시스템 프롬프트 (lib/ai) | T-15a | done |
| [T-15c](T-15c-ai-chat-loop.md) | 대화 루프와 Claude 연동 (lib/ai) | T-15b | done |
| [T-15d](T-15d-api-chat.md) | API: POST /api/chat (스트리밍, 검증, 레이트 리밋) | T-15c | done |
| [T-15e](T-15e-consent-gate.md) | 동의 화면, 상담 진입 게이트, 동의 철회 | T-15d | done |
| [T-15f](T-15f-chat-screen.md) | 상담 화면 (전체 화면 대화) | T-15e | done |
| [T-15g](T-15g-chat-entry-e2e.md) | 진입 버튼(상세, 메인)과 AI 상담 통합 점검 | T-15f | done |
| [T-15h](T-15h-ai-eval.md) | 환각 평가 세트와 실행 스크립트 | T-15g | done |
| [T-16](T-16-chat-fixed-notice.md) | 상담 화면 안내문 위아래 고정과 프롬프트의 안내 되풀이 줄이기 (D-67) | T-15h | done |
| [T-17](T-17-design-phase1.md) | 디자인 1단계: 시각 디자인 적용 (토큰, 컴포넌트 모양, 화면 정리, 문구·구조·기능 불변) | T-16 | in-progress |

## 권장 진행 순서
T-01 → T-02 → ... → T-14 (번호 순, 모두 done) → T-15a → T-15b → T-15c → T-15d → T-15e → T-15f → T-15g → T-15h → T-16 → T-17.

- T-01~T-08은 UI 없는 데이터·로직·API 단계다(E2E 해당 없음). 첫 화면 검증은 T-09부터 시작한다.
- T-01의 실제 수집 결과(`data/`)는 이후 T-02, T-05, T-10~T-14, T-15의 검증에 쓰인다. 실제 API 키(`.env.local`)가 필요하다.
- T-06은 공식 고시로 확인한 기준 중위소득이 필요하다. 확인 불가 시 해당 task를 `blocked`로 바꿔 사용자에게 값을 받는다.
- T-15a~T-15c는 사용자 결정 없이 바로 시작할 수 있다(UI 없음, 네트워크 없는 단위 테스트 중심). T-15d 이후는 사용자 결정을 받아야 `todo`로 바꿀 수 있다. 사용자가 결정해 주면 해당 task 파일의 "열린 질문"에 답을 기록하고 상태를 `todo`로 바꾼다.
- AI 비용: T-15a~T-15b, T-15d의 자동 테스트는 실제 API를 부르지 않는다(가짜 클라이언트). 실제 Anthropic API 호출은 T-15c(선택 확인), T-15d(선택 확인), T-15f·T-15g(각 최대 2회), T-15h(4개 질문 부분 실행), T-16(4개 질문 부분 실행 Q05,Q06,Q09,Q20과 화면 점검 최대 2회)에 한정된다. 모두 `.env.local`의 서버 키를 쓰며 키가 없으면 생략하고 보고한다.
- T-17은 화면 모양만 바꾸는 task라 실제 Claude 호출이 없고 비용이 없다(AI 응답은 가짜 스트림). 2단계(접기 UI, 알림·저장·햄버거·상단 메뉴)는 T-17 밖이며 사용자와 범위를 정한 뒤 후속 task로 만든다.

## 질문 종류 (T-15a~T-17 공통 표기)
- **사용자 결정 필요:** SPEC과 DECISION에 없고 값이나 문구를 Planner가 정할 수 없는 항목. 이 항목이 남은 task는 `blocked`다.
- **확인 요청(진행 가능):** Planner가 SPEC과 실험 결과에서 가장 가까운 해석을 적어 둔 항목. 사용자가 바꾸라고 하지 않으면 그 해석으로 진행하고, 바뀌면 해당 task를 수정한다.

## 착수 전 확인이 필요한 열린 질문 요약
- T-01: `benefits.json`에 필터 통과 건(9,877)만 저장한다고 해석함.
- T-12: 메인의 AI 상담 진입 버튼은 T-15g에서 구현한다(D-44).
- T-15d: 결정됨(D-60): 분당 10회, 메시지 1,000자, 20개, 본문 20KB.
- T-15h: 결정됨(D-66): 질문 25개(21개 + 추가 4개), 기본 1회, 위반 질문만 3회 재실행.
- T-16: 사용자 결정(2026-12-13, D-67)으로 추가. 위쪽 문구 문장, 스크린리더 중복 낭독 처리, 평가 질문 Q05·Q09 기대 행동 추가 여부, 위 고정 영역 높이 상한은 확인 요청(진행 가능). 프롬프트 변경 후 평가 부분 실행(Q05,Q06,Q09,Q20)은 실제 Claude 호출이며 전체 25개 실행(입력 약 17.6만 토큰)은 사용자가 허용할 때만 한다.
- T-17: 사용자 결정(2026-12-13)으로 추가(디자인 1단계). 웹폰트 도입 여부(기본 미도입), 미충족 배지 색(기본 빨강 계열 어두운 글자색), 2단계 범위(접기 UI는 D-67과 충돌, 알림·저장은 기능 task 없음)는 확인 요청(진행 가능).
- 비차단 확인 요청: T-15a(판정으로 거르지 않음, 점수 가중치), T-15b(프롬프트 항목 수 제한 값, 도구 5회에 판정 포함), T-15c(1턴 정의, max_tokens·타임아웃).
