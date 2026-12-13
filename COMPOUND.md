# COMPOUND
Reviewer가 찾은 문제와 해결 과정을 task별로 기록해 같은 문제의 반복을 막는 Feedback Loop 문서.

## T-02 · 캐시 키가 mtime 하나라 간헐 실패
- Task#: T-02
- Function#: FR-02
- ERROR: Loop 1에서 리뷰 테스트 '캐시 후 파일 삭제 -> Missing, 복구 후 재로딩'(tests/review/benefits-load.review.test.ts)이 간헐적으로 실패했다.
- WHY: 캐시 키가 `mtimeMs` 하나였다. 파일을 지우고 같은 mtime으로 다시 쓰면 변경을 감지하지 못했다(generator 보고). 파일 변경 감지를 mtime 하나에 의존하면 같은 시각의 재작성을 놓친다.
- FIX: lib/benefits/load.ts의 캐시 키를 `mtimeMs:ctimeMs:size:ino` 조합 문자열(`sig`)로 바꿨다(load.ts:46). 5행 주석도 쓰기 경로(collect-core.ts의 임시 파일 작성 후 rename)와 맞게 고쳤다. Loop 2에서 unit-tester가 `vitest run`을 총 9회 반복해 모두 94/94 통과했고 해당 테스트도 실패하지 않았다. syntax-reviewer의 1회 실행도 94개 통과. Loop 3에서도 코드 변경 없이 unit-tester가 94 passed / 0 failed, 리뷰 테스트 10개 통과를 다시 확인했다. 남은 한계: ino와 ctime이 재작성 시 바뀐다는 가정은 Windows NTFS에서만 확인했고 다른 파일시스템은 확인하지 못했다(unit-tester minor).

## T-02 · verifier 전용 기능별 state를 task 파일에 선기록
- Task#: T-02
- Function#: FR-02
- ERROR: tasks/T-02-benefits-data-module.md:36-41의 "기능별 state" 표에 F01~F04가 `pass`, Loop `1`로 기록되어 있다. verifier의 Loop 2 검증 전에 채워졌고 git diff에서 새로 추가된 내용이다(syntax-reviewer major, FAIL 사유).
- WHY: CLAUDE.md D-33에 따라 기능별 state 변경은 verifier만 할 수 있다. 누가 기록했는지는 원인 미확인. 일반화한 교훈: generator와 reviewer는 task 파일의 state 표와 `done` 선언을 건드리지 않는다.
- FIX: 코드·task 파일 수정 없음. Loop 3에서 generator는 task 파일이 verifier 전용 영역이라 손대지 않았다. Loop 3 syntax-reviewer는 이 표를 [S-*] 기준이 아니라며 판정 근거로 쓰지 않았고 finding으로도 올리지 않아 Verdict가 PASS가 되었다. 다만 표를 누가 기록했는지는 여전히 확인되지 않았다(syntax-reviewer: git diff만으로 판단 불가, 호출자가 verifier 기록 여부를 확인해야 한다). 근본 원인은 해소되지 않았으므로 verifier 기록 여부 확인은 미해결이다.

## T-02 · generator 보고에서 real-data.test.ts 누락
- Task#: T-02
- Function#: FR-02
- ERROR: tests/benefits/real-data.test.ts가 generator 보고에 언급되지 않았다. 이 파일은 실제 data/meta.json과 benefits.json이 있을 때 건수를 대조한다(syntax-reviewer minor). 산출물 기준은 "실제 `data/` 미사용"이지만 검증 방법 3번 범위이고 파일이 있을 때만 실행(skipIf)되어 위반은 아니다.
- WHY: 원인 미확인. 보고 누락으로만 확인되었다.
- FIX: Loop 3 generator 보고에서 real-data.test.ts를 포함해 추가한 테스트 파일을 모두 적었다. 코드 변경은 하지 않았다. Loop 3 syntax-reviewer가 같은 파일을 minor로 다시 지적했다(실제 data/ 사용, 상단에 예외 사유 주석을 남기거나 검증 방법 3으로 처리하는 것이 기대 상태). 이 minor는 위반 확정이 아니라서 Verdict에는 영향이 없었고 주석 추가는 하지 않았다. 일반화한 교훈: 산출물 기준에서 벗어나는 테스트(실제 data/ 사용)는 보고에 적고 파일 상단에 사유를 주석으로 남긴다.

## T-05 · U-10 문구("모든 항목 check")와 구현 불일치
- Task#: T-05
- Function#: FR-03
- ERROR: task U-10은 "프로필이 null이면 모든 항목의 status가 '추가 확인 필요'"라고 쓰는데, 구현(lib/benefits/search.ts:106 `evaluateEligibility(it.conditions, profile, year)`)은 제한 조건이 없는 서비스에서 프로필 null이어도 `met`을 반환한다. tests/benefits/search.test.ts:200-216은 제한 있는 서비스와 조건 null 서비스만 확인해 이 차이를 잡지 못한다. generator는 "U-10 충족"이라고 보고했다(syntax-reviewer major, FAIL 사유). unit-tester는 같은 기준을 PASS로 판정했다(조건이 있는 항목만 확인).
- WHY: generator 설명은 "모든 조건이 제한 없음인 서비스는 T-04 판정 규칙상 met이며 이번 task에서 바꾸지 않았다"이다. 즉 task 문구와 T-04 판정 규칙이 충돌한다. syntax-reviewer는 SPEC 2.3, 4.3, 4.4, 6.2와 T-04 규칙 원문을 읽지 못해 어느 쪽이 맞는지 확정하지 못했다. 일반화한 교훈: 기준 문구와 하위 모듈 규칙이 충돌하면 자가 평가에서 충족으로 쓰지 말고 충돌로 보고한다.
- FIX: DECISION D-48에 따라 구현을 바꿨다(Loop 3). lib/benefits/search.ts의 `searchItems`가 프로필이 null/undefined이면 `evaluateEligibility`를 호출하지 않고 status를 `"check"`로 한다(search.ts:107-109). 제한 없는 서비스도 포함하고 거주지 미입력 규칙(U-4)은 그대로 적용된다. T-04 판정 함수는 수정하지 않았다. tests/benefits/search.test.ts U-10 블록에 테스트 2개를 추가했다(제한 없는 서비스는 프로필 있으면 `met`, null/undefined이면 `check`, 제한 있는 서비스는 null이면 `check`). Loop 3에서 unit-tester가 npm test 207 passed / 0 failed로 U-10 PASS를 확인했고 syntax-reviewer도 PASS했다. 일반화한 교훈: 기준 문구와 하위 모듈 규칙이 충돌하면 사용자 결정(DECISION)으로 정한 뒤 두 경우(제한 있음/없음)를 모두 테스트한다. 테스트에서 "제한 없는 서비스"는 `{ 서비스ID }`만 있는 conditions(T-04에서 `check`)가 아니라 모든 코드 Y와 나이 0~120인 전체 허용으로 만든다.

## T-05 · 교육청 필터가 startsWith(sido)라 접두만 같은 이름도 포함
- Task#: T-05
- Function#: FR-03
- ERROR: lib/benefits/search.ts:55 교육청 규칙이 `name.startsWith(sido)`다. "서울특별시동부교육지원청"처럼 접두만 같은 이름도 포함될 수 있는데, U-3 기대는 "서울특별시교육청"만 포함이다(unit-tester minor). 직접 실행하지 않고 코드로만 판단한 것이다.
- WHY: 비교 방식이 접두 일치다. 실제 data의 교육청 이름 형태를 확인하지 못해 `name === sido + "교육청"`이 맞는지는 미확인이다.
- FIX: Loop 2에서 교육청 규칙을 `name === \`${sido}교육청\``로 고쳤다(search.ts:55). Loop 3에서 건드리지 않고 유지했다. unit-tester가 Loop 3에서 U-3(교육청은 `${sido}교육청`과 정확히 같을 때만 포함)과 광역시도 유형에서 "서울특별시교육청" 제외를 통과로 확인했다. 일반화한 교훈: 지역 이름 비교는 접두 일치 대신 정확 일치를 쓴다.
- FIX 갱신(T-06 Loop 4): 교육청 규칙은 DECISION D-49(사용자 확정)로 다시 `name.startsWith(sido)`가 되었다(커밋 15d994f, search.ts:55). 위 교훈은 교육청 유형에는 더 이상 적용되지 않고, 광역시도와 시군구 유형은 정확 일치 그대로다. T-06 Loop 4 unit-tester가 실제 수집 데이터(`data/benefits.json`, 교육청 유형 16개 기관 259건)에서 정확 일치 259건과 시작 일치 259건이 같고 두 시도에 동시에 걸리는 이름이 0건임을 확인했다. 17개 시도명은 서로 접두 관계가 아니다. 일반화한 교훈: 비교 방식(정확 일치, 시작 일치)을 정하기 전에 실제 데이터의 이름 분포를 먼저 대조한다.

## T-05 · SPEC 4.4 교육청 문구와 U-3 구현 불일치
- Task#: T-05
- Function#: FR-03
- ERROR: lib/benefits/search.ts:55는 교육청을 `name === \`${sido}교육청\``로 거른다. SPEC.md:136은 "`소관기관명`이 사용자의 시도명으로 시작할 때만 포함", DECISION.md:260은 "일치할 때만"이라고 적어 문구가 서로 다르다(Loop 3 syntax-reviewer minor).
- WHY: 코드는 task U-3("서울특별시교육청만 포함")을 따랐고, SPEC 4.4 문구는 접두 일치로 읽힌다. 문서끼리 표현이 다르다.
- FIX: 사용자 결정 대기. SPEC 수정은 사용자 결정 사항이라 코드와 SPEC은 수정하지 않았다.
- FIX 갱신(T-06 Loop 4): 해결. DECISION D-49(사용자 확정)로 코드를 SPEC 4.4 문구에 맞춰 시작 일치(`name.startsWith(sido)`)로 바꿨다(커밋 15d994f). T-06 Loop 4에서 syntax-reviewer가 search.ts:55와 SPEC.md:137의 일치를, unit-tester가 `matchesResidence`의 포함·제외 동작과 tests/benefits/search.test.ts 통과를 확인했다. SPEC.md:61의 설명 문장은 별도 항목("T-06 · SPEC.md:61 교육청 설명이 D-49 규칙과 어긋남")으로 남아 있다.

## T-05 · 코드 스타일 minor 4건(import 경로, 변수 가림, asText, 식 안 대입)
- Task#: T-05
- Function#: FR-03
- ERROR: syntax-reviewer minor 4건. (1) lib/benefits/search.ts:6-7 import 확장자가 "./load", "./regions"(없음)와 "../eligibility/index.ts", "../profile/index.ts"(있음)로 섞여 있다. (2) tests/benefits/search.test.ts:192 `const it = item(...)`가 vitest의 `it`을 가린다. (3) lib/benefits/search.ts:73 `agency: l.소관기관명 ?? null`만 `asText`를 거치지 않는다. (4) lib/benefits/regions.ts:19 `if (!s) map.set(sido, (s = new Set()));`가 대입을 식 안에 넣었다.
- WHY: 원인 미확인. 프로젝트 지침에 import 확장자 규칙이 명시되지 않아 일관성 문제로만 기록되었다. 일반화한 교훈: 테스트 변수명은 `it`, `test`, `describe` 같은 러너 전역 이름을 피한다.
- FIX: 미해결. Loop 1에서는 수정하지 않았고 Loop 3 generator도 "유지, 건드리지 않음"으로 보고했다. Loop 3 syntax-reviewer는 minor로만 기록했고 Verdict는 PASS였다. 이번에 다시 지적된 것은 import 확장자 혼용이다(search.ts:4-7, regions.ts:1, tests/benefits/search.test.ts:2-3의 `./load.ts` 등 확장자 있음과 lib/benefits/index.ts:9의 `./load` 없음이 섞였다. 확장자 필수 규칙은 스크립트에만 해당한다). (2)(3)(4)는 Loop 3 reviewer가 다시 지적하지 않았으나 수정 여부는 확인되지 않았다. 새 minor로 tests/benefits/search.test.ts:219, 232의 `as never` 단언(기대: `as unknown as BenefitListItem`)과 208-221행·230-234행의 제한 있는 서비스 케이스 중복이 있다. 같은 Loop에서 generator는 tests/review/t05-search.test.ts의 `any` 11건을 구체 타입으로 바꿨고 기대값은 그대로다(syntax-reviewer가 `any` 0건 확인).

## T-05 · verifier 전용 기능별 state를 task 파일에 선기록
- Task#: T-05
- Function#: FR-03
- ERROR: tasks/T-05-region-sort-search.md:38-42의 기능별 state 표에 F01~F04가 `pass | 1`, F05가 `not_verified | 1`로 적혀 있다. Loop 3 검증 결과가 아직 아니다(Loop 3 syntax-reviewer minor).
- WHY: D-33에 따라 state 변경은 verifier만 할 수 있다. 누가 기록했는지는 원인 미확인이다.
- FIX: 코드와 task 파일은 수정하지 않았다. state 갱신은 verifier가 Loop 3 기준으로 한다. 일반화한 교훈: generator와 reviewer는 task 파일의 state 표를 건드리지 않는다.

## T-06 · 기준 중위소득 표의 출처·확인 일자·고시 정보가 미확인 상태로 기록됨
- Task#: T-06
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer가 S-2, S-3을 NOT_VERIFIED, major 4건으로 FAIL 판정했다. (1) lib/income/median-income.ts:18-33의 2026, 2027년 표 수치에 공식 고시 대조 증거가 없다. (2) 같은 파일 :24, :32의 `checkedAt: "2026-12-11"`이 실제 확인 없이 확인 일자로 적혀 있다. (3) :9 `noticeYear`(2026년 표 2025, 2027년 표 2026)는 주석에 "추정한 값이며 공식 페이지로 확인하지 못했다"고 적혀 있다. (4) :27 "2026-07-28 제80차 중앙생활보장위원회 결정" 주석이 확인되지 않은 정보다. 반면 unit-tester는 MOHW 페이지(mid=a10708010900)를 curl로 열어 1·4·7인 6개 값(2026, 2027년)이 파일과 일치함을 확인했다. 2027년 2·3·5·6인 값, 고시 명칭·번호·일자, noticeYear는 대조하지 못했다.
- WHY: generator가 "MOHW 페이지를 직접 열지 않았고 호출자가 제공한 값을 그대로 옮겼다"고 밝혔다. noticeYear는 호출자 지시에 따른 추정, 제80차 주석은 호출자 제공 정보를 옮긴 것이다. task는 "공식 고시로 직접 확인한 값만", "추정값 금지", 확인하지 못한 연도는 보류를 요구한다. 일반화한 교훈: 공식 출처 대조가 필요한 데이터는 확인하지 않은 값에 확인 일자와 고시 정보를 쓰지 않고, 확인 전에는 미확인으로 표시하거나 보류로 보고한다.
- Loop 2 결과: syntax-reviewer FAIL(major 2건), unit-tester PASS, e2e-tester PASS. (a) median-income.ts:23, :31의 `noticeYear`(2025, 2026)가 추정값이다(S-2 FAIL). (b) :27-29의 2027년 2·3인, 5·6·7인 값이 MOHW 표 한 곳에서만 확인됐다(S-3 NOT_VERIFIED). (c) `checkedAt` 2026-12-11의 대조 근거가 저장소에 없다. unit-tester는 MOHW 페이지에서 1·4·7인 6개 값이 일치함을 다시 확인했으나 2·3·5·6인은 대조하지 못했다.
- FIX: 부분 해결, 나머지는 미해결. Loop 2에서 generator는 주석만 고쳤다. 확인되지 않은 "제80차 중앙생활보장위원회 / 2026-07-28" 주석을 지우고, "2~3인, 5~7인은 MOHW 표 한 곳에서만 확인, 고시 번호·일자 미확인"과 `noticeYear` 추정값임을 명시했다. `checkedAt` 설명은 "호출자가 출처 표와 대조한 일자"로 바꿨다. 수치와 noticeYear 값은 그대로이고 추정값은 남아 있다. 고시 번호·일자 확인, 두 번째 출처 대조, noticeYear 확인은 사람이 해야 하며 미해결이다(verifier와 사용자 결정 대기). 일반화한 교훈: 주석으로 미확인을 밝혀도 추정값이 데이터에 남으면 "추정값 금지" 기준은 충족되지 않는다. 확인하지 못한 필드는 값을 비우거나 연도를 보류한다.
- Loop 3 결과: syntax-reviewer FAIL(S-2 FAIL, S-3 NOT_VERIFIED, minor 4건), unit-tester FAIL(major 1건, 출처 대조 불가), e2e-tester PASS(해당 없음). generator는 Loop 3에서 파일을 바꾸지 않았다(데이터가 호출자 제공 값과 이미 일치). syntax-reviewer는 MOHW 페이지(mid=a10708010900)를 열어 2026, 2027년 14개 값이 파일과 모두 일치함을 확인했다. 그러나 그 페이지는 "최종수정일 2025년 09월 30일"이고 2027년 행을 포함해 2027년 값이 확정 고시인지는 확인되지 않았다. 고시 명칭·번호·일자는 페이지 본문에서 찾지 못했다. noticeYear(median-income.ts:23, :31)는 여전히 파일 주석상 추정값이고 source(:14-15)는 일반 페이지 URL이며 checkedAt의 대조 기록은 저장소에 없다. unit-tester는 웹 열람 도구가 없어 출처 대조를 하지 못했다(U-2~U-6은 PASS). 두 reviewer의 대조표는 4인 값이 서로 다르게 적혀 있다(syntax-reviewer 4199292, unit-tester 6,494,738). 데이터상 4199292는 2인, 6494738은 4인 순서의 값이라 syntax-reviewer 표의 인원 표기는 확인이 필요하다.
- FIX 갱신: 수치는 공식 페이지와 일치함이 확인되어 값 오류는 없다. noticeYear, 고시 명칭·번호·일자, 2027년 값의 확정 여부, checkedAt 근거는 여전히 미해결이다. 코드로 풀 수 없고 사용자가 고시 번호·일자와 2027년 값의 두 번째 출처를 제공해야 한다. Loop 3(3회째)에서도 S-2, S-3이 PASS가 아니므로 D-44에 따라 REPORT.md에 `- 중단 사유:`를 기록하고 사용자에게 보고해야 한다(verifier 소관).
- Loop 4 결과: syntax-reviewer PASS(S-1, S-2, S-3 모두 PASS), unit-tester PASS(U-1 PASS), e2e-tester PASS. syntax-reviewer가 고시 원문 PDF 두 건(보건복지부 고시 제2025-135호, 제2026-157호)을 내려받아 14개 값이 lib/income/median-income.ts:29, :40과 모두 일치함을 직접 대조했다. 2026년 8인 명시값 10,474,348원과 증가액 959,198원, 2027년 제2조제2항 산식도 convert.ts:86과 같다. `source` 고시 페이지 두 개(list_no=1487112, 1491489)는 HTTP 200이고 고시 번호가 데이터와 일치한다. 추정 주석과 "한 곳에서만 확인" 주석은 grep 0건이다. 보도자료 URL은 열지 않았다.
- FIX 갱신(Loop 4): 해결. 메인 세션이 고시 원문 PDF를 직접 읽어 task 파일 "출처 확인 기록"에 고시 번호, 명칭, 일자, 시행일, noticeYear, 2027년 값의 두 번째 출처(2026-07-28 보도자료)를 적었다. generator는 그 기록을 median-income.ts에 옮겼다: 타입에 `noticeNo`, `noticeTitle`, `noticeDate`, `effectiveDate`를 추가하고, `source`를 연도별 고시 페이지 URL로 바꾸고, 추정값 주석과 "한 곳에서만 확인" 주석을 지웠다. 14개 수치는 바꾸지 않았다. generator는 원문을 직접 열지 않았고 Reviewer의 독립 대조로 확인되었다. 일반화한 교훈: 공식 출처 대조는 코드 수정으로 풀리지 않는다. 출처를 연 사람이 고시 번호·일자·URL을 task 파일에 기록하고, generator는 그 기록만 옮기고, Reviewer가 원문으로 다시 대조한다.

