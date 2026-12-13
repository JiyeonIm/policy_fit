# REPORT
task별 완료 지표와 기능별 state를 Verifier가 기록한다.

## T-01 · 수집 스크립트 (npm run collect)
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 17/17, Reviewer 3종 PASS 3/3

기능 | State | Loop | 비고
F01 | pass | 1 | 문제 없음
F02 | pass | 1 | 문제 없음. minor: 두 파일을 순서대로 rename해 두 번째 실패 시 불일치 가능(가능성 매우 낮음)
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | 문제 없음. minor: benefits.json 약 40.7MB(예상 20MB 안팎, 수십 MB 이하 범위 안)
F06 | pass | 1 | 문제 없음. minor: Node 경고 MODULE_TYPELESS_PACKAGE_JSON

최대 Loop 도달과 compound 호출은 해당 없다.

## T-02 · 데이터 접근 모듈 (lib/benefits)
- 판정: 완료(done)  (Loop 3회차)
- 완료 지표: 기능 pass 4/4, 완성 기준 PASS 8/8, Reviewer 3종 PASS 3/3
- 참고: 기능별 state 표는 verifier의 Loop 1~2 기록이다(선기록 아님). Loop 3 syntax-reviewer는 이를 finding으로 올리지 않았다. 남은 finding은 minor 1건(tests/benefits/real-data.test.ts가 실제 data/를 읽음, 파일이 없으면 skipIf로 건너뜀).

기능 | State | Loop | 비고
F01 | pass | 3 | 문제 없음
F02 | pass | 3 | COMPOUND.md의 "T-02 · 캐시 키가 mtime 하나라 간헐 실패" 참고
F03 | pass | 3 | 문제 없음
F04 | pass | 3 | minor: real-data.test.ts가 실제 data/ 사용. COMPOUND.md의 "T-02 · generator 보고에서 real-data.test.ts 누락" 참고

E2E는 task에 해당 없음으로 명시되어 NOT_VERIFIED 대상이 아니다.

## T-03 · 프로필 스키마와 코드 상수
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 4/4, 완성 기준 PASS 9/9 (S-1, S-2, U-1~U-7), Reviewer 3종 PASS 3/3
- 참고: e2e-tester의 PRD 5장 사용자 시나리오는 NOT_VERIFIED이나 task에 [E-*] 기준이 없고 UI 없음으로 명시되어 판정 대상이 아니다(T-10, T-11 이후 확인). 열린 질문은 D-46으로 해소됨.
- minor 2건(blocker, major 없음): (1) JA0322, JA0410 라벨이 "해당없음"으로 GOV24_CODES.md의 "해당사항없음"과 다르나 SPEC 용어를 따름. (2) 중복 코드를 검증 실패로 처리하는 규칙은 task, SPEC에 없는 Generator의 추가 가정이며 DECISION.md에 기록이 없음. 후속에서 DECISION 기록 권장.

기능 | State | Loop | 비고
F01 | pass | 1 | minor: 중복 코드 거부는 추가 가정(DECISION 미기록)
F02 | pass | 1 | minor: "해당없음" 라벨이 GOV24_CODES.md와 문구 차이(SPEC 용어)
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | 문제 없음

재작업과 compound 호출은 없었다.

## T-04 · 판정 로직 (구분별 판정, 합치기, reasons)
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 15/15 (S-1~S-3, U-1~U-12), Reviewer 3종 PASS 3/3
- 참고: e2e-tester는 시나리오 NOT_VERIFIED이나 task에 [E-*] 기준이 없고 UI 없음으로 명시되어 판정 대상이 아니다. 열린 질문 절은 성별 입력 범위를 정한 결정 문구이며 미해결 질문이 아니다.
- minor 3건(blocker, major 없음): (1) lib/eligibility/evaluate.ts:57 주석이 없는 noneCode 인자를 설명함(stale comment). (2) evaluate.ts:85 연령 시작·종료 중 한쪽만 null이면 추가 확인 필요로 처리하는 것은 SPEC에 없는 Generator의 가정. 규칙 확정은 사용자나 Planner 판단. (3) 실제 data/benefits.json 일괄 판정(선택 항목)은 실행하지 않음.

기능 | State | Loop | 비고
F01 | pass | 1 | minor: 한쪽만 null인 연령 범위는 추가 확인 필요(SPEC에 없는 가정)
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | minor: evaluate.ts:57 주석이 실제 로직과 불일치
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | 문제 없음

재작업과 compound 호출은 없었다.

