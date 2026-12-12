#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

mkdir -p output/stills tmp

# Ensure local public/master_audio.mp3 dummy exists during pre-cloud still check if Audio tag expects it
CREATED_DUMMY_AUDIO=0
if [ ! -f public/master_audio.mp3 ]; then
  ffmpeg -y -f lavfi -i anullsrc=r=44100:cl=mono -t 1 -q:a 9 public/master_audio.mp3 >/dev/null 2>&1 || true
  CREATED_DUMMY_AUDIO=1
fi
cleanup() {
  if [ "$CREATED_DUMMY_AUDIO" -eq 1 ] && [ -f public/master_audio.mp3 ]; then
    rm -f public/master_audio.mp3
  fi
}
trap cleanup EXIT

eval "$(python3 - <<'PY'
import json
from pathlib import Path
doc = json.loads(Path("beats.json").read_text())
beats = doc.get("beats") or []
total = sum(max(1, int(b.get("durationInFrames") or 90)) for b in beats)
total = max(30, total - max(0, len(beats) - 1) * int(doc.get("transitionFrames") or 12))
f1 = min(20, max(5, total // 20))
f2 = max(f1 + 10, total // 2)
f3 = max(f2 + 10, int(total * 0.82))
print(f"EXP_W={int(doc.get('width') or 1920)}")
print(f"EXP_H={int(doc.get('height') or 1080)}")
print(f"F1={f1}")
print(f"F2={f2}")
print(f"F3={f3}")
PY
)"

BROWSER_FLAG=""
if command -v chromium-browser >/dev/null 2>&1; then
  BROWSER_FLAG="--browser-executable=$(command -v chromium-browser)"
fi

echo "[local_still_qa] Bundling once -> tmp/still_bundle..."
rm -rf tmp/still_bundle build
CI=true pnpm exec remotion bundle src/index.ts --out-dir=tmp/still_bundle --log=error </dev/null

echo "[local_still_qa] Rendering 3 verification stills (${EXP_W}x${EXP_H}) at frames ${F1}, ${F2}, ${F3}..."
pnpm exec remotion still tmp/still_bundle Main output/stills/still_1.png --frame="$F1" $BROWSER_FLAG --gl=angle --log=error
pnpm exec remotion still tmp/still_bundle Main output/stills/still_2.png --frame="$F2" $BROWSER_FLAG --gl=angle --log=error
pnpm exec remotion still tmp/still_bundle Main output/stills/still_3.png --frame="$F3" $BROWSER_FLAG --gl=angle --log=error

python3 - "$EXP_W" "$EXP_H" <<'PY'
import sys
from pathlib import Path
from PIL import Image, ImageStat

exp_w, exp_h = int(sys.argv[1]), int(sys.argv[2])
stills = [Path("output/stills/still_1.png"), Path("output/stills/still_2.png"), Path("output/stills/still_3.png")]
imgs = []
for p in stills:
    if not p.exists():
        raise SystemExit(f"[local_still_qa] FAIL: missing {p}")
    im = Image.open(p).convert("RGB")
    if im.size != (exp_w, exp_h):
        raise SystemExit(f"[local_still_qa] FAIL: {p.name} size {im.size} != expected {(exp_w, exp_h)}")
    stat = ImageStat.Stat(im.convert("L"))
    mean = stat.mean[0]
    std = stat.stddev[0]
    print(f"[local_still_qa] {p.name}: size={im.size}, luma_mean={mean:.1f}, luma_std={std:.1f}")
    if mean < 8.0 or std < 10.0:
        raise SystemExit(f"[local_still_qa] FAIL: {p.name} appears blank/near-black (mean={mean:.1f}, std={std:.1f})")
    imgs.append(im)

# Save clean 3-panel contact strip for direct inspection
thumb_h = 640
thumbs = [im.resize((int(im.width * (thumb_h / im.height)), thumb_h)) for im in imgs]
strip = Image.new("RGB", (sum(t.width for t in thumbs) + 32, thumb_h + 24), (15, 23, 42))
x = 12
for t in thumbs:
    strip.paste(t, (x, 12))
    x += t.width + 8
out_strip = Path("output/local_stills_preview.png")
strip.save(out_strip)
print(f"[local_still_qa] PASS -> {out_strip}")
PY
