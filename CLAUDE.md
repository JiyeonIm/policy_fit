# 프로젝트 개요
AI 맞춤형 정부 혜택 알리미. 사용자의 프로필(연령, 거주지, 취업 상태, 가구 구성, 소득 등)을 기반으로 신청 가능한 정부 혜택을 추천하고, 신규 지원사업과 신청 기한을 알려주는 서비스. 목표는 "사용자가 혜택을 찾아다니는 것이 아니라, 혜택이 사용자를 찾아가는 서비스".

- 핵심 기능: 사용자 프로필, 혜택 데이터 수집, 맞춤형 추천, AI 상담, 혜택 상세 조회, 관심 혜택, 맞춤형 알림, 자동 재추천
- 데이터 출처: 행정안전부 대한민국 공공서비스(혜택) 정보 Open API (https://www.data.go.kr/data/15113968/openapi.do)
- MVP 필수: 사용자 프로필, 혜택 API 연동, 맞춤형 추천, AI 상담, 혜택 상세 조회
- MVP 추가: 관심 혜택 저장, 신규 혜택/신청 기한 알림, 프로필 변경에 따른 자동 재추천

## 필수 제약사항
- 모든 혜택 정보는 공식 데이터를 기반으로 제공한다.
- 확인되지 않은 지원 조건이나 금액을 임의로 생성하지 않는다.
- 사용자 정보가 부족하면 추가 질문으로 확인한다.
- 지원 조건 판단은 "충족 / 미충족 / 추가 확인 필요"로 구분한다.
- 실제 지원 자격 확정 및 신청 대행은 제공하지 않는다.
- 불필요한 민감 개인정보는 수집하지 않는다.

# 기술 스택
최소 MVP 기준. 웹 우선 개발 후 PWA 또는 Capacitor로 앱 변환 가능하도록 모바일 화면 크기에 맞춰 만든다.

- 프레임워크: Next.js (TypeScript) — 화면과 서버 API를 한 프로젝트에서 구성, API 키는 서버에서만 사용
- 사용자 프로필: 브라우저 localStorage (DB·로그인 없음, 개인정보를 서버에 저장하지 않음)
- 혜택 데이터: 공공서비스 Open API 호출 후 서버 메모리 또는 JSON 파일에 캐시 (DB 없음)
- AI 상담: Claude API — 조회된 혜택 데이터만 근거로 답변
- 추천 판정: 코드 기반 규칙 매칭 (충족 / 미충족 / 추가 확인 필요). LLM은 설명과 추가 질문에만 사용
- 보조 라이브러리: `zod`(외부 API 응답, API 요청 본문 런타임 검증), `vitest`(판정 로직 등 단위 테스트, 개발 의존성)
- 수집 등 `.ts` 스크립트는 Node가 직접 실행한다 (`node --env-file=.env.local scripts/xxx.ts`). 별도 실행기(tsx 등)와 dotenv는 쓰지 않는다. 단, 스크립트에서는 `@/*` alias를 쓸 수 없고 상대 경로(확장자 포함)로 import한다.
- 확장(2단계): 관심 혜택, 알림, 자동 재추천 시 DB·스케줄러 도입. 이를 위해 데이터 접근 코드는 한 모듈로 분리한다.

# 실행 커맨드
2026-12-11 Node v26.14.0 / npm 11.21.3 / Next.js 16.5.1 에서 모두 동작 확인:

- `npm install` : 의존성 설치
- `npm run dev` : 개발 서버 (http://localhost:3000)
- `npm run build` : 프로덕션 빌드 (타입 검사 포함)
- `npm start` : 빌드 결과 실행
- `npm run lint` : 린트
- `npm test` : 단위 테스트 (Vitest, `tests/` 폴더, `*.test.ts`)

환경변수는 `.env.local`에 둔다 (`DATA_GO_KR_SERVICE_KEY`, Claude 호출용 `ANTHROPIC_API_KEY`). 초기 검증 페이지(`app/page.tsx`, `app/api/health/route.ts`)는 임시이며 실제 화면 구현 시 교체한다.
Next.js 16은 학습 데이터와 다를 수 있으므로 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 관련 문서를 먼저 확인한다 (`AGENTS.md`).


# 아키텍쳐(docs)
- 제품 요구사항 문서 : `PRD.md`
- 기능 명세 문서 : `SPEC.md`
- 지원조건 코드표 및 검증 결과 : `GOV24_CODES.md`
- 결정 기록 : `DECISION.md`
- 개발 단계별 task : `tasks/` (Planner가 생성, 목록은 `tasks/README.md`)

# 에이전트 워크플로 (DECISION D-33)
에이전트 정의는 `.claude/agents/`에 있다. 순서와 종료 조건:

1. `planner` : PRD, SPEC, DECISION을 읽고 `tasks/T-NN-*.md`(완성 기준 [S]/[U]/[E] 포함)를 만든다. SPEC은 수정하지 않고 보완 제안만 한다.
2. `generator` : task 하나를 완성 기준까지 구현한다. task 파일 경로를 함께 넘겨 호출한다.
3. Reviewer 3종 (코드를 수정하지 않고, 객관적이고 의심 많게 PASS/FAIL과 근거를 구조화해 반환):
   - `syntax-reviewer` : lint, tsc, 맞춤법, 프로젝트 지침 (haiku)
   - `unit-tester` : 테스트, 빌드, 경계값 검증 (`tests/review/`에 검증 테스트 추가 가능)
   - `e2e-tester` : Playwright MCP로 사용자 시나리오를 처음부터 끝까지 수행
4. 세 Reviewer가 **모두 PASS**여야 task를 `done`으로 한다. 하나라도 FAIL이면 리뷰를 generator에 전달해 고친 뒤 다시 검증한다. 재작업은 task당 최대 3회이며, 그래도 PASS가 아니면 중단하고 사용자에게 보고한다 (DECISION D-44).

**WIP = 1 (DECISION D-43):** `in-progress` task는 한 번에 **하나**다. 현재 task가 `done`이 되기 전에는 다음 task를 시작하지 않는다. task 상태(`todo` / `blocked` / `in-progress` / `done`)는 `tasks/README.md`와 각 task 파일에 기록하고, `in-progress`와 `done` 설정은 메인 세션(호출자)이 한다. generator를 여러 개 동시에 돌리지 않는다.

# 규칙
- 내가 시킨 것 외에 네가 임의로 결정해서 진행하지 않는다.
- 만약 네가 이해가 안되는 게 있다면 혼자 결정하지 말고, 반드시 나에게 물어보도록 한다.