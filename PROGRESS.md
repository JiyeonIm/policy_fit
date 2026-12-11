# Project Progress
(작성: 2026-12-11, T-07 done 선언 직후)

## 현재 상태
- Latest commit: JiyeonIm (docs: T-07 in-progress 설정)
- Branch: main (커밋되지 않은 변경: 6개 항목 = 수정 3개 REPORT.md, tasks/README.md, tasks/T-07-api-search.md + 신규 app/api/benefits/, tests/api/, tests/review/t07-api.review.test.ts. T-07 구현과 done 표시가 아직 커밋되지 않음)
- Test status: 341/341 passing (18 파일)
- Lint: passing (`npm run lint` 출력 오류 없음). build, tsc는 이번 세션에서 직접 실행하지 않음(미확인). REPORT.md에는 Verifier 단계에서 통과로 기록됨
- Workflow: in-progress task 없음(WIP 0). T-07 Loop 1/3에서 done, Verifier 판정 완료(REPORT.md 기준 Reviewer 3종 PASS 3/3)

## 완성
- [x] T-01 수집 스크립트 (REPORT.md, tasks/README.md done, Loop 1)
- [x] T-02 데이터 접근 모듈 lib/benefits (Loop 3)
- [x] T-03 프로필 스키마와 코드 상수 (Loop 1)
- [x] T-04 판정 로직 (Loop 1)
- [x] T-05 지역 목록, 필터, 정렬, 페이지 검색 서비스 (Loop 3)
- [x] T-06 기준 중위소득 데이터와 소득 환산 함수 (Loop 4, 사용자가 상한 재허용)
- [x] T-07 POST /api/benefits/search (Loop 1, 기능 pass 4/4, 완성 기준 PASS 10/10)

## 진행중
- 없음. T-08(todo)이 다음 순서이며 아직 in-progress로 바꾸지 않았다.

## 알려진 이슈
- T-07 minor 3건(REPORT.md에만 있고 COMPOUND.md에는 기록되지 않음): (1) app/api/benefits/search/route.ts:11 주석이 D-39를 로그 금지 근거로 인용하나 근거는 SPEC 6.2. (2) route.ts:58의 503 메시지가 SPEC 7.2 문구와 다름("npm run collect"는 포함). (3) route.ts:32 요청 스키마를 요청마다 생성.
- T-07 미확인: 데이터 파일 없음 상태의 서버 직접 호출(실제 data/ 보존을 위해 생략, U-6은 단위 테스트 근거).
- T-06 minor 미해결(COMPOUND.md): 표 없음 상태 구분, 9 이상 입력 안내, NaN 금액 표시, bands percent 중복(T-11 연결 전 사용자 결정 필요: 표 없음 구분, 9 이상 안내), 2027 noticeTitle 명칭 차이, 빌드 전 tsc LayoutProps 오류.
- T-05 minor(COMPOUND.md): 코드 스타일 4건, 교육청 필터 관련. T-02: real-data.test.ts가 실제 data/ 사용(없으면 skip).
- T-03, T-04 minor: 중복 코드 거부 규칙 DECISION 미기록, 한쪽만 null인 연령 범위를 "추가 확인 필요"로 처리하는 가정, evaluate.ts:57 stale 주석.
- 사용자 결정 대기: 위 T-06 두 항목(T-11 전까지), T-15의 D-32 실험과 SPEC 9장 8개 항목. COMPOUND.md 파일에 T-07 항목은 없음.
- 호출자 전달 외 열린 task 질문: T-07 "없음".

## 다음 step
1. 사용자에게 T-07 구현(app/api/benefits/, tests/api/, tests/review/t07-api.review.test.ts)과 문서 변경(REPORT.md, tasks/README.md, tasks/T-07-api-search.md)의 커밋 여부를 확인한다. 사용자가 요청할 때만 커밋한다.
2. 사용자 승인 뒤 tasks/T-08-api-detail.md를 읽고 메인 세션이 T-08을 in-progress로 설정(WIP = 1)한 다음 task-loop를 시작한다(generator 호출 → reviewer 3종 → verifier, 루프 최대 3회, D-44).
3. T-08 착수 전 선택: 위 T-07 minor 3건을 처리할지 사용자에게 묻는다.
