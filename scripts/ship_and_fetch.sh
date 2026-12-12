#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

FORCE=false
KEEP_RELEASE=false
COMMIT_MSG=""
for arg in "$@"; do
  if [ "$arg" = "--force" ]; then
    FORCE=true
  elif [ "$arg" = "--keep-release" ]; then
    KEEP_RELEASE=true
  elif [ -z "$COMMIT_MSG" ]; then
    COMMIT_MSG="$arg"
  fi
done
[ -z "$COMMIT_MSG" ] && COMMIT_MSG="chore: episode update $(date +%Y%m%d-%H%M%S)"

echo "=== 1. Archiving Episode (Local Private) & Running Pre-Cloud Watchdog ==="
python3 scripts/episode_manager.py save --auto || true
node scripts/watchdog_check.js --pre-cloud

echo "=== 1b. Content-Quality Gate (Hook, Citations, Ledger, Style Identity, Flow Budget) ==="
if [ "${SKIP_CONTENT_GATE:-0}" = "1" ]; then
  echo "[content-gate] SKIPPED (SKIP_CONTENT_GATE=1)"
else
  LEDGER_PATH="${LEDGER:-output/claim_ledger.json}"
  if [ -f "$LEDGER_PATH" ]; then
    python3 scripts/beats_quality_gate.py beats.json --ledger "$LEDGER_PATH"
    python3 scripts/claim_ledger_check.py "$LEDGER_PATH"
  else
    echo "[content-gate] No ledger at $LEDGER_PATH -> running beats_quality_gate without ledger."
    python3 scripts/beats_quality_gate.py beats.json
  fi
fi

echo "=== 1c. Staging Local Flow / Colab Media (Zero Git Bloat) ==="
python3 scripts/flow_manifest.py stage
if [ -f "$ROOT_DIR/tmp/media_stage.tar.gz" ]; then
  gh release delete media-stage --yes --cleanup-tag 2>/dev/null || true
  gh release create media-stage "$ROOT_DIR/tmp/media_stage.tar.gz" --title "Media Stage" --notes "Ephemeral Flow/Colab media stage" --prerelease
fi

HASH_FILE="$ROOT_DIR/.last_shipped_beats.sha256"
CURRENT_BEATS_HASH="$(sha256sum beats.json | awk '{print $1}')"
if [ "$FORCE" = false ] && [ -f "$HASH_FILE" ]; then
  LAST_HASH="$(tr -d '[:space:]' < "$HASH_FILE")"
  if [ "$CURRENT_BEATS_HASH" = "$LAST_HASH" ]; then
    echo "[SHIP BLOCKED] beats.json SHA256 ($CURRENT_BEATS_HASH) matches .last_shipped_beats.sha256."
    echo "Update beats.json with a new episode or pass --force to intentionally re-render the same storyboard."
    exit 1
  fi
fi

echo "=== 2. Pushing Lightweight Engine, Templates & Beats (No Private episodes/ Leak) ==="
git add beats.json bible/ templates/ src/ scripts/ .github/ channels/ public/vault_fonts/ public/vault_audio/ public/assets/logos/ AGENTS.md GEMINI.md CLAUDE.md V7_STUDIO_CONSTITUTION.md package.json pnpm-lock.yaml .env.example .gitignore 2>/dev/null || \
git add beats.json bible/ templates/ src/ scripts/ .github/ channels/ public/vault_fonts/ public/vault_audio/ public/assets/logos/ AGENTS.md GEMINI.md CLAUDE.md package.json pnpm-lock.yaml .env.example .gitignore
if ! git diff --cached --quiet; then
  git commit -m "$COMMIT_MSG"
fi
git push -u origin main

echo "=== 3. Triggering V7 Cloud Factory (workflow_dispatch) ==="
START_TS="$(python3 -c "from datetime import datetime, timezone, timedelta; print((datetime.now(timezone.utc) - timedelta(seconds=25)).strftime('%Y-%m-%dT%H:%M:%SZ'))")"
WF_ARGS=()
[ -n "${SHARDS:-}" ] && WF_ARGS+=(-f "shards=${SHARDS}")
[ -n "${SCALE:-}" ] && WF_ARGS+=(-f "scale=${SCALE}")
gh workflow run parallel-render.yml "${WF_ARGS[@]}"
RUN_ID=""
for _ in $(seq 1 20); do
  sleep 4
  RUN_ID=$(gh run list --workflow=parallel-render.yml --limit 5 --json databaseId,createdAt --jq "[.[] | select(.createdAt >= \"$START_TS\")] | sort_by(.createdAt) | last | .databaseId // empty")
  [ -n "$RUN_ID" ] && break
