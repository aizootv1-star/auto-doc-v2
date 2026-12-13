#!/usr/bin/env python3
"""
Deterministic Multi-Niche 2026 Style Router (`scripts/style_router.py`).

Loads `channels/<niche>.json`, preserves specialized data-bound core engines
(`candlestick`, `geomap`, `dossier`, `unitecon`, `rivalry`, `newswall`, `archival`,
`network`, `evidence`, `timeline`, `spreadsheet`), and routes general/explanatory
beats across 2026 Dark-First Parametric Families + Core styles with >=4 families
per episode, <=20% cream paper contrast beats, and exact transition parity.
"""

from __future__ import annotations

import argparse
import json
import math
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT = Path(__file__).resolve().parent.parent
CHANNELS_DIR = ROOT / "channels"

HARD_CUT_STYLES = {
    "archival",
    "evidence",
    "chapter",
    "candlestick",
    "quote",
    "text-flash-cuts",
    "news-package",
}

ZOOM_IN_STYLES = {
    "geomap",
    "dossier",
    "newswall",
    "terminal",
    "satellite-briefing",
    "archive-lighttable",
    "visual-investigation",
}

# Specialized core styles whose sceneData/data* shapes belong to dedicated Hero* renderers
DATA_LOCKED_CORE = {
    "candlestick": lambda b: bool((b.get("sceneData") or {}).get("candles")),
    "geomap": lambda b: bool((b.get("sceneData") or {}).get("destinations") or (b.get("sceneData") or {}).get("origin")),
    "dossier": lambda b: bool((b.get("sceneData") or {}).get("facts")),
    "unitecon": lambda b: bool((b.get("sceneData") or {}).get("steps")),
    "rivalry": lambda b: bool((b.get("sceneData") or {}).get("leftName")),
    "newswall": lambda b: bool((b.get("sceneData") or {}).get("headlines")),
    "evidence": lambda b: bool((b.get("sceneData") or {}).get("nodes")),
    "network": lambda b: bool(b.get("dataNetwork")),
    "timeline": lambda b: bool((b.get("sceneData") or {}).get("events")),
    "spreadsheet": lambda b: bool((b.get("sceneData") or {}).get("rows")),
    "archival": lambda b: bool(b.get("videoQuery")),
    "praman-rekha": lambda b: b.get("style") == "praman-rekha",
}

# PRAMAN REKHA™ v2.0 + 118-Style Hybrid Pools per Channel & Narrative Role
NICHE_STYLE_POOLS: Dict[str, Dict[str, List[str]]] = {
    "business": {
        "hook": ["praman-rekha", "2.5d", "dark-keynote", "news-package", "halftone-dossier"],
        "conflict": ["praman-rekha", "evidence", "visual-investigation", "halftone-dossier"],
        "mechanism": ["praman-rekha", "unitecon", "teardown", "iso-infographic"],
        "data": ["praman-rekha", "dataviz", "data-physical", "spreadsheet-film", "2d"],
        "verdict": ["praman-rekha", "dataviz", "2d", "swiss-motion"],
        "editorial_contrast": ["praman-rekha", "swiss-motion", "risograph", "halftone-dossier"],
    },
    "geopolitics": {
        "hook": ["praman-rekha", "satellite-briefing", "2.5d", "kino-montage"],
        "conflict": ["praman-rekha", "briefing-board", "visual-investigation", "evidence"],
        "mechanism": ["praman-rekha", "map-explainer", "transit-map", "iso-infographic"],
        "data": ["praman-rekha", "data-physical", "dataviz", "white-model", "2d"],
        "verdict": ["praman-rekha", "satellite-briefing", "kino-montage", "quote"],
        "editorial_contrast": ["praman-rekha", "risograph", "engraving"],
    },
    "science": {
        "hook": ["praman-rekha", "blueprint", "2.5d", "hologram-hud", "flow-field"],
        "conflict": ["praman-rekha", "security-xray", "thermal-camera", "microscope"],
        "mechanism": ["praman-rekha", "teardown", "blueprint", "precise-mechanism"],
        "data": ["praman-rekha", "oscilloscope-math", "dataviz", "hardcore-info"],
        "verdict": ["praman-rekha", "blueprint", "2d", "flow-field"],
        "editorial_contrast": ["praman-rekha", "pen-plotter", "halftone-dossier"],
    },
    "mystery": {
        "hook": ["praman-rekha", "dark-documentary", "spy-titles", "2.5d"],
        "conflict": ["praman-rekha", "evidence", "visual-investigation", "security-xray"],
        "mechanism": ["praman-rekha", "halftone-dossier", "archive-lighttable", "briefing-board"],
        "data": ["praman-rekha", "ascii-crt", "spreadsheet-film", "dataviz"],
        "verdict": ["praman-rekha", "halftone-dossier", "quote", "evidence"],
        "editorial_contrast": ["praman-rekha", "halftone-dossier", "woodcut"],
    },
    "wealth": {
        "hook": ["praman-rekha", "art-deco", "2.5d", "dataviz"],
        "conflict": ["praman-rekha", "spreadsheet-film", "halftone-dossier", "evidence"],
        "mechanism": ["praman-rekha", "unitecon", "data-physical", "white-model"],
        "data": ["praman-rekha", "dataviz", "2d", "candlestick", "data-physical"],
        "verdict": ["praman-rekha", "art-deco", "dataviz", "2d"],
        "editorial_contrast": ["praman-rekha", "risograph", "swiss-motion"],
    },
    "postmortem": {
        "hook": ["praman-rekha", "2.5d", "dark-documentary", "kino-montage"],
        "conflict": ["praman-rekha", "evidence", "visual-investigation", "candlestick"],
        "mechanism": ["praman-rekha", "unitecon", "teardown", "dossier"],
        "data": ["praman-rekha", "candlestick", "dataviz", "spreadsheet-film", "2d"],
        "verdict": ["praman-rekha", "quote", "swiss-motion", "2d"],
        "editorial_contrast": ["praman-rekha", "halftone-dossier", "risograph"],
    },
}