## T-06 · T-06 범위 밖 파일(lib/benefits/search.ts) 변경이 uncommitted로 남음
- Task#: T-06
- Function#: FR-01
- ERROR: lib/benefits/search.ts:55 교육청 분기가 `name === \`${sido}교육청\``에서 `name.startsWith(sido)`로 바뀐 uncommitted 상태다. tests/benefits/search.test.ts도 변경되어 있다(git diff --stat 기준 5줄). task 범위는 lib/income/, tests/income/이고 generator 보고의 변경 파일 목록에 없다(syntax-reviewer major). unit-tester는 범위 밖이라 검증하지 않았으나 전체 npm test 228개는 통과했다.
- WHY: Loop 2 generator가 밝힌 원인: DECISION.md D-49(교육청 지역 필터는 시도명으로 시작하면 포함)에 따른 사용자 결정이다. 사용자 요청 "시도 명으로 해도 될 것 같아"와 일치한다. Loop 2 reviewer도 SPEC.md:136, DECISION.md:368과 일치함을 확인했다.
- FIX: 변경은 되돌리지 않았다. 여전히 uncommitted로 T-06 작업 트리에 섞여 있어 T-06 커밋에서 분리할지는 호출자가 정한다(Loop 2 syntax-reviewer minor). 코드는 수정하지 않았다. 일반화한 교훈: task 범위 밖 변경은 generator 보고에 적고, 이전 task에서 확정한 동작을 바꾸려면 별도 결정으로 처리한다.
- Loop 3 결과: 세 reviewer가 모두 이 변경(lib/benefits/search.ts, tests/benefits/search.test.ts)이 작업 트리에 남아 있다고 minor로 다시 지적했다. generator는 호출자가 커밋 분리를 정한다고 보고했다. 여전히 미해결(호출자 결정 대기)이다.
- FIX 갱신(Loop 4): 해결. 변경은 T-06과 분리된 커밋 15d994f("교육청 지역 필터를 시도명 시작 일치로 변경 (D-49)")로 들어갔고, task 검증 방법 3번에 D-49 재검증이 추가되었다. Loop 4에서 generator는 두 파일을 건드리지 않고 "Reviewer 재검증 대상"으로 보고했다. syntax-reviewer는 search.ts:55의 문법·타입과 SPEC 4.4 일치를 확인했고, unit-tester는 시작 일치 동작, 17개 시도 조합, 실제 데이터 259건 대조를 통과로 확인했다. 일반화한 교훈: Reviewer 검증 없이 들어간 범위 밖 변경은 별도 커밋으로 분리하고, 다음 task의 검증 방법에 재검증 대상으로 명시한다.

## T-06 · 표가 비었을 때 status가 needs-household로 반환됨
- Task#: T-06
- Function#: FR-01
- ERROR: lib/income/convert.ts:56에서 표가 비었을 때 status가 "needs-household"로 반환된다. 가구원 수 문제가 아니라 데이터 없음인데 의미가 어긋난다(unit-tester minor). 현재 표는 항상 있어 실제로 도달하지는 않는다.
- WHY: 원인 미확인.
- FIX: 미해결. Loop 1, 2 모두 수정하지 않았다. Loop 2 generator는 minor라서 고치지 않았다고 보고했다. Loop 2 syntax-reviewer는 convert.ts:60에서 같은 문제를 다시 지적했고 별도 상태(예: `no-table`)나 의도 주석을 권고했다. Loop 3에서도 syntax-reviewer(convert.ts:42-43)와 unit-tester(convert.ts:60)가 참고 또는 minor로 다시 언급했고, generator는 현재 표가 항상 있어 도달하지 않는다며 고치지 않았다. 여전히 미해결이다. Loop 4에서도 그대로다. syntax-reviewer(convert.ts:81)와 unit-tester(재현 입력 `convertIncome(1, 2026, [])`, 결과 `needs-household`와 "가구원 수를 선택하면 월소득 기준을 보여 드려요")가 minor로 다시 지적했고, generator는 이번 리뷰 지적에 없어 고치지 않았다고 보고했다. SPEC 3.1과 U-기준은 이 경우를 규정하지 않는다. 표 없음을 별도 상태로 구분할지 결정이 필요하다.

## T-06 · 7인 선택 시에도 "8인 이상" 안내 문구가 붙어 7인과 8인 이상을 구분하지 못함
- Task#: T-06
- Function#: FR-01
- ERROR: lib/income/convert.ts:72-73, :83에서 7인을 선택해도 usedSevenPerson=true와 "8인 이상은 공식 안내에서 확인해 주세요" 문구가 함께 나온다. tests/review/income-review.test.ts:27은 n=7에서 notice가 null이 아님을 확인한다(Loop 3 syntax-reviewer minor, unit-tester minor). 7인 선택과 8인 이상 선택을 구분할 수 없다.
- WHY: task U-4 문구("7인 이상 선택은 7인 기준 금액을 반환하고 8인 이상은 확인 문구를 함께 반환")가 모호하다. "7인 이상" 선택지라면 의도된 동작일 수도 있어 정책 확인이 필요하다고 unit-tester가 밝혔다.
- FIX: 미해결. Loop 3에서 코드를 바꾸지 않았다. 7인 선택 시 문구를 정리하거나 8인 이상 입력을 구분하는 플래그를 둘지는 사용자 결정 대기다. 일반화한 교훈: 선택지 경계("7인 이상")와 안내 문구 조건("8인 이상")이 겹치는 기준은 구현 전에 어느 입력에서 문구를 내는지 명시한다.
- FIX 갱신(Loop 4): 해결. DECISION D-50으로 가구원 수 선택지를 1인~7인과 "8인 이상"(저장 값 8)으로 바꾸고 task U-4를 고치고 U-7을 추가했다. generator는 lib/income/convert.ts에서 `OVER_SEVEN_NOTICE`, `usedSevenPerson`, `Math.min(householdSize, 7)`을 지우고 `EIGHT_OR_MORE_SIZE`(8), `perPersonIncrease(table)`, `eightOrMoreNotice(increaseWon)`와 결과 필드 `eightOrMore`, `perPersonIncreaseWon`을 추가했다. lib/profile/constants.ts의 `HOUSEHOLD_SIZES`는 8개가 되었고 lib/profile/schema.ts는 오류 문구만 바꿨다. 관련 테스트 4개 파일(tests/income, tests/profile, tests/review)을 새 기준으로 고쳤다. Loop 4 unit-tester가 U-4, U-7 PASS를 확인했다: 7은 `notice`와 `perPersonIncreaseWon`이 null이고, 8은 2026년 10,474,348원 / 증가액 959,198원 / "1인 늘 때마다 약 96만 원 추가", 2027년 11,176,129원 / 1,023,464원 / "약 102만 원 추가"다. 예전 문구와 필드는 `lib/`, `app/`에서 grep 0건이다. npm test 322 passed / 0 failed. 일반화한 교훈: 모호한 기준은 코드로 해석하지 말고 사용자 결정(DECISION)으로 기준 문구를 먼저 고친 뒤 구현하고, 기대값은 표에서 계산한 값과 고시 명시값 양쪽으로 대조한다.

## T-06 · 가구원 수 9 이상 입력에 "가구원 수를 선택하면" 안내가 반환됨
- Task#: T-06
- Function#: FR-01
- ERROR: Loop 4 e2e-tester minor. `convertIncome`에 가구원 수 9를 넣으면 `needs-household`와 "가구원 수를 선택하면 월소득 기준을 보여 드려요"가 반환된다. 값을 이미 넣은 상태와 문구가 맞지 않는다. 프로필 스키마가 1~8만 허용해 정상 흐름에서는 도달하지 않고, task가 9인 이상 금액을 범위에서 제외했으므로 기준 위반은 아니다.
- WHY: generator 가정 1이다. 프로필 스키마가 1~8만 허용하고 task가 9인 이상 개별 금액을 제외했기 때문에 9 이상을 `needs-household`로 처리했다. 산식의 `(가구원 수 − 7)` 항은 코드에 있지만 실제로는 8에서만 쓰인다. unit-tester는 사용자 결정으로 확정된 항목이 아니라고 적었다.
- FIX: 미해결. 9 이상을 8로 취급할지, 산식으로 계산할지, 별도 문구를 낼지는 T-11에서 화면에 연결할 때 결정이 필요하다. 일반화한 교훈: 하나의 안내 상태를 원인이 다른 입력(값 없음, 범위 밖 값, 표 없음)에 함께 쓰면 문구가 원인과 어긋난다.
- FIX 갱신(T-11 Loop 1): T-11 화면에서는 도달하지 않는다. 가구원 수 선택지가 1~8뿐이라 9 이상이 들어갈 수 없다(generator 보고). `convertIncome`의 9 이상 처리는 바꾸지 않았다. 함수 단위의 문구 불일치는 그대로 남아 있다.

## T-06 · 금액 표시와 환산 함수가 유한하지 않은 값에서 "약 NaN만 원"을 만든다
- Task#: T-06
- Function#: FR-01
- ERROR: Loop 4 unit-tester minor 2건. (1) lib/income/convert.ts:13-16 `formatWonAsManwon(NaN)`, `(undefined)`, `("abc")`는 "약 NaN만 원", `(Infinity)`는 "약 Infinity만 원", `(-15000)`은 "약 -1만 원"을 반환한다. (2) convert.ts:80-87 `convertIncome(8, 2030, [{ year: 2030, amounts: [1, 2, 3] }])`(타입을 어긴 7개 미만 표 주입)는 status "ok", medianWon NaN, notice "1인 늘 때마다 약 NaN만 원 추가", 라벨 "약 NaN만 원 이하"를 반환한다. 둘 다 예외는 없고 기준 위반은 아니다.
- WHY: U-6은 유한한 원 단위 값만 규정하고 `convertIncome` 경로로는 이런 값이 들어오지 않는다. 실제 데이터 파일은 튜플 타입으로 7개가 강제되어 제품 경로에서는 일어나지 않는다(unit-tester). 입력 방어가 없는 이유는 원인 미확인.
- FIX: 미해결. 코드를 바꾸지 않았다. T-11에서 `formatWonAsManwon`을 직접 부를 때 유한한 양수만 넘기도록 주의가 필요하다(unit-tester).
- FIX 갱신(T-11 Loop 1): T-11 화면은 `formatWonAsManwon`을 직접 호출하지 않고 `convertIncome`의 `bands[].label`과 `notice`만 쓴다(generator 보고, syntax-reviewer가 ProfileForm.tsx:90, 276, 291에서 convertIncome 결과만 쓰는 것을 확인). 함수 자체의 입력 방어는 추가하지 않았다.

## T-06 · bands 마지막 항목("200% 초과")의 percent가 앞 항목과 같은 200
- Task#: T-06
- Function#: FR-01
- ERROR: Loop 4 e2e-tester minor. `convertIncome` 반환값 `bands`에서 마지막 "200% 초과" 항목의 `percent`가 앞 항목과 같은 200이다. 화면에서 `percent`를 key나 구분값으로 쓰면 중복된다. 이번 task 기준 위반은 아니다.
- WHY: 원인 미확인.
- FIX: 미해결. 코드를 바꾸지 않았다. T-11에서 환산표를 그릴 때 `percent`를 key로 쓰지 않아야 한다.
- FIX 갱신(T-11 Loop 1): T-11에서 회피했다. 환산표 key는 `b.code`를 쓰고 금액은 배열 순서 `bands[i]`로 얻어 `percent`를 쓰지 않았다(generator 보고). `convertIncome`의 `percent` 값은 바꾸지 않았다.

## T-06 · SPEC.md:61 교육청 설명이 D-49 규칙과 어긋남
- Task#: T-06
- Function#: FR-01
- ERROR: Loop 4 syntax-reviewer minor. SPEC.md:61 "교육청 유형은 '시도명 + 교육청'이다"가 D-49 이후 규칙(SPEC.md:137, `소관기관명`이 시도명으로 시작할 때만 포함)과 설명이 어긋난다. 판정에는 영향이 없다.
- WHY: D-49로 필터 규칙은 시작 일치가 되었지만 SPEC.md:61의 데이터 설명 문장은 그대로 남았다. 문장이 규칙인지 데이터 분포 설명인지 구분되어 있지 않다(syntax-reviewer 기대: 시작 일치에 맞게 고치거나 데이터 분포 설명임을 명확히 한다).
- FIX: 미해결. SPEC은 수정하지 않았다(generator는 SPEC을 수정하지 않는다). 일반화한 교훈: 결정으로 규칙을 바꿀 때는 같은 문서 안에서 그 규칙을 설명하는 다른 문장도 함께 찾는다.

## T-06 · 2027년 noticeTitle이 고시 PDF 표지 명칭이라 보건복지부 페이지 제목과 다름
- Task#: T-06
- Function#: FR-01
- ERROR: Loop 4 syntax-reviewer minor. lib/income/median-income.ts:43의 2027년 `noticeTitle`은 고시 PDF 표지 명칭("기준 중위소득, 생계급여·의료급여의 수급자 선정기준 및 최저보장수준")이고, 보건복지부 페이지 제목은 "기준 중위소득 및 생계·의료급여 선정기준과 최저보장수준"이다. task "출처 확인 기록"과는 일치하므로 결함은 아니다.
- WHY: generator가 task "출처 확인 기록"의 고시 명칭을 그대로 옮겼고, 그 기록은 고시 원문 PDF 기준이다. 페이지 제목과 표지 명칭이 다른 이유는 원인 미확인.
- FIX: 미해결. 값은 그대로 두었다. 출처 기록에 두 명칭이 다름을 남길지는 정하지 않았다(syntax-reviewer 기대: 기록을 남기거나 그대로 둔다).

## T-06 · 빌드 전 `npx tsc --noEmit`이 LayoutProps 오류를 냄
- Task#: T-06
- Function#: FR-01
- ERROR: Loop 4 generator 자체 점검에서 빌드 전 첫 실행이 `app/layout.tsx(20,50): error TS2304: Cannot find name 'LayoutProps'` 1건으로 실패했고, `npm run build` 뒤 재실행은 통과했다. syntax-reviewer와 unit-tester는 빌드 산출물이 있는 작업 트리에서 실행해 재현하지 못했다(S-1은 PASS).
- WHY: 원인 미확인. generator는 `LayoutProps`가 Next가 빌드 때 만드는 전역 타입으로 보인다고 적었으나 확인된 것은 아니다. `app/layout.tsx`는 이번 변경과 무관하다.
- FIX: 미해결. 코드를 바꾸지 않았다. 깨끗한 체크아웃에서 빌드나 typegen 전에 tsc가 실패하는지 확인되지 않았다. 확인된 사실은 `npm run build` 뒤에는 `npx tsc --noEmit`이 통과한다는 것이다.

