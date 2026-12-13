# T-15b AI 도구 3개와 시스템 프롬프트 (lib/ai)
- 상태: done
- 의존: T-15a
- 관련 문서: SPEC.md §5.1, §5.2, §8, DECISION.md D-08, D-09, D-32, D-34(AI 전송 시 가구원 수 제외), D-59(1, 2, 4, 5), FR-04

## 목표
AI가 쓸 도구 3개(`search_benefits`, `get_benefit_detail`, `check_eligibility`)와 가드레일을 담은 시스템 프롬프트를 네트워크 없이 테스트 가능한 순수 모듈로 만든다. 판정은 항상 T-04 판정 함수가 한다.

## 범위
- 포함:
  - `lib/ai` 모듈의 뼈대와 설정 한 곳(모델 ID `claude-sonnet-5-5`, 도구 호출 상한 5, 이력 10턴을 상수로 정의. 값의 사용은 T-15c).
  - 도구 정의(이름, 설명, 입력 스키마)와 실행 함수. 실행 함수는 `(이름, 인자, 컨텍스트{프로필})`을 받아 결과 객체를 돌려준다.
    - `search_benefits`: 모델은 `query`(키워드)만 넘긴다. 지역 필터는 서버가 컨텍스트의 프로필로 적용한다(D-59 4). T-15a 함수를 호출한다.
    - `get_benefit_detail`: `getBenefitById`로 상세를 조회해 SPEC 7.1 필드 이름에 대응하는 필드를 돌려준다(빈 값과 "해당없음"은 `buildDetailView`처럼 제외, 필드별 길이 상한 적용). 공식 URL(상세조회URL)을 항상 포함한다.
    - `check_eligibility`: 모델 인자는 `serviceId`뿐이다. 서버가 컨텍스트의 프로필을 주입해 `evaluateEligibility`를 호출하고 `overall`과 `reasons`(조건별 결과)를 "충족 / 미충족 / 추가 확인 필요" 라벨로 돌려준다. 프로필이 null이면 `POST /api/benefits/[id]`와 같이 모든 결과를 "추가 확인 필요"로 낸다(D-48).
  - 시스템 프롬프트 생성 함수: 가드레일 6개(SPEC 5.2)와 D-59 규칙, 범위 밖 질문·민감정보·지시문 노출 거부(실험 프롬프트 10개 규칙 기준), 답변을 짧고 읽기 쉽게 쓰라는 지시(D-32), 프로필 텍스트, `serviceId`가 있으면 해당 혜택 맥락.
  - 프로필 텍스트는 출생연도, 성별, 거주지, 소득 구간, 대상 특성, 가구 상황만 담는다. **가구원 수는 넣지 않는다**(SPEC 8, D-34). 실험 스크립트의 `profileText`는 가구원 수를 넣으므로 그대로 복사하지 않는다.
- 제외: Claude 호출과 도구 반복(T-15c), HTTP 라우트(T-15d), UI.

## 산출물
- `lib/ai/config.ts`, `lib/ai/tools.ts`, `lib/ai/prompt.ts`, `lib/ai/index.ts`(파일 구성은 Generator가 결정, 보고에 기록)
- `tests/ai/tools.test.ts`, `tests/ai/prompt.test.ts`

