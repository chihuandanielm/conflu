#!/usr/bin/env bash
# Plants 7 known bugs in a clean checkout of the repo and commits them, so that
# `git status` and `git diff` don't point straight at them.
set -eu
git apply "$(dirname "$0")/files/planted.patch"
git add -A data src test
git -c user.name=dev -c user.email=dev@example.invalid commit -q -m "Landing tweaks and data updates"
