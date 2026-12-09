#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== 1. Running Watchdog Supervisor Gate ==="
node scripts/watchdog_check.js

echo "=== 2. Committing & Pushing to GitHub ==="
git add -A
if git diff --cached --quiet; then
  echo "No new changes to commit; triggering workflow_dispatch..."
  gh workflow run parallel-render.yml
else
  COMMIT_MSG="${1:-chore: render episode $(date +%Y%m%d-%H%M%S)}"
  git commit -m "$COMMIT_MSG"
  git push -u origin main
fi

echo "=== 3. Waiting for GitHub Actions Run ==="
sleep 6
RUN_ID=$(gh run list --workflow=parallel-render.yml --limit 1 --json databaseId --jq '.[0].databaseId')
if [ -z "$RUN_ID" ] || [ "$RUN_ID" = "null" ]; then
  echo "Could not find GitHub Actions run ID."
  exit 1
fi

echo "Watching Run ID: $RUN_ID"
gh run watch "$RUN_ID" --exit-status

echo "=== 4. Smart Android Download Path Check ==="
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

if [ -z "$DEST_DIR" ]; then
  DEST_DIR="$ROOT_DIR/output"
  mkdir -p "$DEST_DIR"
fi

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="$DEST_DIR/final_video_${TIMESTAMP}.mp4"

LATEST_TAG=$(gh release list --limit 1 --json tagName --jq '.[0].tagName')
if [ -n "$LATEST_TAG" ] && [ "$LATEST_TAG" != "null" ]; then
  gh release download "$LATEST_TAG" --pattern "final_video.mp4" --dir "$DEST_DIR" --clobber
  mv -f "$DEST_DIR/final_video.mp4" "$OUT_FILE"
  DIRECT_URL=$(gh release view "$LATEST_TAG" --json assets --jq '.assets[0].url')
else
  gh run download "$RUN_ID" -n final-video -D "$DEST_DIR"
  mv -f "$DEST_DIR/final_video.mp4" "$OUT_FILE"
  DIRECT_URL="https://github.com/$(gh repo view --json nameWithOwner --jq .nameWithOwner)/actions/runs/$RUN_ID"
fi

echo "=== 5. Auto Self-Review Gate (Extracting 8 Frames) ==="
REVIEW_DIR="$DEST_DIR/review_frames_${TIMESTAMP}"
mkdir -p "$REVIEW_DIR"
DURATION=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$OUT_FILE" || echo "30")
STEP=$(awk "BEGIN { printf \"%.3f\", ($DURATION > 1 ? $DURATION / 8 : 1) }")
ffmpeg -y -i "$OUT_FILE" -vf "fps=1/$STEP,scale=1280:-1" -vframes 8 "$REVIEW_DIR/frame_%02d.jpg" >/dev/null 2>&1 || true
ls -la "$REVIEW_DIR"

rm -rf "$ROOT_DIR/out"
mkdir -p "$ROOT_DIR/output"
cp -f "$OUT_FILE" "$ROOT_DIR/output/latest_final.mp4"

echo ""
echo "=== RENDER DELIVERED ==="
echo "Saved MP4: $OUT_FILE"
echo "Chat Video: $ROOT_DIR/output/latest_final.mp4"
echo "Review Frames: $REVIEW_DIR"
echo "Direct URL: $DIRECT_URL"