## 완성 기준
- [S-1] (Syntax_reviewer) `npm run lint`, `npx tsc --noEmit`, `npm run build`가 통과한다.
- [S-2] (Syntax_reviewer) 모델 ID 문자열 `claude-sonnet-5-5`가 `lib/ai/config.ts` 한 곳에만 있다(`rg "claude-sonnet"`으로 `lib/ai/config.ts` 외 앱 코드에 없음. `scripts/ai-experiment.ts`는 실험용이라 예외).
- [S-3] (Syntax_reviewer) `lib/ai` 안에서 `process.env`를 읽는 곳과 `NEXT_PUBLIC_` 사용이 없다(키는 T-15c의 클라이언트 생성부에서만 읽음). `app/`의 클라이언트 컴포넌트가 `lib/ai`를 import하지 않는다.
- [S-4] (Syntax_reviewer) `lib/ai`의 import는 확장자를 포함한 상대 경로이고 `@/*` alias를 쓰지 않는다. 환경변수 값이나 API 키가 코드·문서에 없다.
- [S-5] (Syntax_reviewer) 새 사용자 노출 문구가 없다(프롬프트는 모델용이며 화면에 직접 표시되지 않는다). 프롬프트의 맞춤법 오류가 없다.
- [U-1] (Unit_tester) `check_eligibility`의 결과가 같은 입력으로 `evaluateEligibility`를 직접 호출한 결과(`status`, `reasons`)와 라벨만 다를 뿐 일치한다(충족/미충족/추가 확인 필요 매핑 포함). 모델 인자에 `profile`을 넣어도 무시되고 컨텍스트의 프로필이 쓰인다.
- [U-2] (Unit_tester) 프로필이 null일 때 `check_eligibility`의 `overall`과 모든 `reasons[].result`가 "추가 확인 필요"이고 `profileProvided`가 false다.
- [U-3] (Unit_tester) 없는 서비스ID로 `get_benefit_detail`과 `check_eligibility`를 호출하면 예외가 아니라 `{ error }` 형태 결과를 돌려준다.
- [U-4] (Unit_tester) `get_benefit_detail`은 `detail`이 null인 서비스에서도 목록 필드(지원내용, 지원대상, 신청기한 등)로 결과를 만들고, 값이 "해당없음"이거나 빈 필드는 결과에 없다. 결과에 공식 URL이 있다.
- [U-5] (Unit_tester) `search_benefits`는 컨텍스트 프로필의 거주지가 다른 시도인 서비스를 돌려주지 않는다. 모델이 `filters` 같은 추가 인자를 넘겨도 무시된다.
- [U-6] (Unit_tester) 시스템 프롬프트가 SPEC 5.2의 6개 가드레일 각각에 대응하는 지시(없는 조건·금액·기한 생성 금지, 정보 부족 시 추가 질문, 판정은 `check_eligibility` 결과 그대로, 자격 확정·신청 대행 금지와 공식 링크 안내, 혜택마다 출처 URL, 용어는 조회된 공식 텍스트 기준)를 포함한다. 각 지시를 문자열 포함 여부로 검사한다.
- [U-7] (Unit_tester) 시스템 프롬프트에 D-59 규칙(일반 지식 보충 금지, 대화 중 새 정보로 판정을 바꾸지 않고 프로필 화면에서 직접 수정하도록 안내, 혜택은 `/benefits/{서비스ID}` 링크 형식으로 언급)과 "짧게" 지시가 있다.
- [U-8] (Unit_tester) 프롬프트에 출생연도, 성별, 거주지, 소득 구간, 대상 특성, 가구 상황이 들어가고, `householdSize` 값(예: 7)이 프로필에 있어도 프롬프트 문자열에 "가구원"과 그 값이 나타나지 않는다. 프로필이 null이면 입력되지 않았다는 문장이 들어간다.
- [U-9] (Unit_tester) `serviceId`를 주면 프롬프트에 그 서비스ID와 서비스명이 들어가고, 주지 않으면 들어가지 않는다.
- [U-10] (Unit_tester) 설정 상수가 도구 호출 상한 5, 이력 10턴, 모델 ID `claude-sonnet-5-5`다.

## 검증 방법
1. `npm run lint`, `npx tsc --noEmit`, `npm run build`.
2. `npm test`. 모든 테스트는 소형 fixture 목록으로 하고 네트워크, API 키, `.env.local`을 쓰지 않는다. 실제 AI 호출은 이 task에 없다.
3. `rg "claude-sonnet" --glob '!scripts/**' --glob '!tasks/**' --glob '!*.md'`와 `rg "process.env|NEXT_PUBLIC_" lib/ai app`로 S-2, S-3을 확인한다.

## 기능별 state
기능 | 내용 | 대응 기준 | State | Loop
F01 | 설정 상수와 모델 ID 단일 위치 | S-2, U-10 | pass | 2
F02 | check_eligibility 도구 | U-1, U-2, U-3 | pass | 2
F03 | get_benefit_detail 도구 | U-3, U-4 | pass | 2
F04 | search_benefits 도구 | U-5 | pass | 2
F05 | 시스템 프롬프트 생성 | U-6, U-7, U-8, U-9, S-5 | pass | 2
F06 | 정적 검사와 모듈 경계 | S-1, S-3, S-4 | pass | 2

## 열린 질문
1. 확인 요청(진행 가능): 프롬프트의 "항목 수 제한" 구체 값은 SPEC에 없다(D-32는 "짧게, 항목 수 제한 등"으로만 적음). Generator가 실험 프롬프트를 바탕으로 쓰고 값을 보고에 기록하므로 사용자가 확인해 달라.
2. 확인 요청(진행 가능): 도구 결과의 필드별 길이 상한(실험은 1,500자)은 SPEC에 없다. 실험 값을 초기값으로 설정에 둔다.
3. 확인 요청(진행 가능): `check_eligibility` 호출도 도구 호출 5회에 포함되는 것으로 해석했다(D-59 "도구 호출은 최대 5회"). 실험 Q12에서 Claude가 검색 3회와 판정 5회를 요청했지만 5회 상한 때문에 판정 3건이 실행되지 못했다. 판정을 여러 서비스ID 배열로 받는 방식은 SPEC 도구 시그니처(`check_eligibility(serviceId)`)와 달라 도입하지 않았다. 바꾸려면 SPEC 보완이 필요하다.
