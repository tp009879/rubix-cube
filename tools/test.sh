#!/bin/sh
# all checks, independent groups in parallel
cd "$(dirname "$0")/.."; L=${TMPDIR:-/tmp}/cc-$$; mkdir -p "$L"
G=${*:-crawl crawl2 cases player drills cross quiz place today options tests ghost sync}
node tools/verify-setups.mjs > "$L/setups" 2>&1 &
for g in $G; do node tools/e2e.cjs $g > "$L/$g" 2>&1 & done; wait
cat "$L/setups"; for g in $G; do cat "$L/$g"; done
