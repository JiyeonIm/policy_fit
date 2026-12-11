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

## T-05 · SPEC 4.4 교육청 문구와 U-3 구현 불일치
- Task#: T-05
- Function#: FR-03
- ERROR: lib/benefits/search.ts:55는 교육청을 `name === \`${sido}교육청\``로 거른다. SPEC.md:136은 "`소관기관명`이 사용자의 시도명으로 시작할 때만 포함", DECISION.md:260은 "일치할 때만"이라고 적어 문구가 서로 다르다(Loop 3 syntax-reviewer minor).
- WHY: 코드는 task U-3("서울특별시교육청만 포함")을 따랐고, SPEC 4.4 문구는 접두 일치로 읽힌다. 문서끼리 표현이 다르다.
- FIX: 사용자 결정 대기. SPEC 수정은 사용자 결정 사항이라 코드와 SPEC은 수정하지 않았다.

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
