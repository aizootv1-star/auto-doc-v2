#!/usr/bin/env python3
"""Quota-Saving AI Studio Draft Generator (`scripts/v7_draft.py`).

Uses Google AI Studio API keys from `.env` (saving Antigravity chat quota)
to turn `output/research_brief.json` + `bible/<style>.md` into a V7 `beats.json`
following Remotion-first cutout & SVG motion, unlimited Google Flow photos/cutouts,
0 forced AI videos by default, and Gate 6 responsiveness/anti-slop rules.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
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

GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash-lite"]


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
        transient_failures = 0
        for idx, key in enumerate(api_keys, 1):
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
            req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
            try:
                print(f"[v7_draft] Calling {model} (key #{idx})...", flush=True)
                with urllib.request.urlopen(req, timeout=30) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                txt = data["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(txt)
            except Exception as exc:
                last_err = f"{model} key#{idx}: {exc}"
                print(f"[v7_draft] {last_err}", flush=True)
                msg = str(exc).lower()
                if "503" in msg or "timed out" in msg or "timeout" in msg or "404" in msg:
                    transient_failures += 1
                    if transient_failures >= 2 or "404" in msg:
                        break
                continue
    raise RuntimeError(f"Gemini AI Studio call failed across all keys: {last_err}")


def build_prompt(
    topic: str,
    channel: str,
    mode: str,
    bible_text: str,
    research: Dict[str, Any],
    allow_flow_video: int = 0,
) -> str:
    target_beats = "72-80" if mode == "full" else ("10-12" if mode == "short-test" else "10-14")
    target_dur = "480-620s (8-10 min)" if mode == "full" else ("30-45s" if mode == "short-test" else "45-60s vertical 9:16")
    snippets = json.dumps(research.get("findings", research), ensure_ascii=False)[:12000]
    video_rule = (
        f"You MAY set flowVideoPrompt on at most {allow_flow_video} hook/climax beats."
        if allow_flow_video > 0
        else "Set 0 flowVideoPrompt fields (Remotion itself drives ALL motion via cutouts, SVGs, kinetic typography, and charts)."
    )

    return f"""You are the V7 Documentary Showrunner. Generate a JSON object with `"title"`, `"beats"`, and `"claims"` for:
Topic: {topic}
Channel: {channel}
Episode Mode: {mode} ({target_beats} beats, target {target_dur})

STYLE BIBLE:
{bible_text}

VERIFIED RESEARCH BRIEF:
{snippets}

