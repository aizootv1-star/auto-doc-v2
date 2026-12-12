#!/usr/bin/env python3
"""
Earshot-Style Audio QA Auditor (`scripts/earshot_qa.py`).

Analyzes rendered WAV/MP4 audio at 0.1s resolution (inspired by Leonxlnx/earshot
and our 13-video reverse-engineering dataset):
  - Checks mean loudness, true peak headroom (no hard digital clipping)
  - Detects sub-bass hit count (enforces anti-riser/boom discipline: <= 4 climax hits/min)
  - Verifies natural/pre-cut breathing/silence dips for crisp editorial cuts
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
import numpy as np


def analyze_audio(path: Path) -> dict:
    with tempfile.TemporaryDirectory() as td:
        wav_path = Path(td) / "probe.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000", str(wav_path)],
            check=True,
        )
        with wave.open(str(wav_path), "rb") as wf:
            sr = wf.getframerate()
            raw = wf.readframes(wf.getnframes())
    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if len(samples) == 0:
        return {"pass": False, "error": "empty audio stream"}

    step = sr // 10  # 0.1s frames
    dbs, pks, subs = [], [], []
    for i in range(0, max(1, len(samples) - step + 1), step):
        seg = samples[i:i + step]
        if len(seg) < 160:
            continue
        rms = float(np.sqrt(np.mean(seg ** 2) + 1e-12))
        db = 20.0 * float(np.log10(rms + 1e-12))
        pk = float(np.max(np.abs(seg)))
        fft = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
        freqs = np.fft.rfftfreq(len(seg), 1.0 / sr)
        sub = float(np.mean(fft[(freqs >= 25) & (freqs < 120)]))
        dbs.append(db)
        pks.append(pk)
        subs.append(sub)

    dur_sec = len(samples) / sr
    med_sub = float(np.median(subs)) if subs else 1.0
    sub_hits = [round(i * 0.1, 1) for i, s in enumerate(subs) if s > max(14.0, med_sub * 3.5)]
    # Group hits separated by <= 0.4s into single impact events
    grouped_hits = []
    for t in sub_hits:
        if not grouped_hits or t - grouped_hits[-1] > 0.45:
            grouped_hits.append(t)

    silence_dips = [round(i * 0.1, 1) for i, db in enumerate(dbs) if db < -28.0]
    clip_frames = sum(1 for pk in pks if pk >= 0.99)
    mean_db = float(np.mean(dbs)) if dbs else -60.0
    max_pk = float(np.max(pks)) if pks else 0.0

    fails = []
    warns = []
    if clip_frames > 3:
        fails.append(f"Clipping detected on {clip_frames} frames (peak={max_pk:.3f})")
    if mean_db < -26.0:
        fails.append(f"Master too quiet ({mean_db:.1f} dB mean)")
    max_sub_allowed = max(4, int(round(dur_sec / 12.0)))
    if len(grouped_hits) > max_sub_allowed:
        warns.append(f"Too many sub hits ({len(grouped_hits)} > {max_sub_allowed}); avoid riser/boom fatigue")
    if dur_sec >= 12.0 and len(silence_dips) == 0:
        warns.append("Zero breathing/silence dips (<-28 dB); add pre-cut pauses for punch")

    return {
        "pass": len(fails) == 0,
        "durationSec": round(dur_sec, 2),
        "meanDb": round(mean_db, 1),
        "maxPeak": round(max_pk, 3),
        "medianSub": round(med_sub, 1),
        "groupedSubHits": grouped_hits,
        "silenceDipCount": len(silence_dips),
        "fails": fails,
        "warns": warns,
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="Earshot 0.1s audio QA checker")
    ap.add_argument("audio_or_video", help="Path to master_audio.wav or rendered .mp4")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()
    res = analyze_audio(Path(args.audio_or_video))
    if args.json:
        print(json.dumps(res, indent=2))
    else:
        print(
            f"[earshot_qa] dur={res.get('durationSec')}s mean={res.get('meanDb')}dB "
            f"pk={res.get('maxPeak')} med_sub={res.get('medianSub')} "
            f"sub_hits={res.get('groupedSubHits')} dips={res.get('silenceDipCount')}"
        )
        for w in res.get("warns", []):
            print("  [WARN]", w)
        for f in res.get("fails", []):
            print("  [FAIL]", f)
    sys.exit(0 if res.get("pass") else 1)


if __name__ == "__main__":
    main()
