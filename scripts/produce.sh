#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

TOPIC=""
SLUG=""
CHANNEL="business"
MODE="full"
BIBLE="praman_rekha_master"
FLOW_DIR=""
DO_DRAFT=0
DO_SHIP=0
DO_BACKUP=0

while [ $# -gt 0 ]; do
  case "$1" in
    --topic) TOPIC="${2:-}"; shift 2 ;;
    --slug) SLUG="${2:-}"; shift 2 ;;
    --channel) CHANNEL="${2:-business}"; shift 2 ;;
    --mode) MODE="${2:-full}"; shift 2 ;;
    --bible) BIBLE="${2:-praman_rekha_master}"; shift 2 ;;
    --flow-dir) FLOW_DIR="${2:-}"; shift 2 ;;
    --draft) DO_DRAFT=1; shift ;;
    --ship) DO_SHIP=1; shift ;;
    --backup) DO_BACKUP=1; shift ;;
    -h|--help)
      cat <<'EOF'
Usage: bash scripts/produce.sh [options]
  --topic "<title>"    Topic string (runs topic_scorer + web_research + v7_draft when --draft is set)
  --slug <slug>        Episode slug
  --channel <name>     business|geopolitics|science|mystery|wealth|postmortem
  --mode <mode>        full|short-test|shorts-9x16
  --bible <name>       praman_rekha_master|vox_documentary|geopolitics_map|noir_investigation|tech_explainer
  --draft              Run live web_research.py + v7_draft.py
  --flow-dir <path>    Ingest Flow photos/cutouts from <path> into beats.json
  --ship               Run pre-cloud gates + local_still_qa + ship_and_fetch.sh + youtube packager
  --backup             Run private backup archive (episodes/ + .agents/)
EOF
      exit 0
      ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

echo "[produce] 1/6 Pre-flight doctor..."
python3 scripts/v7_doctor.py

if [ "$DO_DRAFT" -eq 1 ]; then
  if [ -z "$TOPIC" ]; then
    echo "[produce] --draft requires --topic" >&2
    exit 1
  fi
  echo "[produce] 2/6 Topic score + Live research + AI Studio Draft (0 AI videos)..."
  python3 scripts/topic_scorer.py "$TOPIC" || true
  python3 scripts/web_research.py "$TOPIC"
  DRAFT_ARGS=("$TOPIC" "--channel" "$CHANNEL" "--mode" "$MODE" "--bible" "$BIBLE")
  if [ -n "$SLUG" ]; then
    DRAFT_ARGS+=("--slug" "$SLUG")
  fi
  python3 scripts/v7_draft.py "${DRAFT_ARGS[@]}"
fi

echo "[produce] 3/6 Flow photo/cutout manifest extraction..."
python3 scripts/flow_manifest.py extract --max-hero-videos 0

if [ -n "$FLOW_DIR" ]; then
  echo "[produce] 3b Ingesting Flow media from $FLOW_DIR..."
  python3 scripts/flow_manifest.py ingest "$FLOW_DIR"
fi

echo "[produce] 4/6 Running TypeScript, Content Gates & Pre-Cloud Watchdog..."
pnpm exec tsc --noEmit
if [ -n "$SLUG" ] && [ -f "episodes/${SLUG}/script.md" ]; then
  bash scripts/run_gates.sh "episodes/${SLUG}" beats.json
else
  [ -f output/claim_ledger.json ] && python3 scripts/claim_ledger_check.py output/claim_ledger.json
  python3 scripts/beats_quality_gate.py beats.json ${SLUG:+--ledger output/claim_ledger.json}
  node scripts/watchdog_check.js --pre-cloud
fi

echo "[produce] 5/6 Rendering local 3-frame Still QA..."
bash scripts/local_still_qa.sh

if [ "$DO_SHIP" -eq 1 ]; then
  MSG_SLUG="${SLUG:-$(python3 -c 'import json; d=json.loads(open("beats.json").read()); print(d.get("slug") or "episode")')}"
  echo "[produce] 6/6 Shipping to GitHub Cloud PCs..."
  bash scripts/ship_and_fetch.sh "feat: render ${MSG_SLUG}"
  echo "[produce] Generating Stage-5 YouTube upload & thumbnail kit..."
  python3 scripts/package_youtube.py
fi

if [ "$DO_BACKUP" -eq 1 ]; then
  bash scripts/backup_private.sh
fi

echo "[produce] Complete! Inspect output/local_stills_preview.png (and output/qa_grid.png if shipped)."