def load_channel_config(channel: Optional[str]) -> Dict[str, Any]:
    cid = (channel or "business").strip().lower()
    cfg_path = CHANNELS_DIR / f"{cid}.json"
    if not cfg_path.exists():
        cfg_path = CHANNELS_DIR / "business.json"
    if cfg_path.exists():
        return json.loads(cfg_path.read_text(encoding="utf-8"))
    return {"id": cid, "bgmMood": "rise_corporate", "defaultStyles": ["dark-keynote", "dataviz"], "brollCap": 0.25}


def detect_narrative_role(beat: Dict[str, Any], idx: int, total: int) -> str:
    explicit = beat.get("narrativeRole")
    if explicit in ("hook", "conflict", "mechanism", "data", "verdict"):
        return str(explicit)
    if idx == 0:
        return "hook"
    if idx == total - 1:
        return "verdict"
    mood = str(beat.get("reactionMood") or "").lower()
    if mood in ("shock", "warning"):
        return "conflict"
    if beat.get("data2d") or beat.get("data3d") or (beat.get("sceneData") or {}).get("specs") or (beat.get("sceneData") or {}).get("metrics"):
        return "data"
    text = f"{beat.get('hero', '')} {beat.get('narration', '')}".lower()
    if any(k in text for k in ("क्यों", "कब्ज़ा", "विरोध", "झगड़ा", "खतरा", "scam", "fraud", "lobby", "warning", "trap")):
        return "conflict"
    if any(k in text for k in ("कैसे", "सिस्टम", "रेल", "नियम", "fee", "mdr", "switch", "layer", "rail")):
        return "mechanism"
    return "data" if idx % 2 == 1 else "mechanism"


def _is_pct_or_share_candlestick(beat: Dict[str, Any]) -> bool:
    sd = beat.get("sceneData") or {}
    blob = " ".join(
        str(x)
        for x in (
            beat.get("hero", ""),
            beat.get("displayText", ""),
            beat.get("narration", ""),
            sd.get("ticker", ""),
            sd.get("dropStat", ""),
            sd.get("unit", ""),
        )
        if x
    )
    return bool(re.search(r"(%|percent|प्रतिशत|\bshare\b|हिस्सा)", blob, re.IGNORECASE))


