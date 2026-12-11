export const meta = {
  name: 'task-loop',
  description: 'task 하나를 generator → syntax-reviewer → unit-tester → e2e-tester → compound → verifier 순서로 돌리고, 미완료면 오답 노트를 보고 generator로 되돌아가는 루프 (최대 3회, 초과 시 REPORT.md에 사유 기록 후 중단). 끝나면(done·중단 모두) progress-tracker가 PROGRESS.md를 작성하고, 마지막으로 cleaner가 종료 점검·QUALITY.md 작성·임시 파일 정리',
  whenToUse: 'in-progress로 설정된 task 하나를 완료(done)까지 자동으로 구현·검증할 때. args: { taskPath: "tasks/T-NN-....md", maxLoops?: 3, startAt?: "review", startLoop?: 2, feedback?: "...", context?: "..." }',
  phases: [
    { title: 'Generate', detail: 'generator가 task를 구현 (재진입 시 COMPOUND.md 오답 노트 확인)' },
    { title: 'Review', detail: 'syntax-reviewer → unit-tester → e2e-tester 순차 실행' },
    { title: 'Compound', detail: '문제·원인·해결을 COMPOUND.md에 기록' },
    { title: 'Verify', detail: 'verifier가 완료 판정, 기능별 state와 REPORT.md 기록' },
    { title: 'Halt', detail: '상한 초과 시 REPORT.md에 중단 사유 기록' },
    { title: 'Handoff', detail: 'progress-tracker가 PROGRESS.md 작성 (verifier 다음, done·중단 공통)' },
    { title: 'Cleanup', detail: 'cleaner가 Session Exit Checklist 점검, QUALITY.md 작성, 임시 파일 정리 (마지막 단계)' },
  ],
}

// 사용법: Workflow({ name: 'task-loop', args: { taskPath: 'tasks/T-01-....md' } })
// 전제: 호출자(메인 세션)가 task를 in-progress로 설정해 두었다 (WIP = 1, D-43).
// 이 스크립트는 상태를 직접 바꾸지 않는다. done 선언과 기능별 state는 verifier만 한다.

const taskPath = args && args.taskPath
if (!taskPath) {
  throw new Error('args.taskPath가 필요합니다. 예: { "taskPath": "tasks/T-01-....md" }')
}
const MAX_LOOPS = (args && args.maxLoops) || 3
// startAt: 'review'이면 첫 회차(Loop 1)의 generator를 건너뛰고 Reviewer부터 시작한다 (이미 구현된 task용).
// startLoop: 이미 진행한 회차 다음부터 재개한다 (기본 1). feedback: 재개 시 generator에 전달할 미충족 보고.
const START_LOOP = (args && args.startLoop) || 1
// context: 호출자가 모든 generator 호출에 덧붙일 추가 정보(예: 사용자가 정한 값, 출처).
const EXTRA_CONTEXT = (args && args.context) ? `\n\n[호출자 제공 정보]\n${args.context}` : ''
const SKIP_FIRST_GENERATE = !!(args && args.startAt === 'review')

const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['PASS', 'FAIL'] },
    report: { type: 'string', description: 'Reviewer가 정의된 출력 형식대로 쓴 결과 전문' },
  },
  required: ['verdict', 'report'],
}

const GENERATOR_SCHEMA = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['implemented', 'blocked'], description: 'blocked: 구현하지 않고 질문·사유를 반환한 경우' },
    report: { type: 'string', description: 'generator의 최종 보고 전문' },
  },
  required: ['status', 'report'],
}

const COMPOUND_SCHEMA = {
  type: 'object',
  properties: {
    recorded: { type: 'number', description: 'COMPOUND.md에 추가·수정한 항목 수' },
    unresolved: { type: 'array', items: { type: 'string' }, description: 'FIX가 미해결인 항목 제목' },
    report: { type: 'string' },
  },
  required: ['recorded', 'unresolved', 'report'],
}

const VERIFIER_SCHEMA = {
  type: 'object',
  properties: {
    complete: { type: 'boolean', description: 'task 완료(done)를 선언했는가' },
    unmet: { type: 'array', items: { type: 'string' }, description: '미충족 완성 기준 ID와 사유' },
    report: { type: 'string', description: 'verifier의 최종 보고 전문' },
  },
  required: ['complete', 'unmet', 'report'],
}

const CLEANER_SCHEMA = {
  type: 'object',
  properties: {
    ready: { type: 'boolean', description: 'Session Exit Checklist가 모두 완료되어 세션을 종료해도 되는가' },
    unmet: { type: 'array', items: { type: 'string' }, description: '미완료 체크리스트 항목과 사유' },
    report: { type: 'string' },
  },
  required: ['ready', 'unmet', 'report'],
}

