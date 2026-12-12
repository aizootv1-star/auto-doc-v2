#!/usr/bin/env python3
"""Quota-Saving AI Studio Draft Generator (`scripts/v7_draft.py`).

Uses Google AI Studio API keys from `.env` (saving Antigravity chat quota)
to turn `output/research_brief.json` + `bible/<style>.md` into a V7 `beats.json`
following Flow-first hybrid visuals, optional Pixabay B-roll, and Gate 6 rules.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List

sys.path.insert(0, str(Path(__file__).resolve().parent))
import episode_manager  # noqa: E402
import style_agent  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = ROOT / ".env"
BEATS_PATH = ROOT / "beats.json"
RESEARCH_PATH = ROOT / "output" / "research_brief.json"
CONTRACT_PATH = ROOT / "bible" / "STYLE_CONTRACT.json"

GEMINI_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]


def load_env_keys() -> List[str]:
    if ENV_PATH.exists():
        for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k in ("GEMINI_API_KEYS", "GEMINI_API_KEY") and v and not os.environ.get(k):
                os.environ[k] = v
    raw = os.environ.get("GEMINI_API_KEYS") or os.environ.get("GEMINI_API_KEY") or ""
    return [k.strip() for k in raw.split(",") if k.strip()]


def call_gemini_json(prompt: str, api_keys: List[str]) -> Dict[str, Any]:
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.65},
    }).encode("utf-8")

    last_err = "no keys"
    for model in GEMINI_MODELS:
        for key in api_keys:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
            req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
            try:
                print(f"[v7_draft] Calling {model}...", flush=True)
                with urllib.request.urlopen(req, timeout=25) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                txt = data["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(txt)
            except Exception as exc:
                last_err = f"{model}: {exc}"
                continue
    raise RuntimeError(f"Gemini AI Studio call failed across all keys: {last_err}")


def build_prompt(topic: str, channel: str, mode: str, bible_text: str, research: Dict[str, Any]) -> str:
    target_beats = "72-80" if mode == "full" else ("10-12" if mode == "short-test" else "10-14")
    target_dur = "480-620s (8-10 min)" if mode == "full" else ("30-45s" if mode == "short-test" else "45-60s vertical 9:16")
    snippets = json.dumps(research.get("findings", research), ensure_ascii=False)[:12000]

    return f"""You are the V7 Documentary Showrunner. Generate a JSON object with a `"beats"` array for:
Topic: {topic}
Channel: {channel}
Episode Mode: {mode} ({target_beats} beats, total target {target_dur})

STYLE BIBLE:
{bible_text}

VERIFIED RESEARCH BRIEF:
{snippets}

STRICT RULES:
1. Cold-open Hook in beat 0 (0-10s) with concrete ONE NUMBER + stakes/conflict/paradox — NEVER a slow intro, greeting ("नमस्कार दोस्तों"), or chronological bio.
2. File Method Arc (for full episodes): ONE NUMBER woven 3-4 times, Exhibit document crops with real sourceCitation (filing/order/report + year), Counter-reading, Money Trail, Red-Flag Replay (3 checks), Aapke Liye bridge, and Failure DNA close.
3. Natural spoken Hinglish/Hindi narration (Devanagari body, Latin business terms, ZERO markdown/brackets/asterisks/AI slop).
4. Asymmetric pacing: mix 4-8 word punch beats with 18-32 word evidence beats (word-count stdDev >= 2.5, NEVER 3 consecutive beats with similar word counts).
5. Style identity discipline: use <= 16 distinct styles per episode (prioritize core styles: 2.5d, dossier, evidence, newswall, archival, candlestick, unitecon, rivalry, geomap, timeline, network, chapter, quote, 2d; never repeat same style consecutively).
6. Each beat object MUST include:
   - "id": "b00", "b01", ...
   - "style": valid Remotion style
   - "hero": short 3-6 word visual subject
   - "displayText": max 4 punchy words (DIFFERENT from hero and subtext!)
   - "narration": clean spoken line
   - "sourceCitation": genuine short filing/report/order + year from research (mandatory on number-bearing beats)
   - Media strategy (Flow-First Hybrid — DO NOT force Pixabay stock!):
     * On beat 0 (hook) and 1-2 climax beats ONLY: set "flowVideoPrompt" (cinematic AI video prompt, max 3-4 total!).
     * On visual/scene beats: set "flowPhotoPrompt" (unlimited custom Google Flow scene/cutout prompt).
     * ONLY on beats where real-world stock footage genuinely helps (0-10% beats max): set "videoQuery" (2-3 English words).
     * On data/map/evidence beats: include rich "sceneData" (e.g. facts[], steps[], destinations[], headlines[], nodes[]) or "subBeats".
