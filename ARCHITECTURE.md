# ARCHITECTURE

필요한 문서와 코드를 빠르게 찾기 위한 인덱스다. 내용을 복제하지 않고 위치와 역할만 적는다. 상세는 각 문서가 기준이다.
구조가 바뀌면(파일 추가·이동) 이 문서를 함께 고친다.

## 1. 무엇을 보려면 어디를 보나

| 알고 싶은 것 | 문서 |
|---|---|
| 서비스가 왜 있고 무엇을 만드나 | [PRD.md](PRD.md) (사용자 작성) |
| 기능이 정확히 어떻게 동작해야 하나 | [SPEC.md](SPEC.md) |
| 왜 그렇게 정했나, 아직 안 정한 것 | [DECISION.md](DECISION.md) (D-01~, 2장 = 미결정) |
| 공공서비스 API 지원조건 코드(JA…)의 뜻과 데이터 검증 결과 | [GOV24_CODES.md](GOV24_CODES.md) |
| 기술 스택, 실행 커맨드, 작업 규칙 | [CLAUDE.md](CLAUDE.md) |
| 에이전트 워크플로, 세션 루틴(init.sh), 산출 문서(COMPOUND/REPORT/PROGRESS) | [WORKFLOW.md](WORKFLOW.md) |
| Next.js 16 작업 시 주의 (코드 작성 전 필독) | [AGENTS.md](AGENTS.md) → `node_modules/next/dist/docs/` |
| 지금 해야 할 일, 진행 상태 | [tasks/README.md](tasks/README.md) |
| 개별 task의 완성 기준 | `tasks/T-NN-*.md` |
| 에이전트 역할과 규칙 | `.claude/agents/*.md` |

### SPEC.md 장 지도
1 범위 · 2 데이터(2.2 수집 사양, 2.3 전체 통계) · 3 프로필(3.1 소득표, 3.2 localStorage 키) · 4 판정(4.2 구분별 규칙, 4.3 정렬, 4.4 지역 필터) · 5 AI 상담 [D-32 대기] · 6 구조(6.1 데이터 모듈, 6.2 서버 API) · 7 화면(7.2 상태 문구, 7.3 고정 문구, 7.4 접근성) · 8 비기능 · 9 AI 미정 항목

## 2. 폴더 구조

`[예정]`은 아직 없고 task에서 만들 것이다. 나머지는 현재 존재한다.

```
policy_fit/
├─ PRD.md  SPEC.md  DECISION.md  GOV24_CODES.md   문서 (루트 유지)
├─ CLAUDE.md  AGENTS.md  WORKFLOW.md  ARCHITECTURE.md  작업 지침, 워크플로, 이 인덱스
├─ tasks/                 task 목록과 완성 기준 (Planner 작성)
├─ .claude/agents/        planner, generator, syntax-reviewer, unit-tester, e2e-tester
│
├─ src/                   소스코드 (D-70)
│  ├─ app/                Next.js App Router (화면과 서버 API)
│  │  ├─ layout.tsx, page.tsx            임시 검증 화면 (T-09 이후 교체)
│  │  └─ api/
│  │     ├─ health/route.ts              임시 점검 API
│  │     ├─ benefits/search/route.ts     [예정, T-07]
│  │     ├─ benefits/[id]/route.ts       [예정, T-08]
│  │     └─ chat/route.ts                [예정, T-15, D-32 대기]
│  ├─ lib/                   서버·공용 로직
│  │  ├─ schemas.ts                      Open API 응답 zod 스키마 (초기 검증용)
│  │  └─ benefits/                       데이터 접근 모듈 (SPEC 6.1)
│  │     ├─ schema.ts                    병합 레코드, meta zod 스키마
│  │     └─ collect-core.ts              수집 로직 (재시도, 병합, 필터, 집계)
├─ scripts/collect.ts     `npm run collect` 진입점
├─ tests/                 Vitest (`*.test.ts`)
│  ├─ fixtures/                       테스트 공용 데이터
│  └─ review/                         unit-tester가 추가하는 검증 테스트 (생성 시)
├─ public/                정적 파일
│
├─ data/                  수집 결과 (git 제외): benefits.json, meta.json
├─ .cache/                임시 파일 캐시 (git 제외)
└─ .env.local             비밀키 (git 제외, 값은 어디에도 기록하지 않음)
```

## 3. 데이터 흐름

```
공공서비스 Open API ──(npm run collect)──▶ data/benefits.json, meta.json
                                                  │
                         lib/benefits (메모리 캐시) ◀┘   ← 서버 코드는 이 모듈로만 데이터 접근
                                  │
                   app/api/benefits/* (프로필을 요청 본문으로 받아 판정)
                                  │
                            화면 (프로필은 브라우저 localStorage에만 저장)
```

- 판정(충족 / 미충족 / 추가 확인 필요)은 코드 규칙이다. LLM은 설명과 추가 질문에만 쓴다.
- 프로필은 서버에 저장하지 않고 로그에 남기지 않는다.
- 비밀키는 서버에서만 쓰고 `NEXT_PUBLIC_` 접두사를 쓰지 않는다.

## 4. 작업 흐름

`planner → generator → syntax-reviewer / unit-tester / e2e-tester`. Reviewer 3종이 모두 PASS여야 `done`이다. 규칙은 WORKFLOW.md 참고 (WIP = 1: D-43, 루프 첫 시도 포함 총 3회: D-44).

## 5. 자주 쓰는 명령

| 명령 | 용도 |
|---|---|
| `npm run dev` / `build` / `start` | 개발 서버, 빌드, 빌드 실행 |
| `npm run lint` / `npm test` | 린트, 단위 테스트 |
| `npm run collect` | 혜택 데이터 수집 (`.env.local`의 API 키 필요) |
