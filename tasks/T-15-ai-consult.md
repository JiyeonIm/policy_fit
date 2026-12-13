# T-15 AI 상담 (세분화 완료, 하위 task로 대체)
- 상태: 세분화 완료 (이 파일로 직접 진행하지 않는다. 진행 상태는 아래 하위 task 파일과 `tasks/README.md`가 관리한다)
- 의존: T-14
- 관련 문서: SPEC.md §5, §6.2(`/api/chat`), §7, §8, §9, DECISION.md D-08, D-09, D-14, D-25, D-32(확정), D-58, D-59, FR-04

## 안내
D-32 공급자 비교 실험이 끝나 공급자가 Claude Sonnet(`claude-sonnet-5-5`)으로 확정되었고(D-08, D-32), 세부 동작은 D-59로 정해져 SPEC 5장에 반영되었다. 이에 따라 이 task를 아래 8개 하위 task로 나눈다. WIP = 1이므로 위에서 아래 순서로 한 번에 하나씩 진행한다.

| 순서 | ID | 제목 | 의존 | 상태 |
|---|---|---|---|---|
| 1 | [T-15a](T-15a-keyword-search.md) | 키워드 검색 함수 (lib/benefits) | T-14 | todo |
| 2 | [T-15b](T-15b-ai-tools-prompt.md) | AI 도구 3개와 시스템 프롬프트 (lib/ai) | T-15a | todo |
| 3 | [T-15c](T-15c-ai-chat-loop.md) | 대화 루프와 Claude 연동 (lib/ai) | T-15b | todo |
| 4 | [T-15d](T-15d-api-chat.md) | API: POST /api/chat (스트리밍, 검증, 레이트 리밋) | T-15c | blocked |
| 5 | [T-15e](T-15e-consent-gate.md) | 동의 화면, 상담 진입 게이트, 동의 철회 | T-15d | blocked |
| 6 | [T-15f](T-15f-chat-screen.md) | 상담 화면 (전체 화면 대화) | T-15e | blocked |
| 7 | [T-15g](T-15g-chat-entry-e2e.md) | 진입 버튼(상세, 메인)과 AI 상담 통합 점검 | T-15f | blocked |
| 8 | [T-15h](T-15h-ai-eval.md) | 환각 평가 세트와 실행 스크립트 | T-15g | blocked |

## 원래 T-15 기준과 하위 task의 대응
- [S] AI 호출 한 모듈, 키는 서버에서만, `NEXT_PUBLIC_` 금지: T-15b, T-15c, T-15d, T-15f.
- [U] 가드레일과 `check_eligibility`가 T-04 판정 함수를 호출, 프로필 로그 금지: T-15b, T-15d.
- [E] 동의 전 상담 진입 차단, 동의 없이 목록·상세 사용, 상담 실패 시 목록·상세 영향 없음: T-15e, T-15f, T-15g.
- SPEC 9장 8개 항목: 7개는 D-59로 방식이 확정되었다. 남은 값은 하위 task의 "열린 질문"에서 사용자 결정을 받는다(레이트 리밋 횟수와 요청 크기 상한, 상담·동의·철회·진입 버튼 고정 문구, 상담 화면 URL, 마크다운 처리 범위, 평가 질문 세트 최종 구성).