STRICT RULES:
1. Cold-open Hook in [0, 6.0s] split across 2-3 fast punchy beats (<= 2.5s / 5-7 words each) with ONE NUMBER + stakes/conflict — NEVER a greeting, slow logo, or chronological bio.
2. File Method Arc: ONE NUMBER callback, real sourceCitation (filing/report/order + year), Counter-reading, Money Trail, Red-Flag Replay.
3. Natural spoken Hinglish/Hindi narration (Devanagari body, Latin business terms, ZERO markdown/brackets/asterisks/AI slop).
4. Fast Dynamic Pacing: mix 4-7 word punch beats (1.8-2.8s) with 9-12 word evidence beats (3.8-5.2s). NEVER write >13 words in a single beat (hard max 5.5s per beat; never repeat 3 beats of same length).
5. Style identity discipline (default flagship house style: "praman-rekha" #119 across 80% Daylight Mineral Paper + 20% Carbon polarity flips, OR deliberate hybrid <=16 distinct styles/episode; NEVER repeat consecutive `style` or consecutive `praman-rekha` plates).
6. Exact Schema per Beat:
   - "id": "b00", "b01", ...
   - "style": valid Remotion style ("praman-rekha" primary; if "%"-based candlestick, ALWAYS set "chartMode": "area-trend")
   - "hero": short 3-6 word visual headline
   - "displayText": max 4 punchy words (MUST differ from hero & sceneData subtext)
   - "narration": clean spoken line (max 13 words!)
   - "sourceCitation": verified source + year (required on number beats)
   - "allowCutout": true on subject/hero/comparison beats so Remotion animates foreground rembg PNG cutouts
   - Media prompts (Remotion-First Motion + Cutout Separation):
     * {video_rule}
     * "flowPhotoPrompt": vibrant full-color scene backdrop (NO baked text/watermarks)
     * "flowCutoutPrompt": single centered subject/object on clean plain studio background for rembg transparent PNG cutout animation
     * ONLY if authentic real-world stock footage helps (<=10% beats max): "videoQuery"
   - Structured data matching hero schemas:
     * For "rivalry": sceneData MUST have non-empty leftName, leftStat, rightName, rightStat
     * For "unitecon": sceneData.steps MUST each have label + value (plus kind: "in"|"cost"|"loss")
     * For "2.5d": include data25d (headline, highlightText, subtext, statTarget, statPrefix, statSuffix, statLabel)
     * For "geomap": include sceneData (origin, destinations[], metric)
     * For "candlestick": include sceneData (ticker, dropStat, unit, candles[])
     * For "praman-rekha" (Flagship House Style #119): include rich dataPraman fields (plate: "cover-monolith"|"one-number"|"exhibit-loupe"|"counter-flip"|"money-trail"|"redflag-strip"|"scorecard-dna"|"aapke-liye"|"geo-atlas"|"data-chart"|"mechanism-cad"|"timeline-ledger"|"dual-ledger"|"fullbleed-photo", reveal: "rip"|"origami"|"iris"|"mask-swipe"|"flash"|"polaroid"|"curtain-wing"|"caliper", polarity: "daylight"|"carbon", kicker, highlightPhrase, statValue, stamp, tetherTag, terminalText, strikeText, odometerFrom, odometerTo, odometerPrefix, odometerSuffix, gaugeValue, gaugeMax, gaugeLabel, newsOutlet, newsExcerpt, newsHighlights[], brushCircle, claimText, counterLabel, counterBody, loupeExtract, behindHeadline, rows[], receiptRows[], liquidSegments[], scores[], actions[], series[]). Blend Business/Geopolitics/Science/Mystery/Wealth/Post-Mortem plates smoothly; NEVER repeat consecutive plates. Set beat "sfx" strictly to crisp tactile Foley: "paper_tear", "page_curl", "page_flip_fast", "stamp_slam", "typewriter_tick", "splitflap_clack", "clock_tick", "marker_brush", "brush_circle", "whip_air_04s", "curtain_wipe", "shutter_snap", "geiger_tick", "glitch_burst", "radar_ping", "coin_clink" (NEVER risers/down-bass spam).
7. Include top-level "claims" array: [{{"id":"C01","beat":"b00","text":"...","type":"number|date|event|allegation|quote|legal|other","value":"...","framing":"fact|reported|alleged|opinion","sensitive":false,"confidence":"high","sources":[{{"kind":"primary|court_order|regulator|data|news","title":"...","url":"...","locator":"..."}}]}}].
8. Return ONLY valid JSON."""


def normalize_draft_beats(
    doc: Dict[str, Any],
    raw_beats: List[Dict[str, Any]],
    mode: str = "full",
    allow_flow_video: int = 0,
    use_ai_style_agent: bool = False,
    title: str = "",
) -> Dict[str, Any]:
    """Normalize drafted beats (<=13w split, 5.5s cap, FPS duration, allowCutout, style_agent)."""
    plates_cycle = [
        "cover-monolith",
        "one-number",
        "exhibit-loupe",
        "money-trail",
        "geo-atlas",
        "scorecard-dna",
        "aapke-liye",
    ]
    beats: List[Dict[str, Any]] = []
    for orig in raw_beats:
        if not isinstance(orig, dict):
            continue
        narr = str(orig.get("narration") or "").strip()
        wlist = re.findall(r"\S+", narr)
        if len(wlist) > 13:
            clauses = [c.strip() for c in re.split(r"(?<=[।,;—?!])\s+", narr) if c.strip()]
            chunks: List[str] = []
            cur_words: List[str] = []
            split_src = (
                clauses
                if len(clauses) > 1
                else [" ".join(wlist[: len(wlist) // 2]), " ".join(wlist[len(wlist) // 2 :])]
            )
            for cl in split_src:
                cw = re.findall(r"\S+", cl)
                if cur_words and len(cur_words) + len(cw) > 13:
                    chunks.append(" ".join(cur_words))
                    cur_words = list(cw)
                else:
                    cur_words.extend(cw)
            if cur_words:
                chunks.append(" ".join(cur_words))
            # Hard cap guarantee: never leave any single chunk >13 words without a midpoint split
            bounded_chunks: List[str] = []
            for ch_txt in chunks:
                cw = re.findall(r"\S+", ch_txt)
                if len(cw) > 13:
                    # Split asymmetrically (longer buildup + crisp short punch) so pacing stays natural, not robotic
                    split_pt = min(11, max(4, len(cw) - 4))
                    bounded_chunks.append(" ".join(cw[:split_pt]))
                    rem = cw[split_pt:]
                    if len(rem) > 13:
                        bounded_chunks.append(" ".join(rem[:10]))
                        bounded_chunks.append(" ".join(rem[10:]))
                    else:
                        bounded_chunks.append(" ".join(rem))
                else:
                    bounded_chunks.append(ch_txt)
            chunks = bounded_chunks or [narr]
            for ci, ch_txt in enumerate(chunks):
                clone = dict(orig)
                clone["narration"] = ch_txt
                if ci > 0 and clone.get("style") == "praman-rekha":
                    dp = dict(clone.get("dataPraman") or {})
                    old_plt = dp.get("plate") or "cover-monolith"
                    alt_plts = [p for p in plates_cycle if p != old_plt]
                    dp["plate"] = alt_plts[(len(beats) + ci) % len(alt_plts)]
                    clone["dataPraman"] = dp
                beats.append(clone)
        else:
            beats.append(orig)

    fps = int(doc.get("fps") or (30 if mode == "shorts-9x16" else 60))
    doc["fps"] = fps
    allowed_videos = max(0, allow_flow_video)
    vid_kept = 0
    for idx, b in enumerate(beats):
        b["id"] = f"b{idx:02d}"
        words = len(re.findall(r"\S+", str(b.get("narration") or "")))
        sec = min(5.5, max(1.8, round(words / 2.35, 2)))
        b["durationInFrames"] = int(round(sec * fps))
        b.pop("worldPos", None)
        if b.get("flowCutoutPrompt") or b.get("flowPhotoPrompt"):
            b.setdefault("allowCutout", True)
        if b.get("flowVideoPrompt"):
            if vid_kept < allowed_videos:
                vid_kept += 1
            else:
                b.pop("flowVideoPrompt", None)
        if b.get("style") == "unitecon" and isinstance(b.get("sceneData"), dict):
            for st in b["sceneData"].get("steps") or []:
                if isinstance(st, dict) and not st.get("value") and st.get("amount"):
                    st["value"] = st["amount"]
        if sec > 3.5 and not (
            b.get("subBeats")
            or b.get("sceneData")
            or b.get("flowPhotoPrompt")
            or b.get("flowCutoutPrompt")
            or b.get("flowVideoPrompt")
            or b.get("videoQuery")
            or b.get("imageQuery")
        ):
            b["subBeats"] = [{"atRatio": 0.45, "focus": str(b.get("displayText") or b.get("hero") or "focus"), "zoom": 1.08}]

    if title:
        doc["title"] = title
    doc["showBurnedSubtitles"] = True if mode == "shorts-9x16" else doc.get("showBurnedSubtitles", True)
    doc["beats"] = beats
    style_agent.run_style_agent(doc, use_ai=bool(use_ai_style_agent))
    return doc


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate V7 episode draft via Google AI Studio API")
    parser.add_argument("topic")
    parser.add_argument("--slug", default="")
    parser.add_argument("--channel", default="business", choices=["business", "geopolitics", "science", "mystery", "wealth", "postmortem"])
    parser.add_argument("--mode", default="full", choices=["full", "short-test", "shorts-9x16"])
    parser.add_argument("--bible", default="praman_rekha_master")
    parser.add_argument("--allow-flow-video", type=int, default=0, help="Max optional Flow hero videos (default 0: Remotion motion only)")
    parser.add_argument("--ai-style-agent", action="store_true", help="Enable slower AI style-routing refinement")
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

    prompt = build_prompt(args.topic, args.channel, args.mode, bible_text, research, allow_flow_video=max(0, args.allow_flow_video))
    print(f"[v7_draft] Generating {args.mode} draft via {GEMINI_MODELS[0]} (0 Antigravity chat quota, ai_videos={args.allow_flow_video})...")
    res = call_gemini_json(prompt, keys)

    raw_beats = res.get("beats") or []
    doc = normalize_draft_beats(
        doc,
        raw_beats,
        mode=args.mode,
        allow_flow_video=max(0, args.allow_flow_video),
        use_ai_style_agent=bool(args.ai_style_agent),
        title=str(res.get("title") or args.topic),
    )
    BEATS_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    claims = res.get("claims") or []
    if claims:
        ledger_obj = {"episode": slug, "claims": claims}
        (ROOT / "output").mkdir(parents=True, exist_ok=True)
        (ROOT / "output" / "claim_ledger.json").write_text(json.dumps(ledger_obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    episode_manager.save_episode(slug)
    print(f"[v7_draft] Draft saved: {len(doc['beats'])} beats, {len(claims)} ledger claims -> beats.json & episodes/{slug}/")


if __name__ == "__main__":
    main()