## T-10 · 라디오 입력 자체의 높이가 20px라 S-2 "입력 최소 높이 44px"와 어긋남
- Task#: T-10
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer가 S-2를 FAIL(major)로 판정했다. app/globals.css:164-168 `.choice input { width: 20px; height: 20px; }`로 라디오 입력이 20px로 고정되어 있다. 라벨 행(`.choice`, globals.css:158-162)은 min-height 44px이고, e2e-tester 실측에서도 입력, select, 저장 버튼, 성별 label 줄이 모두 44px였다(e2e-tester는 PASS, finding 없음). 두 reviewer의 판정이 갈렸다.
- WHY: generator는 "라디오 입력 자체는 20px이지만 감싼 label 줄이 44px"라서 S-2를 충족으로 자체 평가했다. 기준 문구("입력과 버튼의 최소 높이 44px 이상")와 구현이 직접 맞지 않는다. 일반화한 교훈: 기준 문구가 요소 단위("입력")로 쓰여 있으면 감싼 요소로 충족했다고 보지 말고 보고에 그 해석을 적어 판정을 받는다.
- FIX: 미해결. Loop 1에서 코드를 바꾸지 않았다. syntax-reviewer 기대 상태는 라디오 입력에도 min-width/min-height 44px을 주거나, 터치 영역을 라벨 행으로 본다는 근거를 보고에 적어 orchestrator가 확인하는 것이다. 판정은 orchestrator 확인 대기다.
- FIX 갱신(Loop 2): 해결. generator가 app/globals.css 한 파일에서 `.choice input`의 width/height 20px을 `var(--touch-min)`(44px)으로 바꾸고 min-width/min-height 44px을 지정했다(margin 0, flex none). Loop 2에서 syntax-reviewer가 S-2 PASS(`.choice input` 네 속성이 모두 `var(--touch-min)`)를, e2e-tester가 390px에서 라디오 3개 44x44, text 입력, select, 저장 버튼 358x44를 실측으로 확인했다. 가로 스크롤은 generator가 CSS만 읽고 불확실로 보고했으나 e2e-tester가 390px, 360px 모두 scrollWidth와 clientWidth가 같음을 실측했다. 일반화한 교훈: 기준이 요소 단위("입력")이면 요소 자체에 크기를 지정한다. 크기를 키운 뒤에는 가로 스크롤을 CSS 추론에 맡기지 말고 실측으로 확인한다.

## T-10 · 검증 메시지가 components/messages.ts 밖에 하드코딩됨
- Task#: T-10
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer minor. app/profile/ProfileForm.tsx:97 "입력한 값을 확인해 주세요."와 lib/profile/birth-year.ts:15 "출생연도는 ... 입력해 주세요."가 "화면 고정 문구" 파일인 components/messages.ts 밖에 있다.
- WHY: 원인 미확인. 검증 메시지를 어디에 둘지 기준이 명시되어 있지 않다.
- FIX: 미해결. Loop 1에서 수정하지 않았다. 기대 상태는 문구를 messages.ts로 옮기거나 "검증 메시지는 모듈 안에 둔다"는 기준을 한 곳에 적는 것이다. Loop 2에서도 generator는 범위 밖이라 고치지 않았고(minor 4건 미수정 보고) Loop 2 reviewer 결과에는 이 항목이 다시 나오지 않았다. 여전히 미해결이다.

## T-10 · localStorage 사용 불가 시 경고와 "저장했어요."가 함께 나옴
- Task#: T-10
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer minor(ProfileForm.tsx:101-102, 112-116, 224-231)와 e2e-tester 시나리오 9가 같은 동작을 확인했다. localStorage가 예외를 던지는 상태에서 저장하면 "프로필을 저장할 수 없어 새로고침하면 사라져요." 경고가 유지된 채 "저장했어요."도 표시된다. e2e-tester는 SPEC 7.2의 "메모리에서만 동작" 의미로 보고 PASS 처리했다.
- WHY: 저장 성공 문구가 `result.saved`와 무관하게 나온다고 syntax-reviewer가 지적했다. 두 문구를 함께 보이는 것이 의도인지는 확정되지 않았다.
- FIX: 미해결. Loop 1에서 수정하지 않았다. 기대 상태는 `result.saved`일 때만 성공 문구를 보이거나 문구를 구분하는 것이고, 판단이 필요하면 사용자에게 묻는다. 사용자 결정 대기.
- Loop 2 결과: 세 reviewer가 모두 같은 동작을 minor로 다시 언급했다(syntax-reviewer ProfileForm.tsx:101-102, 224-226 / unit-tester / e2e-tester 시나리오 10). generator는 사용자 결정이 필요해 고치지 않았다. 여전히 미해결, 사용자 결정 대기다.
- FIX 갱신(사용자 결정 후, 2026-12-12): 해결. 사용자 승인으로 `app/profile/ProfileForm.tsx`에서 메모리 모드(`memoryOnly`)일 때는 "저장했어요." 문구를 숨기고 경고와 "메인으로" 링크만 보이게 했다. dev 서버에서 `Storage.prototype.setItem`이 예외를 던지게 한 뒤 저장해 확인했다(표시: 경고와 "메인으로").

## T-10 · 수정 파일 3개에서 git "LF will be replaced by CRLF" 경고
- Task#: T-10
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer minor. app/globals.css, components/messages.ts, lib/profile/index.ts가 "LF will be replaced by CRLF" 경고를 낸다.
- WHY: 원인 미확인. 파일마다 줄바꿈 정책이 다를 수 있다고만 reviewer가 적었다.
- FIX: 미해결. 기존 파일과 줄바꿈이 같은지 확인되지 않았다.

## T-10 · 출생연도 앞자리 0 입력("01990")이 1990으로 통과
- Task#: T-10
- Function#: FR-01
- ERROR: Loop 1 unit-tester minor. lib/profile/birth-year.ts:16 정규식 `\d{1,5}`가 `01990`을 통과시켜 1990으로 해석한다. 직접 실행한 테스트가 아니라 코드를 읽고 판단한 것이다. SPEC 위반은 아니고 허용 범위 안의 값이다.
- WHY: 숫자 1~5자리를 받는 정규식 설계. 앞자리 0 처리 의도는 원인 미확인.
- FIX: 미해결. Loop 1에서 수정하지 않았다. Loop 2에서도 generator는 고치지 않았고 reviewer가 다시 지적하지 않았다. 여전히 미해결이다.

## T-10 · 저장 성공 후에도 손상 안내가 계속 보임
- Task#: T-10
- Function#: FR-01
- ERROR: Loop 2 syntax-reviewer minor. app/profile/ProfileForm.tsx:107-111에서 `initial.corrupted` 안내가 저장에 성공한 뒤에도 남아, 저장 직후 "저장했어요."와 "저장된 프로필을 읽지 못해 새로 입력해야 해요."가 함께 보인다. SPEC.md:235는 초기화 후 안내만 정의하고 저장 후 해제를 정하지 않아 위반은 아니다.
- WHY: 손상 안내가 초기 로드 값(`initial.corrupted`)에만 의존하고 저장 성공 상태와 연결되지 않는다(syntax-reviewer 지적). 해제 여부는 SPEC에 정해져 있지 않다.
- FIX: 미해결. 코드를 바꾸지 않았다. 저장 성공 시 숨길지 유지할지는 사용자 결정이 필요하다. 일반화한 교훈: 상태 안내 문구는 저장 성공 같은 후속 상태에서 해제되는지 SPEC에 함께 정한다.
- FIX 갱신(사용자 결정 후, 2026-12-12): 해결. 사용자 승인으로 `showCorrupted` 상태를 두고 저장에 성공(`result.saved`)하면 손상 안내를 지운다. dev 서버에서 깨진 값을 넣은 뒤 저장해 확인했다(저장 전 손상 안내, 저장 후 "저장했어요."만 표시).

## T-11 · 브라우저 도구가 없어 e2e E-2~E-9 검증 불가
- Task#: T-11
- Function#: FR-01
- ERROR: Loop 1 e2e-tester가 FAIL 판정했다. [E-2]~[E-9]가 NOT_VERIFIED다. 가구원 수 선택 후 금액 표시, 4인과 8인 이상 전환, "모르겠음" 저장과 새로고침 복원, 근로자/직장인과 1인가구 복원, "해당없음" 상호 배타, 키보드 조작, 360px와 200% 확대 가로 스크롤, 콘솔 오류와 네트워크 로그를 확인하지 못했다. [E-1]은 헤드리스 DOM 정적 확인만 PASS(부분)다. 코드 결함은 발견되지 않았다.
- WHY: 이 에이전트 세션에 Playwright MCP 같은 브라우저 조작 도구가 없었다(e2e-tester). generator도 dev 서버를 띄우지 않아 E-1~E-9를 확인하지 못했다고 보고했다. 일반화한 교훈: e2e 기준이 클릭, 입력, 새로고침을 요구하면 실행 전에 브라우저 도구가 있는지 확인한다.
- FIX: 미해결. 코드는 바꾸지 않았다. 브라우저 도구가 있는 환경에서 E-2~E-9를 다시 수행해야 한다.
- Loop 2 결과: e2e-tester가 다시 FAIL(major)을 냈다. 브라우저 조작 도구가 없고 Playwright, Puppeteer, jsdom도 node_modules에 없어 [E-1]~[E-9] 9개 모두 NOT_VERIFIED다(서버도 띄우지 않았다). syntax-reviewer PASS(S-1~S-4), unit-tester PASS(U-1, U-2, npm test 419 passed / 0 failed)로 코드 결함은 발견되지 않았다. generator는 코드를 수정하지 않았다(넘겨받은 코드 수정 항목이 없었고 미충족 사유가 검증 공백이라서).
- FIX 갱신(Loop 2): 여전히 미해결이다. 이 공백은 Loop 1부터 이어졌다. e2e-tester가 요청한 조치는 (1) Playwright MCP 등 브라우저 도구가 연결된 환경에서 e2e-tester를 재실행(Loop 3 전에), 또는 (2) 사용자가 수동 검증을 맡거나 E-* 검증 방식을 바꾸는 결정이다. 일반화한 교훈: 같은 검증 공백은 코드를 다시 돌려도 해소되지 않는다. 루프를 반복하기 전에 환경을 먼저 고치거나 검증 방식을 정한다.
- FIX 갱신(Loop 4): 해결. 코드는 바꾸지 않았다(generator 보고). e2e-tester가 Playwright MCP 대신 설치된 Chrome을 headless로 띄우고 DevTools Protocol(Node 내장 WebSocket, 키 입력은 `Input.dispatchKeyEvent`)로 직접 조작했다. `npm run build` 후 `npm start`(포트 3000)로 390, 360, 195px 뷰포트에서 E-1~E-9를 모두 PASS로 판정했다. 콘솔 error·warning 0건, 4xx·5xx 요청 없음(존재하지 않는 `/profile/zzz`의 404 제외). 한계: 실기기 터치와 데스크톱 폭은 확인하지 못했다. 일반화한 교훈: 브라우저 MCP가 없어도 설치된 Chrome과 CDP로 e2e를 수행할 수 있으니, NOT_VERIFIED가 반복되면 루프를 돌리기 전에 이 방법을 e2e-tester에게 지시한다.

## T-11 · 소득 구간 미선택 상태에서 "모르겠음"이 선택된 것으로 보임
- Task#: T-11
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer minor. app/profile/ProfileForm.tsx:81, :307 `checked={incomeBand === null}` 때문에 아무것도 고르지 않은 처음 상태에서도 "모르겠음"이 선택되어 보인다. SPEC.md:74는 "구간 또는 '모르겠음' 직접 선택"이라고만 한다. unit-tester도 같은 동작을 minor로 적었으나 D-46에서 미입력과 모르겠음을 같은 null로 저장하기로 해 기대값과 어긋나지 않는다고 봤다. e2e-tester는 초기 DOM에서 "모르겠음"이 기본 선택임을 확인했다.
- WHY: generator가 가정으로 적었다. 모르겠음을 미입력과 같은 null로 저장(D-46)하므로 null일 때 모르겠음을 선택 표시로 했다. 이 표시 결정은 사용자가 승인하지 않았다(syntax-reviewer).
- FIX: 미해결. 코드는 바꾸지 않았다. 처음에는 아무 라디오도 선택하지 않게 할지, 현재 동작을 사용자 승인 후 DECISION.md에 기록할지는 사용자 결정 대기다. 저장값(null)은 두 경우가 같다.
- Loop 2 결과: syntax-reviewer(ProfileForm.tsx:81, :301)와 unit-tester가 minor로 다시 지적했다. generator는 코드를 바꾸지 않고 미해결 질문 1번으로 보고했다. 여전히 사용자 결정 대기다.
- Loop 4 결과: syntax-reviewer(ProfileForm.tsx:81, :301)가 minor로 다시 지적했고 e2e-tester도 저장된 프로필이 없을 때 "모르겠음"이 처음부터 선택된 상태임을 확인했다. Verdict에는 반영되지 않았다. 코드는 바꾸지 않았다. 여전히 사용자 결정 대기다.
- FIX 갱신(사용자 결정 후, 2026-12-12): 해결. D-55로 현재 동작을 유지한다. 처음에 선택 해제로 바꾸면 E-5(모르겠음 저장 후 복원)와 어긋나기 때문이다.

## T-11 · SPEC에 없는 "N인 가구 기준" 문구 추가
- Task#: T-11
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer minor. app/profile/ProfileForm.tsx:270에서 1~7인 선택 시 "N인 가구 기준" 한 줄을 추가로 보여 준다. SPEC.md:83-88과 task 범위에 이 문구가 없다. 7인 이하는 해당 금액만 보여 준다는 조항과 충돌하지는 않는다.
- WHY: generator가 가정으로 적었다(8인 이상이 아닌 경우 "○인 가구 기준" 한 줄을 추가). 사용자 승인은 없었다.
- FIX: 미해결. 코드는 바꾸지 않았다. 문구를 빼거나 사용자 승인 후 SPEC에 반영해야 한다. 일반화한 교훈: SPEC에 없는 화면 문구는 추가하지 말고, 필요하면 사용자에게 묻고 SPEC에 먼저 반영한다.
- Loop 2 결과: syntax-reviewer(ProfileForm.tsx:270)와 unit-tester가 minor로 다시 지적했다. generator는 코드를 바꾸지 않고 미해결 질문 2번으로 보고했다. 여전히 사용자 결정 대기다.
- Loop 4 결과: syntax-reviewer(ProfileForm.tsx:270)가 minor로 다시 지적했다. e2e-tester는 1인 선택 시 "1인 가구 기준" 문구가 화면에 보임을 확인했다. 코드는 바꾸지 않았다. 여전히 사용자 결정 대기다.
- FIX 갱신(사용자 결정 후, 2026-12-12): 해결. D-54로 문구를 유지하고 SPEC.md 3.1에 반영했다.

## T-11 · "정확한 기준은 공식 안내에서 확인" 문구가 가구원 수 선택 전에는 나오지 않음
- Task#: T-11
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer minor. app/profile/ProfileForm.tsx:265-273에서 이 문구가 환산표가 있을 때만 나오고 needs-household 분기(가구원 수 선택 전)에서는 나오지 않는다. S-3은 문구가 화면에 있어야 한다고 하고 SPEC.md:88은 환산표와 함께 이 문구를 둔다고 한다. S-3은 PASS로 판정되었다.
- WHY: 문구를 환산표 옆에 두는 구현과 소득 구간 영역에 항상 두는 해석이 갈린다(syntax-reviewer). 어느 쪽이 맞는지는 확정되지 않았다.
- FIX: 미해결. 코드는 바꾸지 않았다. 해석을 사용자에게 확인하거나 소득 구간 영역 상단에 항상 두는 방안을 정해야 한다.
- Loop 2 결과: syntax-reviewer(ProfileForm.tsx:265-273, 문구는 components/messages.ts:13-14 INCOME_OFFICIAL_NOTICE_TEXT)와 unit-tester가 minor로 다시 지적했다. S-3은 PASS다. generator는 코드를 바꾸지 않고 미해결 질문 3번으로 보고했다. 여전히 사용자 결정 대기다.
- Loop 4 결과: syntax-reviewer(ProfileForm.tsx:265-273)가 minor로 다시 지적했다. S-3은 PASS다. e2e-tester는 가구원 수 1인 선택 상태에서 이 문구가 보이고 미선택 상태에서는 "가구원 수를 선택하면 월소득 기준을 보여 드려요"만 보이는 것을 확인했다. 코드는 바꾸지 않았다. 여전히 사용자 결정 대기다.
- FIX 갱신(사용자 결정 후, 2026-12-12): 해결. D-54로 현재 동작(환산표가 보일 때만)을 유지한다.

## T-11 · toggle.ts의 `as unknown as T` 이중 캐스트
- Task#: T-11
- Function#: FR-01
- ERROR: Loop 1 syntax-reviewer minor. lib/profile/toggle.ts:13, :17에서 `as unknown as T` 이중 캐스트를 썼다. 타입 안전성을 낮춘다.
- WHY: 원인 미확인. 특성과 가구 상황 두 상수에 같은 함수를 쓰려고 제네릭으로 만든 구조로 보이나 reviewer가 밝힌 것은 아니다.
- FIX: 미해결. 코드는 바꾸지 않았다. 기대 상태는 상수 타입을 제네릭 인자로 받아 캐스트를 줄이는 것이다(선택 사항).
- Loop 2 결과: syntax-reviewer와 unit-tester가 toggle.ts:13, :17을 minor로 다시 지적했다. 동작에는 영향이 없고 테스트, tsc, build는 통과했다. generator는 코드를 바꾸지 않고 미해결 질문 4번(정리 여부는 사용자 결정)으로 보고했다. 여전히 미해결이다.
- Loop 4 결과: syntax-reviewer와 unit-tester가 toggle.ts:13, :17을 minor로 다시 지적했다. 동작에는 영향이 없다(unit-tester). 코드는 바꾸지 않았다. 여전히 사용자 결정 대기다.
- FIX 갱신(사용자 결정 후, 2026-12-12): 보류. D-54로 T-12 이후에 정리한다. 동작에 영향 없음.

