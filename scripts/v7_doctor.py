#!/usr/bin/env python3
"""1-Command Pre-Flight Health Check (`scripts/v7_doctor.py`)."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def check_cmd(name: str, required: bool = True) -> bool:
    path = shutil.which(name)
    tag = "OK" if path else ("MISSING" if required else "OPTIONAL")
    print(f"[{tag}] cli:{name} -> {path or 'not found'}")
    return bool(path) or not required


def main() -> None:
    print("=== Smart Production V7 Doctor ===")
    ok = True
    for cli in ("node", "pnpm", "python3", "ffmpeg", "ffprobe", "gh"):
        ok &= check_cmd(cli, required=True)
    check_cmd("chromium-browser", required=False)
    check_cmd("edge-tts", required=False)

    env_path = ROOT / ".env"
    env_keys = set()
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.split("=", 1)
                if v.strip():
                    env_keys.add(k.strip())
    print(f"[INFO] .env configured keys: {sorted(env_keys) if env_keys else 'NONE'}")

    beats_p = ROOT / "beats.json"
    if beats_p.exists():
        doc = json.loads(beats_p.read_text(encoding="utf-8"))
        print(f"[INFO] active beats.json: title={doc.get('title')!r}, mode={doc.get('episodeMode')}, beats={len(doc.get('beats') or [])}")

    ep_dir = ROOT / "episodes"
    ep_count = len([p for p in ep_dir.iterdir() if p.is_dir()]) if ep_dir.exists() else 0
    print(f"[INFO] archived episodes: {ep_count}")

    gh_sec = subprocess.run(["gh", "secret", "list", "-R", "aizootv1-star/auto-doc-v2"], capture_output=True, text=True)
    if gh_sec.returncode == 0:
        names = [line.split()[0] for line in gh_sec.stdout.strip().splitlines() if line.strip()]
        print(f"[OK] GitHub secrets: {names}")
    else:
        print(f"[WARN] Could not list GitHub secrets: {gh_sec.stderr.strip()}")

    for req_file in (
        "scripts/episode_manager.py",
        "scripts/flow_manifest.py",
        "scripts/v7_draft.py",
        "scripts/script_scorecard.py",
        "scripts/claim_ledger_check.py",
        "scripts/beats_quality_gate.py",
        "scripts/openverse_audio_fetch.py",
        "scripts/run_gates.sh",
        "templates/bgm_blocklist.json",
        "bible/STYLE_CONTRACT.json",
    ):
        if not (ROOT / req_file).exists():
            print(f"[MISSING] {req_file}")
            ok = False
    print("[OK] V7 + Content-Gate + Audio-Safety files verified.")

    wd = subprocess.run(["node", "scripts/watchdog_check.js", "--pre-cloud"], cwd=ROOT, capture_output=True, text=True)
    print(wd.stdout.strip())
    if wd.returncode != 0:
        print(wd.stderr.strip())
        ok = False

    if not ok:
        raise SystemExit(1)
    print("=== V7 DOCTOR READY ===")


if __name__ == "__main__":
    main()