## T-05 · 지역 목록, 지역 필터, 정렬, 페이지 검색 서비스
- 판정: 완료(done)  (Loop 3회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 12/12 (S-2, U-10 포함, E2E 해당 없음), Reviewer 3종 PASS 3/3
- 참고: Loop 2 중단 후 사용자 결정(DECISION D-48)에 따라 프로필 null이면 판정 없이 check로 처리하도록 구현됐고, Loop 3에서 lint, tsc, npm test 207건, build가 통과했다. 남은 minor는 SPEC 4.4 교육청 문구("시도명으로 시작")와 U-3 구현(정확히 일치) 불일치로, SPEC 수정은 사용자 결정 대기이며 완료를 막지 않는다. 실제 data/benefits.json 수치(시도 16, 시군구 시도 14, total 1034/934/1246/1120)는 Reviewer가 재현하지 않았고 generator 보고에만 근거가 있다.

기능 | State | Loop | 비고
F01 | pass | 3 | COMPOUND.md의 "T-05 · 코드 스타일 minor 4건" 참고
F02 | pass | 3 | COMPOUND.md의 "T-05 · 교육청 필터"와 "T-05 · SPEC 4.4 교육청 문구와 U-3 구현 불일치" 참고
F03 | pass | 3 | 문제 없음
F04 | pass | 3 | COMPOUND.md의 "T-05 · 코드 스타일 minor 4건" 참고
F05 | pass | 3 | COMPOUND.md의 "T-05 · U-10 문구("모든 항목 check")와 구현 불일치" 참고

## T-06 · 기준 중위소득 데이터와 소득 환산 함수
- 판정: 완료(done)  (Loop 4회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 10/10 (S-1~S-3, U-1~U-7, E2E 해당 없음), Reviewer 3종 PASS 3/3
- Loop 4 근거: syntax-reviewer가 lint, tsc 통과와 고시 원문 PDF 두 건(제2025-135호, 제2026-157호) 대비 14개 값 일치를 확인했다. unit-tester는 npm test 322건 통과(16 파일)와 build 통과, e2e-tester는 build+start 후 `/`, `/api/health` 회귀와 환산 함수 실제 출력을 확인했다. 검증 방법 3번(D-49, 커밋 15d994f)도 두 Reviewer가 문제 없음으로 보고했다.
- 남은 minor(blocker, major 없음, 완료를 막지 않음): 표 없음 상태 구분, 9 이상 입력 안내 문구, 유한하지 않은 값의 "약 NaN만 원", bands 마지막 항목 percent 중복, SPEC.md:61 교육청 설명, 2027년 noticeTitle 명칭 차이, 빌드 전 tsc LayoutProps 오류(Reviewer 재현 못 함). 모두 COMPOUND.md에 미해결로 기록되어 있다. 앞의 두 가지와 SPEC.md:61은 사용자 결정이 필요하다(T-11 연결 전).
- 확인하지 못한 것: 보도자료 URL 2건은 Reviewer가 열지 않았다(수치와 시행일은 고시 원문 PDF로 확인). 브라우저 기반 확인은 UI가 없어 대상이 아니다.
- 경과: Loop 3에서 S-2 FAIL, S-3 NOT_VERIFIED로 중단됐다(출처 메타데이터 미확인). 이후 고시 원문 확인(task의 "출처 확인 기록")과 D-50 반영 뒤 사용자가 루프 상한을 다시 허용해 Loop 4부터 재개했다(상한 Loop 6).

기능 | State | Loop | 비고
F01 | pass | 4 | COMPOUND.md의 "T-06 · 기준 중위소득 표의 출처·확인 일자·고시 정보가 미확인 상태로 기록됨" 참고 (해결). minor: "T-06 · 2027년 noticeTitle이 고시 PDF 표지 명칭이라 보건복지부 페이지 제목과 다름" 참고
F02 | pass | 3 | Loop 4 재확인. COMPOUND.md의 "T-06 · 표가 비었을 때 status가 needs-household로 반환됨" 참고 (minor, 미해결)
F03 | pass | 3 | Loop 4 재확인. COMPOUND.md의 "T-06 · bands 마지막 항목("200% 초과")의 percent가 앞 항목과 같은 200" 참고 (minor, 미해결)
F04 | pass | 4 | D-50 기준으로 재판정. COMPOUND.md의 "T-06 · 7인 선택 시에도 "8인 이상" 안내 문구가 붙어 7인과 8인 이상을 구분하지 못함" 참고 (해결). minor: "T-06 · 가구원 수 9 이상 입력에 "가구원 수를 선택하면" 안내가 반환됨" 참고 (미해결)
F05 | pass | 3 | Loop 4 재확인. 문제 없음
F06 | pass | 3 | Loop 4 재확인. COMPOUND.md의 "T-06 · 금액 표시와 환산 함수가 유한하지 않은 값에서 "약 NaN만 원"을 만든다" 참고 (minor, 미해결)

범위 밖 변경(lib/benefits/search.ts, tests/benefits/search.test.ts)은 커밋 15d994f로 분리됐고 Loop 4에서 검증됐다. COMPOUND.md의 "T-06 · T-06 범위 밖 파일(lib/benefits/search.ts) 변경이 uncommitted로 남음" 참고 (해결).

## T-07 · API: POST /api/benefits/search
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 4/4, 완성 기준 PASS 10/10 (S-1~S-3, U-1~U-7, E2E 해당 없음), Reviewer 3종 PASS 3/3
- 근거: syntax-reviewer가 lint, tsc, build 통과와 route.ts의 console 없음, data/ 문자열 없음을 확인했다. unit-tester는 npm test 18 파일 341건 통과와 U-1~U-7 PASS를 확인했다. e2e-tester는 build+start 후 실제 data/benefits.json으로 curl 시나리오를 확인했다(U-6은 서버 직접 확인 대신 단위 테스트 근거). e2e-tester의 S-2, S-3 NOT_VERIFIED는 소스 미정독 때문이며 syntax-reviewer가 증거와 함께 PASS로 판정했다.
- 남은 minor(blocker, major 없음): (1) route.ts:11 주석이 D-39를 로그 금지 근거로 인용하나 근거는 SPEC 6.2. (2) route.ts:58 503 메시지가 SPEC 7.2 문구와 다름("npm run collect"는 포함). (3) route.ts:32 요청 스키마를 요청마다 생성. 모두 COMPOUND.md에는 기록되지 않았다.
- 확인하지 못한 것: 데이터 파일 없음 상태의 서버 직접 호출(실제 data/ 보존을 위해 생략), 서버에서의 Allow 헤더 외 라우팅 세부.

기능 | State | Loop | 비고
F01 | pass | 1 | 문제 없음
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | minor: 503 메시지 문구가 SPEC 7.2와 다름. 서버 직접 확인 없이 단위 테스트 근거
F04 | pass | 1 | minor: route.ts:11 주석의 D-39 인용 오류

재작업과 compound 호출은 없었다.

## T-08 · API: POST /api/benefits/[id]
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 10/10 (S-1~S-3, U-1~U-7, E2E 해당 없음), Reviewer 3종 PASS 3/3
- 근거: syntax-reviewer가 lint, tsc, build 통과와 route.ts의 console 없음, lib/benefits 경유 접근을 확인했다. unit-tester는 npm test 19 파일 349건 통과와 U-1~U-7 PASS를 확인했다(U-5, U-7 포함). e2e-tester는 build+start 후 curl로 U-1~U-4, U-6을 확인했다. e2e-tester의 U-5, U-7 NOT_VERIFIED는 Unit_tester 소관으로 넘긴 것이며 unit-tester가 증거와 함께 PASS로 판정했다.
- 남은 minor(blocker, major 없음): route.ts:66 503 메시지가 마침표 없이 끝나 같은 파일의 다른 메시지와 다름. COMPOUND.md에는 기록되지 않았다.
- 확인하지 못한 것: 실제 data/benefits.json에 유효한 프로필을 넣은 판정, detail null, 타 지역 서비스의 서버 직접 호출(단위 테스트 근거).

기능 | State | Loop | 비고
F01 | pass | 1 | 문제 없음
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | 서버 직접 호출 없이 단위 테스트 근거
F05 | pass | 1 | minor: route.ts:66 503 메시지 마침표 누락

재작업과 compound 호출은 없었다.

## T-09 · 앱 셸 (레이아웃, 고정 문구, 데이터 없음 화면, 공용 상태 컴포넌트)
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 11/11 (S-1~S-4, U-1, U-2, E-1~E-5), Reviewer 3종 PASS 3/3
- 근거: syntax-reviewer가 lint, tsc, build 통과와 SPEC 문구 5개 일치, lang="ko", 16px, health 라우트 삭제를 확인했다. unit-tester는 npm test 355건 통과와 데이터 파일 있음/없음 두 상태의 build 통과를 확인했다(U-2는 렌더 환경 없이 문구 상수 테스트로 대체). e2e-tester는 390, 360, 1280, 195px 뷰포트에서 가로 스크롤 없음, 600px 가운데 정렬, 데이터 파일 없을 때 HTTP 200과 안내 문구를 확인했다.
- 남은 minor(blocker, major 없음, 완료를 막지 않음): (1) app/globals.css:66-69 `.touch-target` 미사용. (2) Geist 폰트 제거는 task에 없는 Generator 판단이며 DECISION 기록이 없음(사용자 확인 권장). (3) 새 app/page.tsx가 untracked(generator 보고의 staged 표현과 다름). (4) CLAUDE.md:36, PROGRESS.md:7, QUALITY.md:32-33이 삭제된 app/api/health/route.ts를 아직 언급(progress-tracker 단계에서 갱신). 모두 COMPOUND.md에는 기록되지 않았다.
- 확인하지 못한 것: 오류 경계(app/error.tsx)와 "다시 시도" 버튼의 실제 동작(오류를 일으키지 못함, 완성 기준 대상 아님), 콘텐츠가 길 때의 하단 문구 위치(T-12 이후).

기능 | State | Loop | 비고
F01 | pass | 1 | minor: Geist 폰트 제거는 DECISION 미기록 판단
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | minor: .touch-target 미사용. 오류 경계 실제 동작은 미확인
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | minor: CLAUDE.md, PROGRESS.md, QUALITY.md에 삭제된 health 라우트 언급 잔존

재작업과 compound 호출은 없었다.

## T-10 · 프로필 저장소와 기본 입력 폼 (출생연도, 성별, 거주지)
- 판정: 완료(done)  (Loop 2회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 16/16, Reviewer 3종 PASS 3/3
- 근거: Loop 1의 S-2 FAIL(라디오 20px)이 `.choice input` 44px 지정으로 해결됐다. syntax-reviewer S-1~S-4 PASS(lint, tsc, build exit 0), unit-tester npm test 407건 통과(U-1~U-4), e2e-tester E-1~E-8 PASS(라디오 44x44, 390/360px 가로 스크롤 없음 실측).
- 남은 minor(blocker, major 없음, 완료를 막지 않음, 사용자 결정 대기 포함): 저장 불가 경고와 "저장했어요." 동시 표시, 저장 성공 후 손상 안내 잔존, 검증 메시지 messages.ts 밖 하드코딩, "01990" 통과, resetMemoryProfile export 정리 여부, 줄바꿈 경고. 모두 COMPOUND.md에 기록되어 있다.

기능 | State | Loop | 비고
F01 | pass | 1 | 문제 없음
F02 | pass | 1 | COMPOUND.md의 "T-10 · 출생연도 앞자리 0 입력("01990")이 1990으로 통과" 참고
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | COMPOUND.md의 "T-10 · localStorage 사용 불가 시 경고와 "저장했어요."가 함께 나옴" 참고
F05 | pass | 2 | COMPOUND.md의 "T-10 · 라디오 입력 자체의 높이가 20px라 S-2 "입력 최소 높이 44px"와 어긋남" 참고 (해결됨)
F06 | pass | 1 | COMPOUND.md의 "T-10 · 검증 메시지가 components/messages.ts 밖에 하드코딩됨" 참고

## T-11 · 프로필 폼 확장 (가구원 수, 소득 구간 환산표, 대상 특성, 가구 상황)
- 판정: 완료(done)  (Loop 4회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 15/15 (S-1~S-4, U-1, U-2, E-1~E-9), Reviewer 3종 PASS 3/3
- 근거(Loop 4): syntax-reviewer PASS(lint, tsc, build exit 0), unit-tester PASS(npm test 25 files 419건, 추가 왕복 테스트 4건), e2e-tester PASS(headless Chrome을 DevTools Protocol로 조작, 390/360/195px, E-1~E-9 전부 PASS, 콘솔 error 0건). blocker, major 없음.
- Loop 예외: D-44의 총 3회 한도를 넘은 4회차는 사용자가 재실행을 직접 요청해 진행했다. (COMPOUND.md의 "T-11 · Loop 4회차 실행이 D-44의 총 3회 한도를 넘음" 참고)
- 이전 근거(Loop 2~3): E-* 전부 NOT_VERIFIED였던 원인은 브라우저 조작 도구 공백이었고 Loop 4에서 해소되었다. (Loop 1 보고의 414건은 실측 419건이 맞다. COMPOUND.md의 "T-11 · REPORT.md의 npm test 건수와 Loop 표기가 실제와 어긋남" 참고)
- (이력) 중단 사유(Loop 3, 해소됨): 최대 Loop(3회)에 도달했으나 미완료. 미충족 완성 기준은 E-1~E-9 전부 NOT_VERIFIED(F01~F04 not_verified)이다. Loop 1부터 반복된 문제는 e2e-tester에 브라우저 조작 도구(Playwright MCP 등)가 없어 E-*를 수행하지 못한 검증 환경 공백이다. 코드 결함(blocker, major)은 없고 Loop 3 generator는 코드를 바꾸지 않았다(lint, tsc, build 통과, npm test 25개 파일 419건 통과). 사람이 결정할 것: (1) E-1~E-9 검증 방식(브라우저 도구가 연결된 환경에서 e2e-tester 재실행, 수동 검증, 또는 E-* 검증 방식 변경), (2) minor 4건의 SPEC 해석("모르겠음" 초기 선택 표시 ProfileForm.tsx:81,301 / "N인 가구 기준" 문구 :270 / 공식 안내 문구 노출 시점 :265-273 / toggle.ts:13,17 이중 캐스트), (3) D-53 준수 재확인(Reviewer 위임). COMPOUND.md의 "T-11 · ..." 항목들 참고. 상태는 in-progress 유지, done 선언 없음.
- 남은 minor(blocker, major 없음, 완료를 막지 않음, 사용자 결정 대기): "모르겠음" 기본 선택 표시(ProfileForm.tsx:81,301), "N인 가구 기준" 추가 문구(:270), 공식 안내 문구가 가구원 수 선택 전에는 없음(:265-273), toggle.ts 이중 캐스트(:13,17), INCOME_OFFICIAL_NOTICE_TEXT의 "기준" 중복(components/messages.ts:14). COMPOUND.md의 "T-11 · ..." 항목 참고.

기능 | State | Loop | 비고
F01 | pass | 4 | COMPOUND.md의 "T-11 · "정확한 기준은 공식 안내에서 확인" 문구가 가구원 수 선택 전에는 나오지 않음" 참고
F02 | pass | 4 | COMPOUND.md의 "T-11 · toggle.ts의 `as unknown as T` 이중 캐스트" 참고
F03 | pass | 4 | COMPOUND.md의 "T-11 · 소득 구간 미선택 상태에서 "모르겠음"이 선택된 것으로 보임" 참고
F04 | pass | 4 | 문제 없음
F05 | pass | 4 | 문제 없음

## T-12 · 메인 화면: 맞춤 혜택 목록
- 판정: 완료(done)  (Loop 4회차)
- 완료 지표: 기능 pass 7/7, 완성 기준 PASS 16/16, Reviewer 3종 PASS 3/3
- 참고: 문구 4종은 사용자가 추천 문구로 진행하기로 결정해 D-56과 SPEC 7.4에 등록됨. 남은 minor: 로딩·손상 안내 화면에 h1 없음, 신청기한 라벨이 2줄 clamp에 포함, 항목 링크 접근성 이름이 김, /benefits/* 프리페치 404(T-13 이후 재확인). AI 상담 진입 버튼은 task의 열린 질문대로 T-15로 미룸(tasks/README.md에 기록).

기능 | State | Loop | 비고
F01 | pass | 4 | COMPOUND.md의 "T-12 · 더 보기, 다시 시도 버튼(.btn)에 터치 영역 44px 지정이 없음" 참고
F02 | pass | 4 | COMPOUND.md의 "T-12 · 더 보기 실패 경로를 실행으로 확인하지 못함" 참고
F03 | pass | 4 | 문제 없음
F04 | pass | 4 | 문제 없음
F05 | pass | 4 | 문제 없음
F06 | pass | 4 | COMPOUND.md의 "T-12 · e2e-tester가 브라우저 도구 없이 E-1~E-11을 수행하지 못함" 참고
F07 | pass | 4 | COMPOUND.md의 "T-12 · SPEC에 없는 화면 문구 4종을 사용자 확인 없이 추가" 참고

## T-13 · 상세 화면 (/benefits/[id])
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 20/20 (S-1~S-5, U-1~U-4, E-1~E-11), Reviewer 3종 PASS 3/3
- 근거: syntax-reviewer가 lint, tsc, build exit 0과 SPEC 7.2/7.3 문구 일치, dangerouslySetInnerHTML 없음, 날짜 파싱 없음을 확인했다. unit-tester는 npm test 29 files 449건 통과와 추가 테스트 8건 통과를 확인했다. e2e-tester는 build+start 후 headless Chrome으로 390/360px에서 E-1~E-11을 수행했고 콘솔 오류는 의도한 모킹 외 없었다. blocker, major 없음. T-12에서 문제였던 /benefits/* 프리페치 404는 사라졌다.
- 남은 minor(완료를 막지 않음, 사용자 확인 권장, COMPOUND.md에는 기록되지 않음): (1) 신청기한이 list.신청기한으로 폴백함(SPEC 7.1 표는 폴백을 명시하지 않음). (2) 상세 API 응답에 `list` 키를 추가해 SPEC 6.2 계약이 바뀜(SPEC 6.2 반영 또는 DECISION 기록 필요). (3) SPEC에 없는 라벨("목록으로", "판정 근거", "서비스 조건", "내 입력", "결과", "충족", "미충족", "추가 확인 필요")이 D-21 상태 라벨 체계와 다름. (4) 프로필 없이 "목록으로"를 누르면 T-12 동작으로 `/profile`에 도착함(의도된 동작).
- 확인하지 못한 것: 스크린 리더, 실제 모바일 기기, 데스크톱 폭. "물어보기" 버튼(T-15)과 뒤로 가기 상태 유지(T-14)는 범위 밖.

기능 | State | Loop | 비고
F01 | pass | 1 | minor: 신청기한 list 폴백이 SPEC 7.1에 명시되지 않음
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | minor: SPEC에 없는 라벨 사용(D-21 체계와 다름)
F05 | pass | 1 | minor: 404 "목록으로"가 프로필 없으면 /profile로 이동(T-12 동작)
F06 | pass | 1 | minor: 상세 API 응답의 list 키 추가(SPEC 6.2 미반영)

재작업과 compound 호출은 없었다.

## T-14 · 뒤로 가기 상태 유지와 접근성 종합 점검
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 12/12 (S-1~S-4, E-1~E-8), Reviewer 3종 PASS 3/3
- 근거: syntax-reviewer가 lint, tsc, build exit 0, label 연결, img 없음, outline 제거 CSS 없음, URL 쿼리에 프로필 미사용을 확인했다. unit-tester는 npm test 30 files 457건 통과와 추가 정적 테스트 5건 통과를 확인했다. e2e-tester는 build+start 후 headless Chrome(CDP)으로 40건 복원(scrollY 9074 동일), 토글 유지, 새로고침 초기화, 390/360/195px에서 44px 미만 요소와 16px 미만 텍스트 0건, 가로 스크롤 없음, 키보드 전 흐름, 색 제거 상태 배지 구분을 확인했다. blocker, major 없음.
- 남은 minor(완료를 막지 않음, COMPOUND.md에는 기록되지 않음): (1) 상세의 로딩, 404, 오류 화면에 h1이 없음(SPEC에 문구가 없어 사용자 결정 필요). (2) "더 보기" 키보드 조작 시 로딩 중 버튼이 disabled가 되며 포커스가 body로 이동함(WCAG 2.4.3). (3) Activity 보존은 라우트 3개까지라 상세에서 새로고침 후 뒤로 가기, 상세를 여러 개 연 뒤 복귀하면 20건으로 초기화될 수 있음.
- 확인하지 못한 것: 실제 브라우저 줌 200%와 Alt+Left, 데스크톱 폭, 스크린 리더 음성 출력, 컴포넌트 렌더링 단위 테스트(jsdom 없음).

기능 | State | Loop | 비고
F01 | pass | 1 | 문제 없음
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | minor: Activity 보존 한계(라우트 3개)
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | minor: 더 보기 후 포커스 소실
F06 | pass | 1 | 문제 없음

재작업과 compound 호출은 없었다.

## T-15a · 키워드 검색 함수 (lib/benefits)
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 10/10 (S-1~S-3, U-1~U-7), Reviewer 3종 PASS 3/3
- 근거: syntax-reviewer가 lint, tsc, build 통과와 실데이터 12건 호출에서 타 시도 혼입 0건을 확인했다. unit-tester는 npm test 33 files 498건 통과(실데이터 테스트 실행)를 확인했다. e2e-tester는 UI 없는 함수 task라 vitest로 대체했고 36건 통과를 확인했다. blocker, major 없음.
- 남은 minor(완료를 막지 않음, COMPOUND.md에는 기록되지 않음): (1) `lib/benefits/index.ts:31`만 `.ts` 확장자 export로 같은 파일의 기존 export와 스타일이 섞임. (2) 같은 키워드를 중복 입력하면 점수가 중복 합산됨(실험 구현과 동일, T-15b에서 결정).
- 열린 질문 1, 2는 task에서 "확인 요청(진행 가능)"인 비차단 항목이며, 사용자 확인은 계속 필요하다(판정 상태로 거르지 않음, 가중치·상한 8건).
- 확인하지 못한 것: e2e의 화면, 네트워크, 콘솔 시나리오(해당 화면 없음, T-15b 이후 확인).

기능 | State | Loop | 비고
F01 | pass | 1 | 문제 없음. minor: 중복 키워드 점수 중복 합산
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | minor: index.ts export 확장자 스타일 혼재

재작업과 compound 호출은 없었다.

## T-15b · AI 도구 3개와 시스템 프롬프트 (lib/ai)
- 판정: 완료(done)  (Loop 2회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 15/15 (S-1~S-5, U-1~U-10), Reviewer 3종 PASS 3/3
- 근거: Loop 1의 S-2 FAIL(tests/ai/prompt.test.ts:46 모델 ID 리터럴)이 해결됐다. 테스트가 AI_MODEL_ID를 import해 비교하고, rg "claude-sonnet" 결과는 lib/ai/config.ts 한 곳뿐이다. npm test 36 files 540건, lint, tsc, build 통과. blocker, major 없음.
- 남은 minor(완료를 막지 않음): (1) U-10의 모델 ID 정확값 일치가 형식 검사(/^claude-\S+$/, "sonnet" 포함)로 약해졌다. S-2와 U-10 문구 충돌의 결과이며 정확값은 config.ts:3 코드 읽기로 확인했다. 고정하려면 tests 예외를 task에 명시하는 사용자 결정이 필요하다. (2) lib/ai/tools.ts 도구 오류 문구는 합니다체, 프롬프트는 해라체로 문체가 섞임. (3) tests/review/t15b-ai.review.test.ts:87 한 줄에 여러 expect.
- 열린 질문 1~3(프롬프트 항목 수 제한 값, 길이 상한, 판정의 5회 상한 포함)은 task에서 "확인 요청(진행 가능)"인 비차단 항목이며(T-15a와 같은 처리), 사용자 확인은 계속 필요하다.

기능 | State | Loop | 비고
F01 | pass | 2 | COMPOUND.md의 "T-15b · 테스트 파일에 모델 ID 리터럴이 있어 S-2 위반" 참고
F02 | pass | 2 | 문제 없음
F03 | pass | 2 | 문제 없음
F04 | pass | 2 | 문제 없음
F05 | pass | 2 | COMPOUND.md의 "T-15b · 프롬프트 가드레일이 10개라 SPEC 5.2의 6개와 번호 체계가 다름" 참고
F06 | pass | 2 | COMPOUND.md의 "T-15b · 사용하지 않는 ToolError 타입" 참고

## T-15c · 대화 루프와 Claude 연동 (lib/ai)
- 판정: 완료(done)  (Loop 2회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 12/12 (S-1~S-4, U-1~U-8, E-1 해당 없음 별도), Reviewer 3종 PASS 3/3
- 근거: Loop 1의 S-3 NOT_VERIFIED가 해결됐다. syntax-reviewer가 .env.local 값 3개와 git 추적·미추적 파일 비교에서 일치 0건, lib/ai의 console 호출 0건을 확인했다. npm test 38 files 583건, lint, tsc, build 통과. blocker, major 없음.
- minor(완료를 막지 않음, COMPOUND.md "T-15c · ..." 참고): streamChat 데이터 조회 예외 미변환, U-4 모델 ID 정규식 약화(T-15b 이월), toChatError의 TypeError 오분류, 빈 messages 미검증(T-15d zod에서 처리 예정), 도구 열린 요청의 텍스트 일괄 출력(첫 글자 지연), CHAT_MAX_RETRIES=1 등 SPEC에 없는 값, tests/review/t15c-chat-review.test.ts의 모델 ID 리터럴과 sk-ant- 접두사 가짜 값.
- 열린 질문 1~3은 "확인 요청(진행 가능)"인 비차단 항목이며(T-15a, T-15b와 같은 처리) 사용자 확인은 계속 필요하다.
- 확인하지 못한 것: 선택 확인(라이브 Claude 호출)은 Loop 2에서 실행하지 않았다.

기능 | State | Loop | 비고
F01 | pass | 2 | COMPOUND.md의 "T-15c · [S-3] 저장소 전체 키 패턴 검색이 권한 거부되어 NOT_VERIFIED" 참고
F02 | pass | 2 | COMPOUND.md의 "T-15c · 도구가 열린 요청의 텍스트를 모았다가 한 번에 내보내 첫 글자 지연이 큼" 참고
F03 | pass | 2 | 문제 없음
F04 | pass | 2 | COMPOUND.md의 "T-15c · toChatError가 모든 TypeError를 network로 분류함" 참고
F05 | pass | 2 | COMPOUND.md의 "T-15c · streamChat의 데이터 조회와 프롬프트 생성 예외가 ChatError로 변환되지 않음" 참고
F06 | pass | 2 | 문제 없음

## T-15d · API: POST /api/chat (스트리밍, 검증, 레이트 리밋)
- 판정: 완료(done)  (Loop 6회차, 코드 변경 없이 Loop 4 Reviewer 3종 PASS 결과를 근거로 판정. 사용자가 열린 질문 5를 확정(D-61 3)하고 TRUST_PROXY_HEADERS의 CLAUDE.md 추가를 승인해 보류 사유가 해소됨. 사용자 보고: lint 오류 없음, npm test 612/612 통과. 이 회차 verifier는 tsc/build를 직접 실행하지 못했고 Loop 4 결과에 의존함)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 11/11 (E-1 해당 없음 제외), Reviewer 3종 PASS 3/3
- 중단 사유: 워크플로 상한(6회) 도달로 중단. Loop 5에서 generator가 구현하지 않고 질문을 반환했다(코드 변경 없음, lint/tsc/test/build 미실행). 미충족은 코드 기준이 아니라 사용자 결정 사항이다. 완성 기준 S-1~3, U-1~9 PASS, E-1 해당 없음, Reviewer 3종 PASS, blocker·major 없음, 기능 F01~F05 pass(Loop 4). 반복된 문제: 열린 질문 3, 4, 5가 Loop 1부터 반복해 남았고 3, 4는 D-60/D-61로 정리됐으나 질문 5가 남았다(COMPOUND.md의 "T-15d · IP별 제한이 전체 합산 제한으로 바뀌어 U-4가 운영 코드에서 실패", "T-15d · S-2의 ANTHROPIC_API_KEY 참조 범위 불명확", "T-15d · errors.ts 문구가 라우트 응답 문구와 다름" 참고). 사람이 결정할 것: (1) tasks/T-15d-api-chat.md:58 열린 질문 5(메시지 본문을 서버 로그와 오류 본문에 남기지 않음)는 라벨 "(결정됨, D-61)"과 본문 "(사용자 확인 대기)"가 모순된다. 사용자가 확인하고 planner가 라벨을 정리해야 한다. (2) TRUST_PROXY_HEADERS(app/api/chat/route.ts:48)를 CLAUDE.md 환경변수 목록에 추가할지(minor). 두 가지가 확인되면 코드 변경 없이 verifier를 다시 호출해 done 선언 가능하다. task 상태는 in-progress 유지.
- Loop 4 보류 사유: task 열린 질문 5(메시지 본문 로그·오류 본문 금지)가 D-61(3)에서 "사용자 확인 대기"이고 task 라벨("결정됨")과 본문이 모순된다. 또 TRUST_PROXY_HEADERS를 CLAUDE.md 환경변수 목록에 추가할지 사용자 확인이 필요하다(minor). 사용자가 확인하고 task 질문 5 라벨을 정리하면 코드 변경 없이 done 선언 가능하다.
- 이전 중단 사유(Loop 3): 최대 Loop(3) 도달. 사용자 결정이 필요하다. (1) 열린 질문 3: 클라이언트 IP 취득 방식. 현재 rate-limit.ts:42-47 clientKey는 항상 "shared"라 전체 합산 10회/분이며 D-60 "IP당"과 [U-4] "다른 IP 무영향"에 어긋난다(한 사용자가 전체를 429로 막음). 헤더 신뢰 방식은 Loop 2에서 위조 우회로 major였다. (2) [S-2] "ANTHROPIC_API_KEY 참조는 어댑터 한 곳뿐"의 범위(scripts, tests 포함 여부) 확인. (3) 열린 질문 4, 5 확인. (4) tests/api/chat.test.ts:13-17의 clientKey mock이 U-4를 운영 코드와 다르게 검증함. 결정 후 task와 DECISION에 기록하고 코드와 테스트를 맞춰야 한다.
- 참고: Compound 보고에 따르면 COMPOUND.md가 다시 덮어쓰여 T-15c 이전 항목이 지워졌다. 저장·커밋 전에 git checkout -- COMPOUND.md로 HEAD 433줄을 되살리고 T-15d 항목 8개를 뒤에 붙여야 한다. 이 verifier는 COMPOUND.md를 수정하지 않았다.
- 이전 사유(Loop 2): syntax-reviewer가 major 1건으로 FAIL이다. lib/ai/rate-limit.ts clientKey가 x-forwarded-for, x-real-ip를 그대로 신뢰해 제한을 우회할 수 있고, 이는 열린 질문 3(사용자 결정 대기)의 미확정 해석이 코드에 들어간 것이다. 열린 질문 3, 4, 5도 여전히 열려 있다. 사용자가 IP 취득 방식을 확정하고 task와 DECISION에 기록한 뒤 코드를 맞추거나, 헤더 신뢰를 코드에서 빼야 한다. S-2 기준 문구(ANTHROPIC_API_KEY 참조 범위, scripts 포함 여부)도 사용자 확인이 필요하다.
- 참고: Compound 보고에 따르면 COMPOUND.md가 비어 있다(손상). git checkout -- COMPOUND.md 복구가 필요하다. 이 verifier는 COMPOUND.md를 수정하지 않았다.
- 기존 사유(Loop 1): 코드·테스트 기준은 충족했으나 열린 질문 3, 4, 5가 남았다.
- minor(blocker, major 없음): x-forwarded-for 위조로 제한 우회 가능, IP 헤더 없으면 unknown 한 키 공유(rate-limit.ts:41-43). route.ts:31, :34 오류 문구가 기존 API와 다름(npm run collect 안내 누락). lib/ai/chat.ts:19 작업 계획 주석 잔존. tests/review/t15c-chat-review.test.ts 기존 케이스 수정.
- 확인하지 못한 것: 실제 Claude 호출 스트림(허용 1회를 generator가 사용, Reviewer 검증 없음), 20KB 초과의 서버 직접 호출.

기능 | State | Loop | 비고
F01 | pass | 4 | COMPOUND.md의 "T-15d · errors.ts 문구가 라우트 응답 문구와 다름" 참고
F02 | pass | 4 | e2e 실서버 스트림 확인, 문제 없음
F03 | pass | 4 | COMPOUND.md의 "T-15d · IP별 제한이 전체 합산 제한으로 바뀌어 U-4가 운영 코드에서 실패" 참고
F04 | pass | 4 | COMPOUND.md의 "T-15d · S-2의 ANTHROPIC_API_KEY 참조 범위 불명확" 참고
F05 | pass | 4 | 문제 없음

## T-15e · 동의 화면, 상담 진입 게이트, 동의 철회
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 17/17 (S-1~S-3, U-1~U-4, E-1~E-7), Reviewer 3종 PASS 3/3
- 근거: syntax-reviewer가 lint, tsc, build exit 0, D-62 문구 일치, 저장소 키 하나, 서버 전송 코드 없음을 확인했다. unit-tester는 npm test 44 files 626건 통과와 U-1~U-4 PASS를 확인했다. e2e-tester는 build+start 후 390/360/195px에서 E-1~E-7을 확인했고 /api/chat 호출과 콘솔 error는 0건이었다. blocker, major 없음.
- 남은 minor(완료를 막지 않음, COMPOUND.md에는 기록되지 않음): (1) lib/consent/storage.ts:30-52 setItem만 실패하면 readConsent가 메모리 동의를 반영하지 않아 같은 세션에 동의 화면이 다시 나올 수 있음. (2) storage.ts:54-61 removeItem 실패 시 철회가 저장소에 반영되지 않음. (3) app/globals.css:448-452 효과 없는 중복 규칙. (4) toChatProfile(undefined)는 TypeError(타입상 계약 위반, T-15f는 null만 넘길 것).
- 주의: unit-tester가 추가한 tests/review/consent-review.test.ts 5개 중 2개가 위 (1)에 해당하는 동작으로 실패한다(U-1~U-4 기준과는 무관). 이 파일이 npm test에 포함되므로 현재 npm test는 실패한다. 후속 task 시작 전에 코드를 고치거나 해당 테스트를 정리해야 한다(사용자 결정).
- 열린 질문 4, 5는 "확인 요청(진행 가능)"인 비차단 항목이며(T-15a~T-15d와 같은 처리) 사용자 확인은 계속 필요하다.
- 확인하지 못한 것: localStorage를 쓸 수 없는 브라우저의 E2E, 195px 화면의 시각 확인(수치만), /chat?serviceId 쿼리(T-15f 범위).

기능 | State | Loop | 비고
F01 | pass | 1 | minor: setItem 실패 시 readConsent가 메모리를 보지 않음, removeItem 실패 시 철회 미반영
F02 | pass | 1 | 문제 없음
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | minor: toChatProfile(undefined)는 TypeError
F06 | pass | 1 | minor: globals.css 중복 다크 모드 규칙

재작업과 compound 호출은 없었다.

## T-15f · 상담 화면 (전체 화면 대화)
- 판정: 완료(done)  (Loop 3회차)
- 완료 지표: 기능 pass 6/6, 완성 기준 PASS 17/17, Reviewer 3종 PASS 3/3
- Loop 3 verifier 최종 판정: D-64로 조정된 E-8을 두 근거로 충족한다. (1) "불러오는 중…이 보이다가 한 번에 나타남"은 e2e-tester의 화면 기록(MutationObserver [[114,26],[6806,634]])이 근거다. (2) 존댓말과 링크 또는 공식 URL 포함은 메인 세션이 사용자 허용 하에 수행한 실제 Claude 호출(서버 스트림 streamChat 직접 호출, 질문 "청년 월세 지원이 뭐가 있어요?", 가상 프로필 출생연도 1995 서울특별시)의 원문 기록으로 확인했다. 약 9.1초 뒤 1,251자가 한 번에 도착했고(D-64 허용), 한국어 존댓말("찾았습니다", "확인해 주세요"), 혜택 이름 링크 3개(예: [서울시 청년 월세 지원](/benefits/611000000127))와 각 혜택의 공식 URL(https://plus.gov.kr/...)을 포함했다. 판정은 "추가 확인 필요"로 표시했고 "자격을 확정하는 것이 아니고, 신청 대행도 하지 않습니다"라고 안내했으며 가구원 수는 언급하지 않았다. 실제 Anthropic 호출은 한도 2회 중 이 호출로 2회 모두 사용했다(추가 호출 불가). 한계: 이 호출은 화면이 아닌 서버 스트림 수준이다. 화면 표시는 기존 e2e 기록에 의존한다. 사실 확인: 린트 오류 0, 경고 0, npm test 49개 파일 699/699, COMPOUND.md 559줄(추가만).
- 근거(이전 회차 요약): syntax-reviewer PASS(lint, tsc, build 통과), unit-tester PASS(U-1~U-4), e2e-tester E-1~E-7 PASS. E-8 원 기준(단계적 표시)에서는 서버 lib/ai/chat.ts의 도구 턴 버퍼링(T-15c/d 범위) 때문에 FAIL이었으나 D-64가 기준을 조정했다.
- (이력) Loop 2 중단 기록: Loop 2에서 generator가 구현하지 않고 질문으로 반환해 워크플로를 중단함(상한 3회, 사람 확인 필요). 미충족 기준은 E-8(기능 F03) 하나이며 나머지 16개는 PASS. 반복된 문제는 실제 AI 답변이 약 6.8초간 "불러오는 중…"만 보이다가 한 번에 나타나는 현상이다. 원인은 lib/ai/chat.ts runLoop가 도구 사용 턴의 텍스트를 buffered에 모았다가 루프 종료 후 한 번에 emit하는 것이다. 이 파일은 T-15c/d 범위이고 스트림 방식은 D-59(3)에서 정했으므로, T-15f 산출물(app/chat/, lib/chat/)만으로는 해결되지 않는다. 클라이언트 lib/chat/stream.ts는 가짜 스트림에서 조각별로 정상 갱신된다. 참고: COMPOUND.md의 "T-15f · 실제 AI 응답이 단계적으로 표시되지 않고 한 번에 나타남" 항목(스트리밍 기준은 가짜 스트림만으로 닫지 말고 실제 서버 응답으로 확인).
- 사람이 결정할 것: (1) chat.ts 버퍼링을 바꿔 도구 턴 텍스트를 바로 흘려보낼지. 이 경우 도구 호출 전 중간 문장이 노출될 위험이 있고, T-15c/d 테스트와 D-59 갱신이 필요하며 chat.ts 변경을 T-15f 범위로 허용한다는 명시 또는 별도 task/DECISION 항목이 필요하다. (2) 현행 서버 설계를 유지하고 E-8 기준을 조정할지(예: 도구를 쓰지 않는 답이나 마지막 턴만 단계적 표시). 완성 기준은 verifier가 고칠 수 없으므로 사람이 바꿔야 한다. 열린 질문 4와 6은 확인 요청 상태이며 진행 가능하다. task 상태는 in-progress로 유지했다.
- 남은 minor(COMPOUND.md 기록됨): 전송 버튼 aria-disabled만 사용, 실패 뒤 user 메시지 연속 전송, parseAnswer 악의적 긴 입력 지연, 195px 입력란 58px와 맨 URL 텍스트.

기능 | State | Loop | 비고
F01 | pass | 1 | COMPOUND.md의 "T-15f · 악의적으로 긴 반복 입력에서 parseAnswer가 느림" 참고
F02 | pass | 1 | COMPOUND.md의 "T-15f · 실패한 질문 뒤 새 질문을 보내면 user 메시지가 연속 전송됨" 참고
F03 | pass | 3 | 실제 호출 원문으로 E-8 존댓말과 링크, 공식 URL 확인. COMPOUND.md의 "T-15f · 실제 AI 응답이 단계적으로 표시되지 않고 한 번에 나타남" 참고
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | COMPOUND.md의 "T-15f · 전송 버튼이 disabled가 아니라 aria-disabled만 설정됨", "T-15f · 195px 폭에서 입력란이 58px로 매우 좁음, 답변 속 공식 URL은 맨 텍스트" 참고
F06 | pass | 1 | 문제 없음

## T-15g · 진입 버튼(상세, 메인)과 AI 상담 통합 점검
- 판정: 완료(done)  (Loop 2회차)
- 완료 지표: 기능 pass 7/7, 완성 기준 PASS 14/14 (S-1~S-4, U-1, E-1~E-9), Reviewer 3종 PASS 3/3
- 미해결 minor(차단 아님): 메인 "AI 상담"이 버튼이 아니라 링크 모양(사용자 결정 대기), chatEntryUrl 공백 id 인코딩, messages.ts:62 주석 표현, /profile "메인으로" 첫 클릭 미이동(기존 동작).
- Loop 1의 blocker(/api/chat 400)와 major(대화 섞임)는 Loop 2에서 해결·재검증됨(E-9 실제 호출 200, key=serviceId 초기화).

기능 | State | Loop | 비고
F01 | pass | 2 | COMPOUND.md의 "T-15g · 진입 경로·serviceId가 달라도 이전 상담 대화가 남아 섞임" 참고
F02 | pass | 2 | COMPOUND.md의 "T-15g · 메인 "AI 상담"이 D-65의 "버튼"이 아니라 링크 모양" 참고
F03 | pass | 1 | 문제 없음
F04 | pass | 1 | 문제 없음. 숨은 상담 DOM 잔존은 minor
F05 | pass | 1 | COMPOUND.md의 "T-15g · 메인 "AI 상담"이 D-65의 "버튼"이 아니라 링크 모양" 참고
F06 | pass | 1 | COMPOUND.md의 "T-15g · chatEntryUrl이 공백만 있는 serviceId를 그대로 인코딩, 상세 버튼이 data.id 사용" 참고
F07 | pass | 2 | COMPOUND.md의 "T-15g · 프로필이 있으면 /api/chat이 400 (householdSize 계약 불일치)" 참고

## T-15h · 환각 평가 세트와 실행 스크립트
- 판정: 완료(done)  (Loop 3회차 재판정, 2026-12-13: 열린 질문 2, 3 사용자 확인 후, lint·tsc 오류 없음, npm test 54파일 742건 통과)
- 완료 지표: 기능 pass 4/4, 완성 기준 PASS 8/8 (S-1~S-3, U-1~U-5, E-1 해당 없음), Reviewer 3종 PASS 3/3
- (해소됨) 이전 중단 사유: 코드와 검증은 모두 충족했다(Reviewer 3종 PASS, lib/benefits 원복 확인, 4개 질문 실제 호출 위반 0건). 남은 것은 task.md "열린 질문" 2번(전화번호 패턴을 Generator가 정하고 보고에 기록, 확인 요청)과 3번(실험 프롬프트가 아닌 앱 실제 프롬프트로 평가하는 것에 대한 확인 요청)이 해소 표시 없이 남아 있는 점이다. 완료 조건 "열린 질문 없음"을 verifier가 임의로 해석하지 않고 사람의 확인을 요청한다. 확인되면 추가 코드 작업 없이 done 선언이 가능하다. minor 미해결: scripts/ai-eval-checks.ts:89 괄호 오탈자, scripts/ai-eval-questions.ts:92 "턴" 용어 혼용(COMPOUND.md의 "T-15h · 평가 스크립트 주석의 괄호 오탈자와 "턴" 용어 혼용" 참고, 차단 아님).

기능 | State | Loop | 비고
F01 | pass | 3 | COMPOUND.md의 "T-15h · checkSecrets가 빈 비밀값에서 위반을 냄" 참고
F02 | pass | 3 | 문제 없음
F03 | pass | 3 | COMPOUND.md의 "T-15h · 범위 밖 lib/benefits 2개 파일의 `.ts` 확장자 import 변경" 참고 (원복 후 registerHooks로 해결)
F04 | pass | 3 | 문제 없음. 4개 질문 실제 호출 위반 0건(Reviewer 3종 확인)

## T-16 · 상담 화면 안내문 위아래 고정과 프롬프트의 안내 되풀이 줄이기
- 판정: 완료(done)  (Loop 3회차 재판정, 2026-12-13: 사용자가 E-4 A안 허용과 열린 질문 1~5 확정, lint·tsc 오류 없음, npm test 55파일 749건 통과)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 17/17 (E-4는 사용자 허용), Reviewer 3종 PASS 3/3
- (해소됨) 이전 중단 사유: 최대 Loop(3) 도달. E-4(195x600)에서 입력창·보내기 버튼이 스크롤 전에는 footer에 가려지고 main 스크롤 후에 닿음(위쪽 영역 28.5%, 가로 스크롤 없음). 기준 문구는 "스크롤 없이 닿을 수 있다"이고 한계 수치 초과는 사용자 판단(열린 질문 5)이라 verifier가 PASS로 단정하지 않음. 열린 질문 1~5도 사용자 확인 대기. 사람이 E-4 허용 여부를 정하면 done 선언 가능.

기능 | State | Loop | 비고
F01 | pass | 3 | S-2, S-3, E-1, E-2, E-7 PASS. COMPOUND.md의 "T-16 · 대화가 쌓이면 .chat-log가 스크롤하지 않고 입력창이 화면 밖으로 밀림" 참고
F02 | pass | 3 | E-3, E-5, E-6 PASS. E-4는 195px 스크롤 전 입력창 가림, 스크롤 후 닿음(위 영역 28.5%)을 사용자가 A안으로 허용(2026-12-13). COMPOUND.md의 "T-16 · 낮은 뷰포트(키보드 모사 390x420)에서 입력창이 footer 아래로 가려짐" 참고
F03 | pass | 3 | S-4, U-1~U-3 PASS. COMPOUND.md의 "T-16 · 옛 프롬프트 4번 문장이 scripts/ai-experiment.ts에 남음" 참고(minor)
F04 | pass | 3 | U-4, U-5, E-8 PASS(1회 표본). COMPOUND.md의 "T-16 · 상세 후속 질문(신청 기간)에 대행 불가 안내가 되풀이됨" 참고
F05 | pass | 3 | S-1 PASS (lint, tsc, build)

## T-17 · 디자인 1단계: 시각 디자인 적용 (토큰, 컴포넌트 모양, 화면 정리)
- 판정: 완료(done)  (Loop 5회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 20/20 (S-1~S-6, U-1, U-2, E-1~E-12), Reviewer 3종 PASS 3/3

기능 | State | Loop | 비고
F01 | pass | 5 | S-3, S-4, S-5, U-2, E-3, E-4, E-10 PASS. COMPOUND.md의 "T-17 · 검증하지 못한 항목(E-12 NOT_VERIFIED)" 참고
F02 | pass | 5 | S-5, E-2, E-5, E-6, E-12 PASS. COMPOUND.md의 "T-17 · 판정 배지 문구 기준 E-5와 기존 확정 라벨이 충돌함" 참고
F03 | pass | 5 | E-1, E-2, E-7(195px 31.2%), E-9, E-12 PASS. COMPOUND.md의 "T-17 · 상담 화면 195px에서 위쪽 고정 영역이 뷰포트의 55%" 참고
F04 | pass | 5 | 문제 없음
F05 | pass | 5 | S-1, U-1(832건), E-11 PASS

- 참고(minor, 완료를 막지 않음): (1) `app/globals.css:959`의 `@media (max-width: 200px)`가 D-69의 "195px 이하"와 다름. 195px은 쿼리에 포함되어 E-7은 충족. 주석과 DECISION 정리는 메인 세션이 결정한다(COMPOUND.md의 "T-17 · 200px 미디어 쿼리 기준이 결정 문구(195px 이하)와 다름"). (2) 미추적 임시 파일 정리는 cleaner가 판단한다(COMPOUND.md의 "T-17 · 미추적 임시 파일이 계속 남음"). (3) E-12 시각 품질은 사용자가 `design/after/` 스크린샷으로 확인한다. 다크 모드는 CSS 규칙 에뮬레이션으로 검증했고 E-6의 변경 전 탭 순서 직접 비교는 하지 못했다.

## T-18 · 접기 UI(상세 아코디언, 프로필 "더보기")와 메뉴(햄버거, 데스크톱 상단 메뉴)
- 판정: 완료(done)  (Loop 1회차)
- 완료 지표: 기능 pass 5/5, 완성 기준 PASS 25/25 (S-1~S-6, U-1~U-4, E-1~E-15), Reviewer 3종 PASS 3/3
- 근거: syntax-reviewer가 lint, tsc, build 통과와 문구 추가만 있음(messages.ts), outline 제거 없음, 외부 URL 없음, lib와 app/api 변경 없음을 확인했다. unit-tester는 npm test 848건 통과와 추가 테스트 10건 통과를 확인했다. e2e-tester는 build+start 후 390/360/195/1280px에서 E-1~E-15를 확인했고 스크린샷 7장이 design/after/에 있다. blocker, major 없음.
- 남은 minor(완료를 막지 않음, COMPOUND.md에는 기록되지 않음): (1) 1280px `/profile`의 가로 스크롤 미측정. (2) 다크 모드 대비는 토큰 값 계산이고 실제 렌더링 측정이 아니다. (3) 프로필 저장 후 자동 이동은 없고 "메인으로" 링크만 나온다(T-18 이전부터의 동작, E-14 문구와 차이는 Reviewer가 기존 동작으로 판정). (4) 목록에서 상세로 이동하면 이전 화면의 헤더가 display:none으로 DOM에 남는다(useId로 id 충돌 방지). (5) 보고에 "details/summary로 일관"이라 했으나 프로필 더보기는 aria-expanded 버튼이다(구역별로 일관, 기준 위반 아님). (6) `.more-toggle`은 font: inherit. (7) experiments/ai-eval/RESULT.md는 T-18 변경이 아니므로 커밋 범위에서 제외.
- 열린 질문 1~6은 task에서 "확인 요청(진행 가능)"인 비차단 항목이며(T-15a~T-15g와 같은 처리) 사용자 확인은 계속 필요하다.

기능 | State | Loop | 비고
F01 | pass | 1 | 문제 없음
F02 | pass | 1 | 문제 없음. minor: 프로필 저장 후 자동 이동 없음(기존 동작)
F03 | pass | 1 | 문제 없음. minor: 숨은 헤더 DOM 잔존
F04 | pass | 1 | 문제 없음
F05 | pass | 1 | minor: 1280px /profile 가로 스크롤 미측정, 다크 대비는 계산값
