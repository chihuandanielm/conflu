#!/usr/bin/env bash
# Run Conflu's own checks and record pass/fail with the tail of each log.
# Usage: bash .claude/skills/conflu-audit/scripts/gates.sh <out-dir> [fast|full]
#   fast (default): validate, test, typecheck, simulate, audit:timing, scan  (about 4-5 minutes)
#   full: fast + test:ui (~5 min), e2e (~2 min; builds dist/ and serves on port 4321), audit:lead-time (40 min to 2 h).
#   Run full in the background, and keep anything else off dist/ and port 4321 while it runs.
# Writes <out-dir>/<check>.log and <out-dir>/summary.tsv (check, exit code, seconds). Changes no tracked file
# (fonts go to public/fonts and the e2e build to dist/, both gitignored).
set -u
out="${1:?usage: gates.sh <out-dir> [fast|full]}"; mode="${2:-fast}"
mkdir -p "$out"
here="$(cd "$(dirname "$0")" && pwd)"
# The repo is the checkout you run this in; outside any checkout, the one that holds this script.
root="$(git rev-parse --show-toplevel 2>/dev/null || git -C "$here" rev-parse --show-toplevel)"
[ -d "$root/src/engine" ] || { echo "not a Conflu checkout: $root" >&2; exit 2; }
case "$out" in /*) ;; *) out="$PWD/$out";; esac; mkdir -p "$out"
cd "$root"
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
run scan node "$here/scan.mjs" --root "$root"
if [ "$mode" = full ]; then
  run test-ui npm run -s test:ui
  run e2e npm run -s e2e -- --trace off
  run lead-time npm run -s audit:lead-time
fi
echo "summary: $out/summary.tsv"