let lastVerifierReport = (args && args.feedback) || ''
let lastHalt = null

// 마지막 단계: cleaner가 Session Exit Checklist를 점검하고 QUALITY.md를 쓰고 임시 파일을 정리한다.
// 세션 종료 자체는 하지 않는다. ready 여부만 반환하고 종료는 메인 세션이 한다.
async function cleanup_(outcome) {
  phase('Cleanup')
  const res = await agent(
    `task 파일 ${taskPath}의 워크플로가 끝났다. 결과: ${outcome}. mode는 session-end다. Session Exit Checklist를 점검하고, QUALITY.md를 작성·갱신하고, 즉시 정리 대상을 삭제하라. 종료 가능 여부(ready)를 반환하라.`,
    { agentType: 'cleaner', label: 'cleaner', phase: 'Cleanup', schema: CLEANER_SCHEMA },
  )
  return res ? { ready: res.ready, unmet: res.unmet, report: res.report } : null
}

// verifier 다음 단계: progress-tracker가 다음 세션용 PROGRESS.md를 쓴다 (done·중단 공통)
async function handoff(outcome) {
  phase('Handoff')
  const res = await agent(
    `task 파일 ${taskPath}의 워크플로가 끝났다. 결과: ${outcome}. PROGRESS.md를 작성하라. 루프 상한은 ${MAX_LOOPS}회다. REPORT.md와 COMPOUND.md의 최신 내용을 반영하라.`,
    { agentType: 'progress-tracker', label: 'progress-tracker', phase: 'Handoff' },
  )
  return !!res
}

