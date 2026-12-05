#!/usr/bin/env bash
# Plants 7 known bugs in a clean checkout of the repo.
set -eu
git apply "$(dirname "$0")/files/planted.patch"
