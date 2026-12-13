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
- 추천 판정: 코드 기반 규칙 매칭. LLM은 설명과 추가 질문에만 사용
- 보조 라이브러리: `zod`(외부 API 응답, API 요청 본문 런타임 검증), `vitest`(단위 테스트)
- `.ts` 스크립트는 Node가 직접 실행한다 (`node --env-file=.env.local scripts/xxx.ts`). tsx, dotenv는 쓰지 않고, `@/*` alias 대신 상대 경로(확장자 포함)로 import한다.
- 2단계 확장(DB·스케줄러)을 위해 데이터 접근 코드는 한 모듈로 분리한다.

# 실행 커맨드
Node v26.14.0 / npm 11.21.3 / Next.js 16.5.1 에서 동작 확인 (2026-12-11):

- `npm install` / `npm run dev` (http://localhost:3000) / `npm run build` (타입 검사 포함) / `npm start`
- `npm run lint` : 린트
- `npm test` : 단위 테스트 (Vitest, `tests/` 폴더, `*.test.ts`)

환경변수는 `.env.local`에 둔다 (`DATA_GO_KR_SERVICE_KEY`, `ANTHROPIC_API_KEY`). 선택 설정: `TRUST_PROXY_HEADERS=true`는 신뢰할 수 있는 프록시 뒤에 배포할 때만 켠다 (`/api/chat`의 IP별 분당 제한, DECISION D-61). 기본은 전체 합산 제한이다.
Next.js 16은 학습 데이터와 다를 수 있으므로 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 관련 문서를 먼저 확인한다 (`AGENTS.md`).

# 문서 (위치와 역할은 `ARCHITECTURE.md`)
- `PRD.md` 요구사항 · `SPEC.md` 기능 명세 · `GOV24_CODES.md` 지원조건 코드표 · `DECISION.md` 결정 기록
- `WORKFLOW.md` 에이전트 워크플로와 세션 루틴 · `tasks/` task 목록(`tasks/README.md`)
- `COMPOUND.md` 오답 노트 · `REPORT.md` task 완료 보고 · `PROGRESS.md` 다음 세션 인수인계 · `QUALITY.md` 기능별 품질 문서

# 에이전트 워크플로 (상세: `WORKFLOW.md`, DECISION D-33)
- 순서: planner → generator → Reviewer 3종(syntax-reviewer, unit-tester, e2e-tester) → compound → verifier → progress-tracker → cleaner. 정의는 `.claude/agents/`, 자동 실행은 `.claude/workflows/task-loop.js`.
- Reviewer 3종이 모두 PASS여야 task가 `done` 후보가 된다. **`done` 선언과 task.md의 기능별 state 변경은 verifier만 한다.**
- 루프는 task당 첫 시도 포함 총 3회(D-44). 3회째에도 PASS가 아니면 중단하고 `REPORT.md`에 사유를 적는다.
- WIP = 1 (D-43): `in-progress` task는 한 번에 하나. 현재 task가 `done`이 되기 전에는 다음 task를 시작하지 않는다. `in-progress` 설정은 메인 세션이 한다.
- generator는 시작 전에 `COMPOUND.md`를 읽는다.

# 세션 루틴 (`init.sh`, 상세: `WORKFLOW.md`)
- 시작: `bash init.sh clock-in` → `PROGRESS.md`와 `DECISION.md`를 읽고, `PROGRESS.md`의 "다음 step"부터 시작한다.
- 종료: `bash init.sh clock-out` → `PROGRESS.md`를 업데이트하고(progress-tracker), 모든 상태가 맞는지 다시 검수한다. cleaner가 Session Exit Checklist를 확인하고 "종료 가능"을 반환하면 세션을 종료한다.

# 규칙
- 내가 시킨 것 외에 네가 임의로 결정해서 진행하지 않는다.
- 만약 네가 이해가 안되는 게 있다면 혼자 결정하지 말고, 반드시 나에게 물어보도록 한다.
