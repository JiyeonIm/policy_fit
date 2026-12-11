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