7. Also include a top-level "claims" array for claim_ledger.json: [{{"id":"C01","beat":"b00","text":"...","type":"number|date|event|allegation|quote|legal|other","value":"...","framing":"fact|reported|alleged|opinion","sensitive":false,"confidence":"high","sources":[{{"kind":"primary|court_order|regulator|data|news","title":"...","url":"...","locator":"..."}}]}}].
8. Return ONLY valid JSON: {{"title": "...", "beats": [...], "claims": [...]}}."""


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate V7 episode draft via Google AI Studio API")
    parser.add_argument("topic")
    parser.add_argument("--slug", default="")
    parser.add_argument("--channel", default="business", choices=["business", "geopolitics", "science", "mystery", "wealth", "postmortem"])
    parser.add_argument("--mode", default="full", choices=["full", "short-test", "shorts-9x16"])
    parser.add_argument("--bible", default="vox_documentary")
    args = parser.parse_args()

    keys = load_env_keys()
    if not keys:
        raise SystemExit("[v7_draft] No GEMINI_API_KEYS / GEMINI_API_KEY found in .env or environment.")

    bible_p = ROOT / "bible" / f"{args.bible}.md"
    bible_text = bible_p.read_text(encoding="utf-8") if bible_p.exists() else ""
    research = json.loads(RESEARCH_PATH.read_text(encoding="utf-8")) if RESEARCH_PATH.exists() else {}

    slug = episode_manager.slugify(args.slug or args.topic)
    episode_manager.new_episode(slug, args.topic, args.channel, args.mode)
    doc = json.loads(BEATS_PATH.read_text(encoding="utf-8"))

    prompt = build_prompt(args.topic, args.channel, args.mode, bible_text, research)
    print(f"[v7_draft] Generating {args.mode} draft via {GEMINI_MODELS[0]} (0 Antigravity chat quota)...")
    res = call_gemini_json(prompt, keys)

    beats = res.get("beats") or []
    fps = int(doc.get("fps") or 60)
    for idx, b in enumerate(beats):
        words = len(re.findall(r"\S+", str(b.get("narration") or "")))
        sec = max(1.8, round(words / 2.35, 2))
        b["durationInFrames"] = int(round(sec * fps))
        b["worldPos"] = {"x": idx * 2100, "y": 0}
        if sec > 3.5 and not (b.get("subBeats") or b.get("sceneData") or b.get("flowPhotoPrompt") or b.get("flowVideoPrompt") or b.get("videoQuery") or b.get("imageQuery")):
            b["subBeats"] = [{"atRatio": 0.45, "focus": str(b.get("displayText") or b.get("hero") or "focus"), "zoom": 1.06}]

    doc["title"] = str(res.get("title") or args.topic)
    doc["beats"] = beats
    style_agent.run_style_agent(doc, use_ai=True)
    BEATS_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    claims = res.get("claims") or []
    if claims:
        ledger_obj = {"episode": slug, "claims": claims}
        (ROOT / "output").mkdir(parents=True, exist_ok=True)
        (ROOT / "output" / "claim_ledger.json").write_text(json.dumps(ledger_obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    episode_manager.save_episode(slug)
    print(f"[v7_draft] Draft saved: {len(beats)} beats, {len(claims)} ledger claims -> beats.json & episodes/{slug}/")


if __name__ == "__main__":
    main()
