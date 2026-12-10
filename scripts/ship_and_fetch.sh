#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

FORCE=false
COMMIT_MSG=""
for arg in "$@"; do
  if [ "$arg" = "--force" ]; then
    FORCE=true
  elif [ -z "$COMMIT_MSG" ]; then
    COMMIT_MSG="$arg"
  fi
done
[ -z "$COMMIT_MSG" ] && COMMIT_MSG="chore: episode update $(date +%Y%m%d-%H%M%S)"

echo "=== 1. Running Pre-Cloud Watchdog Gate (Gates 1-4, 6-9) ==="
node scripts/watchdog_check.js --pre-cloud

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

echo "=== 2. Pushing Lightweight Source & Beats to GitHub ==="
git add beats.json src/ scripts/ .github/ channels/ public/vault_fonts/ public/assets/logos/ AGENTS.md GEMINI.md CLAUDE.md package.json pnpm-lock.yaml .env.example .gitignore
if ! git diff --cached --quiet; then
  git commit -m "$COMMIT_MSG"
fi
git push -u origin main

echo "=== 3. Triggering V6 Cloud Factory (workflow_dispatch) ==="
gh workflow run parallel-render.yml
sleep 6
RUN_ID=$(gh run list --workflow=parallel-render.yml --limit 1 --json databaseId --jq '.[0].databaseId')
if [ -z "$RUN_ID" ] || [ "$RUN_ID" = "null" ]; then
  echo "Could not find GitHub Actions run ID."
  exit 1
fi

echo "Watching Run ID: $RUN_ID"
gh run watch "$RUN_ID" --exit-status

echo "=== 4. Downloading 4K Master + Preview + Thumbnails + SRT + Kit ==="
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

LATEST_TAG=$(gh release list --limit 1 --json tagName --jq '.[0].tagName')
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

printf '%s\n' "$CURRENT_BEATS_HASH" > "$HASH_FILE"

echo ""
echo "=== V6 RENDER DELIVERED ==="
echo "Bundle Folder: $BUNDLE_DIR"
echo "Chat Video:    $ROOT_DIR/output/latest_final.mp4"
echo "Chat Preview:  $ROOT_DIR/output/preview_720p.mp4"
echo "QA Grid:       $ROOT_DIR/output/qa_grid.png"
echo "Release URL:   $DIRECT_URL"
