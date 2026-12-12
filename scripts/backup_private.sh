#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

BACKUP_DIR="$ROOT/backups"
mkdir -p "$BACKUP_DIR"

STAMP="$(date -u +%Y%m%d_%H%M%SZ)"
OUT_TAR="$BACKUP_DIR/v7_private_${STAMP}.tar.gz"

ITEMS=()
[ -d episodes ] && ITEMS+=("episodes")
[ -d .agents ] && ITEMS+=(".agents")
[ -d analytics ] && ITEMS+=("analytics")
[ -f lessons.md ] && ITEMS+=("lessons.md")

if [ "${#ITEMS[@]}" -eq 0 ]; then
  echo "[backup_private] Nothing to back up yet."
  exit 0
fi

tar -czf "$OUT_TAR" "${ITEMS[@]}"
SIZE_KB="$(du -k "$OUT_TAR" | cut -f1)"
echo "[backup_private] Created private archive (${SIZE_KB} KB): $OUT_TAR"

# Keep latest 5 archives cleanly
ls -1t "$BACKUP_DIR"/v7_private_*.tar.gz 2>/dev/null | tail -n +6 | xargs -r rm -f

if [ "${1:-}" = "--push-vault" ]; then
  echo "[backup_private] Notice: External git push to studio-vault-private requires explicit user confirmation and clean SSH deploy access."
fi
