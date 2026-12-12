#!/usr/bin/env python3
"""Episode Vault & Zero-Data-Loss Archiver for Smart Production V7.

Prevents overwriting active beats.json, research briefs, manifests, and QA outputs
by snapshotting every episode cleanly under `episodes/<slug>/`.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
EPISODES_DIR = ROOT / "episodes"
OUTPUT_DIR = ROOT / "output"
PUBLIC_DIR = ROOT / "public"

LIGHTWEIGHT_ARTIFACTS = [
    (BEATS_PATH, "beats.json"),
    (OUTPUT_DIR / "research_brief.json", "research_brief.json"),
    (OUTPUT_DIR / "claim_ledger.json", "claim_ledger.json"),
    (OUTPUT_DIR / "flow_manifest.json", "flow_manifest.json"),
    (OUTPUT_DIR / "flow_batch_prompts.txt", "flow_batch_prompts.txt"),
    (OUTPUT_DIR / "youtube_package.json", "youtube_package.json"),
    (OUTPUT_DIR / "subtitles.srt", "subtitles.srt"),
    (OUTPUT_DIR / "qa_grid.png", "qa_grid.png"),
    (PUBLIC_DIR / "CREDITS.md", "CREDITS.md"),
]


def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", str(text or "").strip().lower()).strip("-")
    return s[:48] or f"episode-{datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')}"


def load_beats() -> Dict:
    if not BEATS_PATH.exists():
        return {"title": "Idle", "beats": []}
    return json.loads(BEATS_PATH.read_text(encoding="utf-8"))


def save_episode(slug: str | None = None, auto: bool = False) -> Path | None:
    doc = load_beats()
    beats = doc.get("beats") or []
    if auto and (not beats or doc.get("title") == "Idle"):
        print("[episode_manager] Idle slate detected; skipping auto-archive.")
        return None

    target_slug = slugify(slug or doc.get("slug") or doc.get("title") or "episode")
    ep_dir = EPISODES_DIR / target_slug
    ep_dir.mkdir(parents=True, exist_ok=True)

    copied: List[str] = []
    for src, rel_name in LIGHTWEIGHT_ARTIFACTS:
        if src.exists() and src.is_file():
            shutil.copy2(src, ep_dir / rel_name)
            copied.append(rel_name)

    meta = {
        "slug": target_slug,
        "title": doc.get("title", target_slug),
        "channel": doc.get("channel", "business"),
        "episodeMode": doc.get("episodeMode", "full"),
        "beatCount": len(beats),
        "totalFrames": doc.get("totalFrames", 0),
        "audioDurationSec": doc.get("audioDurationSec", 0),
        "beatsSha256": hashlib.sha256(BEATS_PATH.read_bytes()).hexdigest() if BEATS_PATH.exists() else "",
        "savedAtUtc": datetime.now(timezone.utc).isoformat(),
        "files": copied,
    }
    (ep_dir / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[episode_manager] Saved '{target_slug}' ({len(beats)} beats, {len(copied)} files) -> {ep_dir}")
    return ep_dir


def list_episodes() -> None:
    if not EPISODES_DIR.exists():
        print("[episode_manager] No episodes archived yet.")
        return
    dirs = sorted(p for p in EPISODES_DIR.iterdir() if p.is_dir())
    if not dirs:
        print("[episode_manager] No episodes archived yet.")
        return
    for d in dirs:
        meta_p = d / "meta.json"
        if meta_p.exists():
            m = json.loads(meta_p.read_text(encoding="utf-8"))
            print(f"- {m.get('slug', d.name)} | {m.get('channel')} | {m.get('episodeMode')} | {m.get('beatCount')} beats | {m.get('savedAtUtc', '')[:19]}")
        else:
            print(f"- {d.name}")


def load_episode(slug: str) -> None:
    ep_dir = EPISODES_DIR / slugify(slug)
    if not (ep_dir / "beats.json").exists():
        raise SystemExit(f"[episode_manager] Episode '{slug}' not found in {EPISODES_DIR}")
    save_episode(auto=True)
    shutil.copy2(ep_dir / "beats.json", BEATS_PATH)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    for name in ("research_brief.json", "claim_ledger.json", "flow_manifest.json", "flow_batch_prompts.txt", "youtube_package.json"):
        if (ep_dir / name).exists():
            shutil.copy2(ep_dir / name, OUTPUT_DIR / name)
    print(f"[episode_manager] Restored '{ep_dir.name}' into active beats.json.")


def new_episode(slug: str, title: str, channel: str, mode: str) -> None:
    save_episode(auto=True)
    clean_slug = slugify(slug)
    fps = 60 if mode != "shorts-9x16" else 30
    w, h = (1080, 1920) if mode == "shorts-9x16" else (1920, 1080)
    template = {
        "title": title or clean_slug,
        "slug": clean_slug,
        "channel": channel,
        "episodeMode": mode,
        "fps": fps,
        "width": w,
        "height": h,
        "transitionFrames": 12,
        "showBurnedSubtitles": False,
        "audioDurationSec": 0,
        "totalFrames": 0,
        "captions": [],
        "wordTimestamps": [],
        "beats": [],
    }
    BEATS_PATH.write_text(json.dumps(template, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[episode_manager] Initialized new {mode} episode '{clean_slug}' ({channel}, {w}x{h}@{fps}).")


def main() -> None:
    parser = argparse.ArgumentParser(description="Smart Production V7 Episode Manager")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_save = sub.add_parser("save", help="Snapshot active episode into episodes/<slug>/")
    p_save.add_argument("slug", nargs="?", default=None)
    p_save.add_argument("--auto", action="store_true")

    sub.add_parser("list", help="List archived episodes")

    p_load = sub.add_parser("load", help="Restore an archived episode into active beats.json")
    p_load.add_argument("slug")

    p_new = sub.add_parser("new", help="Safely archive current episode and start a new one")
    p_new.add_argument("slug")
    p_new.add_argument("--title", default="")
    p_new.add_argument("--channel", default="business")
    p_new.add_argument("--mode", default="full", choices=["full", "short-test", "shorts-9x16"])

    args = parser.parse_args()
    if args.cmd == "save":
        save_episode(args.slug, auto=args.auto)
    elif args.cmd == "list":
        list_episodes()
    elif args.cmd == "load":
        load_episode(args.slug)
    elif args.cmd == "new":
        new_episode(args.slug, args.title, args.channel, args.mode)


if __name__ == "__main__":
    main()