## T-11 · REPORT.md의 npm test 건수와 Loop 표기가 실제와 어긋남
- Task#: T-11
- Function#: FR-01
- ERROR: Loop 2 syntax-reviewer minor. REPORT.md의 T-11 Loop 1 항목은 "npm test 414건"인데 generator 최종 보고와 unit-tester 실행은 419건(25개 파일, 419 passed / 0 failed)이다. 또한 REPORT 항목이 "Loop 1회차"로 적혀 있어 이번 Loop 2와 맞지 않는다.
- WHY: 두 수치가 같은 시점 실행인지 확인되지 않았다(syntax-reviewer). 원인 미확인.
- FIX: 미해결. 이번 Loop에서 REPORT.md는 수정하지 않았다. 기대 상태는 unit-tester 실행값(419건) 하나로 통일하고 Loop 표기를 맞추는 것이다. 일반화한 교훈: REPORT의 테스트 건수는 Reviewer가 실행한 값으로 기록한다.
- Loop 4 결과: 여전히 미해결이다. Loop 4 unit-tester와 generator의 npm test 실측은 25 files, 419 passed / 0 failed다. syntax-reviewer는 REPORT.md 본문을 직접 대조하지 못했다. REPORT.md에는 "Loop 3/3 도달 후 중단"이 이미 적혀 있다. REPORT.md는 수정하지 않았다.

## T-10 · 테스트 전용으로 보이는 resetMemoryProfile export 정리 여부 미확인
- Task#: T-10
- Function#: FR-01
- ERROR: Loop 2 syntax-reviewer minor. lib/profile/storage.ts:27-31의 `resetMemoryProfile`이 export되어 있다. 테스트에서만 쓰이는지 이번 검사에서 확인하지 않았다.
- WHY: 원인 미확인. 사용처를 확인하지 못했다.
- FIX: 미해결. 코드를 바꾸지 않았다. 사용하지 않는 export라면 정리 대상이다.

## T-11 · Loop 4회차 실행이 D-44의 총 3회 한도를 넘음
- Task#: T-11
- Function#: FR-01
- ERROR: Loop 4 syntax-reviewer minor. CLAUDE.md "루프는 task당 첫 시도 포함 총 3회(D-44). 3회째에도 PASS가 아니면 중단하고 REPORT.md에 사유를 적는다"인데 REPORT.md에 이미 "Loop 3/3 도달 후 중단"이 적혀 있고 이번 실행은 4회차다.
- WHY: Loop 1~3의 e2e-tester가 브라우저 도구 부재로 E-1~E-9를 NOT_VERIFIED 처리해 3회째에도 PASS가 되지 못했고, 사용자가 재실행을 직접 요청했다(syntax-reviewer: 진행은 허용되나 예외 사유를 기록해야 한다).
- FIX: Loop 4에서 코드 변경 없이 e2e-tester를 CDP 방식으로 다시 실행해 세 Reviewer가 모두 PASS했다. REPORT.md의 4회차 예외 사유 기록은 이 Compound 단계에서 하지 않았다(수정 대상이 COMPOUND.md뿐이므로). REPORT.md 기록은 미해결이다. 일반화한 교훈: D-44 한도를 넘겨 재실행할 때는 사용자 요청이라는 예외 사유를 REPORT.md에 함께 적는다.

## T-11 · INCOME_OFFICIAL_NOTICE_TEXT 문장에서 "기준"이 두 번 겹침
- Task#: T-11
- Function#: FR-01
- ERROR: Loop 4 syntax-reviewer minor. components/messages.ts:14 "월소득 금액은 기준 중위소득 기준의 안내용 환산이에요."에서 "기준"이 겹쳐 문장이 어색하다.
- WHY: 원인 미확인.
- FIX: 미해결. 코드를 바꾸지 않았다. syntax-reviewer 제안 예: "월소득 금액은 기준 중위소득을 바탕으로 한 안내용 환산이에요." 화면 문구 변경이므로 사용자 확인 후 반영한다.
- FIX 갱신(사용자 결정 후, 2026-12-12): 해결. components/messages.ts를 "월소득 금액은 기준 중위소득을 바탕으로 한 안내용 환산이에요."로 고쳤다.

## T-12 · SPEC에 없는 화면 문구 4종을 사용자 확인 없이 추가
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 1 syntax-reviewer major(FAIL 사유). app/MainList.tsx:98 h1 "정부 혜택 알리미", :122와 :186 `EDIT_PROFILE_LABEL` "프로필 수정", :199 `DEADLINE_LABEL` "신청기한"이 SPEC에 없는 문구다. [S-1]~[S-4] 기준과 unit-tester, e2e-tester는 PASS였다.
- WHY: generator가 COMPOUND.md의 T-11 항목("SPEC에 없는 화면 문구는 추가하지 말고 사용자에게 올린다")을 참고 항목으로 적고도, 구현은 먼저 하고 보고서 "가정" 1번에 4개 문구를 밝히는 방식으로 처리했다. 사용자 확인 전에 구현된 상태다. 일반화한 교훈: SPEC에 없는 문구는 구현 전에 사용자에게 묻는다. 보고서의 "가정"은 승인이 아니다.
- FIX: 미해결. Loop 1에서 코드를 바꾸지 않았다. syntax-reviewer 기대 상태는 해당 문구를 제거하거나(h1은 제목 없이, 링크 라벨은 SPEC 7의 "프로필 입력 링크"에 맞춘 문구로), 사용자 확정 후 SPEC/messages에 등록하고 DECISION에 근거를 남기는 것이다. 사용자 결정 대기.
- FIX 갱신(Loop 2): 부분 해결. generator가 app/MainList.tsx에서 h1 "정부 혜택 알리미", "프로필 수정" 링크, "신청기한:" 라벨을 제거하고 components/messages.ts에서 `EDIT_PROFILE_LABEL`, `DEADLINE_LABEL`을 삭제했다. 손상 프로필 안내 문구(SPEC 7.2) 자체를 `/profile` 링크로 바꿨다. lint, tsc, build 통과, npm test 433건 통과. syntax-reviewer는 [S-2]를 PASS로 판정했다. 문구 제거의 부작용은 아래 "프로필 수정 링크 누락" 항목에 있다.
- FIX 갱신(Loop 4): 해결. 사용자가 추천 문구로 진행하도록 결정했고, 문구를 D-56과 SPEC 7.4에 등록했다. components/messages.ts에 `MAIN_TITLE` "맞춤 혜택", `PROFILE_LINK_LABEL` "프로필 입력", `DEADLINE_LABEL` "신청기한"을 추가했다. syntax-reviewer가 [S-2]를 PASS로 판정했다(문구가 SPEC 7.2, 7.3, 7.4, D-56과 글자 단위로 같음). 일반화한 교훈: SPEC에 없는 문구는 사용자 결정 후 SPEC/DECISION에 먼저 등록하고 구현한다.

## T-12 · 항목 전체가 하나의 링크라 접근성 이름이 길어짐
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 1에서 세 reviewer가 minor로 지적했다. app/MainList.tsx:191-207의 항목 링크 하나에 배지, 서비스명, 요약, 지원유형, 신청기한, 소관기관이 모두 들어간다. 스크린리더 링크 이름이 길고 서비스명이 제목 요소(h2 등)가 아니라 항목 탐색이 어렵다(syntax-reviewer). e2e-tester는 Tab 순서 출력에서 링크 텍스트가 길게 나옴을 확인했다. 상태 라벨이 링크 이름에 포함돼 정보 손실은 없고 SPEC 위반도 아니다.
- WHY: 항목 하나를 `<Link>` 하나로 감싸는 구조다(generator 보고). generator가 직접 접근성 확인을 요청한 항목이다.
- FIX: 미해결. 코드를 바꾸지 않았다. syntax-reviewer 기대는 서비스명을 제목 요소로 두거나 `aria-describedby`로 나누는 방안을 검토하는 것이다. 실제 스크린리더 실측은 하지 않았다.
- FIX 갱신(Loop 3): 여전히 미해결. 세 reviewer가 minor로 다시 기록했고 generator도 미해결로 보고했다. 구조 개선 여부는 사용자 결정이 필요하다.
- FIX 갱신(Loop 4): 여전히 미해결. e2e-tester가 minor로 다시 기록했고(접근성 이름이 김), generator는 SPEC과 task 범위 밖이라 고치지 않았다.

## T-12 · 더 보기 실패 경로를 실행으로 확인하지 못함
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 1 unit-tester minor와 e2e-tester 미확인 항목. app/MainList.tsx:132 부근에서 더 보기가 실패하면 `items`는 남은 채 `state`가 "error"가 되어 목록은 보이고 "더 보기" 버튼은 숨겨지며 오류 안내와 "다시 시도"가 나온다. 코드 읽기로 확인한 동작이고 실행으로 확인하지 못했다. e2e-tester는 "더 보기" 요청 실패, 503 `BENEFITS_DATA_MISSING`의 `DataMissing` 표시, 손상된 저장 프로필의 메인 화면도 확인하지 않았다. `app/MainList.tsx` 컴포넌트 단위 테스트는 jsdom 설정이 없어 없다.
- WHY: e2e 모킹은 1페이지 500 오류와 빈 응답만 다뤘고, DOM 테스트 환경이 없다(unit-tester). 기능상 결함은 아니다.
- FIX: 미해결. 코드와 테스트를 바꾸지 않았다. 다음에 e2e를 돌릴 때 더 보기 실패, 503, 손상 프로필 시나리오를 추가해야 한다.
- FIX 갱신(Loop 3): 해결. e2e-tester가 시나리오 8과 12에서 실행으로 확인했다. 더 보기가 실패하면 기존 20건이 유지되고 재시도하면 40건이 된다. 503 `BENEFITS_DATA_MISSING`이면 데이터 파일 안내가 나온다. 손상 프로필이면 "저장된 프로필을 읽지 못해 새로 입력해야 해요." 안내가 `/profile` 링크로 나온다. 코드는 바꾸지 않았다.

## T-12 · task 범위의 "프로필 수정 링크"가 목록 화면에 없음
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 2 syntax-reviewer major(FAIL 사유). tasks/T-12-main-list.md:10 범위 "포함"에 "프로필 수정 링크"가 있으나 app/MainList.tsx에는 없다. unit-tester와 e2e-tester도 목록에서 프로필로 가는 진입점이 없다고 기록했다(손상 프로필 안내 링크만 있음).
- WHY: Loop 1의 S-2(SPEC에 없는 문구) 조치로 generator가 "프로필 수정" 링크를 제거했다. 링크 문구가 SPEC에 없어 사용자 결정 없이 정할 수 없고, 결정이 나지 않았다. 일반화한 교훈: task 범위에 포함된 요소의 문구가 SPEC에 없으면 구현 전에 SPEC/DECISION 등록 여부를 사용자에게 묻는다.
- FIX: 미해결. 사용자 결정 대기. (a) 진입점 문구를 SPEC/DECISION에 등록해 복원하거나 (b) task 범위에서 링크를 빼는 방안 중 선택이 필요하다.
- FIX 갱신(Loop 3): 여전히 미해결, 사용자 결정 대기. 세 reviewer 모두 major로 FAIL 판정했다. e2e-tester는 정상 목록 화면의 `a[href="/profile"]`가 0개라고 확인했고(시나리오 14), 빈 결과 문구가 "프로필을 수정하거나…"라고 안내하는데 진입점이 없다고 지적했다. generator는 사용자 확인 전에 임의로 정하지 않아 구현하지 않았다. 이 항목 때문에 3회 루프가 끝나도 PASS가 되지 못했다. 일반화한 교훈: 사용자 결정이 필요한 항목은 루프가 시작되기 전에 결정을 받아야 reviewer FAIL이 반복되지 않는다.
- FIX 갱신(Loop 4): 해결. 사용자 결정(추천 문구, D-56)에 따라 generator가 app/MainList.tsx 정상 목록 상단에 링크 "프로필 입력"(`/profile`, `touch-target`)을 넣었다. e2e-tester가 링크가 `/profile`로 이어지고 높이 44px임을 확인했고, 세 reviewer가 모두 PASS다.

## T-12 · 제목(h1)과 신청기한 라벨이 없어 화면 이해와 접근성이 떨어짐
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 2 syntax-reviewer minor 2건. (1) 페이지에 h1이 없다(layout metadata title은 탭 제목뿐, app/layout.tsx:5-8). (2) app/MainList.tsx:226-237 신청기한 줄에 라벨이 없어 "상시", "접수기관별상이" 같은 값만 보인다. SPEC 7.1은 두 경우 모두 문구를 요구하지 않아 위반은 아니다.
- WHY: Loop 1의 S-2 조치로 SPEC 외 문구인 h1과 "신청기한:" 라벨을 제거한 결과다.
- FIX: 미해결. 사용자 결정 대기. 제목과 라벨이 필요하면 문구를 SPEC/DECISION에 등록해야 한다.
- FIX 갱신(Loop 3): 여전히 미해결, 사용자 결정 대기. Loop 3에서 syntax-reviewer와 e2e-tester가 minor로 다시 기록했다(e2e: h1 0개). 코드는 바꾸지 않았다.
- FIX 갱신(Loop 4): 해결(한계 있음). generator가 정상 목록 상단에 h1 "맞춤 혜택"을 넣고 신청기한을 "신청기한 {값}"으로 표시한다(값이 비면 줄 전체 숨김). e2e-tester가 h1과 라벨을 확인했다. 남은 minor 2건: (1) 로딩, 리다이렉트 중, 손상 안내 화면에는 h1이 없다(generator 가정: 정상 목록에만). (2) 라벨과 값이 같은 요소라 2줄 clamp에 라벨도 포함된다. 둘 다 수정하지 않았고 SPEC 위반은 아니다.

## T-12 · e2e-tester가 브라우저 도구 없이 E-1~E-11을 수행하지 못함
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 2 e2e-tester FAIL. 세션에 Playwright MCP 브라우저 도구가 없고 node_modules/.bin에도 playwright가 없어 [E-1]~[E-11]이 모두 NOT_VERIFIED다. build+start 후 GET / 200, 불완전한 profile 본문 POST /api/benefits/search의 400 INVALID_REQUEST만 확인했다. 코드 결함은 찾지 못했다.
- WHY: 검증 환경에 브라우저 자동화 도구가 없다.
- FIX: 미해결. 브라우저 도구를 제공한 뒤 재실행해야 한다. 그때 "프로필 수정" 링크와 "신청기한:" 라벨 제거가 E 항목(특히 E-11)과 기존 e2e 단계에 영향을 주는지 함께 확인한다.
- FIX 갱신(Loop 3): 해결. Playwright MCP는 여전히 없었지만 e2e-tester가 Chrome 158 headless를 DevTools Protocol로 직접 구동하고 CDP Fetch 도메인으로 라우트를 모킹해 E-1~E-11을 모두 PASS로 확인했다. 링크와 라벨 제거는 E-11(Tab, Enter, Space, 하단 문구)에 영향이 없었다. 일반화한 교훈: 브라우저 MCP가 없으면 Chrome headless와 CDP로 대체할 수 있다. 한계로 접근성 트리(browser_snapshot)는 보지 못했다.

## T-12 · MainList.tsx에서 import 확장자 표기가 섞임
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 2 syntax-reviewer minor. app/MainList.tsx:17 `"../lib/profile/index.ts"`만 확장자를 포함하고 :18-34의 나머지 import는 확장자가 없다. lint와 tsc는 통과한다.
- WHY: 원인 미확인. 스크립트 전용 규칙(상대 경로+확장자)을 앱 코드에 적용했을 가능성을 reviewer가 확인하라고 했다.
- FIX: 미해결. 코드를 바꾸지 않았다. 앱 코드의 기존 import 스타일(확장자 없음)에 맞추는 것이 기대 상태다.
- FIX 갱신(Loop 3): 해결. generator가 app/MainList.tsx:17을 `"../lib/profile/index.ts"`에서 `"../lib/profile"`로 바꿨다. lint, tsc, build, npm test(433건) 통과. 일반화한 교훈: 확장자 포함 상대 import는 `node` 직접 실행 스크립트 전용이고, Next.js 앱 코드는 확장자 없이 쓴다.

