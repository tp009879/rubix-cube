#!/bin/sh
# all checks. Independent groups run in parallel, in two waves: the ones that time taps first, so a busy
# computer cannot upset them, then the ones that only look at pages
cd "$(dirname "$0")/.."; L=${TMPDIR:-/tmp}/cc-$$; mkdir -p "$L"
wave() { for g in "$@"; do node tools/e2e.cjs $g > "$L/$g" 2>&1 & done; wait; for g in "$@"; do cat "$L/$g"; done; }
if [ $# -gt 0 ]; then wave "$@"; exit; fi
wave player drills cross quiz place today options tests ghost videoplay sync
node tools/verify.mjs > "$L/algs" 2>&1 & node tools/verify-setups.mjs > "$L/setups" 2>&1 &
wave crawl crawl2 cases video1 video2 video3 video4
cat "$L/algs" "$L/setups"
