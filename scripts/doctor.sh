#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== auto-doc-v2 Studio Doctor ==="
node -v
pnpm -v
python3 --version
ffmpeg -version | head -n 1
gh --version | head -n 1

python3 -c "import PIL, edge_tts; print('Python deps: PIL + edge_tts OK')"
echo "TypeScript check:"
npx tsc --noEmit
echo ".agents size: $(du -sh .agents | awk '{print $1}')"
echo ".env perms: $(stat -c '%a' .env 2>/dev/null || echo 'missing')"
echo "Pre-commit hook: $([ -x .git/hooks/pre-commit ] && echo 'OK' || echo 'MISSING')"
echo "=== DOCTOR PASSED ==="