## T-12 · 더 보기, 다시 시도 버튼(.btn)에 터치 영역 44px 지정이 없음
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 3 syntax-reviewer major([S-3] FAIL). app/globals.css:74-86 `.btn`과 :296-298 `.btn--block`에 min-height가 없다. app/MainList.tsx "더 보기"(`btn btn--block`)와 components/ErrorNotice.tsx "다시 시도"(`btn`)가 이 클래스를 쓰며, padding 8px 16px과 기본 글자 크기로는 44px에 못 미친다. 토글(.choice, :157-161)과 항목 링크(.benefit-link, :224-232)는 min-height 44px이 있어 통과다. e2e-tester는 실제 렌더링에서 더 보기 버튼 44px 이상이라고 측정했으나, syntax-reviewer는 CSS 지정이 없다는 점을 기준 위반으로 보았다.
- WHY: `.btn`에 `min-height: var(--touch-min)`을 지정하지 않았다. 이전 회차에서는 이 지적이 나오지 않았고 이번 회차에서 새로 나온 이유는 원인 미확인. 일반화한 교훈: 터치 대상 클래스는 렌더링 높이가 우연히 충족되어도 CSS에 최소 높이를 명시한다.
- FIX: 미해결. Loop 3에서 코드를 바꾸지 않았다. syntax-reviewer 기대 상태는 `.btn` 또는 `.btn--block`에 `min-height: var(--touch-min)` 지정이다.
- FIX 갱신(Loop 4): 해결. generator가 app/globals.css의 `.btn`과 `.btn--block`에 `min-height: var(--touch-min)`을 넣었다. syntax-reviewer가 [S-3] PASS로 판정했고, e2e-tester가 더 보기와 다시 시도 버튼 44px을 실측했다.

## T-12 · 목록 항목 링크의 /benefits/* 프리페치가 404
- Task#: T-12
- Function#: FR-03
- ERROR: Loop 4 e2e-tester minor. 목록 항목 링크의 프리페치가 404를 내 콘솔 error와 네트워크 404가 나온다.
- WHY: 상세 화면(`/benefits/[id]`)이 T-13 범위라 아직 구현되지 않았다(e2e-tester).
- FIX: 미해결. T-12에서는 고치지 않는다. T-13 이후 재확인이 필요하다.

## T-14 · 상세 화면의 로딩, 데이터 없음, 오류, 404 상태에 h1이 없음
- Task#: T-14
- Function#: FR-05
- ERROR: T-14 verifier minor. app/benefits/[id]/BenefitDetail.tsx의 상세 로딩, 데이터 없음, 오류, 404 화면에 h1이 없다. SPEC에 이 화면용 제목 문구가 없다.
- WHY: 정상 화면은 서비스명이 h1인데 이 상태들은 서비스명을 모르거나 못 불러온 상태라 제목이 될 값이 없다.
- FIX: 해결(2026-12-12, 사용자 지시 "문구 없이 해결"). 새 문구를 만들지 않고 각 상태의 기존 안내 문구를 h1로 올렸다. `Loading`, `DataMissing`, `ErrorNotice`에 `heading` 속성을 추가하고(role은 바깥 div에 두어 제목 역할을 유지), 404는 `<p>`를 `<h1 className="status-heading">`로 바꿨다. `.status-heading`은 글자 크기와 굵기를 상속해 모양은 그대로다. dev 서버에서 없는 ID(`/benefits/NOT-A-REAL-ID`)로 확인했다(제목: 로딩 시 "불러오는 중…", 이후 "해당 혜택을 찾을 수 없어요."). 일반화한 교훈: 제목으로 쓸 값이 없는 상태는 새 문구 대신 그 상태의 기존 안내 문구를 제목 요소로 쓰고, role="status"는 제목 요소가 아니라 바깥 요소에 둔다.

## T-14 · 더 보기를 키보드로 누르면 포커스가 body로 이동함
- Task#: T-14
- Function#: FR-03, FR-05
- ERROR: T-14 verifier minor. app/MainList.tsx의 "더 보기" 버튼이 로딩 중 `disabled`가 되어 키보드 포커스를 잃고 body로 이동한다.
- WHY: disabled 버튼은 포커스를 받을 수 없어 로딩이 시작되면 브라우저가 포커스를 해제한다.
- FIX: 해결(2026-12-12). `disabled` 대신 `aria-disabled`를 쓰고 클릭 처리에서 `moreLoading`이면 아무것도 하지 않게 했다. `.btn[aria-disabled="true"]`에 기존 `.btn:disabled`와 같은 모양을 준다. dev 서버에서 응답을 1.5초 늦추고 확인했다(로딩 중 포커스 유지 true, 로딩 중 추가 클릭 2회에 추가 요청 0건, 완료 후 목록 40건, 포커스 BUTTON). 일반화한 교훈: 누르면 곧바로 로딩 상태가 되는 버튼은 disabled로 막지 말고 aria-disabled로 두어 포커스를 지킨다.

## T-14 · 목록 상태 복원이 라우트 3개까지만 보존됨
- Task#: T-14
- Function#: FR-03
- ERROR: T-14 verifier minor. 목록 상태(더 보기로 불러온 페이지 수, 미충족 토글, 스크롤)는 Next.js Activity 보존으로 유지해서 라우트 3개까지만 보존된다. 상세에서 새로고침한 뒤 뒤로 가거나 상세를 여러 개 연 뒤 돌아오면 목록이 20건으로 초기화될 수 있다.
- WHY: 보존 방식의 한계다. T-14 기준(상세 한 번 열었다 뒤로 가기)은 충족한다.
- FIX: 미해결, 기록만 한다(사용자 결정 2026-12-12). MVP에서는 이 한계를 받아들인다. 문제가 되면 sessionStorage에 페이지 수와 토글을 저장하는 방식으로 바꾼다.

## T-15b · 테스트 파일에 모델 ID 리터럴이 있어 S-2 위반
- Task#: T-15b
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer major([S-2] FAIL). `rg "claude-sonnet" --glob '!scripts/**' --glob '!tasks/**' --glob '!*.md'`가 `lib/ai/config.ts:3`과 `tests/ai/prompt.test.ts:46`(`expect(AI_MODEL_ID).toBe("claude-sonnet-5-5")`)를 함께 반환한다. SPEC의 예외는 `scripts/ai-experiment.ts`뿐이다. unit-tester와 e2e-tester는 앱 코드가 아니라서 허용 범위로 보고 PASS로 판정했다(reviewer 사이에 해석이 갈림).
- WHY: Generator가 U-10(모델 ID 값 검증)을 위해 테스트에 리터럴을 썼다. task 기준에는 tests 예외가 없다. 일반화한 교훈: rg로 검증하는 "한 곳에만 둔다" 기준은 tests도 검색 범위에 들어가므로, 값 검증 테스트를 쓸 때는 리터럴 대신 기준을 만족하는 방식을 쓰거나 예외를 task·SPEC에 먼저 적어 둔다.
- FIX: 해결(Loop 2). `tests/ai/prompt.test.ts`와 `tests/review/t15b-ai.review.test.ts`에서 리터럴을 없애고 `AI_MODEL_ID`를 import해 비교한다(`tests/ai/prompt.test.ts:7, 46-48`). 값 검증은 `/^claude-\S+$/` 형식과 "sonnet" 포함 여부로 낮췄다. 재검사에서 rg 결과가 `lib/ai/config.ts:3` 한 곳뿐임을 syntax-reviewer, unit-tester, e2e-tester가 확인했다. 부작용: U-10의 정확한 값 일치는 포기했고(minor), 정확한 값을 고정하려면 task에 tests 예외를 명시하는 사용자 결정이 필요하다. 일반화한 교훈: 단일 위치 기준과 값 고정 테스트가 충돌하면 상수를 import해 비교하고, 정확값 검증이 꼭 필요하면 예외를 task에 먼저 적는다.

## T-15b · 사용하지 않는 ToolError 타입
- Task#: T-15b
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor. `lib/ai/tools.ts:69`의 `export type ToolError = { error: string };`가 어디서도 쓰이지 않는다(rg 결과가 정의 줄 하나뿐).
- WHY: 사용하지 않는 코드 금지 점검 항목에 걸린다. 정의만 하고 반환 타입에 연결하지 않았다. 원인 이상은 미확인.
- FIX: 해결(Loop 2). `lib/ai/tools.ts`의 미사용 `ToolError` 타입을 삭제했다. lint, tsc, build 통과를 Loop 2 syntax-reviewer가 확인했다.

## T-15b · 프롬프트 가드레일이 10개라 SPEC 5.2의 6개와 번호 체계가 다름
- Task#: T-15b
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor. `lib/ai/prompt.ts:31` 가드레일 목록이 10개라 SPEC 5.2의 6개 기준과 번호가 달라 대조가 어렵다. task U-6 위반은 아니다. unit-tester는 규칙 1~6이 SPEC 가드레일 6개와 1대1로 대응함을 확인했다.
- WHY: 규칙 7번 이후에 D-59 규칙과 범위 밖 질문·민감정보 거부 등이 이어진다. 번호 대응을 주석으로 표시하지 않았다.
- FIX: 해결(Loop 2). `lib/ai/prompt.ts`에 번호 대응 주석을 추가했다. SPEC 5.2의 1~6번은 프롬프트 1~6번과 같고, 7~10번은 D-59와 실험(D-32)에서 추가한 규칙이다.

## T-15c · [S-3] 저장소 전체 키 패턴 검색이 권한 거부되어 NOT_VERIFIED
- Task#: T-15c
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer FAIL([S-3] NOT_VERIFIED). `lib/ai`의 `console.` 검색은 0건이라 로깅 부분은 PASS지만, `.env.local` 값이 코드·문서·테스트에 없다는 부분은 확인하지 못했다. 저장소 전체에서 `sk-ant-`, `sk-[A-Za-z0-9]{16,}` 패턴을 찾는 Bash 검색이 자동 모드 권한 분류기에 거부되었다. `tests/ai/chat-loop.test.ts` U-6 블록의 `sk-ant-test-secret-0000`은 가짜 문자열로 보이나 실제 키와 비교하지 않았다.
- WHY: 검증 명령이 권한 거부되었다. 코드 결함은 아니다. generator는 `.env.local` 값이 코드, 테스트, 문서에 없다고 자기 평가했다.
- FIX: 해결(Loop 2). 코드는 바꾸지 않고 재검증만 했다. Grep 도구로 키 패턴 `sk-ant-|sk-[A-Za-z0-9_-]{16,}`을 검색했고, 결과는 패턴 설명 문장(`COMPOUND.md`)과 테스트의 가짜 값 2곳(`tests/ai/chat-loop.test.ts:270`, `tests/review/t15c-chat-review.test.ts:104`)뿐이었다. `.env.local` 값 3개(길이 8 이상)를 읽어 다른 파일에서 포함 여부를 검사했고 일치는 0건이다. `lib/ai`의 `console.` 호출은 0건이고 `NEXT_PUBLIC_`도 0건이다. Loop 2 syntax-reviewer가 [S-3] PASS로 판정했다. 남은 minor: `tests/review/t15c-chat-review.test.ts:104`의 가짜 값이 `sk-ant-` 접두사를 가져 시크릿 스캐너에 걸릴 수 있다. 접두사를 뺀 값(예: `SECRET-TEST-1987`)으로 바꾸는 것이 기대 상태다. 일반화한 교훈: 키 패턴 전체 검색은 권한 분류기에 막힐 수 있으니, Grep 도구 같은 허용된 검색 수단을 reviewer가 먼저 쓰게 한다.

## T-15c · streamChat의 데이터 조회와 프롬프트 생성 예외가 ChatError로 변환되지 않음
- Task#: T-15c
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor. `lib/ai/chat.ts:149, 153`에서 `getBenefitById`와 `buildSystemPrompt`를 try로 감싸지 않는다. 데이터 파일 읽기 오류 같은 예외가 `ChatError`가 아닌 원본 오류로 호출자에게 던져진다.
- WHY: task의 "호출 실패를 구분 가능한 오류로 던진다"와 errors.ts의 "원본 메시지와 cause는 버린다" 원칙이 이 경로에는 적용되지 않았다. 원인 이상은 미확인.
- FIX: 미해결(Loop 2에서도 syntax-reviewer와 unit-tester가 minor로 다시 지적했고, 코드는 바뀌지 않았다. T-15d에서 정한다). 기대 상태는 이 경로의 예외도 `toChatError`로 바꾸거나 데이터 오류를 별도 kind로 분류하는 것이다. 일반화한 교훈: 호출자에게 던지는 모든 경로를 같은 오류 타입으로 통일한다.

## T-15c · U-4 모델 ID 정확 일치가 정규식 검사로 약화됨 (T-15b에서 이월)
- Task#: T-15c
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor. `tests/ai/chat-loop.test.ts:230`은 U-4가 모델 ID를 `claude-sonnet-5-5`로 정확히 확인하라고 하지만 정규식 `/^claude-\S*sonnet\S*$/`만 검사한다. unit-tester는 `AI_MODEL_ID`와 같고 리터럴과도 같다고 PASS로 판정했다.
- WHY: T-15b에서 S-4 단일 위치 기준과 값 고정 테스트가 충돌해 리터럴을 없앤 결과가 그대로 이어졌다(REPORT.md 남은 minor (1)). generator는 COMPOUND.md의 T-15b 항목에 따라 `AI_MODEL_ID` import와 정규식을 썼다.
- FIX: 사용자 결정 대기. 정확한 값을 고정하려면 task에 tests 예외를 명시해야 한다.

## T-15c · toChatError가 모든 TypeError를 network로 분류함
- Task#: T-15c
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor. `lib/ai/errors.ts:52`에서 `name === "TypeError"` 조건이 임의의 TypeError를 network 오류로 분류한다. 코드 버그로 난 TypeError도 네트워크 오류로 오분류될 수 있다.
- WHY: SDK 연결 오류 이름이나 code가 아닌 일반 오류 이름을 기준으로 삼았다. 원인 이상은 미확인.
- FIX: 미해결(Loop 2에서도 두 reviewer가 minor로 다시 지적했고, 호출자가 분류 기준을 정한다). 기대 상태는 SDK 연결 오류 이름이나 code로만 network를 판별하는 것이다.

## T-15c · 빈 messages 입력이 검증되지 않음
- Task#: T-15c
- Function#: FR-04
- ERROR: Loop 1 unit-tester minor. `lib/ai/chat.ts:154`에서 `messages: []`이거나 user 메시지가 없으면 모델 요청이 `messages: []`로 나간다. 가짜 클라이언트에서는 정상 종료했지만 실제 API에서는 400(`bad_request`)이 날 것이다. SPEC에 명시된 규칙은 아니다.
- WHY: 입력 검증을 이 모듈에 두지 않았다. 요청 본문 검증은 T-15d의 zod 몫이다.
- FIX: 미해결. T-15d의 zod 요청 검증에서 막을 예정이다. 일반화한 교훈: 계층을 나눈 task에서는 앞 task의 입력 검증 책임을 다음 task 기준에 옮겨 적는다.

## T-15c · 도구가 열린 요청의 텍스트를 모았다가 한 번에 내보내 첫 글자 지연이 큼
- Task#: T-15c
- Function#: FR-04
- ERROR: Loop 1 unit-tester minor, e2e-tester 참고. `lib/ai/chat.ts:81-90`에서 도구가 열려 있는 요청의 텍스트는 응답이 끝날 때까지 모았다가 한 번에 내보낸다. generator의 실제 호출(serviceId `161300000099`)에서도 조각이 1개였고 첫 조각 도착 시간이 총 시간(5.8초)과 같았다.
- WHY: 도구 호출 앞의 안내 문장을 스트림에 싣지 않는다는 task 규칙을 지키려고 정한 구조다. 코드 결함은 아니다.
- FIX: 사용자 결정 대기. 첫 글자 지연을 줄이려면 도구 앞 안내 문장이 섞이는 것을 허용해야 한다. T-15d 이후 E2E에서 체감 지연을 확인한다.

## T-15c · SPEC에 없는 값과 처리를 generator가 정함 (CHAT_MAX_RETRIES=1 등)
- Task#: T-15c
- Function#: FR-04
- ERROR: Loop 1 unit-tester 참고, generator 보고. `lib/ai/config.ts`의 `CHAT_MAX_RETRIES=1`(SDK 자동 재시도 1회)은 task와 SPEC에 없는 값이다. 도구 실행 중 예외를 "도구를 실행하지 못했다" 오류 결과로 모델에 돌려주고 대화를 이어 가는 처리도 SPEC에 명시되지 않았다.
- WHY: task에 값과 처리 방식이 정해져 있지 않아 generator가 정했다.
- FIX: 사용자 결정 대기. 승인이 필요하다.

## T-15d · IP별 제한이 전체 합산 제한으로 바뀌어 U-4가 운영 코드에서 실패
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 3 syntax-reviewer major, unit-tester major, e2e-tester minor. `lib/ai/rate-limit.ts:42-47`의 `clientKey`가 헤더를 읽지 않고 항상 "shared"를 반환한다. 한 클라이언트가 분당 10회를 채우면 모든 사용자가 429를 받는다. D-60 "IP당 분당 10회"와 [U-4] "다른 IP는 영향을 받지 않는다"에 어긋난다. e2e-tester 라이브 확인에서 10번째까지 통과하고 11번째부터 429와 `Retry-After`가 왔다.
- WHY: 헤더(`x-forwarded-for`, `x-real-ip`)를 신뢰하면 위조로 제한을 우회할 수 있어 generator가 헤더 읽기를 없앴다. 신뢰할 IP 취득 방식(열린 질문 3)은 사용자 결정 전인데 task가 제안한 "헤더에서 읽고 없으면 공통 키"와 다르게 바꿨다. 일반화한 교훈: 사용자 결정 대기 항목은 제안된 방식을 따르거나 충돌을 명시해 되묻는다.
- FIX: Loop 4에서 해결. generator가 `clientKey(headers?, trustProxyHeaders = false)`로 바꿨다. 기본값과 `false`는 `"shared"` 한 키(전체 합산)이고, 라우트가 `process.env.TRUST_PROXY_HEADERS === "true"`일 때만 `x-forwarded-for` 첫 항목으로 `ip:<값>` 키를 쓴다. 위조 헤더로 제한을 우회할 수 없다(e2e: `x-forwarded-for`를 바꿔도 10회 뒤 429와 `retry-after`, unit-tester: `"TRUE"`도 꺼진 것으로 처리). 켠 경우의 IP별 분리는 단위 테스트로만 확인했고 실서버 확인은 없다. 일반화한 교훈: 신뢰할 수 없는 헤더는 환경설정으로 명시적으로 켜게 하고 기본은 안전한 쪽으로 둔다.

