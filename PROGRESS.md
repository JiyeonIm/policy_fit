# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (feat: T-14 뒤로 가기 상태 유지와 접근성 점검 완료, 상세 상태 h1과 더 보기 포커스 수정) — 18d2cc4
- Branch: main (커밋되지 않은 변경: 5개 항목 — 수정 DECISION.md, SPEC.md / 신규 experiments/, scripts/ai-experiment.ts, scripts/ai-experiment-questions.ts)
- Test status: 462/462 passing (31 files, 실패 0). 2026-12-12 직접 실행
- Lint: passing (`npm run lint` 출력 오류 없음). 이전에 scripts/ai-experiment.ts의 `any` 10건으로 실패했으나 파일 맨 위에 사유를 적은 eslint-disable 주석을 넣어 해결했다. `npx tsc --noEmit` 오류 없음.
- Build: passing (2026-12-12 세션 종료 시 cleaner가 `npm run build` 실행, 타입 검사 포함 통과). dev 서버는 직접 띄우지 않아 미확인.
- Workflow: in-progress task 없음 (T-01~T-14 done, T-15 blocked). 현재 Loop 해당 없음. 마지막 Verifier 판정은 T-14 done (tasks/README.md 기준)

## 완성
- [x] T-01~T-14 전부 done (tasks/README.md). 이번 세션: T-13 상세 화면(커밋 ea7786e, D-57), T-14 뒤로 가기 상태 유지와 접근성 점검(커밋 18d2cc4). 두 커밋 push 완료(호출자 전달)
- [x] D-58 확정(D-32 공급자 비교 실험 실시)과 D-59(SPEC 9장 일부 확정)를 DECISION.md에 기록함. 단 커밋 전
- [x] AI 공급자 비교 실험 실행: 질문 21개, 오류 0건, 결과는 experiments/ai-provider/RESULT.md (Claude claude-sonnet-5-5 vs OpenAI gpt-5.6-luna, 호출자 전달)

## 진행중
- [x] D-32 확정(2026-12-13): Claude Sonnet. 사용자 판정 Claude 10, OpenAI 8, 비슷함 3 (experiments/ai-provider/RESULT.md).
- [ ] 미커밋 변경(DECISION.md D-58/D-59, SPEC.md 9장 끝 메모, 실험 스크립트 2개, experiments/)은 사용자가 커밋을 시킬 때만 커밋

## 알려진 이슈
- 사용자 결정 대기: (a) RESULT.md 질문별 판정과 모델 결정 (b) 미커밋 변경의 커밋·push 시점
- T-15(AI 상담) blocked: D-32는 확정됨. Planner가 T-15a 이후로 세분화. 남은 레이트 리밋 횟수는 세분화 때 정함 (tasks/T-15-ai-consult.md, SPEC 9장)
- D-59로 확정된 SPEC 9장 항목: 용어 질문은 공식 텍스트 한정, 대화 중 새 정보는 판정 미반영, 이력 10턴/도구 5회/텍스트 스트림, 링크 형식과 filters, check_eligibility 서버 주입, 레이트 리밋과 동의 철회 버튼, 전체 화면
- 실험 한계: 질문당 1회 호출(재현성 미확인), 샘플링 값 미지정, search_benefits는 실험용 단순 키워드 검색(실제 검색 서비스와 다름), 결과 파일의 토큰 합계 집계는 하지 않음
- .env.local에 OPENAI_API_KEY, ANTHROPIC_API_KEY가 있음(값은 기록하지 않음). DATA_GO_KR_SERVICE_KEY는 이번 세션에서 확인하지 않음
- 해결됨: T-13 minor 1~3, T-14 minor(상세 로딩/데이터없음/오류/404 h1은 기존 문구를 h1로 올려 해결, 더 보기 포커스는 aria-disabled로 해결), T-12의 로딩/손상 화면 h1
- 미해결 minor (COMPOUND.md 기준, 모두 SPEC 위반 아님):
  - T-14 목록 상태 복원이 라우트 3개까지만 보존됨. 기록만, MVP 한계로 수용(사용자 결정). 필요 시 sessionStorage로 변경
  - T-12 항목 전체가 하나의 링크라 접근성 이름이 김(구조 개선 여부는 사용자 결정)
  - T-12 목록 항목 링크 /benefits/* 프리페치 404: T-13 구현 후 재확인 기록 없음(미확인)
  - T-12 로딩 중 h1 부재, 신청기한 라벨이 2줄 clamp에 포함됨(Loop 4 잔여분. 로딩/손상 화면 h1은 해결로 전달받음)
  - T-11 "N인 가구 기준" 문구(SPEC 외, 사용자 결정 대기), "정확한 기준은 공식 안내에서 확인" 문구가 가구원 수 선택 전에는 안 나옴, toggle.ts `as unknown as T` 이중 캐스트, INCOME_OFFICIAL_NOTICE_TEXT "기준" 중복, REPORT.md의 npm test 건수·Loop 표기 불일치, T-11 Loop 4회차의 D-44 한도 초과 기록
  - T-10 검증 메시지가 components/messages.ts 밖에 있음, 출생연도 "01990"이 1990으로 통과, "LF will be replaced by CRLF" 경고, resetMemoryProfile export 정리 여부 미확인, 라디오 입력 높이 20px(터치 영역 해석은 orchestrator 확인 대기)
  - T-06 SPEC.md:61 교육청 설명이 D-49와 어긋남, 2027년 noticeTitle 표기 차이, 빌드 전 `npx tsc --noEmit`의 LayoutProps 오류(깨끗한 체크아웃에서 미확인), convertIncome의 7인/8인/9인 문구와 NaN 입력 처리 minor, bands의 "200% 초과" percent 중복
  - T-01~T-05: load.ts 캐시 키는 NTFS에서만 확인, real-data.test.ts 예외 주석 없음, T-05 코드 스타일 minor 4건 등 일부 미해결 여부 미확인(COMPOUND.md 참고)

## 다음 step
1. (완료 2026-12-13) 사용자가 RESULT.md를 판정했고 Claude Sonnet으로 확정했다(D-32, D-08 확정, SPEC 5장과 9장 개정). 커밋 완료.
2. (완료) D-32 확정과 SPEC 5장 개정.
3. (완료) 실험 문서와 스크립트 커밋.
4. 그 다음 Planner를 호출해 T-15를 T-15a 이후로 세분화한다 (입력: tasks/T-15-ai-consult.md, SPEC 5장·9장, DECISION D-32·D-58·D-59). 남은 레이트 리밋 횟수도 이때 정한다. T-15는 아직 시작하지 않는다
5. 세분화된 task는 WIP = 1 규칙에 따라 메인 세션이 `in-progress`로 설정한 뒤 generator부터 시작한다
- 참고: 공급자는 Claude로 확정되어 CLAUDE.md 환경변수 목록에 OPENAI_API_KEY를 추가하지 않는다. 실험 스크립트(scripts/ai-experiment.ts)만 이 키를 읽는다.