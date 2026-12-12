#!/usr/bin/env python3
"""
AI Style Director Agent (`scripts/style_agent.py`).

Uses Gemini Flash (structured JSON, 1 call per <=40 unlocked beats) to select
the best-fitting 2026 visual style, shellMode, and zone for every unlocked beat
based on narration meaning, visual metaphor, and channel niche — then runs
deterministic guardrails via `style_router.py` (118-style validation, >=4 visual
families, <=20% paper contrast, zero consecutive repeats, transition sync).

Falls back cleanly to `style_router.route_document_styles()` if no API key is
present or if Gemini returns an error/429.
"""

from __future__ import annotations

import argparse
import copy
import json
import os
import re
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import style_router

ROOT = Path(__file__).resolve().parent.parent
WATCHDOG_PATH = ROOT / "scripts" / "watchdog_check.js"
TRAINING_PATH = ROOT / "scripts" / "style_agent_training.json"
GEMINI_MODEL = "gemini-3.5-flash-lite"

# Safe fallbacks if AI selects a data-bound Core style on a beat lacking its schema
DATA_CORE_SAFE_REPLACEMENT = {
    "candlestick": "dataviz",
    "geomap": "map-explainer",
    "unitecon": "iso-infographic",
    "rivalry": "dark-keynote",
    "newswall": "news-package",
    "evidence": "visual-investigation",
    "dossier": "halftone-dossier",
    "network": "hologram-hud",
    "timeline": "kino-montage",
    "spreadsheet": "spreadsheet-film",
    "archival": "dark-documentary",
}


def load_training_brain() -> Dict[str, Any]:
    if TRAINING_PATH.exists():
        return json.loads(TRAINING_PATH.read_text(encoding="utf-8"))
    return {"niche_personas": {}, "serious_niche_banned_styles": [], "few_shot_examples": []}

# Concise 2026 catalog grouped by narrative fit so the AI picks purposefully
AGENT_STYLE_CATALOG = {
    "core_vox_and_investigative": {
        "2.5d": "Vox-style layered cutout, portrait hook, callouts & depth parallax (great for hooks/people/companies)",
        "2d": "Crisp animated 2D hero metric, counter, or bar comparison",
        "quote": "High-impact kinetic typography quote / dramatic statement",
        "chapter": "Clean dark chapter divider card",
        "terminal": "Hacker/server/code command terminal UI",
        "saas": "Software/app product UI flythrough",
        "isometric": "Architectural/system cutaway diagram",
    },
    "MotionPoster_2026_dark_bento": [
        "dark-keynote", "dataviz", "news-package", "caption-news", "kino-montage",
        "city-symphony", "telestrator", "swiss-motion", "spy-titles", "art-deco",
        "pictogram-motion", "bauhaus-shapes", "flat-space-explainer", "text-flash-cuts",
        "silhouette-rhythm", "countdown",
    ],
    "InstrumentScan_hud_evidence": [
        "dark-documentary", "visual-investigation", "satellite-briefing", "briefing-board",
        "lidar-survey", "archive-lighttable", "security-xray", "thermal-camera", "microscope",
    ],
    "TechnicalDiagram_cad_blueprint": [
        "blueprint", "teardown", "iso-infographic", "hardcore-info", "precise-mechanism",
        "instruction-manual", "pen-plotter", "assembly-line-diagram", "desktop-flythrough",
        "spreadsheet-film",
    ],
    "Miniature3D_tactile_maps": [
        "data-physical", "white-model", "map-explainer", "transit-map", "pip-simulation",
        "glass-product", "tilt-shift", "lowpoly-island", "brick-toy", "paper-popup",
        "memphis-diorama", "isometric-picture-book", "crayon-world",
    ],
    "PrintCraft_editorial_contrast": [
        "halftone-dossier", "risograph", "vintage-collage", "woodcut", "engraving",
        "silkscreen-poster", "printed-long-take", "pop-art", "ink-wash", "ukiyoe",
        "shadow-puppet", "papercut-red", "paper-lantern", "stained-glass", "gilded-illumination",
    ],
    "LightSignal_cyber_math": [
        "hologram-hud", "circuit-board", "oscilloscope-math", "flow-field",
        "firefly-pointillism", "neon-tubes",
    ],
    "RetroTape_archival_mystery": [
        "ascii-crt", "newsreel", "silent-film", "backrooms", "scratch-film",
        "double-exposure", "one-bit-dither",
    ],
    "BoardSketch_explainer": [
        "ipad-sketch", "sketchnote", "chalkboard", "whiteboard", "one-line",
        "stick-explainer", "marker-paper",
    ],
    "CanvasArt_Toon_Arcade": [
        "urban-sketch", "watercolor", "impasto", "crayon-book", "colored-pencil",
        "comic-history", "manga-panels", "cel-anime-80s", "scifi-toon", "midcentury-toon",
        "rubber-hose", "pixel-rpg", "hd-2d", "microgame", "game-show", "living-screencast",
    ],
}


