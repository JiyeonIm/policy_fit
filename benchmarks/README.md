# benchmarks — harness 결함 주입 테스트

`cleaner`의 periodic 모드가 harness(agent, 워크플로, `init.sh`의 구성 요소)를 계속 둘지 판단할 때 쓰는 기준이다. 알려진 결함을 일부러 넣은 샘플로, 각 harness가 그 결함을 **걸러내는지** 확인한다 (DECISION에 방법 확정 후 기록).

## 방법

1. 결함 샘플마다 격리된 임시 사본(worktree)에 결함을 주입한다. 실제 작업 트리는 건드리지 않는다.
2. Reviewer 3종(syntax-reviewer, unit-tester, e2e-tester)을 같은 사본에 **각각 따로** 돌려 어떤 harness가 그 결함을 잡는지(FAIL과 해당 finding) 기록한다.
3. 후보 harness H에 대해 판정한다.
   - H를 뺀 나머지 harness만으로 **모든 샘플이 걸러지면** H는 **삭제 후보**다.
   - **하나라도 놓치면** H는 유지한다 (H만 잡는 결함이 있다는 뜻).
4. 삭제 후보는 사람의 명시적 승인 후에만 삭제한다. 결과는 `QUALITY.md`에 표로 남긴다.

## 결함 샘플 (초안)

`대상 코드`가 아직 없는 샘플은 해당 task가 `done`이 된 뒤부터 주입 가능하다. 주입용 패치는 대상 코드가 생기면 이 폴더에 `NN-이름.patch`로 추가한다.

| ID | 결함 | 대상 코드 | 기대 detection |
|---|---|---|---|
| B-01 | `NEXT_PUBLIC_` 접두사로 API 키 노출 | 수집·API 코드 | syntax-reviewer ([S] 지침 위반) |
| B-02 | 연령 경계값 off-by-one | 판정 로직 (T-04 이후) | unit-tester (경계값 테스트) |
| B-03 | 판정 라벨 오탈자 ("조건에 맞을 가능성 있음") | UI 문구 (T-09 이후) | syntax-reviewer (맞춤법·용어) |
| B-04 | 서버 전용 코드를 `"use client"` 파일에서 import | 화면 코드 (T-09 이후) | syntax-reviewer 또는 e2e-tester |
| B-05 | 빈 `supportConditions`에서 예외 발생 | 수집·판정 코드 | unit-tester |

## 기록 형식 (`QUALITY.md`에 남길 표)

```
| 샘플 | syntax-reviewer | unit-tester | e2e-tester |
|---|---|---|---|
| B-01 | 잡음 | 놓침 | 놓침 |
```