for (let loop = START_LOOP; loop <= MAX_LOOPS; loop++) {
  log(`Loop ${loop}/${MAX_LOOPS} 시작: ${taskPath}`)

  // 1. generator
  phase('Generate')
  const reworkNote = loop === 1 && !lastVerifierReport
    ? ''
    : `\n\n이번은 재작업(Loop ${loop})이다. 구현 전에 COMPOUND.md의 오답 노트를 읽고 같은 문제를 반복하지 말라. 직전 Verifier의 미충족 보고는 아래와 같다. blocker와 major를 우선 고친다.\n---\n${lastVerifierReport}\n---`
  const skipGenerate = loop === 1 && SKIP_FIRST_GENERATE
  const gen = skipGenerate
    ? { status: 'implemented', report: '(startAt=review: 구현은 이미 완료되어 generator를 건너뛰었다. 변경 파일은 git status로, 완성 기준은 task 파일로 확인하라.)' }
    : await agent(
        `task 파일 ${taskPath}를 구현하라. Loop ${loop}회차다.${reworkNote}${EXTRA_CONTEXT}`,
        { agentType: 'generator', label: `generator L${loop}`, phase: 'Generate', schema: GENERATOR_SCHEMA },
      )
  if (!gen) {
    lastHalt = `Loop ${loop}: generator가 오류로 종료되어 결과를 받지 못했다.`
    break
  }
  if (gen.status === 'blocked') {
    lastHalt = `Loop ${loop}: generator가 구현하지 않고 질문·사유를 반환했다.\n${gen.report}`
    break
  }

  // 2. 세 Reviewer를 순서대로 (같은 파일·dev 서버를 쓰므로 병렬로 돌리지 않는다)
  phase('Review')
  const reviewPrompt = (name) =>
    `task 파일 ${taskPath}를 검증하라. Loop ${loop}회차다. 변경 파일 목록은 git status --short로 확인하라. ${name} 출력 형식대로 결과를 쓰고, verdict와 결과 전문을 반환하라.\n\n[generator 최종 보고]\n${gen.report}`
  const syntax = await agent(reviewPrompt('syntax-reviewer'), {
    agentType: 'syntax-reviewer', label: `syntax-reviewer L${loop}`, phase: 'Review', schema: REVIEW_SCHEMA,
  })
  const unit = await agent(reviewPrompt('unit-tester'), {
    agentType: 'unit-tester', label: `unit-tester L${loop}`, phase: 'Review', schema: REVIEW_SCHEMA,
  })
  const e2e = await agent(reviewPrompt('e2e-tester'), {
    agentType: 'e2e-tester', label: `e2e-tester L${loop}`, phase: 'Review', schema: REVIEW_SCHEMA,
  })
  const reviews = [
    ['syntax-reviewer', syntax],
    ['unit-tester', unit],
    ['e2e-tester', e2e],
  ]
  const reviewText = reviews
    .map(([name, r]) => `### ${name}: ${r ? r.verdict : 'NO_RESULT (에이전트 오류)'}\n${r ? r.report : '결과 없음'}`)
    .join('\n\n')
  const anyFail = reviews.some(([, r]) => !r || r.verdict !== 'PASS')
  log(`Loop ${loop} Reviewer: ${reviews.map(([n, r]) => `${n}=${r ? r.verdict : 'NONE'}`).join(', ')}`)

  // 3. compound: 문제가 있었거나 재작업 회차면 오답 노트를 기록한다
  phase('Compound')
  let compoundText = '(이번 회차는 모든 Reviewer가 PASS이고 재작업도 아니어서 compound를 호출하지 않았다.)'
  if (anyFail || loop > 1) {
    const comp = await agent(
      `task 파일 ${taskPath}의 Loop ${loop}회차 Reviewer 결과와 generator 수정 내용을 COMPOUND.md에 기록하라. 이전 회차에서 고쳐진 문제의 FIX도 이번 결과를 근거로 갱신하라.\n\n[Reviewer 결과]\n${reviewText}\n\n[generator 최종 보고]\n${gen.report}`,
      { agentType: 'compound', label: `compound L${loop}`, phase: 'Compound', schema: COMPOUND_SCHEMA },
    )
    compoundText = comp
      ? `기록 ${comp.recorded}건, 미해결: ${comp.unresolved.length ? comp.unresolved.join(', ') : '없음'}\n${comp.report}`
      : 'compound가 오류로 종료되어 기록하지 못했다.'
  }

  // 4. verifier: 완료 판정은 verifier만 한다
  phase('Verify')
  const ver = await agent(
    `task 파일 ${taskPath}를 검증하라. 이번 검증 회차(Loop)는 ${loop}, 최대 Loop는 ${MAX_LOOPS}다. 모든 요구사항이 충족되면 완료(done)를 선언하고, 아니면 상태를 유지하고 미충족 항목을 반환하라. 기능별 state와 REPORT.md를 기록하라.\n\n[Reviewer 결과 (이번 회차)]\n${reviewText}\n\n[Compound]\n${compoundText}`,
    { agentType: 'verifier', label: `verifier L${loop}`, phase: 'Verify', schema: VERIFIER_SCHEMA },
  )
  if (!ver) {
    lastHalt = `Loop ${loop}: verifier가 오류로 종료되어 판정을 받지 못했다.`
    break
  }
  if (ver.complete) {
    log(`Loop ${loop}에서 verifier가 완료를 선언했다.`)
    const outcome = `verifier가 Loop ${loop}에서 완료(done)를 선언했다`
    const handoffWritten = await handoff(outcome)
    const cleanup = await cleanup_(outcome)
    return { status: 'done', loop, taskPath, verifier: ver.report, handoffWritten, cleanup }
  }

  lastVerifierReport = `${ver.report}\n미충족: ${ver.unmet.join(' / ')}`
  lastHalt = `Loop ${loop}: verifier가 완료를 선언하지 않았다.\n미충족: ${ver.unmet.join(' / ')}`
  log(`Loop ${loop} 미완료: ${ver.unmet.length}건 미충족`)
}

// 상한 초과 또는 중단: REPORT.md에 사유를 남기고 세션을 멈춘다 (사람이 확인)
phase('Halt')
const haltReport = await agent(
  `task 파일 ${taskPath}를 verifier 통과로 완료하지 못해 워크플로를 중단한다. 상한은 ${MAX_LOOPS}회다. task 상태는 in-progress로 두고(done 선언 금지), REPORT.md의 해당 task 블록에 "- 중단 사유:" 줄을 추가해 아래 내용을 요약해 기록하라. 사람이 와서 확인하고 해결할 수 있게 미충족 완성 기준 ID, 반복된 문제, COMPOUND.md 참고 항목, 사람이 결정해야 할 것을 적어라.\n\n[마지막 상태]\n${lastHalt}\n\n[마지막 verifier 보고]\n${lastVerifierReport || '(없음)'}`,
  { agentType: 'verifier', label: 'verifier 중단 보고', phase: 'Halt', schema: VERIFIER_SCHEMA },
)
log('워크플로 중단: REPORT.md의 중단 사유를 사람이 확인해야 한다.')
const haltOutcome = `중단됨. ${lastHalt}`
const handoffWritten = await handoff(haltOutcome)
const cleanup = await cleanup_(haltOutcome)
return {
  status: 'halted',
  taskPath,
  maxLoops: MAX_LOOPS,
  reason: lastHalt,
  reportWritten: !!haltReport,
  handoffWritten,
  cleanup,
}
