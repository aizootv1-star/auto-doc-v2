#!/usr/bin/env python3
"""Free CC0 / CC-BY Audio & SFX Fetcher via WordPress Openverse API (`scripts/openverse_audio_fetch.py`).

No API key required. Filters strictly for open licenses (cc0, pdm, by) and logs
attribution metadata into `output/openverse_audio_credits.md` so risky BGM/SFX
tracks can be safely replaced.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "output" / "openverse_audio"
UA = "AutoDocV7Audio/1.0 (https://github.com/aizootv1-star/auto-doc-v2)"


def search_openverse_audio(query: str, limit: int = 8, licenses: str = "cc0,pdm,by") -> List[Dict[str, Any]]:
    params = urllib.parse.urlencode({
        "q": query,
        "page_size": str(limit),
        "license": licenses,
    })
    url = f"https://api.openverse.org/v1/audio/?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return list(data.get("results") or [])


def safe_slug(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]+", "_", text.strip().lower()).strip("_")[:48] or "audio"


def download_and_normalize(url: str, raw_path: Path, wav_path: Path) -> bool:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = resp.read()
    if len(data) < 2048:
        return False
    raw_path.write_bytes(data)
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(raw_path), "-ar", "48000", "-ac", "2", str(wav_path)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    raw_path.unlink(missing_ok=True)
    return wav_path.exists() and wav_path.stat().st_size > 4096


def main() -> None:
    parser = argparse.ArgumentParser(description="Search & fetch licensed CC0/CC-BY audio via Openverse")
    parser.add_argument("query", help="Search query, e.g. 'dark ambient' or 'paper rustle'")
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--min-sec", type=float, default=0.0, help="Minimum duration in seconds (e.g. 45 for BGM)")
    parser.add_argument("--max-sec", type=float, default=600.0, help="Maximum duration in seconds (e.g. 6 for SFX)")
    parser.add_argument("--licenses", default="cc0,pdm,by")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--download", type=int, default=0, help="Download top N matching tracks as 48kHz WAV")
    args = parser.parse_args()

    results = search_openverse_audio(args.query, limit=max(args.limit, args.download * 2), licenses=args.licenses)
    filtered: List[Dict[str, Any]] = []
    for r in results:
        dur_ms = r.get("duration") or 0
        dur_s = dur_ms / 1000.0 if dur_ms else 0.0
        if args.min_sec > 0 and dur_s and dur_s < args.min_sec:
            continue
        if dur_s and dur_s > args.max_sec:
            continue
        if not r.get("url"):
            continue
        filtered.append(r)

    print(f"[openverse] Query='{args.query}' -> {len(filtered)} licensed matches ({args.licenses}):")
    for idx, r in enumerate(filtered[: args.limit], 1):
        dur_s = (r.get("duration") or 0) / 1000.0
        print(f"  {idx}. {r.get('title')!r} | {r.get('license')} | {dur_s:.1f}s | {r.get('creator') or 'unknown'}")

    if args.download > 0 and filtered:
        args.out_dir.mkdir(parents=True, exist_ok=True)
        credits_p = args.out_dir / "CREDITS.md"
        lines = [credits_p.read_text(encoding="utf-8")] if credits_p.exists() else ["# Openverse Licensed Audio Credits\n"]
        saved = 0
        for idx, r in enumerate(filtered):
            if saved >= args.download:
                break
            title_slug = safe_slug(str(r.get("title") or f"{args.query}_{idx}"))
            raw_p = args.out_dir / f"{title_slug}_{idx}.tmp"
            wav_p = args.out_dir / f"{title_slug}.wav"
            try:
                if download_and_normalize(str(r["url"]), raw_p, wav_p):
                    saved += 1
                    lines.append(
                        f"- `{wav_p.name}`: **{r.get('title')}** by {r.get('creator') or 'unknown'} "
                        f"({r.get('license')}) — {r.get('foreign_landing_url') or r.get('url')}\n"
                    )
                    print(f"[openverse] Saved {wav_p}")
            except Exception as exc:
                raw_p.unlink(missing_ok=True)
                print(f"[openverse] Skip {r.get('title')}: {exc}")
        credits_p.write_text("".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()