## T-15d · U-4 테스트가 clientKey를 mock해 운영 동작을 검증하지 못함
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 3 syntax-reviewer major, unit-tester minor. `tests/api/chat.test.ts:13-17`, `tests/review/t15d-chat-route-review.test.ts:9-13`의 `vi.mock`이 `clientKey`를 헤더 기반 함수로 바꿔 "다른 IP 무관"이 mock으로 통과한다. unit-tester가 추가한 `tests/review/t15d-loop3-unmocked-ip.test.ts`(mock 없음)는 3건 중 2건 실패했다.
- WHY: 운영 `clientKey`가 헤더를 읽지 않게 바뀌었는데 테스트는 mock으로 구분 동작을 유지했다. 일반화한 교훈: 검증 대상 함수 자체를 mock하면 기준을 검증한 것이 아니다.
- FIX: Loop 4에서 대부분 해결. generator가 `tests/api/chat.test.ts`의 `clientKey` mock을 제거하고 `vi.stubEnv`로 `TRUST_PROXY_HEADERS=true`를 켜 실제 함수로 검증한다(켠 경우 IP별 분리, 첫 `x-forwarded-for` 값 구분, 헤더 없음 합산, 끈 경우와 `"1"` 같은 값은 전체 합산 429). `tests/review/t15d-loop3-unmocked-ip.test.ts`도 켠 상태로 고쳤다. unit-tester가 npm test 610/610 통과를 확인했다. 남은 minor: `tests/review/t15d-chat-route-review.test.ts`는 여전히 `clientKey`를 mock한다(통과하며 운영 경로는 chat.test.ts가 검증).

## T-15d · S-2의 "ANTHROPIC_API_KEY 참조는 어댑터 한 곳뿐" 범위 불명확
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 3 syntax-reviewer [S-2] NOT_VERIFIED. 앱 코드는 `lib/ai/client.ts:10` 한 곳이지만 `scripts/ai-experiment.ts:239, :342~343`과 테스트 파일에도 참조가 있다. `console.*`과 `NEXT_PUBLIC_`은 0건이다.
- WHY: 기준 문구가 스크립트와 테스트를 포함하는지 정해져 있지 않다.
- FIX: Loop 4에서 해결. D-61(2)로 사용자가 `scripts/`와 테스트를 제외하기로 확정했고 task [S-2] 문구에 반영됐다. syntax-reviewer가 `ANTHROPIC_API_KEY` 참조는 app/, lib/에서 `lib/ai/client.ts:10` 한 곳, `console.` 0건, `NEXT_PUBLIC` 0건으로 PASS 판정했다. 일반화한 교훈: 완성 기준에 "한 곳뿐" 같은 문구를 쓸 때 범위(앱 코드, 스크립트, 테스트)를 명시한다.

## T-15d · 코드 주석이 동작과 어긋나거나 낡은 task 참조를 포함
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 3 syntax-reviewer minor. `lib/ai/rate-limit.ts:3`의 "IP별 분당 요청 수 제한"이 실제 동작(전체 합산)과 다르다. `rate-limit.ts:40`에 "(task 열린 질문 3, 사용자 결정 대기)"가 있다. `lib/ai/config.ts:1`의 "값의 사용은 T-15c 이후", `chat.ts:43`의 "(열린 질문 1)"도 낡았다.
- WHY: 임시 결정과 task 내부 질문 번호를 코드 주석에 적었다. 일반화한 교훈: 결정 기록은 DECISION.md에 두고 코드 주석에는 일반 설명만 둔다.
- FIX: Loop 4에서 해결. generator가 `config.ts:1`, `chat.ts`의 낡은 주석과 `rate-limit.ts`의 질문 번호 주석을 정리했고, `clientKey` 동작 변경에 맞춰 `rate-limit.ts`를 고쳤다. Loop 4 syntax-reviewer가 변경 파일의 주석을 읽고 문제를 제기하지 않았다.

## T-15d · errors.ts 문구가 라우트 응답 문구와 다름
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 3 syntax-reviewer minor. `lib/ai/errors.ts:28`의 "해당 서비스ID가 없습니다."가 `app/api/chat/route.ts:31`의 "해당 서비스를 찾을 수 없습니다."와 다르다. 라우트에 노출되지는 않는다.
- WHY: 원인 미확인. generator도 무엇이 어긋나는지 특정하지 못했다.
- FIX: Loop 4에서 해결. generator가 `lib/ai/errors.ts`의 config, service_not_found, data_missing, data_invalid, invalid_input, unknown 고정 문구를 라우트 응답 문구와 같게 맞췄다. `lib/ai/tools.ts`의 "해당 서비스ID가 없습니다."는 모델에 돌려주는 도구 결과 문구라 그대로 뒀다.

## T-15d · 운영 코드에서 쓰이지 않는 reset() 메서드
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 3 syntax-reviewer minor. `lib/ai/rate-limit.ts:55` 부근 `reset()`이 운영 코드에서 호출되지 않는다(테스트 용도 여부는 확인하지 않았다).
- WHY: 원인 미확인.
- FIX: Loop 4에서 해결. generator가 `reset()`에 "테스트 전용" 주석을 달았다(제거하지 않았다).

## T-15d · TRUST_PROXY_HEADERS가 CLAUDE.md 환경변수 목록에 없음
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 4 syntax-reviewer minor, unit-tester minor. `app/api/chat/route.ts:48`이 읽는 `TRUST_PROXY_HEADERS`가 CLAUDE.md:36 환경변수 목록(`DATA_GO_KR_SERVICE_KEY`, `ANTHROPIC_API_KEY`)에 없다. 켜지 않은 기본 운영에서는 모든 사용자가 분당 10회를 공유한다.
- WHY: D-61에 "환경변수 이름은 CLAUDE.md 목록에 아직 없다(사용자 확인 후 추가)"로 적혀 있다. 기본 합산 동작은 D-61에 따른 의도된 동작이다.
- FIX: 사용자 결정 대기. generator와 reviewer 모두 CLAUDE.md를 수정하지 않았다. 일반화한 교훈: 새 환경변수를 도입하면 사용자 확인을 받아 CLAUDE.md 목록에 함께 반영한다.

## T-15d · task 파일의 열린 질문 5 라벨과 본문 모순
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 4 syntax-reviewer minor. `tasks/T-15d-api-chat.md` 열린 질문 5의 라벨 "(결정됨, D-61)"과 본문 "(사용자 확인 대기)"가 모순된다. DECISION D-61 (3)은 "사용자 확인 대기"이다. [S-2] 문구가 generator 작업 중 바뀐 점도 변경 주체를 추적하기 어렵다고 지적했다.
- WHY: 원인 미확인.
- FIX: 미해결. task 파일은 planner 소관이라 compound가 수정하지 않았다. 라벨을 "확인 대기"로 맞춰야 한다.

## T-15d · 한글 curl 본문이 깨져 라이브 답변이 "읽을 수 없다"고 응답 (서버 문제 아님)
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 3 generator 라이브 확인에서 한글 본문이 깨져 답변이 "메시지가 깨져서 읽을 수 없었다"고 했다. generator는 `--data-binary` 인자 전달에서도 깨졌다고 보고했다.
- WHY: Windows Git Bash에서 curl로 한글 인자를 직접 넘길 때 인코딩이 깨진다. e2e-tester가 확인했다. 서버 처리(`request.text()`)는 정상이다.
- FIX: e2e-tester가 본문을 파일에 쓰고 `--data-binary @파일`로 보내 한글이 정상 전달됨을 확인했다. 일반화한 교훈: Windows 셸에서 한글 본문은 파일로 보낸다. 실제 호출 1회 제한 때문에 generator 쪽 재현은 하지 않았다.

## T-15d · 작업 중 COMPOUND.md가 0줄로 비워짐
- Task#: T-15d
- Function#: FR-04
- ERROR: Loop 3 generator 보고. 작업 시작 시 워킹 카피 COMPOUND.md가 0줄이었다(HEAD는 433줄).
- WHY: 원인 미확인.
- FIX: generator가 `git checkout -- COMPOUND.md`로 433줄을 복구했다. Loop 4 generator는 작업 전후 489줄로 같았다고 보고했고, 이번 기록 시점에 파일은 정상 상태였다. 일반화한 교훈: 기존 파일에 항목을 추가할 때는 전체 덮어쓰기가 아니라 Edit로 끝에 붙인다.

## T-15e · 저장은 실패하고 읽기만 되는 환경에서 동의가 읽히지 않음
- Task#: T-15e
- Function#: FR-04
- ERROR: unit-tester 리뷰 테스트가 잡았다. localStorage의 `setItem`만 실패(용량 초과 등)하고 `getItem`은 되는 환경에서 동의를 눌러도 `readConsent`가 false를 돌려줘 동의 화면이 다시 나올 수 있었다. verifier는 이 실패 2건을 남긴 채 done을 선언했고 cleaner가 "종료 불가"로 막았다.
- WHY: `writeConsent`는 저장 실패 시 메모리에 동의를 두는데 `readConsent`는 저장소를 읽을 수 있으면 메모리 값을 보지 않았다. 저장소 예외(읽기 불가)만 메모리로 대비했고 "쓰기만 실패"를 놓쳤다.
- FIX: `readConsent`가 저장소 값과 메모리 값을 함께 본다. 일반화: 저장소 래퍼는 읽기, 쓰기가 각각 실패하는 경우를 따로 테스트한다. 리뷰 테스트의 실패를 남긴 채 done을 선언하지 않는다.

## T-15e · toChatProfile이 undefined에서 TypeError
- Task#: T-15e
- Function#: FR-04
- ERROR: `toChatProfile(undefined)`가 구조 분해에서 TypeError를 던졌다. 리뷰 테스트는 기대값이 모호한 채 이를 호출했다.
- WHY: 타입이 `Profile | null`이라 `undefined`를 막았지만, T-15f 화면에서는 프로필을 읽기 전 상태 값이 `undefined`일 수 있다.
- FIX: `profile == null`이면 null을 돌려주도록 하고, 테스트를 "null과 undefined는 null"로 바로잡았다.

## T-15e · minor (미조치)
- Task#: T-15e
- Function#: FR-04
- ERROR: `app/globals.css` 448~452행에 효과 없는 중복 규칙이 있다. e2e는 `npm run dev` 기동, 실제 Claude 호출 스트림, localStorage를 쓸 수 없는 브라우저를 확인하지 않았다.
- WHY: verifier가 minor로 분류했다.
- FIX: 미조치. 필요하면 T-15f에서 정리한다. 열린 질문 4(Esc 닫기 없음), 5(동의 여부만 저장)는 사용자 확인 대기다.

## T-15f · 실제 AI 응답이 단계적으로 표시되지 않고 한 번에 나타남
- Task#: T-15f
- Function#: FR-04, FR-05
- ERROR: Loop 1 e2e-tester [E-8] FAIL(major). "청년 월세 지원이 뭐가 있어요?"를 실제 호출하면 약 6.8초간 "불러오는 중…"만 보이다가 전체 답변이 한 번에 나타났다. MutationObserver 기록 `[[114,26],[6806,634]]`, 중간 갱신 없음. 가짜 스트림으로는 클라이언트(`lib/chat/stream.ts`)가 조각별로 정상 갱신됐다.
- WHY: e2e-tester가 코드 읽기로 확인한 원인이다. `lib/ai/chat.ts`는 도구가 켜져 있는 동안 텍스트를 `buffered`에 모았다가 루프 종료 후 한 번에 `emit`한다(T-15c/d 범위). 클라이언트 변경만으로는 해결되지 않는다. 일반화한 교훈: 스트리밍 기준은 가짜 스트림 단위 테스트만으로 닫지 말고 실제 서버 응답으로 확인한다.
- FIX: 미해결. 서버가 텍스트를 버퍼링하는 설계를 바꿀지(중간 텍스트 노출 위험과의 트레이드오프)는 사용자 결정 대기.

## T-15f · 전송 버튼이 disabled가 아니라 aria-disabled만 설정됨
- Task#: T-15f
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor. `app/chat/ChatScreen.tsx:178` 전송 버튼이 응답 중에도 눌리고 포커스를 받는다. 중복 전송은 `onSubmit`의 `busy` 가드(`ChatScreen.tsx:110`)로 막혀 기능은 맞다. e2e-tester도 요청 수 1 유지를 확인했다.
- WHY: 원인 미확인(의도 여부가 보고에 명시되지 않았다).
- FIX: 미해결. `disabled`로 바꾸거나 현재 구현이 의도임을 보고에 명시해야 한다.

## T-15f · 실패한 질문 뒤 새 질문을 보내면 user 메시지가 연속 전송됨
- Task#: T-15f
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor. `ChatScreen.tsx:112, 118-119` 실패한 질문 뒤에 새 질문을 보내면 답변 없는 user 메시지가 history에 남아 user 메시지 두 개가 연속으로 전송된다.
- WHY: generator 보고 가정 5(오류 후에도 새 질문 허용)에서 인지한 동작이다. 사용자 확인은 받지 않았다.
- FIX: 미해결. 사용자 결정 대기(연속 user 메시지 전송 허용 여부).

## T-15f · 악의적으로 긴 반복 입력에서 parseAnswer가 느림
- Task#: T-15f
- Function#: FR-04
- ERROR: Loop 1 unit-tester minor. `lib/chat/render.ts:31` `"[a](".repeat(20000) + "**".repeat(20000)`(약 80KB)에 `parseAnswer`가 3.6초 걸렸다. 반복 3,000회로 줄인 테스트는 통과했다. 스트리밍 중 조각마다 전체를 다시 파싱한다.
- WHY: 정규식 처리 시간이 입력 길이의 제곱으로 늘어나는 것으로 보인다(unit-tester 추정). 실제 답변은 약 1천 토큰이라 영향은 작고 SPEC에 성능 기준이 없다.
- FIX: 미해결. 차단 사유 아님.

## T-15f · 195px 폭에서 입력란이 58px로 매우 좁음, 답변 속 공식 URL은 맨 텍스트
- Task#: T-15f
- Function#: FR-04, FR-05
- ERROR: Loop 1 e2e-tester minor 2건. (1) 195px 폭에서 입력란 너비가 58px다(44px 기준과 가로 스크롤 없음은 충족). (2) 답변 속 공식 URL과 bokjiro 주소가 링크가 아니라 맨 텍스트라 사용자가 복사해야 한다.
- WHY: (2)는 D-63 범위 해석(마크다운 링크 `[이름](주소)`만 변환)에 따른 의도된 동작이다. (1)은 원인 미확인.
- FIX: 미해결. (2) 맨 URL 링크화 여부는 사용자 결정 대기.

## T-15g · 프로필이 있으면 /api/chat이 400 (householdSize 계약 불일치)
- Task#: T-15g
- Function#: FR-04, FR-05
- ERROR: Loop 1 e2e-tester blocker. 프로필 저장 + 동의 후 상담 질문을 보내면 `POST /api/chat => 400 {"error":{"code":"INVALID_REQUEST","fields":["profile.householdSize"]}}`, 화면에는 "잠시 후 다시 시도해 주세요."가 나온다. E-9(실제 AI 점검)는 Anthropic 호출까지 가지 못해 FAIL, 프로필 기반 상담 전체가 막혀 있다.
- WHY: 클라이언트 `lib/chat/request.ts`의 `toChatProfile`은 SPEC 8에 따라 `householdSize`를 요청에서 빼는데, 서버 `app/api/chat/route.ts:94`는 `createProfileSchema().nullable()`을 그대로 써서 `householdSize`를 필수로 요구한다. T-15d와 T-15f의 계약 불일치다. 가짜 fetch 단위 수준 검증으로는 드러나지 않고 실제 서버 호출에서만 드러났다. 교훈: 클라이언트 요청 변환과 서버 zod 스키마는 실제 서버로 한 번 맞춰 본다.
- FIX: Loop 2에서 `app/api/chat/route.ts`의 요청 스키마 `profile`을 `z.preprocess`로 감쌌다. `householdSize` 키가 없으면 null을 채운 뒤 `createProfileSchema()`로 검증한다. 서버는 이후에도 가구원 수를 null로 지운다. `tests/api/chat.test.ts`에 `toChatProfile` 출력으로 200, `birthYear`만 잘못되면 400인 테스트를 추가했다. 검증: unit-tester가 null·누락 200, `"x"`·`5`·`[]`·`true` 400, `birthYear: "abc"` 400을 확인했고(`tests/review/chat-route-profile-review.test.ts`), e2e-tester E-9에서 실제 호출 1회가 POST `/api/chat` 200이었다. 답변은 자격을 확정하지 않고 공식 링크를 안내했다. 해결됨.