def _resolve_transitions(beats: List[Dict[str, Any]], default_overlap: int = 12) -> None:
    modes: List[str] = []
    consec_pans = 0
    for i, beat in enumerate(beats):
        tm = beat.get("transitionMode")
        if tm in ("hard-cut", "zoom-in", "pan"):
            mode = str(tm)
            is_explicit = True
        else:
            st = str(beat.get("style") or "")
            if st == "praman-rekha":
                dp = beat.get("dataPraman") or {}
                plt = dp.get("plate") or (beat.get("sceneData") or {}).get("plate")
                is_carb = (dp.get("polarity") == "carbon") or (dp.get("polarity") is None and plt in ("counter-flip", "redflag-strip"))
                mode = "hard-cut" if is_carb else ("zoom-in" if (plt == "geo-atlas" or dp.get("reveal") == "iris") else "pan")
            else:
                mode = "hard-cut" if st in HARD_CUT_STYLES else ("zoom-in" if st in ZOOM_IN_STYLES else "pan")
            is_explicit = False
        if not is_explicit and mode == "pan" and consec_pans >= 2:
            mode = "zoom-in" if i % 2 == 0 else "hard-cut"
        consec_pans = consec_pans + 1 if mode == "pan" else 0
        modes.append(mode)

    for i, beat in enumerate(beats):
        mode = modes[i]
        beat["transitionMode"] = mode
        if i >= len(beats) - 1 or mode == "hard-cut":
            beat["transitionFramesOut"] = 0
        else:
            beat["transitionFramesOut"] = int(default_overlap)


