# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-15b in-progress 설정)
- Branch: main (커밋되지 않은 변경: 4개 수정 파일 COMPOUND.md, REPORT.md, tasks/README.md, tasks/T-15b-ai-tools-prompt.md + 새 경로 3개 lib/ai/, tests/ai/, tests/review/t15b-ai.review.test.ts. T-15b 구현과 문서 갱신이 아직 커밋되지 않음)
- Test status: 540/540 passing (36 files, `npm test` 직접 실행)
- Lint: passing (`npm run lint` 직접 실행, 출력 오류 없음). `npm run build`, `npx tsc --noEmit`은 이번에 실행하지 않음(미확인). REPORT.md의 verifier 기록상 Loop 2에서 통과.
- Workflow: T-15b done 선언됨(verifier, Loop 2/3, 호출자 전달 + tasks/README.md, REPORT.md로 확인). 현재 in-progress task 없음. Reviewer 3종 PASS, 기능 pass 6/6, 기준 PASS 15/15.

## 완성
- [x] T-01 ~ T-14 (tasks/README.md 상태 done, REPORT.md에 판정 기록)
- [x] T-15a 키워드 검색 함수 (Loop 1, 498건 통과, 커밋 ed2c11e)
- [x] T-15b AI 도구 3개와 시스템 프롬프트 (lib/ai) (Loop 2, REPORT.md 기능 F01~F06 pass, S-1~S-5/U-1~U-10 PASS, 위 상태대로 커밋 전)

## 진행중
- [ ] 없음. WIP = 1 기준으로 in-progress task 없음. T-15c(`tasks/T-15c-ai-chat-loop.md`)는 `todo`, 아직 in-progress 아님.

## 알려진 이슈
- T-15b 미해결 minor(완료를 막지 않음, REPORT.md): (1) U-10 모델 ID 정확값 검사가 형식 검사(/^claude-\S+$/, "sonnet" 포함)로 약해짐. 정확값을 고정하려면 task에 tests 예외 명시가 필요하며 사용자 결정 사항. (2) lib/ai/tools.ts 도구 오류 문구는 합니다체, 프롬프트는 해라체로 문체 혼재. (3) tests/review/t15b-ai.review.test.ts:87 한 줄에 여러 expect.
- T-15b 열린 질문 1~3은 "확인 요청(진행 가능)"으로 사용자 확인 계속 필요: 프롬프트 항목 수 제한 값, 도구 결과 필드 길이 상한(초기값 1,500자), check_eligibility도 도구 호출 5회에 포함(실험 Q12에서 판정 3건이 상한으로 실행 안 됨, 배열 인자는 SPEC 시그니처와 달라 미도입).
- T-15a 비차단 확인 요청: 판정으로 거르지 않음, 점수 가중치와 상한 8건. 중복 키워드 점수 중복 합산, lib/benefits/index.ts:31 `.ts` export 스타일 혼재(minor).
- T-15c 비차단 확인 요청: 1턴 정의, max_tokens·타임아웃(tasks/README.md).
- 차단 task(T-15e~T-15h)는 사용자 결정 필요: 동의 화면 문구·상담 URL, 상담 화면 고정 문구·마크다운 범위, 메인 상담 진입 버튼 문구·위치, 평가 질문 세트 구성(tasks/README.md). T-15d는 D-60으로 결정됨.
- 이전 task의 미해결 minor는 COMPOUND.md에 있다(T-06 표 없음 상태, NaN 금액, SPEC.md:61 교육청 설명 등. 일부는 사용자 결정 대기).
- AI 실제 호출은 T-15c 이후에만 있으며 `.env.local`의 서버 키가 필요하다. 키 존재 여부는 이번에 확인하지 않음.
- DECISION.md는 이번 조사에서 읽지 않음(미확인).

## 다음 step
1. 사용자에게 T-15b 변경(lib/ai, tests/ai, tests/review/t15b-ai.review.test.ts, 문서 4개)의 커밋 여부를 확인한다. 사용자가 시키지 않았으므로 임의 커밋하지 않는다.
2. 사용자 승인 후 메인 세션이 T-15c를 `in-progress`로 설정한다(WIP = 1). `tasks/T-15c-ai-chat-loop.md`를 읽고 task-loop 워크플로를 실행한다. generator는 먼저 COMPOUND.md를 읽는다(T-15b 교훈: 모델 ID는 `lib/ai/config.ts` 한 곳, 테스트도 상수를 import).
3. 루프는 task당 총 3회까지(D-44). 3회째에도 PASS가 아니면 중단하고 REPORT.md에 사유를 적는다.
4. 사용자 결정이 나면 T-15e~T-15h의 열린 질문에 답을 기록하고 `todo`로 바꾼다(T-15d 착수 전까지는 급하지 않음).