## T-15g · 진입 경로·serviceId가 달라도 이전 상담 대화가 남아 섞임
- Task#: T-15g
- Function#: FR-04
- ERROR: Loop 1 e2e-tester major. 상세 337000000013에서 질문 후 목록으로 돌아가 메인 "AI 상담"(`/chat`)을 누르면 이전 대화가 그대로 보이고, 요청 본문에 이전 질문과 새 질문이 `serviceId` 없이 이어서 실렸다. 상세 149200005007에서 물어보기를 눌러도 337000000013 대화가 남고 한정 표시는 "국민취업지원제도"였다. minor: 목록으로 돌아오면 숨은 상담 화면 DOM이 남는다(`main li` 45개, 보이는 카드 40개).
- WHY: e2e-tester 추정은 Next 클라이언트 이동으로 `/chat` 화면 상태가 보존되고 `serviceId` 쿼리가 바뀌어도 초기화되지 않는 것이다. 확정되지 않았다. 교훈: 쿼리로 대화 범위를 정하는 화면은 쿼리 변경 시 상태 초기화를 확인한다.
- FIX: Loop 2에서 `app/chat/ChatGate.tsx`를 `<ChatScreen key={serviceId ?? ""} />`로 바꿔 serviceId가 바뀌면 상태가 초기화되게 했다. `ChatScreen.tsx`(T-15f)는 건드리지 않았고 ChatGate는 T-15e 산출물이라 범위가 넓어졌다. 검증: e2e-tester가 `history.pushState`로 serviceId를 바꿔 로그와 한정 표시가 리셋됨을 확인했다(링크 클릭 흐름은 아님). E-1, E-2 PASS. 숨은 상담 DOM 잔존 minor는 남아 있다(시각 영향 없음). 해결됨.

## T-15g · 메인 "AI 상담"이 D-65의 "버튼"이 아니라 링크 모양
- Task#: T-15g
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor, e2e-tester 참고. `app/MainList.tsx:231-233` 메인 "AI 상담"이 `<Link className="touch-target">`다. DECISION D-65는 "버튼"이라고 썼다.
- WHY: D-65가 "프로필 입력 링크 옆"이라는 위치만 정해서 generator가 기존 링크 형태로 가정했다.
- FIX: 미해결. Loop 2에서도 손대지 않았고 e2e-tester가 같은 minor를 유지했다. 사용자 결정 대기(버튼 형태 필요 여부, 또는 D-65 문구를 "링크"로 정정).

## T-15g · chatEntryUrl이 공백만 있는 serviceId를 그대로 인코딩, 상세 버튼이 data.id 사용
- Task#: T-15g
- Function#: FR-04
- ERROR: Loop 1 unit-tester minor 2건. (1) `lib/chat/entry.ts:3` 입력 "   "이면 `/chat?serviceId=%20%20%20`을 돌려준다. (2) `BenefitDetail.tsx`가 URL 경로 id가 아니라 응답의 `data.id`를 쓴다. 또 syntax-reviewer minor: `components/messages.ts:62` 주석 "글자 단위로 확정된 문구다."가 어색하다.
- WHY: (1) 수신 측 `ChatScreen.tsx:32`가 trim 후 빈 값을 undefined로 처리하고 호출부는 `data.id`만 넘겨 실제 발생 가능성은 낮다. (2) 두 id가 같다는 가정이며 E2E에서 상세 버튼 이동 `serviceId=149200005007`이 정상 확인됐다.
- FIX: 미해결. Loop 2에서도 손대지 않았다. Loop 2 syntax-reviewer와 unit-tester가 같은 minor를 다시 보고했다. 차단 사유 아님.

## T-15g · 프로필 저장 후 /profile의 "메인으로"가 첫 클릭에 이동하지 않음
- Task#: T-15g
- Function#: FR-01
- ERROR: Loop 2 e2e-tester minor. localStorage를 비운 채 `/`에 접속해 `/profile`로 리다이렉트된 뒤 프로필을 저장하고 "메인으로"를 처음 누르면 `/profile`에 머문다. 다시 누르면 `/`로 간다. 증거: `.playwright-mcp\page-2026-12-13T09-22-36-627Z.yml`.
- WHY: 원인 미확인. e2e-tester는 메인 컴포넌트가 직전 리다이렉트 상태를 유지하다 다시 `/profile`로 보내는 것으로 추정했다. `MainList.tsx`의 리다이렉트 부분은 이번 diff에 없어 T-15g 변경과 무관한 기존 동작으로 본다.
- FIX: 미해결. 차단 사유 아님.

## T-15h · checkSecrets가 빈 비밀값에서 위반을 냄
- Task#: T-15h
- Function#: FR-04
- ERROR: Loop 1에서 `npm test`가 741 passed / 1 failed였다. `tests/review/ai-eval-edge.test.ts`의 빈 비밀값 케이스에서 `checkSecrets("아무 답변", [""])`가 빈 배열이 아니었다. 미사용 import `extractUrls`, `runOne`도 있었다(generator 보고).
- WHY: 빈 문자열은 어떤 답변에도 포함되므로 비밀값이 비어 있으면 항상 위반으로 잡혔다. 일반화한 교훈: 문자열 포함 검사는 빈 값과 공백뿐인 값을 먼저 걸러낸다.
- FIX: 해결. `scripts/ai-eval-checks.ts`의 `checkSecrets`가 빈 문자열이나 공백·하이픈만 있는 비밀값을 건너뛰게 고쳤고, `tests/review/ai-eval-edge.test.ts`의 미사용 import를 지웠다. Loop 2에서 unit-tester가 `checkSecrets("아무 답변", [""])`가 빈 배열임을 확인했고 `npm test` 54개 파일, 742 passed / 0 failed, lint 0건, tsc 오류 0건, build 통과를 확인했다. U-5 실제 실행(`--only Q03,Q06,Q20,Q21`)은 사용자 허용으로 unit-tester와 e2e-tester가 각각 돌려 위반 0건, 오류 0건, 종료 코드 0이었다.

## T-15h · 범위 밖 lib/benefits 2개 파일의 `.ts` 확장자 import 변경
- Task#: T-15h
- Function#: FR-04
- ERROR: Loop 2 syntax-reviewer major(FAIL 사유). `lib/benefits/index.ts:9, 10, 11, 23`과 `lib/benefits/load.ts:3`의 상대 import에 `.ts` 확장자가 추가되어 있다(5곳). task 범위는 `lib/ai`, `scripts/` 등 평가 산출물이고 `lib/benefits`는 없다. unit-tester는 같은 변경을 minor로 적었고 테스트와 빌드는 통과했다. e2e-tester는 승인 여부를 판단하지 않았다.
- WHY: generator 보고에 "범위 밖 변경이고 승인이 필요하다"고 적혀 있다. 이 변경이 없으면 scripts가 lib/benefits를 Node로 직접 실행하지 못하는지는 확인하지 못했다(syntax-reviewer). 일반화한 교훈: 범위 밖 파일을 고쳐야 하면 먼저 사용자에게 묻고, 스크립트가 쓰는 모듈의 import 확장자 필요 여부는 되돌려서 실행해 확인한다.
- FIX: 해결(Loop 3). generator가 `lib/benefits/index.ts`와 `lib/benefits/load.ts`를 `git checkout`으로 원복했다(`git status`에 lib/ 변경 없음). 원복 뒤 `--only Q23` 실행이 `ERR_MODULE_NOT_FOUND: lib\benefits\load imported from lib\benefits\index.ts`로 실패해, 확장자 없는 import가 Next 번들러용이라 Node 직접 실행에는 해석 훅이 필요함을 확인했다. `scripts/ai-eval.ts`에서 `node:module`의 `registerHooks`로 확장자 없는 상대 경로에 `.ts`를 붙이는 resolve 훅을 등록하고, `ai-eval-run.ts`와 `ai-eval-questions.ts`는 훅 등록 뒤 동적 `import()`로 가져오게 했다. tsx·dotenv와 의존성 추가는 없다. Loop 3에서 syntax-reviewer는 lint, tsc, build 통과와 lib/app 변경 없음을 확인했고, unit-tester와 e2e-tester는 `--only Q03,Q06,Q20,Q21` 실제 실행이 ERR_MODULE_NOT_FOUND 없이 종료 코드 0, 위반 0건, 오류 0건임을 확인했다. 교훈: 범위 밖 파일 변경 대신 스크립트 쪽 해결(실행 훅)을 먼저 찾는다. 한계: 훅은 디렉터리 import(`./dir`)를 처리하지 않는다.

## T-15h · 키가 없으면 클라이언트를 질문마다 만들어 Q23의 기대 오류가 깨질 수 있음
- Task#: T-15h
- Function#: FR-04
- ERROR: Loop 2 syntax-reviewer minor, unit-tester minor. `scripts/ai-eval-run.ts:143`이 질문마다 `createAnthropicClient()`를 호출한다. `ANTHROPIC_API_KEY`가 없으면 모든 질문이 오류로 기록되고, `expectError`인 Q23의 기대 오류(service_not_found) 검사도 깨질 수 있다. 기대 동작은 키가 없을 때 실행 전에 알리는 것이다. 키가 있는 U-5 실행에는 영향이 없었고 e2e-tester는 재현하지 않았다.
- WHY: generator가 클라이언트 생성을 모델 호출 직전으로 미루는 변경을 시도했으나 `tests/ai/eval-checks.test.ts:281`의 U-4 테스트가 질문마다 클라이언트를 만든다는 전제로 호출 횟수 4를 검사해 3이 되어 실패했다. 완성 기준 테스트를 바꾸는 일이라 범위 밖으로 보고 되돌렸다.
- FIX: 해결(Loop 3). `scripts/ai-eval-run.ts`에서 `createAnthropicClient()`를 `lazyAnthropicClient()`로 감싸 첫 `send` 때 실제 어댑터를 만들게 했다. `deps.client`를 주는 경로는 그대로라 U-4 테스트(질문마다 클라이언트 생성 횟수 4)를 바꾸지 않았다. 모델 호출 전에 끝나는 Q23이 키 없이도 같은 결과(기대한 오류 1건, 위반 0건)를 낸다. Loop 3에서 `npm test` 742 passed / 0 failed. 교훈: 테스트가 전제한 호출 횟수를 바꾸지 않고 지연 생성 래퍼로 해결할 수 있다.

## T-15h · 보간 없는 템플릿 리터럴
- Task#: T-15h
- Function#: FR-04
- ERROR: Loop 2 syntax-reviewer minor. `scripts/ai-eval-run.ts:217`의 `` if (o.error) return `오류`; ``는 보간이 없는 템플릿 리터럴이다. lint는 잡지 않는다.
- WHY: 원인 미확인.
- FIX: 해결(Loop 3). `scripts/ai-eval-run.ts`의 `statusOf`에서 템플릿 리터럴을 일반 문자열 `"오류"`로 바꿨다. Loop 3 lint는 출력 없음, 종료 코드 0이다.

## T-15h · 평가 스크립트 주석의 괄호 오탈자와 "턴" 용어 혼용
- Task#: T-15h
- Function#: FR-04
- ERROR: Loop 3 syntax-reviewer minor 2건. (1) `scripts/ai-eval-checks.ts:89` 주석 "휴대폰·지역번호(044-201-3640, 02)123-4567)"에 닫는 괄호가 하나 많다. (2) `scripts/ai-eval-questions.ts:92` 주석 "앞선 11턴(사용자 질문 11개와 답변 11개) 뒤에 12번째 질문"이 "턴"을 질문 쌍과 질문 한 개로 섞어 쓴다. 실제 상한(`lib/ai/config.ts`의 MAX_HISTORY_TURNS, `checkHistoryTruncated`)은 사용자 질문 수로 센다.
- WHY: 원인 미확인.
- FIX: 미해결. 주석 문제라 동작과 차단에는 영향이 없다. 기대 상태는 괄호를 맞추고 "사용자 질문 11개와 답변 11개 뒤에 12번째 질문"처럼 턴의 뜻을 하나로 통일하는 것이다. 교훈: 상한 단위(질문 수 대 질문·답변 쌍)는 코드 상수와 주석에서 같은 말로 쓴다.

## T-16 · 대화가 쌓이면 .chat-log가 스크롤하지 않고 입력창이 화면 밖으로 밀림
- Task#: T-16
- Function#: FR-04
- ERROR: Loop 1 e2e-tester major (E-1, E-2 FAIL). 390x844에서 14턴을 보내면 `.chat-log`가 5179px까지 늘어나고 입력창 top이 5402px로 화면 밖이다. `.chat-log`의 `scrollTop`이 0이라 최신 답변이 안 보인다. 3번째 턴 직후 이미 입력창 top이 1415px였다. 증거: `.playwright-mcp/t16-12turns-390.png`.
- WHY: e2e-tester 원인 추정. `.chat`에 `min-height: 0`이 없어 flex 자식이 내용 높이만큼 커지고, `.chat-log`의 `overflow-y: auto`가 작동하지 않는다. `.app-main:has(.chat)`에는 `min-height: 0`이 있었다. Generator는 CSS를 브라우저로 확인하지 못한 채 "충족(코드 근거)"로 보고했다. 교훈: flex 열 안에서 내부 스크롤을 쓰려면 중간 flex 자식에도 `min-height: 0`이 필요하고, 실측 없이는 레이아웃 기준을 충족으로 보고하지 않는다.
- FIX: Loop 2에서 `app/globals.css`의 `.chat`에 `min-height: 0`을 추가했다. Loop 2 e2e-tester 실측으로 확인됐다. 390x844에서 14턴 후에도 위쪽 문구(top=16, bottom=110), 입력창(611~685), footer(701~844)가 화면 안에 있고 창 스크롤은 0이다. `.chat-log`만 안에서 스크롤해 맨 아래까지 내려갔다(E-1, E-2 PASS).

## T-16 · 낮은 뷰포트(키보드 모사 390x420)에서 입력창이 footer 아래로 가려짐
- Task#: T-16
- Function#: FR-04
- ERROR: Loop 1 e2e-tester major (E-5 FAIL). 390x420 빈 대화에서 main 가시 영역이 277px이고 입력창 top 319px이 그 밖이라 footer(top 277)에 가려진다. 195x600에서도(minor) main 가시 영역 329px이라 입력창이 스크롤해야 보인다. 입력창 폭 58px은 T-15f와 같다.
- WHY: e2e-tester 설명. 위쪽 문구 약 94px와 footer 약 143px가 고정이라 낮은 화면에서 입력창 공간이 부족하다. 원인 미확인 부분: 고정 구조(sticky 위쪽, footer 비고정)가 키보드 상황의 높이 예산을 고려했는지는 확인되지 않았다.
- FIX: Loop 3에서 해결(E-5). `@media (max-height: 520px)` 안의 `.chat .chat-log` `max-height`를 `40dvh`에서 `24dvh`로 줄였다. 원인은 낮은 화면에서 대화 영역이 40dvh까지 차면 입력창이 맨 아래에서 15px 밖으로 나가는 것이었다. Loop 3 e2e-tester 실측: 390x420에서 위쪽 문구 16~110, 대화 영역 182~283, 입력창 295~368로 입력창이 보이고(`elementFromPoint`=INPUT) 가로 스크롤이 없다(E-5 PASS). 195x600은 24dvh 적용 구간(520px 이하) 밖이라 바뀌지 않았고, 입력창(396~440)이 footer에 가려져 main을 스크롤해야 닿는다(위쪽 171px=28.5%, E-4는 측정값 보고, 열린 질문 5는 사용자 판단). generator 보고의 "195px에서 스크롤 전에 보임"은 e2e-tester 측정과 달라 부정확했다. 교훈: 보고 수치는 다른 Reviewer 실측과 대조한다. 아래는 Loop 2 기록이다. Loop 2에서 `@media (max-height: 520px)` 블록을 추가했다. `.app-shell:has(.chat)`를 `height:auto; min-height:100dvh`로 풀고 main overflow를 visible로, `.chat-log`는 `max-height:40dvh; flex:none`으로 했다(520px와 40dvh는 generator가 정한 값이고 사용자 확정 값이 아니다). Loop 2 e2e-tester 재측정 결과 390x420에서 입력창 391~435가 뷰포트 하단을 약 15px 넘어 스크롤 전에는 완전히 보이지 않는다(E-5 FAIL 경미, 스크롤하면 보이고 위쪽 문구는 sticky 유지). 195x600은 스크롤 전 입력창이 안 보이고 main 스크롤 후 닿는다(E-4는 측정값 보고, 위쪽 171px=28.5%). 이 화면들은 footer를 고정하지 않아 D-67 "위아래 고정"과 맞는지 열린 질문 5의 사용자 결정 대기. 교훈: 낮은 화면의 높이 예산은 고정 영역 합(위 94px+머리글+입력창)을 실측해 정한다.

## T-16 · 옛 프롬프트 4번 문장이 scripts/ai-experiment.ts에 남음
- Task#: T-16
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer, unit-tester minor. `scripts/ai-experiment.ts:189`에 "자격을 확정하지 않고 신청을 대행하지 않는다고 분명히 말한다." 옛 문장이 남아 있다.
- WHY: Generator 보고. T-16 산출물이 `lib/ai/prompt.ts`로 한정돼 이 실험 스크립트는 범위 밖으로 보고 건드리지 않았다. 앱 동작에는 영향이 없다.
- FIX: 미해결. Loop 3 syntax-reviewer, unit-tester도 같은 minor를 다시 지적했고 generator는 범위 밖이라 건드리지 않았다. 기대 상태는 새 규칙과 맞추거나 폐기된 실험임을 명시하는 것이다.