def load_valid_styles() -> set[str]:
    if WATCHDOG_PATH.exists():
        wd = WATCHDOG_PATH.read_text(encoding="utf-8")
        m = re.search(r"const validStyles = new Set\(\[(.*?)\]\);", wd, re.S)
        if m:
            return {a or b for a, b in re.findall(r"'([^']+)'|\"([^\"]+)\"", m.group(1))}
    # Fallback union of catalog
    out: set[str] = set(style_router.DATA_LOCKED_CORE.keys())
    for k, v in AGENT_STYLE_CATALOG.items():
        if isinstance(v, dict):
            out.update(v.keys())
        else:
            out.update(v)
    return out


def _read_api_key() -> Optional[str]:
    for name in ("GEMINI_API_KEY", "GEMINI_KEY_1"):
        val = os.environ.get(name, "").strip()
        if val:
            return val
    keys_csv = os.environ.get("GEMINI_API_KEYS", "").strip()
    if keys_csv:
        first = keys_csv.split(",")[0].strip()
        if first:
            return first
    env_file = ROOT / ".env"
    if env_file.exists():
        for ln in env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
            ln = ln.strip()
            if not ln or ln.startswith("#") or "=" not in ln:
                continue
            k, v = ln.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k in ("GEMINI_API_KEY", "GEMINI_API_KEYS") and v:
                return v.split(",")[0].strip()
    return None


def _is_data_locked(beat: Dict[str, Any]) -> bool:
    st = str(beat.get("style") or "")
    fn = style_router.DATA_LOCKED_CORE.get(st)
    return bool(fn and fn(beat))


