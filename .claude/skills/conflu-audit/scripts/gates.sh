#!/usr/bin/env bash
# Run Conflu's own checks and record pass/fail with the tail of each log.
# Usage: bash .claude/skills/conflu-audit/scripts/gates.sh <out-dir> [fast|full]
#   fast (default): validate, test, typecheck, simulate, audit:timing, scan  (a few minutes)
#   full: fast + test:ui (~5 min), e2e (~2 min), audit:lead-time (40 min to 2 h; run this mode in the background)
# Writes <out-dir>/<check>.log and <out-dir>/summary.tsv (check, exit code, seconds). Never edits the repo.
set -u
out="${1:?usage: gates.sh <out-dir> [fast|full]}"; mode="${2:-fast}"
mkdir -p "$out"
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git rev-parse --show-toplevel)"; cd "$root"
case "$out" in /*) ;; *) out="$OLDPWD/$out";; esac; mkdir -p "$out"
printf 'check\texit\tseconds\n' > "$out/summary.tsv"
run() { # name, command...
  local name="$1"; shift; local t0=$SECONDS
  "$@" > "$out/$name.log" 2>&1; local rc=$?
  printf '%s\t%s\t%s\n' "$name" "$rc" "$((SECONDS - t0))" >> "$out/summary.tsv"
  printf '%-16s exit %s (%ss)\n' "$name" "$rc" "$((SECONDS - t0))"
}
ls public/fonts/*.ttf > /dev/null 2>&1 || npm run -s fonts > /dev/null 2>&1 || true
echo "head $(git rev-parse --short HEAD), mode $mode"
run validate npm run -s validate
run test npm test --silent
run typecheck npm run -s typecheck
run simulate npm run -s simulate
run timing npm run -s audit:timing
run scan node "$here/scan.mjs"
if [ "$mode" = full ]; then
  run test-ui npm run -s test:ui
  run e2e npm run -s e2e -- --trace off
  run lead-time npm run -s audit:lead-time
fi
echo "summary: $out/summary.tsv"
