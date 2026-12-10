#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== 1. Running Pre-Cloud Watchdog Gate (Gates 1-4, 6-8) ==="
node scripts/watchdog_check.js --pre-cloud

echo "=== 2. Pushing Lightweight Source & Beats to GitHub ==="
git add beats.json src/ scripts/ .github/ channels/ public/vault_fonts/ AGENTS.md CLAUDE.md package.json pnpm-lock.yaml .env.example .gitignore
if ! git diff --cached --quiet; then
  COMMIT_MSG="${1:-chore: episode update $(date +%Y%m%d-%H%M%S)}"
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

echo ""
echo "=== V6 RENDER DELIVERED ==="
echo "Bundle Folder: $BUNDLE_DIR"
echo "Chat Video:    $ROOT_DIR/output/latest_final.mp4"
echo "Chat Preview:  $ROOT_DIR/output/preview_720p.mp4"
echo "QA Grid:       $ROOT_DIR/output/qa_grid.png"
echo "Release URL:   $DIRECT_URL"