def _call_gemini_style_batch(
    api_key: str,
    channel: str,
    title: str,
    batch_items: List[Dict[str, Any]],
    locked_context: List[Dict[str, str]],
    brain: Optional[Dict[str, Any]] = None,
) -> Optional[List[Dict[str, Any]]]:
    brain = brain or load_training_brain()
    personas = brain.get("niche_personas") or {}
    niche_info = personas.get(channel, personas.get("business", {}))
    banned = brain.get("serious_niche_banned_styles") or []
    examples = brain.get("few_shot_examples") or []
    niche_examples = [e for e in examples if e.get("niche") == channel]
    other_examples = [e for e in examples if e.get("niche") != channel][:4]
    few_shot = (niche_examples + other_examples)[:8]

    prompt = (
        f"You are the Principal Visual Style Director for a 2026 Hinglish documentary studio.\n"
        f"Episode Title: {title}\n"
        f"Channel Niche: {channel}\n"
        f"Niche Visual Persona: {json.dumps(niche_info, ensure_ascii=False)}\n\n"
        f"Your job: Select the single best visual `style`, `shellMode`, and `zone` for each UNLOCKED beat below.\n"
        f"STRICT RULES:\n"
        f"1. Choose `style` ONLY from the provided STYLE_CATALOG keys/slugs.\n"
        f"2. NEVER choose these off-tone styles for serious documentary topics: {json.dumps(banned)}\n"
        f"3. Match the narration meaning, Dopamine Loop role, and visual metaphor (e.g., use `2.5d` Vox cutout for Stakes/Head-Fake reveals—optionally with `shellMode: \"editorial\", zone: \"paper\"` on non-0 beats <=20%, "
        f"`dark-keynote` or `dataviz` for stats, `teardown`/`blueprint`/`iso-infographic` for how-it-works mechanisms, "
        f"`visual-investigation`/`halftone-dossier`/`security-xray` for Big-Question secrets/traps, `map-explainer`/`satellite-briefing` for geography).\n"
        f"4. NEVER repeat the same `style` on two consecutive beats (check `LOCKED_NEIGHBOR_BEATS`).\n"
        f"5. 2026 Dark-First Rule: >=80% beats MUST use `shellMode: \"dark-cinema\"` (or `\"fullbleed\"`) with `zone: \"noir\"` / `\"blueprint\"` / `\"atlas\"`. "
        f"NEVER put `zone: \"paper\"` on beat index 0. Use `shellMode: \"editorial\"` + `zone: \"paper\"` on AT MOST 15-20% of beats.\n"
        f"6. Aim for >=4 distinct visual families across the episode.\n\n"
        f"FEW_SHOT_TRAINING_EXAMPLES:\n{json.dumps(few_shot, ensure_ascii=False)}\n\n"
        f"STYLE_CATALOG:\n{json.dumps(AGENT_STYLE_CATALOG, ensure_ascii=False)}\n\n"
        f"LOCKED_NEIGHBOR_BEATS:\n{json.dumps(locked_context, ensure_ascii=False)}\n\n"
        f"UNLOCKED_BEATS_TO_STYLE:\n{json.dumps(batch_items, ensure_ascii=False)}\n\n"
        f"Return a JSON array of objects, one per unlocked beat, with exact keys:\n"
        f'[{{"id": "beat_id", "style": "exact-style-slug", "shellMode": "dark-cinema|fullbleed|editorial", "zone": "noir|blueprint|atlas|paper", "reason": "short 6-10 word reason"}}]'
    )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent?key={api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.35,
            "responseMimeType": "application/json",
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        text = raw["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(text)
        if isinstance(parsed, dict) and isinstance(parsed.get("beats"), list):
            return parsed["beats"]
        if isinstance(parsed, list):
            return parsed
        return None
    except (urllib.error.URLError, urllib.error.HTTPError, KeyError, IndexError, json.JSONDecodeError, TimeoutError):
        return None


def run_style_agent(
    doc: Dict[str, Any],
    channel_override: Optional[str] = None,
    use_ai: bool = True,
) -> Dict[str, Any]:
    """
    Hybrid AI Style Director + Deterministic Guardrails.
    Mutates `doc` in-place and returns a compact execution report.
    """
    channel = (channel_override or doc.get("channel") or "business").strip().lower()
    doc["channel"] = channel
    beats = doc.get("beats") or []
    valid_styles = load_valid_styles()

    unlocked_payload: List[Dict[str, Any]] = []
    locked_context: List[Dict[str, str]] = []
    for i, b in enumerate(beats):
        if _is_data_locked(b):
            locked_context.append({"index": str(i), "id": str(b.get("id")), "style": str(b.get("style"))})
        else:
            unlocked_payload.append({
                "index": i,
                "id": b.get("id"),
                "narration": str(b.get("narration") or "")[:240],
                "hero": str(b.get("hero") or ""),
                "displayText": str(b.get("displayText") or ""),
                "reactionMood": str(b.get("reactionMood") or ""),
                "imageQuery": str(b.get("imageQuery") or ""),
                "currentStyle": str(b.get("style") or ""),
            })

    brain = load_training_brain()
    banned_styles = set(brain.get("serious_niche_banned_styles") or [])
    api_key = _read_api_key() if use_ai else None
    agent_mode = "deterministic-fallback"
    ai_decisions: Dict[str, Dict[str, Any]] = {}

    if api_key and unlocked_payload:
        all_ok = True
        for start in range(0, len(unlocked_payload), 35):
            chunk = unlocked_payload[start : start + 35]
            res = _call_gemini_style_batch(
                api_key=api_key,
                channel=channel,
                title=str(doc.get("title") or "Documentary Episode"),
                batch_items=chunk,
                locked_context=locked_context,
                brain=brain,
            )
            if not res:
                all_ok = False
                break
            for item in res:
                bid = str(item.get("id") or "")
                st = str(item.get("style") or "").strip()
                if bid and st in valid_styles and st not in banned_styles:
                    ai_decisions[bid] = item
        if all_ok and ai_decisions:
            agent_mode = f"ai-director:{GEMINI_MODEL}"

    # Apply AI selections to unlocked beats, then enforce guardrails via style_router
    for idx, b in enumerate(beats):
        bid = str(b.get("id") or "")
        if not _is_data_locked(b) and bid in ai_decisions:
            pick = ai_decisions[bid]
            chosen = pick["style"]
            # If AI picked a data-bound Core style on a beat lacking its schema, map to safe visual twin
            if chosen in DATA_CORE_SAFE_REPLACEMENT:
                req_fn = style_router.DATA_LOCKED_CORE.get(chosen)
                if not (req_fn and req_fn(b)):
                    chosen = DATA_CORE_SAFE_REPLACEMENT[chosen]
            b["style"] = chosen
            if pick.get("shellMode") in ("dark-cinema", "fullbleed", "editorial"):
                b["shellMode"] = "dark-cinema" if (idx == 0 and pick["shellMode"] == "editorial") else pick["shellMode"]
            if pick.get("zone") in ("noir", "blueprint", "atlas", "paper"):
                b["zone"] = "noir" if (idx == 0 and pick["zone"] == "paper") else pick["zone"]
            if pick.get("reason"):
                b["styleReason"] = str(pick["reason"])[:120]

    # Run deterministic guardrails WITHOUT overwriting valid AI picks on unlocked beats
    # when AI succeeded; if AI did not run, let deterministic router assign styles.
    style_router.route_document_styles(
        doc,
        channel_override=channel,
        restyle_unlocked=(agent_mode == "deterministic-fallback"),
    )

    return {
        "agentMode": agent_mode,
        "channel": channel,
        "totalBeats": len(beats),
        "lockedBeats": len(locked_context),
        "aiStyledBeats": len(ai_decisions),
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="AI Style Director Agent for auto-doc-v2")
    ap.add_argument("beats_path", nargs="?", default=str(ROOT / "beats.json"))
    ap.add_argument("--channel", default=None, help="Override channel niche")
    ap.add_argument("--no-ai", action="store_true", help="Skip Gemini call and use deterministic fallback")
    ap.add_argument("--dry-run", action="store_true", help="Preview style decisions without writing beats.json")
    args = ap.parse_args()

    p = Path(args.beats_path)
    doc = json.loads(p.read_text(encoding="utf-8"))
    work = copy.deepcopy(doc) if args.dry_run else doc
    report = run_style_agent(work, channel_override=args.channel, use_ai=not args.no_ai)
    print(f"[style_agent] {json.dumps(report)}")
    for b in work.get("beats", []):
        reason = f" ({b['styleReason']})" if b.get("styleReason") else ""
        print(f"  {b['id']}: style={b['style']} shell={b.get('shellMode')} zone={b.get('zone')} tr={b.get('transitionMode')}({b.get('transitionFramesOut')}f){reason}")
    if not args.dry_run:
        p.write_text(json.dumps(work, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
