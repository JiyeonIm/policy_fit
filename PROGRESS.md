# Project Progress
## 현재 상태
- Latest commit: JiyeonIm (docs: T-10 in-progress 설정)
- Branch: main (커밋되지 않은 변경: 12개 항목. 수정 7개 COMPOUND.md, REPORT.md, app/globals.css, components/messages.ts, lib/profile/index.ts, tasks/README.md, tasks/T-10-profile-form-basic.md / 신규 5개 app/profile/, lib/profile/birth-year.ts, lib/profile/storage.ts, tests/profile/storage.test.ts, tests/review/t10-profile.test.ts)
- Test status: 407/407 passing (23 파일, 직접 실행 확인)
- Lint: passing (`npm run lint` 출력 없이 종료, 직접 실행 확인). `npm run build`는 이번 세션에서 실행하지 않아 미확인(REPORT.md상 T-10 Loop 2 syntax-reviewer는 build exit 0 보고)
- Workflow: T-10 완료(done), Loop 2/3에서 종료. 마지막 Verifier 판정은 done(기능 pass 6/6, 완성 기준 16/16, Reviewer 3종 PASS). 현재 in-progress task 없음(T-11은 todo)

## 완성
- [x] T-01 수집 스크립트 (Loop 1, REPORT.md)
- [x] T-02 데이터 접근 모듈 (Loop 3)
- [x] T-03 프로필 스키마와 코드 상수 (Loop 1)
- [x] T-04 판정 로직 (Loop 1)
- [x] T-05 지역 목록, 필터, 정렬, 검색 서비스 (Loop 3, D-48)
- [x] T-06 기준 중위소득 데이터와 환산 함수 (Loop 4, 사용자가 상한 재허용, D-49/D-50)
- [x] T-07 API POST /api/benefits/search (Loop 1)
- [x] T-08 API POST /api/benefits/[id] (Loop 1)
- [x] T-09 앱 셸 (Loop 1)
- [x] T-10 프로필 저장소와 기본 폼 (Loop 2, Loop 1의 S-2 FAIL(라디오 20px)을 `.choice input` 44px로 해결). tasks/README.md와 task 파일 모두 done, REPORT.md에 기록됨

## 진행중
- [ ] 없음. T-10 결과물은 아직 커밋되지 않았다(위 12개 항목). 다음 task T-11은 `todo`, in-progress 설정은 메인 세션이 한다.

## 알려진 이슈
- 해결(T-10, 사용자 결정 후 2026-12-12): localStorage 사용 불가 시 "저장했어요." 숨김, 저장 성공 시 손상 안내 제거(ProfileForm.tsx). 나머지 T-10 minor(검증 메시지 하드코딩, "01990" 입력, resetMemoryProfile export)는 COMPOUND.md에 미해결로 남음.
- T-10 minor 미해결: 검증 메시지가 components/messages.ts 밖에 하드코딩(ProfileForm.tsx:97, lib/profile/birth-year.ts:15). 출생연도 "01990"이 1990으로 통과(birth-year.ts:16). `resetMemoryProfile` export 사용처 미확인(storage.ts:27-31). 수정 파일 3개(globals.css, messages.ts, profile/index.ts)에서 git LF/CRLF 경고, 기존 줄바꿈과의 일치 여부 미확인.
- T-11 연결 전 결정이 필요한 T-06 minor(COMPOUND.md): 가구원 수 9 이상 입력 시 "선택하면" 안내가 나옴, 표 없음이 `needs-household`로 반환됨, `bands` 마지막 항목 percent 중복(key로 쓰지 말 것), `formatWonAsManwon`에 유한하지 않은 값 주의.
- 문서 불일치(사용자 결정, SPEC 수정): SPEC.md:61 교육청 설명이 D-49(시작 일치)와 어긋남.
- T-05 minor 코드 스타일 4건(import 확장자 혼용, 변수 `it` 가림 등)과 T-03/T-04/T-07/T-08/T-09 minor는 REPORT.md에 기록되어 있다. T-09의 Geist 폰트 제거는 DECISION 미기록이라 사용자 확인 권장.
- 빌드 전 `npx tsc --noEmit`이 LayoutProps 오류를 낼 수 있음(깨끗한 체크아웃에서 미확인, `npm run build` 후에는 통과).
- 확인하지 못한 것: 이번 세션의 `npm run build`, 오류 경계(app/error.tsx) 실제 동작. T-15는 D-32 실험 후 `blocked`.
- 갱신 필요 문서: CLAUDE.md, QUALITY.md가 삭제된 `app/api/health/route.ts`를 아직 언급할 수 있음(T-09 REPORT 기록, 이번에 재확인하지 않음).

## 다음 step
1. T-10 변경분(위 12개 항목)을 커밋할지 사용자에게 확인한다(커밋은 사용자가 시킬 때만).
2. 사용자가 T-11 착수를 지시하면, 메인 세션이 `tasks/T-11-profile-form-income-traits.md`를 `in-progress`로 바꾼 뒤(WIP = 1) 워크플로(planner → generator → Reviewer 3종 → compound → verifier)를 시작한다. 루프는 첫 시도 포함 3회(D-44).
3. T-11 착수 전 COMPOUND.md의 T-06 미해결 항목(9인 이상 입력, 표 없음 상태, `bands` percent, 유한하지 않은 값)과 T-10의 위 사용자 결정 2건을 Planner에 전달한다.
4. `tasks/README.md` 열린 질문(T-12 AI 상담 진입 버튼은 T-15로 미룸 등)은 해당 task 착수 시 확인한다.
