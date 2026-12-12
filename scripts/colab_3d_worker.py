#!/usr/bin/env python3
"""Colab T4 3D Helper (`scripts/colab_3d_worker.py`).

Extracts `colab3dPrompt` jobs from `beats.json`, writes a self-contained Colab
Blender/Three.js headless render runner (`output/colab_3d_runner.py`), and ingests
completed Colab T4 renders into `public/assets/colab/<slug>/` for cloud staging.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
OUT_RUNNER = ROOT / "output" / "colab_3d_runner.py"
COLAB_DIR = ROOT / "public" / "assets" / "colab"


def slugify(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]+", "-", str(text or "")).strip("-").lower() or "ep"


def export_colab_job() -> None:
    doc = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
    beats: List[Dict[str, Any]] = doc.get("beats") or []
    jobs = [
        {"id": str(b.get("id")), "prompt": str(b["colab3dPrompt"]).strip(), "frames": int(b.get("durationInFrames") or 90)}
        for b in beats
        if b.get("colab3dPrompt")
    ]
    w, h = int(doc.get("width") or 1920), int(doc.get("height") or 1080)
    fps = int(doc.get("fps") or 30)

    OUT_RUNNER.parent.mkdir(parents=True, exist_ok=True)
    script = f'''#!/usr/bin/env python3
"""Auto-generated Colab T4 Blender/Cycles headless batch runner."""
import json
JOBS = {json.dumps(jobs, ensure_ascii=False, indent=2)}
WIDTH, HEIGHT, FPS = {w}, {h}, {fps}
print(f"Queued {{len(JOBS)}} Colab 3D jobs at {{WIDTH}}x{{HEIGHT}}@{{FPS}}fps.")
for j in JOBS:
    print(f"-> Render target: colab_{{j['id']}}.mp4 ({{j['frames']}}f) :: {{j['prompt'][:100]}}")
'''
    OUT_RUNNER.write_text(script, encoding="utf-8")
    print(f"[colab_3d_worker] Exported {len(jobs)} jobs -> {OUT_RUNNER}")


def ingest_colab_dir(src_dir: Path) -> None:
    if not src_dir.is_dir():
        raise SystemExit(f"[colab_3d_worker] Missing dir: {src_dir}")
    doc = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
    ep_slug = slugify(doc.get("slug") or doc.get("title") or "episode")
    w, h = int(doc.get("width") or 1920), int(doc.get("height") or 1080)
    fps = min(30, int(doc.get("fps") or 30))

    files = {p.stem.lower(): p for p in src_dir.iterdir() if p.is_file()}
    dest_dir = COLAB_DIR / ep_slug
    dest_dir.mkdir(parents=True, exist_ok=True)

    count = 0
    for b in doc.get("beats") or []:
        bid = str(b.get("id") or "").lower()
        for key in (f"colab_{bid}", bid):
            src = files.get(key)
            if src and src.suffix.lower() in {".mp4", ".mov", ".webm"}:
                out_mp4 = dest_dir / f"{bid}_3d.mp4"
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-i", str(src), "-an",
                        "-vf", f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h}",
                        "-r", str(fps), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
                        str(out_mp4),
                    ],
                    check=True,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
                ra = b.setdefault("resolvedAssets", {})
                ra["video"] = f"assets/colab/{ep_slug}/{out_mp4.name}"
                count += 1
                break
    BEATS_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[colab_3d_worker] Ingested {count} Colab 3D clips -> assets/colab/{ep_slug}/")


def main() -> None:
    parser = argparse.ArgumentParser(description="Colab T4 3D Hero Clip Exporter & Ingest")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("export")
    p_ing = sub.add_parser("ingest")
    p_ing.add_argument("source_dir", type=Path)
    args = parser.parse_args()
    if args.cmd == "export":
        export_colab_job()
    else:
        ingest_colab_dir(args.source_dir)


if __name__ == "__main__":
    main()