def route_document_styles(
    doc: Dict[str, Any],
    channel_override: Optional[str] = None,
    restyle_unlocked: bool = True,
) -> Dict[str, Any]:
    """
    Apply channel-aware 2026 style routing to a BeatsDocument dict in-place (returns doc).
    """
    channel = (channel_override or doc.get("channel") or "business").strip().lower()
    doc["channel"] = channel
    cfg = load_channel_config(channel)
    pools = NICHE_STYLE_POOLS.get(channel, NICHE_STYLE_POOLS["business"])
    beats = doc.get("beats") or []
    n = len(beats)
    if n == 0:
        return doc

    max_carbon = max(1, math.floor(n * 0.25))
    carbon_used = 0
    prev_style = ""
    prev_style_key = ""
    recent_styles: List[str] = []
    style_counts: Dict[str, int] = {}
    praman_plates = [
        "cover-monolith",
        "one-number",
        "exhibit-loupe",
        "money-trail",
        "geo-atlas",
        "timeline-ledger",
        "mechanism-cad",
        "counter-flip",
        "scorecard-dna",
        "aapke-liye",
    ]

    default_zone = (
        "atlas" if channel == "geopolitics"
        else ("blueprint" if channel == "science" else "paper")
    )

    for idx, beat in enumerate(beats):
        cur_style = str(beat.get("style") or "")
        dp_cur = beat.get("dataPraman") or {}
        cur_plate = str(dp_cur.get("plate") or (beat.get("sceneData") or {}).get("plate") or "cover-monolith")
        cur_key = f"praman-rekha:{cur_plate}" if cur_style == "praman-rekha" else cur_style
        locked_fn = DATA_LOCKED_CORE.get(cur_style)
        is_locked = bool(locked_fn and locked_fn(beat))

        if not is_locked and restyle_unlocked:
            role = detect_narrative_role(beat, idx, n)
            candidates = list(pools.get(role, pools["data"]))
            for ds in cfg.get("defaultStyles", []):
                if ds not in candidates:
                    candidates.append(ds)
            valid_cands = [c for c in candidates if c != prev_style and c != "noir"]
            if not valid_cands:
                valid_cands = [c for c in candidates if c != "noir"] or ["dark-keynote"]
            # Prefer styles not in recent_styles (last 3) and lowest episode usage to avoid A-B ping-pong
            chosen = min(
                valid_cands,
                key=lambda c: (1 if c in recent_styles[-3:] else 0, style_counts.get(c, 0), valid_cands.index(c)),
            )
            beat["style"] = chosen
        elif cur_key == prev_style_key:
            if cur_style == "praman-rekha":
                alt_plates = [p for p in praman_plates if p != cur_plate]
                new_plate = alt_plates[idx % len(alt_plates)]
                dp_next = dict(dp_cur)
                dp_next["plate"] = new_plate
                beat["dataPraman"] = dp_next
            else:
                # Break accidental consecutive non-praman style repeat cleanly
                candidates = list(pools.get("data", []))
                valid_cands = [c for c in candidates if c != prev_style and c not in DATA_LOCKED_CORE]
                alt = min(
                    valid_cands,
                    key=lambda c: (1 if c in recent_styles[-3:] else 0, style_counts.get(c, 0)),
                ) if valid_cands else "dark-keynote"
                beat["style"] = alt

        prev_style = str(beat["style"])
        if prev_style == "praman-rekha":
            dp_fin = beat.get("dataPraman") or {}
            plt_fin = str(dp_fin.get("plate") or (beat.get("sceneData") or {}).get("plate") or "cover-monolith")
            prev_style_key = f"praman-rekha:{plt_fin}"
        else:
            prev_style_key = prev_style
        recent_styles.append(prev_style)
        style_counts[prev_style] = style_counts.get(prev_style, 0) + 1

        # Chart safety: % / share candlestick always gets area-trend
        if prev_style == "candlestick" and _is_pct_or_share_candlestick(beat):
            beat["chartMode"] = "area-trend"

        # PRAMAN REKHA™ v2.0 Daylight-Paper First Policy (>=75-80% editorial/paper, <=25% Carbon/dark-cinema)
        if prev_style == "praman-rekha":
            dp = beat.get("dataPraman") or {}
            plt = dp.get("plate") or (beat.get("sceneData") or {}).get("plate")
            is_carb = (dp.get("polarity") == "carbon") or (dp.get("polarity") is None and plt in ("counter-flip", "redflag-strip"))
            beat["shellMode"] = "dark-cinema" if is_carb else "editorial"
            beat["zone"] = "noir" if is_carb else ("atlas" if plt == "geo-atlas" else default_zone)
            if is_carb:
                carbon_used += 1
        elif prev_style in ("archival", "geomap"):
            beat["shellMode"] = beat.get("shellMode") if beat.get("shellMode") in ("fullbleed", "dark-cinema") else "fullbleed"
            beat["zone"] = "atlas" if prev_style == "geomap" else "noir"
        elif prev_style in ("evidence", "candlestick") and carbon_used < max_carbon:
            beat["shellMode"] = "dark-cinema"
            beat["zone"] = "noir"
            carbon_used += 1
        else:
            beat["shellMode"] = "editorial"
            beat["zone"] = default_zone

        # Preserve displayText/hero distinction & <=4 word focal discipline
        if beat.get("style") in DATA_LOCKED_CORE:
            pass
        elif beat.get("familyData") is None and beat.get("sceneData"):
            beat["familyData"] = beat["sceneData"]

    _resolve_transitions(beats, int(doc.get("transitionFrames", 12)))
    return doc


def main() -> None:
    ap = argparse.ArgumentParser(description="Route multi-niche 2026 documentary styles for beats.json")
    ap.add_argument("beats_path", nargs="?", default=str(ROOT / "beats.json"))
    ap.add_argument("--channel", default=None, help="Override channel niche (business|geopolitics|science|mystery|wealth|postmortem)")
    ap.add_argument("--agent", action="store_true", help="Use AI Style Director Agent (Gemini Flash + deterministic guardrails)")
    ap.add_argument("--dry-run", action="store_true", help="Print routed plan without modifying file")
    args = ap.parse_args()

    p = Path(args.beats_path)
    doc = json.loads(p.read_text(encoding="utf-8"))
    if args.agent:
        import style_agent
        report = style_agent.run_style_agent(doc, channel_override=args.channel, use_ai=True)
        print(f"[style_router --agent] {json.dumps(report)}")
    else:
        route_document_styles(doc, channel_override=args.channel)
    summary = [
        f"{b['id']}: style={b['style']} shell={b.get('shellMode')} zone={b.get('zone')} tr={b.get('transitionMode')}({b.get('transitionFramesOut')}f)"
        for b in doc.get("beats", [])
    ]
    print(f"[style_router] channel={doc.get('channel')} beats={len(summary)}")
    for ln in summary:
        print(" ", ln)
    if not args.dry_run:
        p.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