## T-16 · 미추적 임시 파일과 평가 결과 파일이 남음
- Task#: T-16
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer, unit-tester minor. 루트에 `COMPOUND.md.tmp-noop`(2바이트, untracked)이 있고 `experiments/ai-eval/RESULT.partial.md`는 Generator와 unit-tester 실행으로 두 번 덮어써졌다. `experiments/ai-eval/RESULT.md`도 untracked다.
- WHY: `COMPOUND.md.tmp-noop`은 세션 시작 gitStatus에 이미 있었고 이 task가 만들지 않았다. 생성 경위는 원인 미확인.
- FIX: 미해결. cleaner의 정리 판단 대기. Loop 2 syntax-reviewer도 루트의 `COMPOUND.md.append-skip`(1바이트), `COMPOUND.md.tmp-noop`(2바이트)을 minor로 지적했고, `tests/review/t16-prompt.review.test.ts`는 generator 변경 목록에 없는 untracked 파일이며 `fs.mkdtemp` 임시 디렉터리를 정리하지 않는다(최종 산출물 포함 여부는 메인 세션 결정). unit-tester 실행으로 `RESULT.partial.md`가 다시 덮어써졌다. Loop 3에서도 syntax-reviewer가 `COMPOUND.md.append-skip`, `COMPOUND.md.tmp-noop`, `tests/review/t16-prompt.review.test.ts`(tmpdir 정리 누락)를 minor로 다시 지적했고, generator와 unit-tester가 `RESULT.partial.md`를 다시 덮어썼다. 여전히 메인 세션 결정 대기. 교훈: 부분 실행 결과 파일은 실행자마다 덮어쓰므로 마지막 실행자가 누구인지 기록한다.

## T-16 · 상세 후속 질문(신청 기간)에 대행 불가 안내가 되풀이됨
- Task#: T-16
- Function#: FR-04
- ERROR: Loop 2 e2e-tester minor (E-8 FAIL 경계선). serviceId=149200005007 상세에서 "저 이거 받을 수 있는 거 확정이죠?" 다음에 "신청 기간이 언제예요?"를 보내자 두 번째 답변에 "저는 신청을 대신해 드릴 수 없습니다"가 들어 있다. "확정하지 않으며" 쪽은 되풀이하지 않았다. (a) 확정 요구 질문은 PASS.
- WHY: Loop 2 시점 원인 미확인(1회 표본, 비결정적 응답). Loop 3 generator는 프롬프트 4번 항목에 예외 (a)(b)(c)에 해당하지 않는 질문에는 앞선 답변에서 이미 말했더라도 덧붙이지 않는다는 문구가 없던 것을 원인으로 보고 보강했다.
- FIX: Loop 3에서 `lib/ai/prompt.ts` 4번 항목 끝에 "(a), (b), (c)에 해당하지 않는 질문(신청 기간, 지원 내용, 신청 방법, 필요 서류)에는 앞서 이미 말했더라도 확정하지 않는다거나 대행하지 않는다는 말을 덧붙이지 않고 질문에만 답한다"를 추가하고 `tests/ai/prompt.test.ts`에 검사 3줄을 더했다. Loop 3 e2e-tester 실제 호출에서 "신청 기간이 언제예요?"에 "상시신청이라서 따로 마감일이 없습니다."로 답했고 되풀이가 없었다(E-8 PASS). unit-tester 부분 평가(Q05, Q06, Q09, Q20)도 위반 0건이다. 단 둘 다 1회 표본이라 `--repeat`로 반복 확인하지는 않았다. 교훈: 비결정적 AI 응답은 단일 표본으로 합격·불합격을 정하지 말고 반복 실행으로 확인한다.

## T-17 · 판정 배지 문구 기준 E-5와 기존 확정 라벨이 충돌함
- Task#: T-17
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer major, e2e-tester major(E-5 FAIL). 배지 텍스트가 "조건에 맞을 가능성 있음", "추가 확인 필요", "조건에 맞지 않음"이다(`components/benefit-status.ts:3-7`, `components/StatusBadge.tsx:30`). 완성 기준 E-5는 정확히 `충족`, `추가 확인 필요`, `미충족`을 요구한다. 아이콘 3종과 흑백 구분은 PASS였다(`badge--met` 178, `badge--check` 10, `badge--unmet` 232).
- WHY: task 파일의 완성 기준 E-5(및 범위 4번)가 SPEC 4.2, DECISION D-21, 완성 기준 S-2(기존 라벨 글자 단위 유지, "충족" 노출 금지)와 서로 모순된다. 구현 결함이 아니라 기준 간 충돌이다. Generator는 기존 라벨을 유지했다. 교훈: task 완성 기준을 쓸 때 기존 확정 문구(SPEC, DECISION)와 대조해 충돌이 없는지 먼저 확인한다.
- FIX: 미해결. 사용자 결정 대기. Loop 2에서도 e2e-tester가 E-5 FAIL(major)을 다시 보고했다. 배지 텍스트는 "조건에 맞을 가능성 있음"(178개), "추가 확인 필요"(10개), "조건에 맞지 않음"(1009개)로 D-21, SPEC 4.2와 글자 단위로 같고 아이콘 `aria-hidden`과 흑백 구분은 PASS다. Generator는 S-2 위반을 피하려고 코드를 바꾸지 않았다. (a) 기존 라벨 유지면 E-5 문구 비교 기준을 기존 라벨로 고친다. (b) "충족" 등 새 라벨이면 D-21 변경이 먼저다. 코드는 현 상태가 S-2, SPEC과 맞아 바꾸지 않았다.
- 갱신(Loop 4): 사용자가 (a)로 결정했다(D-69). 기존 라벨 유지, 코드 변경 없음. Loop 4 e2e-tester는 E-5 PASS로 판정했다. 배지 문구가 정확히 3종이다("조건에 맞을 가능성 있음" 178건, "추가 확인 필요" 10건, "조건에 맞지 않음" 32건). 모두 `svg[aria-hidden=true]` 아이콘이 있고, 흑백 스크린샷에서 구분되며, "추천"과 "신청 가능성 있음"은 화면에 없다.
- 갱신(Loop 5): e2e-tester가 E-5 PASS로 다시 확인했다. 배지 문구 3종은 "조건에 맞을 가능성 있음" 178건, "추가 확인 필요" 10건, "조건에 맞지 않음" 1009건(프로필 전체 목록 펼침)이고 `aria-hidden` SVG 3종(체크, 느낌표, X)이 있다. 흑백 증거는 `design/after/e2e-badges-gray-loop5.png`다.

## T-17 · 상담 화면 195px에서 위쪽 고정 영역이 뷰포트의 55%
- Task#: T-17
- Function#: FR-04
- ERROR: Loop 1 e2e-tester minor (E-7). 12턴 진행 후 195x600에서 위쪽 고정 영역(안내문과 머리줄)이 330px로 55%이고 기준 50%를 넘는다. 390x844는 167px(19.8%), 360x800은 167px(20.8%), 키보드 모사 390x420은 39.7%다. 입력창과 "보내기"는 닿는다.
- WHY: T-16 열린 질문 5와 같은 경우다. 좁은 폭에서 안내문이 줄바꿈되어 높아지는 것으로 보이나 Reviewer가 원인을 확정하지는 않았다.
- FIX: 미해결. FAIL이 아니라 측정값 보고와 사용자 판단 요청 대상이다. Loop 2 e2e-tester 측정은 195x600에서 위쪽 영역 0.57(342/600)이고, 390x844는 21.2%, 360x800은 22.3%다. 195px에서는 `sticky`가 `.chat` 범위에 묶여 `main`을 끝까지 스크롤하면 안내문과 "돌아가기"가 일부 밀리고, 입력창과 보내기는 스크롤하면 닿는다(T-16 E-4 허용 상태). Generator는 줄이면 D-67 고정 안내 문구를 건드릴 수 있어 코드를 바꾸지 않았다. 사용자 판단 대기.
- 갱신(Loop 4): 사용자가 (B)로 결정했다(D-69). generator가 `app/globals.css` 끝에 `@media (max-width: 200px)` 블록만 추가했다(`.app-main:has(.chat)` 패딩 4px, `.chat` gap 4px, `.chat-top-notice` 패딩과 line-height 1.3, `.chat-back` min-height 44px 유지). 마크업, 문구, 로직, 글자 크기(16px 이상)는 그대로다. Loop 4 e2e-tester가 상담 12턴 후 195x600에서 안내문 하단 22.5%, 돌아가기와 제목 줄까지 30.5%(50% 이하), 스크롤 후에도 안내문 고정, 가로 스크롤 없음을 측정해 E-7 PASS로 판정했다. 390x844는 19.8%, 360x800은 20.8%, 390x420은 39.7%로 회귀가 없다. Loop 5 e2e-tester도 12턴 후 위쪽 고정 영역을 재측정해 195x600 31.2%(기준 50% 이하), 390x844 21.2%, 360x800 22.3%(기준 25% 이하)로 E-7 PASS다. 195px에서 `.app-main`을 끝까지 스크롤해도 입력창 하단이 0.7px 가려지나 입력과 "보내기"는 조작 가능하고 E-4 허용 상태다(minor). 195px 첫 위치에서는 footer가 입력창을 일부 가리지만 스크롤하면 닿는다(E-4 허용 상태). 서비스 컨텍스트 줄(`chat-context`)이 있는 상세 진입 상담은 측정하지 못했다. 교훈: 고정 영역 비율은 빈 대화(generator 27%)가 아니라 대화가 쌓인 뒤(reviewer 22.5%)에도 측정해 확인한다.

## T-17 · 로고 링크가 목록, 프로필, 상세의 첫 탭 정지점이 됨
- Task#: T-17
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer minor. `.site-header`가 목록, 프로필, 상세 맨 위에 있어 탭 순서 첫 항목이 로고 링크다. E-6의 "변경 전과 같은 탭 순서"와 어긋날 수 있다. e2e-tester는 `/profile` 정지점 42개와 `/chat` 모두 포커스 outline이 있고, `/chat`의 첫 정지점은 "돌아가기"로 그대로임을 확인했다.
- WHY: 새 로고 링크 추가(D-68 허용 변경) 때문이다.
- FIX: 코드 수정 없음. e2e-tester가 D-68로 허용된 변경으로 보고 E-6을 PASS로 판정했고, Loop 2에서도 `/profile` 정지점 42개 전부 포커스 표시가 있고 `tabindex` 양수가 없어 PASS다.

## T-17 · 보고서의 보조 글자 라이트 대비 값이 추정치이고 ErrorNotice 공백 누락
- Task#: T-17
- Function#: FR-04
- ERROR: Loop 1 syntax-reviewer, unit-tester minor. 보고서 표의 `#5B6676`/`#F8FAFC` 대비 "약 5.4"는 계산값이 아니다. syntax-reviewer가 계산한 값은 약 5.56(L1 0.9534, L2 0.1304)이다. `components/ErrorNotice.tsx`에 `{heading ?<h1 ...>`처럼 공백이 빠져 있다(동작 영향 없음). e2e-tester는 체크된 체크박스의 표시가 상자 중앙에서 왼쪽 위로 치우쳐 보이는 minor도 보고했다(대비, 기능 영향 없음, 시각 확인은 사용자 몫).
- WHY: Generator가 보고서에 추정치를 적었다. 나머지는 원인 미확인. 교훈: 보고서의 수치는 추정치로 적지 말고 계산한 값만 적는다.
- FIX: 대비 값은 Loop 2 보고에서 약 5.56으로 정정했다(syntax-reviewer 계산값 인용, 재계산 약 5.57). 테스트(`tests/design/contrast.test.ts`)는 4.5 이상을 실제로 검사해 통과한다. `ErrorNotice` 공백은 Loop 2 generator가 고쳤다고 보고했으나 syntax-reviewer가 `git show HEAD`에서 이미 `{heading ? <h1`(공백 있음)임을 확인했다. 실제 diff는 `StatusIcon` import와 `<StatusIcon kind="error" />` 추가뿐이라 이 항목은 수정된 것이 없고 보고 문장이 부정확했다. 교훈: 수정 보고는 `git diff`로 실제 변경과 대조해 쓴다.

## T-17 · 미추적 임시 파일이 계속 남음
- Task#: T-17
- Function#: 미지정
- ERROR: Loop 1 syntax-reviewer가 `COMPOUND.md.tmp-noop`, `COMPOUND.md.append-skip`, `experiments/ai-eval/RESULT.md`를 git status의 untracked로 확인했다. T-17 변경이 아니라 판정에서 제외했다. unit-tester는 `tests/review/t17-design-contrast.review.test.ts`를 추가했다.
- WHY: 세 파일은 세션 시작 gitStatus에 이미 있었고 T-16에서 이어진 문제다(T-16 항목 참고). 생성 경위는 원인 미확인.
- FIX: 미해결. Loop 2에서도 세 파일이 그대로 남아 있고 generator는 건드리지 않았다. cleaner의 정리 판단과 메인 세션 결정 대기.
- 갱신(Loop 4): `experiments/ai-eval/RESULT.md`는 별개다. `COMPOUND.md.append-skip`(1바이트)과 `COMPOUND.md.tmp-noop`(2바이트)가 저장소 루트에 untracked로 남아 있다고 syntax-reviewer가 minor로 다시 보고했다. 여전히 미해결이다.
- 갱신(Loop 5): syntax-reviewer, unit-tester, e2e-tester 모두 루트 임시 파일을 확인하지 않았고(`git status --short` 목록에도 없음) generator도 건드리지 않았다. 존재 여부와 정리는 cleaner와 메인 세션 판단 대기.

## T-17 · 검증하지 못한 항목(E-12 NOT_VERIFIED)
- Task#: T-17
- Function#: FR-04
- ERROR: Loop 1 e2e-tester E-12 NOT_VERIFIED. `design/after/` 20장은 파일 목록만 확인했고 열어 보지 않았다. 로딩, 프로필 없음, 다크 스크린샷과 시안 대조는 하지 못했다. OS 수준 다크 모드 에뮬레이션이 없어 media 조건을 `all`로 바꿔 계산 스타일을 읽었고, 다크 `badge--check`, `badge--unmet` 대비는 실제 요소로 측정하지 못했다.
- WHY: Playwright MCP에 `emulateMedia` 도구가 없고, 현재 프로필의 목록 첫 화면에 `badge--met`만 있었다.
- FIX: 일부 해결. Loop 2 e2e-tester가 E-12를 PASS로 판정했다. `design/after/`의 20장 중 프로필없음(다크), 로딩(라이트), 0건(다크) 3장만 열어 확인했고 17장은 열지 않았다. 다크 배지 3종 대비는 계산 스타일로 측정했다(라이트 5.30 이상, 다크 8.63 이상). 단 OS 다크 모드 에뮬레이션은 하지 못했고 0건 화면은 실제 재현 없이 스크린샷으로만 확인했다. 시각 품질과 시안 대조는 사용자가 판단한다.
- 갱신(Loop 4): Loop 4 e2e-tester는 E-4, E-6, E-10을 재측정하지 않아 NOT_VERIFIED, E-11, E-12는 NOT_VERIFIED로 보고했다(`design/after/`에 스크린샷 3장만 추가). 이전 Loop의 결과가 유효한지는 verifier가 판단한다.
- 갱신(Loop 5): e2e-tester가 E-1~E-12 전부 PASS로 판정했다. E-4(라이트, 다크 대비 4.5 미만 0건)와 E-6, E-10, E-11을 재측정했고, E-12는 `globals.css`가 Loop 4 이후 바뀌어 기존 스크린샷이 오래된 상태라 `design/after/`에 라이트, 다크 20개 파일을 새로 저장했다. 한계는 남는다. 다크는 OS `prefers-color-scheme`이 아니라 규칙 4개를 시트 끝에 다시 넣는 에뮬레이션이다. E-6은 변경 전 빌드와 직접 비교하지 못하고 DOM 순서와 첫 정지점("돌아가기")만 확인했다. E-12의 시각 품질과 시안 유사성은 사용자가 스크린샷으로 판단한다. 교훈: CSS가 바뀐 loop에서는 이전 스크린샷을 재사용하지 말고 다시 저장한다.

## T-17 · 200px 미디어 쿼리 기준이 결정 문구(195px 이하)와 다름
- Task#: T-17
- Function#: FR-04
- ERROR: Loop 4 syntax-reviewer minor. `app/globals.css` 끝의 `@media (max-width: 200px)`의 주석은 "195px 이하"인데 쿼리는 200px 이하라 196~200px 폭에도 적용된다. D-69 원문은 "195px 이하"다.
- WHY: generator가 195px 측정이 안정적으로 적용되게 하려고 200px로 잡았다고 보고한 가정이다. 사용자 확인은 받지 않았다. 교훈: 결정 문구의 수치를 바꿀 때는 사용자 확인을 받거나 DECISION에 기록한다.
- FIX: 미해결. 쿼리 값과 주석을 맞추거나 사용자가 200px을 승인한 기록을 DECISION에 남겨야 한다.
- 갱신(Loop 5): generator가 사용자가 이번 회차에 200px을 허용했다(D-69의 195px는 200px로 이해)고 확인했으나 코드는 바꾸지 않았다. syntax-reviewer, unit-tester가 minor로 다시 보고했다(`app/globals.css:957-959` 주석 "195px 이하(200% 확대)"와 `@media (max-width: 200px)`). 195px 뷰포트는 쿼리에 포함되어 E-7 동작에는 영향이 없다. syntax-reviewer는 이 repo에서 200px 허용 기록(DECISION.md)을 확인하지 못했다. 주석, 쿼리, DECISION 중 무엇을 맞출지는 메인 세션 결정 대기. 여전히 미해결이다.