done
if [ -z "$RUN_ID" ]; then
  echo "Could not find the GitHub Actions run created after dispatch."
  exit 1
fi

echo "Watching Run ID: $RUN_ID"
gh run watch "$RUN_ID" --exit-status

echo "=== 4. Downloading Master + Preview + Thumbnails + SRT + Kit ==="
DEST_DIR=""
for candidate in "/sdcard/Download/Yt final video" "$HOME/storage/downloads/Yt final video" "$ROOT_DIR/output"; do
  PARENT_DIR="$(dirname "$candidate")"
  if [ -d "$PARENT_DIR" ] && [ -w "$PARENT_DIR" ]; then
    mkdir -p "$candidate" 2>/dev/null || true
    if [ -d "$candidate" ] && [ -w "$candidate" ]; then
      DEST_DIR="$candidate"
      break
    fi
  fi
done
[ -z "$DEST_DIR" ] && DEST_DIR="$ROOT_DIR/output" && mkdir -p "$DEST_DIR"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BUNDLE_DIR="$DEST_DIR/episode_${TIMESTAMP}"
mkdir -p "$BUNDLE_DIR"

LATEST_TAG=$(gh release list --limit 10 --json tagName --jq '[.[] | select(.tagName | startswith("render-"))][0].tagName')
gh release download "$LATEST_TAG" --dir "$BUNDLE_DIR" --clobber
DIRECT_URL=$(gh release view "$LATEST_TAG" --json url --jq .url)

mkdir -p "$ROOT_DIR/output"
[ -f "$BUNDLE_DIR/final_video.mp4" ] && cp -f "$BUNDLE_DIR/final_video.mp4" "$ROOT_DIR/output/latest_final.mp4"
[ -f "$BUNDLE_DIR/preview_720p.mp4" ] && cp -f "$BUNDLE_DIR/preview_720p.mp4" "$ROOT_DIR/output/preview_720p.mp4"
[ -f "$BUNDLE_DIR/qa_grid.png" ] && cp -f "$BUNDLE_DIR/qa_grid.png" "$ROOT_DIR/output/qa_grid.png"
[ -f "$BUNDLE_DIR/THUMB_A.png" ] && cp -f "$BUNDLE_DIR/THUMB_A.png" "$ROOT_DIR/output/THUMB_A.png"
[ -f "$BUNDLE_DIR/THUMB_B.png" ] && cp -f "$BUNDLE_DIR/THUMB_B.png" "$ROOT_DIR/output/THUMB_B.png"
[ -f "$BUNDLE_DIR/THUMB_C.png" ] && cp -f "$BUNDLE_DIR/THUMB_C.png" "$ROOT_DIR/output/THUMB_C.png"
[ -f "$BUNDLE_DIR/subtitles.srt" ] && cp -f "$BUNDLE_DIR/subtitles.srt" "$ROOT_DIR/output/subtitles.srt"

if [ "$KEEP_RELEASE" = false ] && [ -n "$LATEST_TAG" ] && [ "$LATEST_TAG" != "null" ]; then
  gh release delete "$LATEST_TAG" --yes --cleanup-tag 2>/dev/null || true
  echo "[privacy] Cleaned public release $LATEST_TAG after local delivery (pass --keep-release to keep)."
fi

printf '%s\n' "$CURRENT_BEATS_HASH" > "$HASH_FILE"
python3 scripts/episode_manager.py save --auto || true

echo ""
echo "=== V7 RENDER DELIVERED ==="
echo "Bundle Folder: $BUNDLE_DIR"
echo "Chat Video:    $ROOT_DIR/output/latest_final.mp4"
echo "Chat Preview:  $ROOT_DIR/output/preview_720p.mp4"
echo "QA Grid:       $ROOT_DIR/output/qa_grid.png"
echo "Release URL:   $DIRECT_URL"
