#!/usr/bin/env bash
# run_gates.sh <episode_dir> [beats.json]
# Runs every local gate for one episode in order. Stops at the first hard FAIL.
# Usage: bash scripts/run_gates.sh episodes/<slug> beats.json
set -u
EP="${1:?episode dir}"; BEATS="${2:-beats.json}"; PY=python3; FAILS=0
step(){ echo; echo "== $1"; }
step "1. script scorecard"
$PY scripts/script_scorecard.py "$EP/script.md" --target-min 10 || FAILS=$((FAILS+1))
step "2. claim ledger"
$PY scripts/claim_ledger_check.py "$EP/claim_ledger.json" --script "$EP/script.md" || FAILS=$((FAILS+1))
step "3. beats content gate"
$PY scripts/beats_quality_gate.py "$BEATS" --ledger "$EP/claim_ledger.json" || FAILS=$((FAILS+1))
step "4. form gate (watchdog)"
node scripts/watchdog_check.js --pre-cloud || FAILS=$((FAILS+1))
echo; if [ $FAILS -eq 0 ]; then echo "ALL GATES PASS -> ready for /hookcut"; else echo "GATES FAILED: $FAILS -> fix and re-run (max 3 loops, then report)"; fi
exit $FAILS
