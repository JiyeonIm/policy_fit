#!/usr/bin/env bash
# 세션 시작(clock-in)·종료(clock-out) 루틴 안내 스크립트.
# 사용: bash init.sh clock-in | bash init.sh clock-out
# 이 스크립트는 상태를 확인하고 해야 할 일을 출력만 한다. 어떤 파일도 수정하지 않는다.

set -u
cd "$(dirname "$0")" || exit 1

mode="${1:-}"

exists() {
  if [ -f "$1" ]; then echo "  [있음] $1"; else echo "  [없음] $1"; fi
}

git_summary() {
  if git rev-parse --git-dir >/dev/null 2>&1; then
    echo "  브랜치: $(git branch --show-current)"
    echo "  최신 커밋: $(git log -1 --format='%h %an (%s)' 2>/dev/null)"
    echo "  커밋되지 않은 변경: $(git status --short | wc -l | tr -d ' ')개 파일"
  else
    echo "  git 저장소가 아니다"
  fi
}

in_progress_tasks() {
  if [ -f tasks/README.md ]; then
    grep -n "in-progress" tasks/README.md | head -5 || true
  fi
}

case "$mode" in
  clock-in)
    cat <<'EOF'
=== clock in routine (세션 시작) ===
1. PROGRESS.md를 읽고 현재 상태를 확인한다.
2. DECISION.md를 읽고 중요 사항에 대한 결정 결과를 확인한다.
3. PROGRESS.md의 "다음 step"을 확인하고 여기서부터 시작한다.
(PROGRESS.md에 없는 일, 사용자가 시키지 않은 일은 임의로 시작하지 않는다. 이해가 안 되면 사용자에게 묻는다.)

--- 읽을 파일 ---
EOF
    exists PROGRESS.md
    exists DECISION.md
    echo
    echo "--- 현재 git 상태 ---"
    git_summary
    echo
    echo "--- tasks/README.md의 in-progress ---"
    in_progress_tasks
    echo
    if [ ! -f PROGRESS.md ]; then
      echo "※ PROGRESS.md가 아직 없다. progress-tracker가 처음 작성하기 전이므로"
      echo "  tasks/README.md와 사용자의 지시를 기준으로 시작하고, 필요하면 사용자에게 현재 위치를 묻는다."
    fi
    ;;
  clock-out)
    cat <<'EOF'
=== clock out routine (세션 종료) ===
1. PROGRESS.md를 업데이트한다 (progress-tracker 호출). 현재 상태, 완성, 진행중, 알려진 이슈, 다음 step.
2. 모든 상태가 맞는지 다시 한 번 검수한다.
   - PROGRESS.md의 Latest commit, Test status, Lint가 실제 실행 결과와 같은가
   - tasks/README.md와 각 task 파일의 상태(todo / blocked / in-progress / done)가 PROGRESS.md와 같은가 (in-progress는 하나)
   - done인 task는 verifier가 선언했고 REPORT.md에 기록되어 있는가
   - COMPOUND.md의 미해결 항목과 사용자 결정 대기 항목이 "알려진 이슈"에 있는가
   - 커밋되지 않은 변경이 PROGRESS.md에 설명되어 있는가
   - .env.local 값, API 키가 어떤 문서에도 쓰이지 않았는가

--- 점검용 현재 상태 ---
EOF
    git_summary
    echo
    echo "--- 파일 존재 여부 ---"
    exists PROGRESS.md
    exists REPORT.md
    exists COMPOUND.md
    echo
    echo "--- tasks/README.md의 in-progress ---"
    in_progress_tasks
    echo
    if [ -f PROGRESS.md ] && git rev-parse --git-dir >/dev/null 2>&1; then
      newer=$(find . -path ./node_modules -prune -o -path ./.git -prune -o -path ./.next -prune -o -type f -newer PROGRESS.md -print 2>/dev/null | head -5)
      if [ -n "$newer" ]; then
        echo "※ PROGRESS.md보다 나중에 바뀐 파일이 있다. PROGRESS.md가 최신인지 확인한다:"
        echo "$newer" | sed 's/^/  /'
      fi
    fi
    ;;
  *)
    echo "사용법: bash init.sh clock-in | bash init.sh clock-out" >&2
    exit 2
    ;;
esac
