#!/usr/bin/env python3
"""
V6 Cloud AI Pre-Processor (scripts/cloud_preprocess.py)
Runs on GitHub Cloud PC (Job 1: ai-preprocess) or locally for testing.

1. Gemini 3.8 Flash TTS ('Enceladus' + locked documentary STYLE via /v1beta/interactions, max 1-2 calls/episode, whole-episode single-voice lock)
2. Standalone faster-whisper ('small', language='hi') + Hinglish/Devanagari DP aligner + silence-valley boundary snap + Gate-8 min-read floor
3. Quota-Safe Metadata Blocklist + Single-Call Multi-Thumbnail Gemini 3.5 Flash-Lite Vision (+503 circuit-breaker) + Smart rembg + 35% Pixabay B-Roll + CREDITS.md
4. Exact transitionUtils.ts mirror -> per-beat transitionMode / transitionFramesOut / durationInFrames (0ms A/V sync) + auto Style Agent hook
5. 4-Mood Dynamic BGM crossfade + librosa beat_grid.json + Zero-Repeat Foley + Beat-Aligned SRT + Broadcast Vocal Chain (-14 LUFS)
"""

from __future__ import annotations

import asyncio
import base64
import difflib
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
PUBLIC_DIR = ROOT / "public"
ASSETS_DIR = PUBLIC_DIR / "assets"
LOGOS_DIR = ASSETS_DIR / "logos"
PHOTOS_DIR = ASSETS_DIR / "photos"
CUTOUTS_DIR = ASSETS_DIR / "cutouts"
VIDEOS_DIR = ASSETS_DIR / "videos"
REACTIONS_DIR = ASSETS_DIR / "reactions"
OUT_DIR = ROOT / "output"
TMP_DIR = ROOT / "tmp" / "cloud_preprocess"

MASTER_AUDIO_PATH = PUBLIC_DIR / "master_audio.mp3"
WORD_TS_PATH = PUBLIC_DIR / "word_timestamps.json"
BEAT_GRID_PATH = PUBLIC_DIR / "beat_grid.json"
SRT_PATH = OUT_DIR / "subtitles.srt"
CREDITS_PATH = OUT_DIR / "CREDITS.md"

USER_AGENT = "AutoDocV6/1.0 (https://github.com/aizootv1-star/auto-doc-v2)"
BROWSER_USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)


def load_dotenv(env_path: Path) -> None:
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def parse_key_pool(multi_var: str, single_var: str) -> List[str]:
    pool = [k.strip() for k in os.environ.get(multi_var, "").split(",") if k.strip()]
    single = os.environ.get(single_var, "").strip()
    if single and single not in pool:
        pool.insert(0, single)
    return pool


def run_cmd(cmd: List[str]) -> str:
    try:
        res = subprocess.run(cmd, capture_output=True, text=True, check=True)
        return res.stdout.strip()
    except subprocess.CalledProcessError as exc:
        if exc.stderr:
            print(f"[cmd-err] {' '.join(cmd[:4])}: {exc.stderr.strip()[-500:]}", file=sys.stderr)
        raise


def ffprobe_duration(path: Path) -> float:
    out = run_cmd([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ])
    return float(out)


def sanitize_spoken_text(text: str) -> str:
    cleaned = re.sub(r"\[[^\]]*\]", " ", text or "")
    cleaned = re.sub(r"[*_`#>~|]", " ", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


# ---------------------------------------------------------------------------
# 0. Exact Mirror of src/engine/transitionUtils.ts (0ms A/V Drift Lock)
# ---------------------------------------------------------------------------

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


def _is_praman_carbon_cut(beat: Dict[str, Any]) -> bool:
    if str(beat.get("style") or "") != "praman-rekha":
        return False
    dp = beat.get("dataPraman") or {}
    if dp.get("polarity"):
        return str(dp.get("polarity")) == "carbon"
    plt = dp.get("plate") or (beat.get("sceneData") or {}).get("plate")
    return plt in ("counter-flip", "redflag-strip")


def _base_transition_for_beat(beat: Dict[str, Any]) -> str:
    tm = beat.get("transitionMode")
    if tm in ("hard-cut", "zoom-in", "pan"):
        return str(tm)
    style = str(beat.get("style") or "")
    if style == "praman-rekha":
        if _is_praman_carbon_cut(beat):
            return "hard-cut"
        dp = beat.get("dataPraman") or {}
        if dp.get("plate") == "geo-atlas" or dp.get("reveal") == "iris":
            return "zoom-in"
        return "pan"
    if style in HARD_CUT_STYLES:
        return "hard-cut"
    if style in ZOOM_IN_STYLES:
        return "zoom-in"
    return "pan"


def resolve_beat_transition_modes(beats: List[Dict[str, Any]]) -> List[str]:
    modes: List[str] = []
    consecutive_pans = 0
    for i, beat in enumerate(beats):
        mode = _base_transition_for_beat(beat)
        is_explicit = beat.get("transitionMode") in ("hard-cut", "zoom-in", "pan")
        if not is_explicit and mode == "pan" and consecutive_pans >= 2:
            mode = "zoom-in" if i % 2 == 0 else "hard-cut"
        consecutive_pans = consecutive_pans + 1 if mode == "pan" else 0
        modes.append(mode)
    return modes


def get_beat_transition_frames_out(
    beat: Dict[str, Any],
    idx: int,
    modes: List[str],
    default_overlap: int = 12,
) -> int:
    if idx >= len(modes) - 1:
        return 0
    mode = modes[idx] if idx < len(modes) else "pan"
    if mode == "hard-cut":
        return 0
    explicit_out = beat.get("transitionFramesOut")
    if isinstance(explicit_out, (int, float)) and math.isfinite(explicit_out):
        return max(0, round(explicit_out))
    return max(0, round(default_overlap))


def compute_synced_beat_frames(
    beats: List[Dict[str, Any]],
    beat_start_secs: List[float],
    total_audio_sec: float,
    fps: int,
    default_overlap: int = 12,
) -> Tuple[int, List[str], List[int], List[int]]:
    n = len(beats)
    total_frames = max(1, math.ceil(total_audio_sec * fps))
    modes = resolve_beat_transition_modes(beats)
    if n == 0:
        return total_frames, modes, [], []

    start_frames = [max(0, round(s * fps)) for s in beat_start_secs]
    start_frames[0] = 0
    for idx in range(1, n):
        min_start = start_frames[idx - 1] + 1
        max_start = max(min_start, total_frames - (n - idx))
        start_frames[idx] = min(max_start, max(min_start, start_frames[idx]))

    overlaps: List[int] = []
    durations: List[int] = []
    min_durs_frames = [
        math.ceil(
            (
                max(
                    1.5,
                    len(re.sub(r"[^\u0900-\u097F]", "", str(b.get("displayText") or ""))) / 5.0
                    + len(re.sub(r"[\u0900-\u097F\s]", "", str(b.get("displayText") or ""))) / 16.0
                    + 0.9,
                )
                if str(b.get("displayText") or "").strip()
                else 1.5
            )
            * fps
        )
        + 3
        for b in beats
    ]
    # Shift start_frames right (within slack) if a short beat would violate Watchdog Gate 8
    for idx in range(n - 1):
        ov = get_beat_transition_frames_out(beats[idx], idx, modes, default_overlap)
        need_gap = max(1, min_durs_frames[idx] - ov)
        cur_gap = start_frames[idx + 1] - start_frames[idx]
        if cur_gap < need_gap:
            rem_slack = (total_frames - start_frames[idx + 1]) - sum(max(1, min_durs_frames[k] - default_overlap) for k in range(idx + 1, n))
            if rem_slack > 0:
                shift = min(need_gap - cur_gap, rem_slack)
                for k in range(idx + 1, n):
                    start_frames[k] += shift

    for idx in range(n):
        ov = get_beat_transition_frames_out(beats[idx], idx, modes, default_overlap)
        if idx < n - 1:
            gap = max(1, start_frames[idx + 1] - start_frames[idx])
            dur = gap + ov
        else:
            dur = max(1, total_frames - start_frames[idx])
            ov = 0
        overlaps.append(ov)
        durations.append(dur)
        if dur / max(1, fps) > 5.5:
            print(f"[pacing] WARNING: beat {beats[idx].get('id')} dur={dur/max(1, fps):.2f}s (>5.5s max target); consider splitting", file=sys.stderr)

    eff = sum(durations) - sum(overlaps)
    if eff != total_frames:
        durations[-1] = max(1, durations[-1] + (total_frames - eff))
    assert sum(durations) - sum(overlaps) == total_frames, (
        f"Frame drift: sum(dur)={sum(durations)} - sum(ov)={sum(overlaps)} != {total_frames}"
    )
    return total_frames, modes, overlaps, durations


# ---------------------------------------------------------------------------
# Brand SVG Logos
# ---------------------------------------------------------------------------

BRAND_META: Dict[str, Tuple[str, str]] = {
    "hm": ("handm", "E50010"),
    "aws": ("amazonwebservices", "FF9900"),
    "amazonaws": ("amazonwebservices", "FF9900"),
    "visa": ("visa", "1A1F71"),
    "mastercard": ("mastercard", "EB001B"),
    "upi": ("upi", "097939"),
    "gpay": ("googlepay", "4285F4"),
    "googlepay": ("googlepay", "4285F4"),
    "rupay": ("rupay", "1C3D7A"),
    "npci": ("npci", "0C2451"),
    "bhim": ("bhim", "F37021"),
    "paytm": ("paytm", "00BAF2"),
    "phonepe": ("phonepe", "5F259F"),
    "razorpay": ("razorpay", "0C2451"),
    "stripe": ("stripe", "635BFF"),
    "google": ("google", "4285F4"),
    "apple": ("apple", "111827"),
    "nvidia": ("nvidia", "76B900"),
    "microsoft": ("microsoft", "00A4EF"),
    "tata": ("tata", "1D4ED8"),
    "zara": ("zara", "111827"),
}

CUSTOM_BRAND_SVGS: Dict[str, str] = {
    "upi": (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 64" role="img" aria-label="UPI">\n'
        '  <text x="10" y="47" font-family="Arial Black, sans-serif" font-size="44" font-weight="900" font-style="italic" fill="#3D3D3D">UPI</text>\n'
        '  <polygon points="108,12 138,32 108,52 119,32" fill="#097939"/>\n'
        '  <polygon points="124,12 154,32 124,52 135,32" fill="#FF7F00"/>\n'
        '</svg>\n'
    ),
    "rupay": (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 64" role="img" aria-label="RuPay">\n'
        '  <polygon points="10,14 34,32 10,50 18,32" fill="#097939"/>\n'
        '  <polygon points="22,14 46,32 22,50 30,32" fill="#F37021"/>\n'
        '  <text x="54" y="44" font-family="Arial Black, sans-serif" font-size="34" font-weight="900" font-style="italic" fill="#1C3D7A">RuPay</text>\n'
        '</svg>\n'
    ),
    "npci": (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 64" role="img" aria-label="NPCI">\n'
        '  <rect x="6" y="10" width="44" height="44" rx="10" fill="#0C2451"/>\n'
        '  <polygon points="20,18 38,32 20,46 26,32" fill="#FF7F00"/>\n'
        '  <text x="60" y="44" font-family="Arial Black, sans-serif" font-size="34" font-weight="900" fill="#0C2451">NPCI</text>\n'
        '</svg>\n'
    ),
    "bhim": (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 64" role="img" aria-label="BHIM">\n'
        '  <polygon points="10,12 36,32 10,52 19,32" fill="#F37021"/>\n'
        '  <polygon points="24,12 50,32 24,52 33,32" fill="#097939"/>\n'
        '  <text x="58" y="44" font-family="Arial Black, sans-serif" font-size="34" font-weight="900" fill="#111827">BHIM</text>\n'
        '</svg>\n'
    ),
}


def sanitize_svg_xml(svg_txt: str) -> str:
    return re.sub(r"&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)", "&amp;", svg_txt)


def fetch_entity_logo_svg(slug: str) -> str:
    safe_slug = re.sub(r"[^a-z0-9_-]", "", slug.lower()) or "brand"
    if safe_slug == "googlepay":
        safe_slug = "gpay"
    LOGOS_DIR.mkdir(parents=True, exist_ok=True)
    out_svg = LOGOS_DIR / f"{safe_slug}.svg"

    # Prefer existing clean SVG vectors already bundled in public/assets/logos/
    if out_svg.exists() and out_svg.stat().st_size > 120:
        cleaned = sanitize_svg_xml(out_svg.read_text(encoding="utf-8", errors="ignore"))
        if "<svg" in cleaned.lower():
            out_svg.write_text(cleaned, encoding="utf-8")
            return f"assets/logos/{safe_slug}.svg"

    if safe_slug in CUSTOM_BRAND_SVGS:
        out_svg.write_text(CUSTOM_BRAND_SVGS[safe_slug], encoding="utf-8")
        return f"assets/logos/{safe_slug}.svg"

    si_slug, color = BRAND_META.get(safe_slug, (safe_slug, "111827"))
    cdn_url = f"https://cdn.simpleicons.org/{urllib.parse.quote(si_slug)}/{color}"
    req = urllib.request.Request(cdn_url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            txt = sanitize_svg_xml(resp.read().decode("utf-8", errors="ignore"))
            if "<svg" in txt.lower() and "</svg>" in txt.lower():
                out_svg.write_text(txt, encoding="utf-8")
                return f"assets/logos/{safe_slug}.svg"
    except Exception:
        pass

    label = safe_slug[:4].upper()
    fallback = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        f'<rect x="4" y="4" width="56" height="56" rx="12" fill="#{color}"/>'
        f'<text x="32" y="40" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="800" fill="#FFFFFF">{label}</text>'
        f'</svg>\n'
    )
    out_svg.write_text(fallback, encoding="utf-8")
    return f"assets/logos/{safe_slug}.svg"


# ---------------------------------------------------------------------------
# 1. Gemini 3.8 Flash TTS (Enceladus + Locked STYLE) + Whole-Episode Single-Voice Lock
# ---------------------------------------------------------------------------

LOCKED_GEMINI_STYLE = (
    "Speak as an adult Indian male documentary narrator reading Hindi written in Devanagari. "
    "Use a neutral urban Indian accent— Hindi.Keep pitch low and grounded in the chest, with "
    "close-mic intimacy and zero shouting.\n"
    "Pace is deliberate and unhurried, slightly slower on dates, percentages, and contradictions."
    "End declarative sentences with a clean downward drop; never lift the final word like a promo, "
    "reel, or news bulletin.Ask questions flat and dry, as if noting a discrepancy in a file, not "
    "acting surprised.Take a short breath at commas, a clear beat at full stops and em-dashes, "
    "and a longer pause between paragraphs.\n"
    "Say spaced letter groups smoothly as acronyms without chopping syllables.\n"
    "Keep volume steady so quiet lines stay clear without pushing into whisper-acting.\n"
    "Hold the exact same speaker, room feel, and restraint from the first word to the last."
)


def _extract_interaction_audio(body: Dict[str, Any]) -> Tuple[Optional[bytes], str]:
    for step in reversed(body.get("steps") or []):
        if step.get("type") == "model_output":
            for item in reversed(step.get("content") or []):
                if item.get("type") == "audio" and item.get("data"):
                    return base64.b64decode(item["data"]), str(item.get("mime_type") or "audio/wav")
    for out_item in reversed(body.get("outputs") or []):
        if out_item.get("type") == "audio" and out_item.get("data"):
            return base64.b64decode(out_item["data"]), str(out_item.get("mime_type") or "audio/wav")
    return None, ""


def _call_gemini_tts_once(text: str, out_wav: Path, api_key: str, voice: str = "Enceladus") -> Tuple[bool, bool, str]:
    """Single Gemini 3.8 Flash TTS request via /v1beta/interactions (timeout=90s)."""
    url = "https://generativelanguage.googleapis.com/v1beta/interactions"
    payload = {
        "model": "gemini-3.8-flash-tts",
        "input": [{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": text,
                "annotations": [{
                    "type": "speech_metadata",
                    "style": LOCKED_GEMINI_STYLE,
                }],
            }],
        }],
        "response_format": {"type": "audio"},
        "generation_config": {
            "speech_config": [{"voice": voice}],
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        audio_bytes, mime = _extract_interaction_audio(body)
        if not audio_bytes:
            return False, True, "no_audio_in_interaction"

        raw_wav = out_wav.with_suffix(".raw.wav")
        if audio_bytes[:4] == b"RIFF":
            raw_wav.write_bytes(audio_bytes)
        else:
            rate_m = re.search(r"rate=(\d+)", mime.lower())
            sr = int(rate_m.group(1)) if rate_m else 24000
            with wave.open(str(raw_wav), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(sr)
                wf.writeframes(audio_bytes)

        run_cmd([
            "ffmpeg", "-y", "-i", str(raw_wav),
            "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,aresample=48000",
            "-ac", "1", "-c:a", "pcm_s16le", str(out_wav),
        ])
        raw_wav.unlink(missing_ok=True)
        ok = out_wav.exists() and out_wav.stat().st_size > 4000
        return ok, (not ok), ("empty_wav" if not ok else "ok")
    except urllib.error.HTTPError as exc:
        retryable = exc.code in (429, 500, 502, 503, 504)
        return False, retryable, f"HTTP_{exc.code}"
    except Exception as exc:
        return False, True, type(exc).__name__


def generate_gemini_tts_with_backoff(
    text: str,
    out_wav: Path,
    gemini_keys: List[str],
    start_key_idx: int,
    voice: str = "Enceladus",
) -> Tuple[bool, int]:
    """Retry transient failures with backoff BEFORE rotating keys."""
    if not gemini_keys:
        return False, start_key_idx
    n_keys = len(gemini_keys)
    backoffs = (2, 5)

    for offset in range(n_keys):
        k_idx = (start_key_idx + offset) % n_keys
        key = gemini_keys[k_idx]
        for attempt in range(len(backoffs) + 1):
            ok, retryable, reason = _call_gemini_tts_once(text, out_wav, key, voice)
            if ok:
                return True, k_idx
            print(f"[TTS] key[{k_idx}] attempt {attempt + 1} failed ({reason})", file=sys.stderr)
            if not retryable or attempt >= len(backoffs):
                break
            time.sleep(backoffs[attempt])
    return False, start_key_idx


async def generate_edge_tts_wav(text: str, out_wav: Path, voice: str = "hi-IN-MadhurNeural", rate: str = "+3%") -> None:
    import edge_tts  # type: ignore

    for attempt in range(1, 5):
        try:
            comm = edge_tts.Communicate(text, voice=voice, rate=rate)
            raw_mp3 = out_wav.with_suffix(".edge.mp3")
            await comm.save(str(raw_mp3))
            run_cmd([
                "ffmpeg", "-y", "-i", str(raw_mp3),
                "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,aresample=48000",
                "-ac", "1", "-c:a", "pcm_s16le", str(out_wav),
            ])
            raw_mp3.unlink(missing_ok=True)
            return
        except Exception as exc:
            print(f"[edge-tts] Attempt {attempt}/4 failed: {exc}", file=sys.stderr)
            await asyncio.sleep(1.5 * attempt)
    raise RuntimeError("edge-tts failed after 4 attempts")


def group_beats_into_batches(
    beats: List[Dict[str, Any]],
    min_beats: int = 1,
    max_beats: int = 45,
    max_chars: int = 3500,
) -> List[List[int]]:
    """Group consecutive beats into 1-2 large documentary calls (<= ~3500 chars) to lock voice & avoid 429s."""
    batches: List[List[int]] = []
    cur: List[int] = []
    cur_chars = 0

    for idx, b in enumerate(beats):
        txt = sanitize_spoken_text(b.get("narration", ""))
        add_len = len(txt) + (3 if cur else 0)
        if cur and (len(cur) >= max_beats or (len(cur) >= min_beats and cur_chars + add_len > max_chars)):
            batches.append(cur)
            cur = []
            cur_chars = 0
        cur.append(idx)
        cur_chars += add_len

    if cur:
        if len(cur) == 1 and batches and len(batches[-1]) < max_beats:
            batches[-1].extend(cur)
        else:
            batches.append(cur)
    return batches


def join_batch_narration(texts: List[str]) -> str:
    parts: List[str] = []
    for t in texts:
        s = t.strip()
        if not s:
            continue
        if s[-1] not in ("।", ".", "!", "?"):
            s = s + "।"
        parts.append(s)
    return " ".join(parts)


# ---------------------------------------------------------------------------
# 2. Hindi/Hinglish Whisper + Normalizer + Silence-Valley Snap Aligner
# ---------------------------------------------------------------------------

HINDI_CANONICAL_MAP: Dict[str, str] = {
    "यूपीआई": "upi",
    "वीज़ा": "visa",
    "वीजा": "visa",
    "मास्टरकार्ड": "mastercard",
    "रूपे": "rupay",
    "रुपे": "rupay",
    "पेटीएम": "paytm",
    "फोनपे": "phonepe",
    "गूगल": "google",
    "एनपीसीआई": "npci",
    "आरबीआई": "rbi",
    "भीम": "bhim",
    "ज़ेरो": "0",
    "ज़ीरो": "0",
    "जीरो": "0",
    "शून्य": "0",
    "एक": "1",
    "दो": "2",
    "तीन": "3",
    "चार": "4",
    "पांच": "5",
    "पाँच": "5",
    "छह": "6",
    "सात": "7",
    "आठ": "8",
    "नौ": "9",
    "दस": "10",
    "ग्यारह": "11",
    "बारह": "12",
    "तेरह": "13",
    "चौदह": "14",
    "पंद्रह": "15",
    "सोलह": "16",
    "सत्रह": "17",
    "अठारह": "18",
    "उन्नीस": "19",
    "बीस": "20",
    "इक्कीस": "21",
    "बाईस": "22",
    "तेईस": "23",
    "चौबीस": "24",
    "पच्चीस": "25",
    "छब्बीस": "26",
    "सत्ताईस": "27",
    "अट्ठाईस": "28",
    "तीस": "30",
    "चालीस": "40",
    "तैंतालीस": "43",
    "पचास": "50",
    "साठ": "60",
    "सत्तर": "70",
    "अस्सी": "80",
    "नब्बे": "90",
    "सौ": "100",
    "हज़ार": "1000",
    "हजार": "1000",
    "लाख": "lakh",
    "करोड़": "crore",
    "बिलियन": "billion",
    "मिलियन": "million",
    "प्रतिशत": "percent",
    "परसेंट": "percent",
    "डिजिटल": "digital",
    "पेमेंट्स": "payments",
    "पेमेंट": "payment",
    "ट्रांज़ैक्शन": "transaction",
    "ट्रांजैक्शन": "transaction",
    "कार्ड": "card",
    "कार्ड्स": "cards",
    "बैंक": "bank",
    "क्यूआर": "qr",
    "मर्चेंट": "merchant",
    "चाय": "chai",
    "स्टॉल": "stall",
    "सिंगापुर": "singapore",
    "फ्रांस": "france",
    "यूएई": "uae",
    "भारत": "india",
    "ग्लोबल": "global",
    "पब्लिक": "public",
    "मोनोपॉली": "monopoly",
    "ओपन": "open",
    "रेल": "rail",
    "क्विक": "quick",
    "कॉमर्स": "commerce",
    "डिलीवरी": "delivery",
    "मार्केट": "market",
    "शेयर": "share",
    "मिनट": "minute",
    "रुपये": "rupees",
    "अरब": "billion",
    "साल": "year",
}

DEVANAGARI_TO_ASCII: Dict[str, str] = {
    "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v",
    "श": "sh", "ष": "sh", "स": "s", "ह": "h", "ज़": "z", "फ़": "f", "ड़": "r", "ढ़": "rh",
    "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
    "ं": "n", "ँ": "n", "्": "", "़": "",
    "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
}


def normalize_token_for_match(raw: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9\u0900-\u097F]", "", raw or "").lower().strip()
    if not clean:
        return ""
    if clean in HINDI_CANONICAL_MAP:
        return HINDI_CANONICAL_MAP[clean]
    if re.search(r"[\u0900-\u097F]", clean):
        out = "".join(DEVANAGARI_TO_ASCII.get(ch, ch) for ch in clean)
        return re.sub(r"[^a-z0-9]", "", out) or clean
    return clean


def _token_weights(tokens: List[str]) -> List[float]:
    return [float(max(1, len(re.sub(r"[^\w]", "", t)))) for t in tokens]


def _align_tokens_dp(
    tokens: List[str],
    asr_words: List[Tuple[str, float, float]],
    total_dur: float,
) -> List[Dict[str, Any]]:
    """Align Whisper words onto script tokens using Hinglish/Devanagari normalizer + DP."""
    if not tokens:
        return []
    raw_ref_norm = [normalize_token_for_match(t) for t in tokens]
    # Collapse spoken Hindi 4-digit year spans ("दो हज़ार छब्बीस" -> ["2","1000","26"] => "2026")
    # so SequenceMatcher anchors cleanly when Whisper transcribes digits ("2026").
    ref_groups: List[Tuple[str, List[int]]] = []
    idx = 0
    while idx < len(raw_ref_norm):
        if (
            idx + 2 < len(raw_ref_norm)
            and raw_ref_norm[idx] == "2"
            and raw_ref_norm[idx + 1] == "1000"
            and raw_ref_norm[idx + 2].isdigit()
            and len(raw_ref_norm[idx + 2]) <= 2
        ):
            yr = f"20{int(raw_ref_norm[idx + 2]):02d}"
            ref_groups.append((yr, [idx, idx + 1, idx + 2]))
            idx += 3
            continue
        ref_groups.append((raw_ref_norm[idx], [idx]))
        idx += 1

    ref_keys = [k for k, _ in ref_groups]
    asr_raw_norm = [normalize_token_for_match(w) for w, _, _ in asr_words]
    asr_grouped: List[Tuple[str, float, float]] = []
    j_idx = 0
    while j_idx < len(asr_words):
        if (
            j_idx + 2 < len(asr_words)
            and asr_raw_norm[j_idx] == "2"
            and asr_raw_norm[j_idx + 1] == "1000"
            and asr_raw_norm[j_idx + 2].isdigit()
            and len(asr_raw_norm[j_idx + 2]) <= 2
        ):
            yr = f"20{int(asr_raw_norm[j_idx + 2]):02d}"
            asr_grouped.append((yr, asr_words[j_idx][1], asr_words[j_idx + 2][2]))
            j_idx += 3
            continue
        asr_grouped.append((asr_raw_norm[j_idx], asr_words[j_idx][1], asr_words[j_idx][2]))
        j_idx += 1

    asr_norm = [k for k, _, _ in asr_grouped]
    sm = difflib.SequenceMatcher(None, ref_keys, asr_norm, autojunk=False)

    assigned: List[Optional[Tuple[float, float]]] = [None] * len(tokens)

    def _assign_span(tok_indices: List[int], span_st: float, span_en: float) -> None:
        sub_toks = [tokens[ti] for ti in tok_indices]
        weights = _token_weights(sub_toks)
        w_sum = sum(weights) or 1.0
        cur = span_st
        for pos, (ti, wt) in enumerate(zip(tok_indices, weights)):
            dur = (wt / w_sum) * (span_en - span_st)
            en = span_en if pos == len(tok_indices) - 1 else (cur + dur)
            assigned[ti] = (cur, max(cur + 0.04, en))
            cur = en

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                _, st, en = asr_grouped[j1 + k]
                tok_group = ref_groups[i1 + k][1]
                # Guard against single-word Whisper hallucination freezes (>1.4s on 1 word)
                max_span = max(1.4, 0.9 * len(tok_group))
                clamped_en = min(max(st + 0.05, en), st + max_span)
                _assign_span(tok_group, st, clamped_en)
        elif tag == "replace" and j2 > j1 and i2 > i1:
            span_st = asr_grouped[j1][1]
            span_en = max(span_st + 0.08, asr_grouped[j2 - 1][2])
            flat_indices = [ti for g in range(i1, i2) for ti in ref_groups[g][1]]
            # Prevent 15s+ stray-anchor replace blocks from swallowing entire beats
            if (span_en - span_st) / max(1, len(flat_indices)) <= 1.8:
                _assign_span(flat_indices, span_st, span_en)

    n = len(tokens)
    i = 0
    while i < n:
        if assigned[i] is not None:
            i += 1
            continue
        gap_start = i
        while i < n and assigned[i] is None:
            i += 1
        gap_end = i
        t_left = assigned[gap_start - 1][1] if gap_start > 0 else 0.0
        t_right = assigned[gap_end][0] if gap_end < n else max(t_left + 0.25, total_dur or t_left + 0.25)
        if t_right <= t_left:
            t_right = t_left + 0.06 * (gap_end - gap_start)
        weights = _token_weights(tokens[gap_start:gap_end])
        w_sum = sum(weights) or 1.0
        cur = t_left
        for k, wt in enumerate(weights):
            dur = (wt / w_sum) * (t_right - t_left)
            en = t_right if k == len(weights) - 1 else (cur + dur)
            assigned[gap_start + k] = (cur, max(cur + 0.04, en))
            cur = en

    out: List[Dict[str, Any]] = []
    prev_end = 0.0
    for tok, item in zip(tokens, assigned):
        st, en = item or (prev_end, prev_end + 0.12)
        st = max(prev_end, st)
        en = max(st + 0.04, en)
        if total_dur > 0:
            st = min(st, max(0.0, total_dur - 0.04))
            en = min(en, total_dur)
            en = max(st + 0.03, en)
        out.append({"text": tok, "startSec": round(st, 3), "endSec": round(en, 3)})
        prev_end = en
    return out


def detect_silence_valleys(audio_path: Path) -> List[float]:
    """Return midpoints (seconds) of acoustic silence valleys via FFmpeg silencedetect."""
    try:
        res = subprocess.run(
            ["ffmpeg", "-i", str(audio_path), "-af", "silencedetect=noise=-38dB:d=0.14", "-f", "null", "-"],
            capture_output=True,
            text=True,
            check=False,
        )
        mids: List[float] = []
        last_start: Optional[float] = None
        for line in res.stderr.splitlines():
            m_st = re.search(r"silence_start:\s*([0-9.]+)", line)
            if m_st:
                last_start = float(m_st.group(1))
            m_en = re.search(r"silence_end:\s*([0-9.]+)", line)
            if m_en and last_start is not None:
                en = float(m_en.group(1))
                mids.append((last_start + en) / 2.0)
                last_start = None
        return mids
    except Exception:
        return []


def align_batch_with_whisper(
    whisper_model: Any,
    beat_texts: List[Tuple[int, str]],
    audio_path: Path,
    total_dur: float,
) -> Tuple[List[Dict[str, Any]], List[float]]:
    """
    Align an unchopped multi-beat paragraph WAV via Whisper (language='hi' when Devanagari)
    + DP token matching + silence-valley boundary snapping.
    Returns (word_entries, per_beat_start_secs_relative_to_batch).
    """
    tagged_tokens: List[Tuple[int, str]] = []
    for b_idx, txt in beat_texts:
        for tok in txt.split():
            if tok.strip():
                tagged_tokens.append((b_idx, tok))

    tokens = [t for _, t in tagged_tokens]
    if not tokens:
        return [], [0.0 for _ in beat_texts]

    has_devanagari = any(re.search(r"[\u0900-\u097F]", t) for _, t in beat_texts)
    words: Optional[List[Dict[str, Any]]] = None

    if whisper_model is not None:
        try:
            import numpy as np  # type: ignore

            wav16 = TMP_DIR / f"asr_{audio_path.stem}.wav"
            run_cmd([
                "ffmpeg", "-y", "-i", str(audio_path),
                "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", str(wav16),
            ])
            with wave.open(str(wav16), "rb") as wf:
                raw_pcm = wf.readframes(wf.getnframes())
            audio_arr = np.frombuffer(raw_pcm, dtype=np.int16).astype(np.float32) / 32768.0
            kwargs: Dict[str, Any] = {
                "word_timestamps": True,
                "vad_filter": False,
                "beam_size": 1,
            }
            if has_devanagari:
                kwargs["language"] = "hi"
            segs, _ = whisper_model.transcribe(audio_arr, **kwargs)
            asr_words: List[Tuple[str, float, float]] = []
            for seg in segs:
                for w in (seg.words or []):
                    w_txt = (w.word or "").strip()
                    if w_txt:
                        asr_words.append((w_txt, float(w.start), float(w.end)))
            if asr_words:
                words = _align_tokens_dp(tokens, asr_words, total_dur)
        except Exception as exc:
            print(f"[whisper] Batch align fallback ({exc})", file=sys.stderr)

    if words is None:
        weights = _token_weights(tokens)
        w_sum = sum(weights) or 1.0
        cur = 0.0
        words = []
        for tok, wt in zip(tokens, weights):
            dur = (wt / w_sum) * total_dur
            words.append({"text": tok, "startSec": round(cur, 3), "endSec": round(cur + max(dur, 0.05), 3)})
            cur += dur

    # Map beat boundaries & snap to nearest acoustic silence valley
    valleys = detect_silence_valleys(audio_path)
    first_word_idx_for_beat: Dict[int, int] = {}
    last_word_idx_for_beat: Dict[int, int] = {}
    for w_idx, (b_idx, _) in enumerate(tagged_tokens):
        if b_idx not in first_word_idx_for_beat:
            first_word_idx_for_beat[b_idx] = w_idx
        last_word_idx_for_beat[b_idx] = w_idx

    beat_char_weights = [
        float(max(1, len(re.sub(r"\s+", "", txt or ""))))
        for _, txt in beat_texts
    ]
    cw_sum = sum(beat_char_weights) or float(len(beat_texts))
    est_durs = [(cw / cw_sum) * total_dur for cw in beat_char_weights]
    min_durs = [max(1.70, d * 0.72) for d in est_durs]
    min_sum = sum(min_durs)
    if min_sum > total_dur * 0.90 and min_sum > 0:
        scale_m = (total_dur * 0.90) / min_sum
        min_durs = [m * scale_m for m in min_durs]

    beat_starts: List[float] = [0.0]
    for pos in range(1, len(beat_texts)):
        prev_b = beat_texts[pos - 1][0]
        cur_b = beat_texts[pos][0]
        prev_w_idx = last_word_idx_for_beat.get(prev_b)
        cur_w_idx = first_word_idx_for_beat.get(cur_b)
        min_prev = min_durs[pos - 1]
        min_rem = sum(min_durs[pos:])
        lo = beat_starts[-1] + min_prev
        hi = max(lo, total_dur - min_rem)
        if prev_w_idx is not None and cur_w_idx is not None:
            t_mid = (words[prev_w_idx]["endSec"] + words[cur_w_idx]["startSec"]) / 2.0
            # Snap to silence valley within +-0.45s
            best_v = None
            best_dist = 0.45
            for v in valleys:
                d = abs(v - t_mid)
                if d < best_dist and lo <= v <= hi:
                    best_dist = d
                    best_v = v
            raw_bound = best_v if best_v is not None else t_mid
        else:
            raw_bound = sum(est_durs[:pos])

        bound = max(lo, min(hi, raw_bound))
        beat_starts.append(round(bound, 3))

    return words, beat_starts


def _srt_ts(sec: float) -> str:
    s = max(0.0, float(sec))
    h, rem = divmod(s, 3600.0)
    m, sec_rem = divmod(rem, 60.0)
    whole = int(sec_rem)
    ms = int(round((sec_rem - whole) * 1000))
    if ms >= 1000:
        whole += 1
        ms -= 1000
    return f"{int(h):02d}:{int(m):02d}:{whole:02d},{ms:03d}"


def write_srt(
    words: List[Dict[str, Any]],
    out_srt: Path,
    chunk_size: int = 6,
    beat_starts: Optional[List[float]] = None,
) -> None:
    """Write beat-safe subtitles (max chunk_size words per cue, never crossing beat boundaries)."""
    out_srt.parent.mkdir(parents=True, exist_ok=True)
    blocks: List[str] = []
    idx = 1

    if not words:
        out_srt.write_text("", encoding="utf-8")
        return

    bounds = sorted(beat_starts) if beat_starts else []

    def _beat_id_for_sec(t: float) -> int:
        if not bounds:
            return 0
        b_i = 0
        for j, bs in enumerate(bounds):
            if t + 0.04 >= bs:
                b_i = j
            else:
                break
        return b_i

    cur_slice: List[Dict[str, Any]] = []
    cur_bid: Optional[int] = None
    for w in words:
        w_bid = _beat_id_for_sec(float(w["startSec"]))
        if cur_slice and (len(cur_slice) >= chunk_size or w_bid != cur_bid):
            blocks.append(
                f"{idx}\n{_srt_ts(cur_slice[0]['startSec'])} --> {_srt_ts(cur_slice[-1]['endSec'])}\n"
                f"{' '.join(x['text'] for x in cur_slice)}\n"
            )
            idx += 1
            cur_slice = []
        cur_slice.append(w)
        cur_bid = w_bid

    if cur_slice:
        blocks.append(
            f"{idx}\n{_srt_ts(cur_slice[0]['startSec'])} --> {_srt_ts(cur_slice[-1]['endSec'])}\n"
            f"{' '.join(x['text'] for x in cur_slice)}\n"
        )
    out_srt.write_text("\n".join(blocks), encoding="utf-8")


# ---------------------------------------------------------------------------
# 3. Quota-Safe Metadata Blocklist + Single-Call Multi-Thumbnail Vision + Smart rembg
# ---------------------------------------------------------------------------

METADATA_BLOCKLIST = {
    "bitcoin",
    "crypto",
    "cryptocurrency",
    "blockchain",
    "ethereum",
    "btc",
    "nft",
    "deutsche",
    "euro",
    "eur",
    "dollar",
    "usd",
    "casino",
    "gambling",
    "poker",
    "cartoon",
    "clipart",
    "vector",
    "3d render",
}


def is_metadata_blocked(meta_text: str, allowed_context: str) -> Optional[str]:
    low_meta = f" {(meta_text or '').lower()} "
    low_ctx = (allowed_context or "").lower()
    for term in METADATA_BLOCKLIST:
        if " " in term:
            if term in low_meta and term not in low_ctx:
                return term
        elif re.search(rf"\b{re.escape(term)}\b", low_meta) and term not in low_ctx:
            return term
    return None


def build_query_variants(query: str) -> List[str]:
    clean = re.sub(r"[^\w\s-]", " ", query or "").strip()
    words = [w for w in clean.split() if w]
    if not words:
        return []
    stop = {"in", "on", "of", "with", "and", "the", "a", "an", "for", "to", "from", "closeup", "scanning"}
    core = [w for w in words if w.lower() not in stop] or words
    variants: List[str] = [" ".join(words)]
    if len(core) > 3:
        variants.append(" ".join(core[:3]))
    if len(core) > 2:
        variants.append(" ".join(core[:2]))
    if len(core) >= 2 and " ".join(core[-2:]) not in variants:
        variants.append(" ".join(core[-2:]))
    out: List[str] = []
    for v in variants:
        if v and v not in out:
            out.append(v)
    return out


def http_get_json(url: str, referer: Optional[str] = None, user_agent: str = BROWSER_USER_AGENT) -> Optional[dict]:
    headers = {"User-Agent": user_agent, "Accept": "application/json,text/plain,*/*"}
    if referer:
        headers["Referer"] = referer
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        print(f"[http-json] {url.split('?')[0]} warning: {exc}", file=sys.stderr)
        return None


def _valid_payload_for_kind(data: bytes, content_type: str, expected_kind: Optional[str]) -> bool:
    ct = (content_type or "").lower()
    if "text/html" in ct or "application/json" in ct or "text/plain" in ct:
        return False
    head = data[:64]
    if head.lstrip().startswith((b"<!DOCTYPE", b"<html", b"<HTML", b"{")):
        return False
    if expected_kind == "video":
        if ct and not (ct.startswith("video/") or "octet-stream" in ct):
            return False
        return (b"ftyp" in head) or head.startswith(b"\x1a\x45\xdf\xa3") or head.startswith(b"RIFF")
    if expected_kind == "image":
        if "svg" in ct:
            return False
        if ct and not (ct.startswith("image/") or "octet-stream" in ct):
            return False
        return True
    return True


def fetch_bytes(
    url: str,
    min_bytes: int = 1000,
    referer: Optional[str] = None,
    expected_kind: Optional[str] = None,
    user_agent: str = BROWSER_USER_AGENT,
) -> Optional[bytes]:
    headers = {"User-Agent": user_agent, "Accept": "*/*"}
    if referer:
        headers["Referer"] = referer
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            ct = resp.headers.get("Content-Type", "")
            data = resp.read()
        if len(data) < min_bytes or not _valid_payload_for_kind(data, ct, expected_kind):
            return None
        return data
    except Exception:
        return None


def download_file(
    url: str,
    dest: Path,
    min_bytes: int = 2000,
    referer: Optional[str] = None,
    expected_kind: Optional[str] = None,
    user_agent: str = BROWSER_USER_AGENT,
) -> bool:
    data = fetch_bytes(url, min_bytes=min_bytes, referer=referer, expected_kind=expected_kind, user_agent=user_agent)
    if data is None:
        return False
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return True


def _save_webp_from_file(src_path: Path, out_webp: Path) -> bool:
    try:
        with Image.open(src_path) as im:
            if min(im.size) < 400:
                return False
            im = im.convert("RGB")
            im.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
            out_webp.parent.mkdir(parents=True, exist_ok=True)
            im.save(out_webp, format="WEBP", quality=90)
        return out_webp.exists() and out_webp.stat().st_size > 2000
    except Exception:
        return False


def fetch_pixabay_1080p_broll(query: str, out_mp4: Path, pixabay_keys: List[str], allowed_ctx: str) -> Optional[Dict[str, str]]:
    if not pixabay_keys or not query:
        return None
    for q_var in build_query_variants(query):
        q = urllib.parse.quote_plus(q_var)
        for key in pixabay_keys:
            url = f"https://pixabay.com/api/videos/?key={urllib.parse.quote(key)}&q={q}&per_page=8&safesearch=true"
            data = http_get_json(url, referer="https://pixabay.com/")
            if not data or not data.get("hits"):
                continue
            for hit in data["hits"]:
                if is_metadata_blocked(f"{hit.get('tags', '')} {hit.get('pageURL', '')}", allowed_ctx):
                    continue
                videos = hit.get("videos") or {}
                candidates = []
                for tier in ("medium", "large", "small"):
                    cand = videos.get(tier) or {}
                    vurl = cand.get("url")
                    if vurl:
                        w = int(cand.get("width") or 0)
                        candidates.append((0 if w >= 1280 else 1, -w, vurl))
                candidates.sort()
                for _, _, vurl in candidates:
                    raw_dl = TMP_DIR / f"{out_mp4.stem}_raw.mp4"
                    if not download_file(vurl, raw_dl, min_bytes=50_000, referer="https://pixabay.com/", expected_kind="video"):
                        raw_dl.unlink(missing_ok=True)
                        continue
                    try:
                        out_mp4.parent.mkdir(parents=True, exist_ok=True)
                        run_cmd([
                            "ffmpeg", "-y", "-i", str(raw_dl),
                            "-t", "10",
                            "-vf", "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080",
                            "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-g", "15",
                            "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", str(out_mp4),
                        ])
                        raw_dl.unlink(missing_ok=True)
                        if out_mp4.exists() and ffprobe_duration(out_mp4) > 0.5:
                            return {
                                "source": "Pixabay Video",
                                "author": str(hit.get("user") or "Pixabay Creator"),
                                "url": str(hit.get("pageURL") or "https://pixabay.com/"),
                                "license": "Pixabay Content License (Free for commercial use, no attribution required)",
                            }
                    except Exception:
                        raw_dl.unlink(missing_ok=True)
                        out_mp4.unlink(missing_ok=True)
    return None


def gather_photo_candidates(
    query: str,
    pixabay_keys: List[str],
    allowed_ctx: str,
    max_candidates: int = 4,
) -> List[Dict[str, str]]:
    """Gather up to 4 clean non-blocklisted photo candidates with small preview URLs for Vision scoring."""
    candidates: List[Dict[str, str]] = []
    seen_urls: set[str] = set()

    def add_cand(c: Dict[str, str]) -> bool:
        if len(candidates) >= max_candidates:
            return False
        full_u = c["full_url"]
        if full_u in seen_urls:
            return True
        blocked = is_metadata_blocked(f"{c.get('meta', '')} {full_u}", allowed_ctx)
        if blocked:
            print(f"[blocklist] Rejected '{query}' candidate ({blocked}): {c.get('meta', '')[:60]}")
            return True
        seen_urls.add(full_u)
        candidates.append(c)
        return len(candidates) < max_candidates

    for q_var in build_query_variants(query):
        if len(candidates) >= max_candidates:
            break
        q = urllib.parse.quote_plus(q_var)

        # 1. Pixabay Photos
        for key in pixabay_keys:
            if len(candidates) >= max_candidates:
                break
            url = (
                f"https://pixabay.com/api/?key={urllib.parse.quote(key)}&q={q}"
                "&image_type=photo&orientation=horizontal&per_page=8&safesearch=true&min_width=800"
            )
            data = http_get_json(url, referer="https://pixabay.com/")
            for hit in (data or {}).get("hits", []):
                full_u = hit.get("largeImageURL") or hit.get("webformatURL")
                thumb_u = hit.get("webformatURL") or hit.get("previewURL") or full_u
                if not full_u:
                    continue
                if not add_cand({
                    "full_url": full_u,
                    "thumb_url": thumb_u,
                    "referer": "https://pixabay.com/",
                    "ua": BROWSER_USER_AGENT,
                    "meta": str(hit.get("tags") or ""),
                    "source": "Pixabay Photo",
                    "author": str(hit.get("user") or "Pixabay Creator"),
                    "url": str(hit.get("pageURL") or "https://pixabay.com/"),
                    "license": "Pixabay Content License (Free for commercial use, no attribution required)",
                }):
                    break

        # 2. Openverse
        if len(candidates) < max_candidates:
            ov = http_get_json(f"https://api.openverse.org/v1/images/?q={q}&page_size=6&mature=false")
            for item in (ov or {}).get("results", []):
                full_u = item.get("url")
                if not full_u or full_u.lower().endswith(".svg"):
                    continue
                thumb_u = item.get("thumbnail") or full_u
                if not add_cand({
                    "full_url": full_u,
                    "thumb_url": thumb_u,
                    "referer": "",
                    "ua": BROWSER_USER_AGENT,
                    "meta": f"{item.get('title', '')} {' '.join(t.get('name', '') for t in (item.get('tags') or []))}",
                    "source": "Openverse",
                    "author": str(item.get("creator") or "Unknown"),
                    "url": str(item.get("foreign_landing_url") or full_u),
                    "license": str(item.get("license") or "CC").upper(),
                }):
                    break

        # 3. Wikimedia Commons
        if len(candidates) < max_candidates:
            wm_url = (
                "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
                f"&gsrnamespace=6&gsrsearch={q}&gsrlimit=6&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480&format=json"
            )
            wm = http_get_json(wm_url, user_agent=USER_AGENT)
            pages = (wm or {}).get("query", {}).get("pages", {})
            for pg in pages.values():
                infos = pg.get("imageinfo") or []
                if not infos:
                    continue
                full_u = infos[0].get("url")
                if not full_u or full_u.lower().endswith(".svg"):
                    continue
                thumb_u = infos[0].get("thumburl") or full_u
                meta = infos[0].get("extmetadata") or {}
                lic = (meta.get("LicenseShortName") or {}).get("value", "CC BY-SA / Public Domain")
                art = re.sub(r"<[^>]+>", "", (meta.get("Artist") or {}).get("value", "Wikimedia Contributor"))
                desc = re.sub(r"<[^>]+>", "", (meta.get("ImageDescription") or {}).get("value", ""))
                if not add_cand({
                    "full_url": full_u,
                    "thumb_url": thumb_u,
                    "referer": "",
                    "ua": USER_AGENT,
                    "meta": f"{pg.get('title', '')} {desc[:160]}",
                    "source": "Wikimedia Commons",
                    "author": art.strip(),
                    "url": full_u,
                    "license": str(lic),
                }):
                    break

    return candidates


_VISION_503_STREAK = 0


def score_candidates_with_vision(
    candidates: List[Dict[str, str]],
    doc_title: str,
    beat_narration: str,
    query: str,
    gemini_keys: List[str],
) -> Tuple[Optional[int], bool]:
    """
    One single multimodal Gemini 3.5 Flash-Lite call scoring up to 4 small preview thumbnails.
    Includes a 503 overload circuit-breaker so repeated service spikes fail fast to heuristic scoring.
    """
    global _VISION_503_STREAK
    if not candidates:
        return None, False

    thumb_parts: List[Tuple[int, str, str]] = []  # (orig_idx, mime, b64)
    try:
        from PIL import Image  # type: ignore
    except Exception:
        Image = None

    for idx, c in enumerate(candidates):
        raw = fetch_bytes(c["thumb_url"], min_bytes=1000, referer=c["referer"] or None, expected_kind="image", user_agent=c["ua"])
        if not raw:
            continue
        norm_bytes = raw
        mime = "image/png" if raw[:4] == b"\x89PNG" else "image/jpeg"
        if Image is not None:
            try:
                import io
                with Image.open(io.BytesIO(raw)) as im:
                    im = im.convert("RGB")
                    if im.width > 512:
                        nh = max(1, round(im.height * (512 / im.width)))
                        im = im.resize((512, nh))
                    buf = io.BytesIO()
                    im.save(buf, format="JPEG", quality=82)
                    norm_bytes = buf.getvalue()
                    mime = "image/jpeg"
            except Exception:
                continue
        thumb_parts.append((idx, mime, base64.b64encode(norm_bytes).decode("ascii")))

    if not thumb_parts or not gemini_keys or _VISION_503_STREAK >= 2:
        return 0, False

    prompt = (
        f"You are selecting 1 photo for an investigative documentary frame.\n"
        f"Episode: {doc_title}\n"
        f"Narration: {beat_narration}\n"
        f"Search query: {query}\n"
        f"Evaluate the {len(thumb_parts)} candidate images (0-indexed in order). Reject any with watermarks, "
        f"crypto/bitcoin coins, unrelated foreign bank cards, cartoons, or off-topic subjects.\n"
        f"Set allow_cutout=true ONLY if the best image shows a single cleanly separable foreground subject "
        f"(person, smartphone, payment terminal, card) — NEVER true for skylines, crowds, harbors, or street scenes.\n"
        f'Return STRICT JSON only: {{"best_index": <int 0..{len(thumb_parts)-1} or -1>, "relevance_score": <0-10>, "allow_cutout": <bool>, "reason": "<short>"}}'
    )
    parts: List[Dict[str, Any]] = [{"text": prompt}]
    for _, mime, b64 in thumb_parts:
        parts.append({"inlineData": {"mimeType": mime, "data": b64}})

    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.1},
    }

    for key in gemini_keys[:2]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={key}"
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            txt = body["candidates"][0]["content"]["parts"][0]["text"].strip()
            if txt.startswith("```"):
                txt = re.sub(r"^```(?:json)?\s*|\s*```$", "", txt, flags=re.IGNORECASE | re.DOTALL).strip()
            parsed = json.loads(txt)
            if isinstance(parsed, list):
                parsed = parsed[0] if parsed and isinstance(parsed[0], dict) else {}
            if not isinstance(parsed, dict):
                raise ValueError("Vision JSON payload is not an object")
            raw_idx = parsed.get("best_index")
            raw_score = parsed.get("relevance_score")
            rel_idx = int(raw_idx) if raw_idx is not None else -1
            score = int(raw_score) if raw_score is not None else 0
            allow_cut = bool(parsed.get("allow_cutout", False))
            _VISION_503_STREAK = 0
            print(f"[vision] query='{query}' score={score} idx={rel_idx} cutout={allow_cut} ({parsed.get('reason', '')})")
            if rel_idx < 0 or rel_idx >= len(thumb_parts) or score < 6:
                return None, False
            return thumb_parts[rel_idx][0], allow_cut
        except urllib.error.HTTPError as exc:
            if exc.code == 503:
                _VISION_503_STREAK += 1
            err_snippet = ""
            try:
                err_snippet = exc.read().decode("utf-8", "ignore")[:160].replace("\n", " ")
            except Exception:
                pass
            print(f"[vision] fallback warning (HTTP {exc.code}: {err_snippet})", file=sys.stderr)
            if _VISION_503_STREAK >= 2:
                break
            continue
        except Exception as exc:
            print(f"[vision] fallback warning ({type(exc).__name__})", file=sys.stderr)
            continue

    # Heuristic fallback if Vision API pool is rate-limited
    q_words = [w.lower() for w in query.split() if len(w) >= 3]
    best_i = 0
    best_hits = -1
    for i, c in enumerate(candidates):
        hits = sum(1 for w in q_words if w in c.get("meta", "").lower())
        if hits > best_hits:
            best_hits = hits
            best_i = i
    return best_i, False


def fetch_photo_with_vision(
    query: str,
    out_webp: Path,
    pixabay_keys: List[str],
    gemini_keys: List[str],
    doc_title: str,
    beat_narration: str,
    allowed_ctx: str,
) -> Tuple[Optional[Dict[str, str]], bool]:
    candidates = gather_photo_candidates(query, pixabay_keys, allowed_ctx, max_candidates=4)
    if not candidates:
        return None, False
    chosen_idx, allow_cutout = score_candidates_with_vision(
        candidates, doc_title, beat_narration, query, gemini_keys
    )
    if chosen_idx is None:
        return None, False

    order = [chosen_idx] + [i for i in range(len(candidates)) if i != chosen_idx]
    for i in order:
        c = candidates[i]
        tmp_img = TMP_DIR / f"{out_webp.stem}_cand_{i}"
        if download_file(c["full_url"], tmp_img, min_bytes=10_000, referer=c["referer"] or None, expected_kind="image", user_agent=c["ua"]):
            ok_img = _save_webp_from_file(tmp_img, out_webp)
            tmp_img.unlink(missing_ok=True)
            if ok_img:
                return {
                    "source": c["source"],
                    "author": c["author"],
                    "url": c["url"],
                    "license": c["license"],
                }, (allow_cutout if i == chosen_idx else False)
        tmp_img.unlink(missing_ok=True)
    return None, False


def make_torn_paper_cutout(photo_path: Path, cutout_png: Path, rembg_session: Any) -> bool:
    if not photo_path.exists():
        return False
    try:
        from rembg import remove  # type: ignore

        with Image.open(photo_path) as src:
            fg = remove(src.convert("RGBA"), session=rembg_session)
        alpha = fg.split()[-1]
        if alpha.getbbox() is None:
            return False

        pad = 28
        w, h = fg.size
        canvas = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        a_pad = Image.new("L", canvas.size, 0)
        a_pad.paste(alpha, (pad, pad))

        rim_mask = a_pad.filter(ImageFilter.MaxFilter(25))
        shadow_mask = rim_mask.filter(ImageFilter.GaussianBlur(8))
        shadow = Image.new("RGBA", canvas.size, (17, 24, 39, 0))
        shadow.putalpha(shadow_mask.point(lambda p: int(p * 0.28)))
        canvas.alpha_composite(shadow, (8, 12))

        paper_rim = Image.new("RGBA", canvas.size, (250, 247, 239, 255))
        paper_rim.putalpha(rim_mask)
        canvas.alpha_composite(paper_rim, (0, 0))
        canvas.alpha_composite(fg, (pad, pad))

        cutout_png.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(cutout_png, format="PNG")
        return True
    except Exception as exc:
        print(f"[rembg] Cutout skipped for {photo_path.name}: {exc}", file=sys.stderr)
        return False


# ---------------------------------------------------------------------------
# 4. Master Cinema Suspense Sound Engine (4-Mood BGM + librosa + Zero-Repeat SFX)
# ---------------------------------------------------------------------------

def resolve_vault_dir() -> Optional[Path]:
    candidates = [
        Path(os.environ["VAULT_DIR"]) if os.environ.get("VAULT_DIR") else None,
        ROOT / "vault",
        Path.home() / "youtube master studio" / "master_vault",
    ]
    for c in candidates:
        if c and c.exists():
            return c
    return None


def resolve_vault_audio(candidate: Path, vault: Optional[Path]) -> Optional[Path]:
    p = candidate
    for _ in range(3):
        if not p.exists():
            return None
        if p.is_symlink():
            p = p.resolve()
            continue
        sz = p.stat().st_size
        if sz >= 1024:
            return p
        try:
            rel_target = p.read_text(encoding="utf-8", errors="ignore").strip()
        except Exception:
            return None
        if not rel_target or "\n" in rel_target or len(rel_target) > 260:
            return None
        nxt = p.parent / rel_target
        if not nxt.exists() and vault:
            nxt = vault / rel_target
        p = nxt
    return p if p.exists() and p.stat().st_size >= 1024 else None


def _episode_seed() -> str:
    """Stable per-episode seed so every episode gets different music while re-renders stay identical."""
    env = os.environ.get("EPISODE_SEED", "").strip()
    if env:
        return env
    try:
        return str(json.loads(BEATS_PATH.read_text(encoding="utf-8")).get("title", "")) or "default"
    except Exception:
        return "default"


def _bgm_blocklist(vault: Optional[Path]) -> List[str]:
    """Names/substrings in vault/bgm_blocklist.json or templates/bgm_blocklist.json are never picked."""
    terms: List[str] = []
    candidates = [ROOT / "templates" / "bgm_blocklist.json"]
    if vault:
        candidates.append(vault / "bgm_blocklist.json")
    for p in candidates:
        try:
            if p.exists():
                data = json.loads(p.read_text(encoding="utf-8"))
                items = data.get("block") if isinstance(data, dict) else data
                terms.extend(str(x).lower() for x in (items or []) if str(x).strip())
        except Exception:
            pass
    return list(dict.fromkeys(terms))


def _audio_seconds(p: Path) -> float:
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
            capture_output=True, text=True, timeout=20,
        ).stdout.strip()
        return float(out)
    except Exception:
        return 0.0


def pick_vault_bgm(vault: Optional[Path], catalog: dict, mood_key: str,
                   seed: str = "", used: Optional[set] = None) -> Optional[Path]:
    """Rotate tracks per episode (seeded), skip blocklisted/duplicate tracks, prefer >=45s duration."""
    import hashlib
    if not vault:
        return None
    blocked = _bgm_blocklist(vault)
    used = used if used is not None else set()
    mood_list = (catalog.get("moods") or {}).get(mood_key) or []
    pool: List[Path] = []
    mood_paths: set[str] = set()
    seen_real: set[str] = set()
    for is_mood, rel in [(True, r) for r in mood_list] + [(False, r) for r in (catalog.get("bgm") or [])]:
        if any(b in str(rel).lower() for b in blocked):
            continue
        resolved = resolve_vault_audio(vault / rel, vault)
        if not resolved:
            continue
        real = str(resolved.resolve())
        if any(b in resolved.name.lower() for b in blocked):
            continue
        if is_mood:
            mood_paths.add(real)
        if real in seen_real:
            continue
        seen_real.add(real)
        pool.append(resolved)
    if not pool:
        return None
    fresh = [p for p in pool if str(p.resolve()) not in used] or pool
    long_enough = [p for p in fresh if _audio_seconds(p) >= 45.0] or fresh
    mood_pool = [p for p in long_enough if str(p.resolve()) in mood_paths]
    cand = mood_pool or long_enough
    h = int(hashlib.sha1(f"{seed}:{mood_key}".encode("utf-8")).hexdigest()[:8], 16)
    pick = cand[h % len(cand)]
    used.add(str(pick.resolve()))
    return pick


def build_4mood_bgm(vault: Optional[Path], catalog: dict, total_sec: float, out_bgm_wav: Path) -> List[float]:
    dur = max(total_sec + 0.8, 2.0)
    act_keys = ["hook_mystery", "rise_corporate", "suspense_crime_tension", "climax_outro"]
    _seed, _used = _episode_seed(), set()
    tracks = [pick_vault_bgm(vault, catalog, k, _seed, _used) for k in act_keys]
    if not any(tracks):
        local_bgm = PUBLIC_DIR / "vault_audio" / "bgm.mp3"
        if local_bgm.exists():
            tracks = [local_bgm, local_bgm, local_bgm, local_bgm]

    built_vault = False
    if any(t is not None for t in tracks):
        try:
            tracks = [t or next(x for x in tracks if x is not None) for t in tracks]
            # Reference rule (GeoLayers / m1 / m2 / m5): <=90s episodes keep ONE cohesive tight groove
            if dur <= 90.0:
                fade_out_st = max(dur - 0.8, 0.2)
                run_cmd([
                    "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(tracks[0]),
                    "-t", f"{dur:.3f}",
                    "-af", f"volume=-21dB,aresample=48000,afade=t=in:st=0:d=0.35,afade=t=out:st={fade_out_st:.3f}:d=0.7",
                    "-ac", "2", str(out_bgm_wav),
                ])
                built_vault = True
                print(f"[bgm] Built single-groove vault BGM ({dur:.2f}s) from: {tracks[0].name}")
            else:
                seg_dur = dur / 4.0
                parts: List[Path] = []
                for idx, tr in enumerate(tracks):
                    seg_wav = TMP_DIR / f"bgm_act_{idx}.wav"
                    run_cmd([
                        "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(tr),
                        "-t", f"{seg_dur + 1.2:.3f}",
                        "-af", "volume=-22dB,aresample=48000",
                        "-ac", "2", str(seg_wav),
                    ])
                    parts.append(seg_wav)

                fade_out_st = max(dur - 0.8, 0.2)
                run_cmd([
                    "ffmpeg", "-y",
                    "-i", str(parts[0]), "-i", str(parts[1]),
                    "-i", str(parts[2]), "-i", str(parts[3]),
                    "-filter_complex",
                    "[0:a][1:a]acrossfade=d=1.0:c1=tri:c2=tri[a01];"
                    "[a01][2:a]acrossfade=d=1.0:c1=tri:c2=tri[a012];"
                    f"[a012][3:a]acrossfade=d=1.0:c1=tri:c2=tri,atrim=0:{dur:.3f},afade=t=in:st=0:d=0.5,afade=t=out:st={fade_out_st:.3f}:d=0.8[aout]",
                    "-map", "[aout]",
                    "-ar", "48000", "-ac", "2", str(out_bgm_wav),
                ])
                built_vault = True
                print(f"[bgm] Built 4-mood vault BGM ({dur:.2f}s) from: {[t.name for t in tracks if t]}")
        except Exception as exc:
            print(f"[bgm] WARNING: Vault BGM fallback ({exc})", file=sys.stderr)
    else:
        print(f"[bgm] WARNING: Missing vault tracks (vault={vault}, tracks={tracks})", file=sys.stderr)

    if not built_vault:
        # Subtle clean rhythmic pulse bed (low-level 65Hz muted pulse + warm air, comma-free ffmpeg expr)
        run_cmd([
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", f"aevalsrc=0.14*sin(2*PI*65*t)*(0.5+0.5*sin(2*PI*1.0*t))*(0.5+0.5*sin(2*PI*1.0*t)):s=48000:d={dur}",
            "-f", "lavfi", "-i", f"anoisesrc=color=pink:sample_rate=48000:duration={dur}",
            "-filter_complex",
            f"[0:a][1:a]amix=inputs=2,lowpass=f=240,afade=t=in:st=0:d=0.4,afade=t=out:st={max(dur-0.7,0.2):.3f}:d=0.7,volume=-24dB[out]",
            "-map", "[out]", "-ac", "2", str(out_bgm_wav),
        ])

    peaks: List[float] = []
    try:
        import librosa  # type: ignore

        y, sr = librosa.load(str(out_bgm_wav), sr=22050, mono=True)
        _, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
        peaks = [round(float(t), 3) for t in librosa.frames_to_time(beat_frames, sr=sr)]
    except Exception as exc:
        print(f"[librosa] Beat extraction fallback ({exc})", file=sys.stderr)
        t = 0.5
        while t < dur:
            peaks.append(round(t, 3))
            t += 0.5
    return peaks


def build_sfx_lookup(vault: Optional[Path], catalog: dict) -> Dict[str, Path]:
    all_sfx: List[Path] = []
    if vault:
        for rel in (catalog.get("sfx") or []):
            resolved = resolve_vault_audio(vault / rel, vault)
            if resolved:
                all_sfx.append(resolved)
    local_va = PUBLIC_DIR / "vault_audio"
    if local_va.exists():
        for p in sorted(local_va.glob("*")):
            if p.is_file() and p.stat().st_size >= 512:
                all_sfx.append(p)

    def find_match(keywords: List[str]) -> Optional[Path]:
        for kw in keywords:
            for p in all_sfx:
                if kw in p.stem.lower() or kw in str(p).lower():
                    return p
        return all_sfx[0] if all_sfx else None

    # Prefer curated/procedural tactile Foley in local vault_audio when present
    local_first = {
        "paper_tear": ["paper_tear", "paper_rip"],
        "page_curl": ["page_curl", "paper_flip", "paper"],
        "page_flip_fast": ["page_flip_fast", "page_curl", "paper_flip"],
        "stamp_slam": ["stamp_slam"],
        "typewriter_tick": ["typewriter_tick", "digital_tick", "tick"],
        "splitflap_clack": ["splitflap_clack", "mechanical_flip", "clock_tick"],
        "clock_tick": ["clock_tick", "splitflap_clack", "tick"],
        "marker_brush": ["marker_brush", "marker_scribble", "marker_swipe"],
        "brush_circle": ["brush_circle", "marker_brush", "marker_swipe"],
        "whip_air_04s": ["whip_air_04s", "soft_swish", "whoosh"],
        "curtain_wipe": ["curtain_wipe", "whip_air_04s", "whoosh"],
        "shutter_snap": ["shutter_snap", "press_camera_shutters", "camera"],
        "geiger_tick": ["geiger_tick", "typewriter_tick", "tick"],
        "glitch_burst": ["glitch_burst", "shutter_snap", "pop"],
        "radar_ping": ["radar_ping", "coin_clink", "click"],
        "coin_clink": ["coin_clink", "stock_bell", "click"],
        "paper_slap": ["page_curl", "page_flip_fast", "paper_rip", "paper"],
        "marker_scritch": ["marker_brush", "brush_circle", "marker_scribble", "pen_scratch"],
        "data_tally_ticks": ["splitflap_clack", "clock_tick", "digital_tick", "tick"],
        "map_ping": ["radar_ping", "coin_clink", "shimmer", "click"],
        "shutter_click": ["shutter_snap", "press_camera_shutters", "camera", "click"],
        "sub_bass_boom": ["sub_pulse_tight", "sub_impact", "cinema_boom", "sub_drop"],
        "heartbeat": ["shock_heartbeat", "heartbeat", "thump"],
        "whoosh": ["whip_air_04s", "curtain_wipe", "soft_swish", "whoosh"],
        "pop": ["pop", "typewriter_tick", "click"],
    }
    out: Dict[str, Path] = {}
    for k, kws in local_first.items():
        src = find_match(kws)
        if src and src.exists():
            wav = TMP_DIR / f"sfx_{k}.wav"
            run_cmd([
                "ffmpeg", "-y", "-i", str(src),
                "-af", "volume=-15dB,aresample=48000",
                "-ac", "2", str(wav),
            ])
            out[k] = wav
    return out


PRAMAN_PLATE_FOLEY = {
    "cover-monolith": "stamp_slam",
    "one-number": "splitflap_clack",
    "exhibit-loupe": "brush_circle",
    "counter-flip": "stamp_slam",
    "money-trail": "coin_clink",
    "redflag-strip": "geiger_tick",
    "scorecard-dna": "splitflap_clack",
    "aapke-liye": "typewriter_tick",
    "geo-atlas": "radar_ping",
    "data-chart": "splitflap_clack",
    "mechanism-cad": "typewriter_tick",
    "timeline-ledger": "clock_tick",
    "dual-ledger": "curtain_wipe",
    "fullbleed-photo": "page_flip_fast",
}
PRAMAN_REVEAL_FOLEY = {
    "rip": "paper_tear",
    "origami": "page_curl",
    "iris": "whip_air_04s",
    "mask-swipe": "whip_air_04s",
    "flash": "glitch_burst",
    "polaroid": "page_flip_fast",
    "curtain-wing": "curtain_wipe",
    "caliper": "shutter_snap",
}
STYLE_DEFAULT_FOLEY = {
    "2.5d": "page_curl",
    "dossier": "page_flip_fast",
    "newswall": "shutter_snap",
    "evidence": "brush_circle",
    "geomap": "radar_ping",
    "network": "geiger_tick",
    "2d": "splitflap_clack",
    "spreadsheet": "typewriter_tick",
    "unitecon": "coin_clink",
    "candlestick": "stamp_slam",
    "chapter": "curtain_wipe",
    "quote": "marker_brush",
    "timeline": "clock_tick",
    "rivalry": "whip_air_04s",
    "archival": "shutter_snap",
    "terminal": "geiger_tick",
    "isometric": "typewriter_tick",
    "saas": "glitch_burst",
    "3d": "whip_air_04s",
    "praman-rekha": "page_curl",
}
FALLBACK_ROTATION = [
    "page_curl", "shutter_snap", "typewriter_tick", "clock_tick",
    "marker_brush", "whip_air_04s", "splitflap_clack", "radar_ping",
    "curtain_wipe", "coin_clink",
]


async def synthesize_all_batches(
    batches: List[List[int]],
    beats: List[Dict[str, Any]],
    gemini_keys: List[str],
    gemini_voice: str,
    edge_voice: str,
    edge_rate: str,
) -> Tuple[List[Path], str]:
    """
    Generate paragraph-batch WAVs with Strict Whole-Episode Single-Voice Lock.
    Never mixes Gemini Achird and Edge-TTS in the same episode.
    """
    batch_wavs: List[Path] = []
    sticky_key_idx = 0
    gemini_ok = bool(gemini_keys)

    if gemini_ok:
        for b_i, beat_indices in enumerate(batches):
            para = join_batch_narration([beats[idx]["narration"] for idx in beat_indices])
            wav_p = TMP_DIR / f"batch_gem_{b_i:03d}.wav"
            ok, sticky_key_idx = generate_gemini_tts_with_backoff(
                para, wav_p, gemini_keys, sticky_key_idx, gemini_voice
            )
            if ok:
                batch_wavs.append(wav_p)
            else:
                print(
                    f"[TTS] Gemini key pool exhausted at batch {b_i + 1}/{len(batches)}. "
                    "Discarding partial Gemini audio and switching ENTIRE episode to edge-tts for single-voice lock.",
                    file=sys.stderr,
                )
                for old in batch_wavs:
                    old.unlink(missing_ok=True)
                batch_wavs = []
                gemini_ok = False
                break

    if gemini_ok and len(batch_wavs) == len(batches):
        return batch_wavs, f"gemini:{gemini_voice}"

    batch_wavs = []
    for b_i, beat_indices in enumerate(batches):
        para = join_batch_narration([beats[idx]["narration"] for idx in beat_indices])
        wav_p = TMP_DIR / f"batch_edge_{b_i:03d}.wav"
        await generate_edge_tts_wav(para, wav_p, edge_voice, edge_rate)
        batch_wavs.append(wav_p)
    return batch_wavs, f"edge-tts:{edge_voice}"


async def run_pipeline() -> None:
    load_dotenv(ROOT / ".env")
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    LOGOS_DIR.mkdir(parents=True, exist_ok=True)
    PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
    CUTOUTS_DIR.mkdir(parents=True, exist_ok=True)
    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    doc = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
    beats: List[Dict[str, Any]] = doc.get("beats", [])
    fps = int(doc.get("fps", 60))
    transition_frames = int(doc.get("transitionFrames", 12))

    if not beats:
        print("[cloud_preprocess] beats.json has 0 beats (Idle slate). Exiting cleanly.")
        return

    # Auto Style Director hook if any beat lacks style or doc.autoRouteStyles is set
    if doc.get("autoRouteStyles") or any(not str(b.get("style") or "").strip() for b in beats):
        try:
            sys.path.insert(0, str(ROOT / "scripts"))
            import style_agent  # type: ignore

            rep = style_agent.run_style_agent(doc, use_ai=bool(os.environ.get("GEMINI_API_KEYS") or os.environ.get("GEMINI_API_KEY")))
            print(f"[cloud_preprocess] Style Agent routed styles: {rep}")
        except Exception as exc:
            print(f"[cloud_preprocess] Style Agent warning ({exc}), keeping existing beat styles", file=sys.stderr)

    for beat in beats:
        beat["narration"] = sanitize_spoken_text(beat.get("narration", ""))

    gemini_keys = parse_key_pool("GEMINI_API_KEYS", "GEMINI_API_KEY")
    pixabay_keys = parse_key_pool("PIXABAY_API_KEYS", "PIXABAY_API_KEY")
    gemini_voice = os.environ.get("GEMINI_TTS_VOICE", "Enceladus").strip() or "Enceladus"
    edge_voice = os.environ.get("EDGE_TTS_VOICE", "hi-IN-MadhurNeural").strip() or "hi-IN-MadhurNeural"
    edge_rate = os.environ.get("EDGE_TTS_RATE", "+3%").strip() or "+3%"

    whisper_model = None
    try:
        from faster_whisper import WhisperModel  # type: ignore

        whisper_model = WhisperModel("small", device="cpu", compute_type="int8")
        print("[whisper] Loaded faster-whisper small (cpu/int8)")
    except Exception as exc:
        print(f"[whisper] Unavailable ({exc}), will use DP proportional fallback", file=sys.stderr)

    # 1 & 2: Gemini 3.8 Flash TTS (1-2 calls/episode) + Hindi Whisper + Silence-Valley Boundary Snap
    batches = group_beats_into_batches(beats, min_beats=1, max_beats=45, max_chars=3500)
    batch_wavs, active_voice_label = await synthesize_all_batches(
        batches, beats, gemini_keys, gemini_voice, edge_voice, edge_rate
    )
    print(f"[TTS] Synthesized {len(batches)} paragraph batches with unified voice: {active_voice_label}")

    all_words: List[Dict[str, Any]] = []
    beat_start_secs: List[float] = [0.0] * len(beats)
    cursor_sec = 0.0

    for beat_indices, batch_wav in zip(batches, batch_wavs):
        b_dur = ffprobe_duration(batch_wav)
        beat_texts = [(b_idx, beats[b_idx]["narration"]) for b_idx in beat_indices]
        b_words, rel_starts = align_batch_with_whisper(whisper_model, beat_texts, batch_wav, b_dur)
        for b_idx, r_st in zip(beat_indices, rel_starts):
            beat_start_secs[b_idx] = round(cursor_sec + r_st, 3)
        for w in b_words:
            all_words.append({
                "text": w["text"],
                "startSec": round(cursor_sec + w["startSec"], 3),
                "endSec": round(cursor_sec + w["endSec"], 3),
            })
        cursor_sec += b_dur

    concat_txt = TMP_DIR / "voice_concat.txt"
    concat_txt.write_text("\n".join(f"file '{p.as_posix()}'" for p in batch_wavs) + "\n", encoding="utf-8")
    voice_raw = TMP_DIR / "voice_raw.wav"
    run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt), "-ar", "48000", "-ac", "2", str(voice_raw)])

    # Broadcast Vocal Chain (no dynaudnorm pumping)
    voice_norm = TMP_DIR / "voice_norm.wav"
    run_cmd([
        "ffmpeg", "-y", "-i", str(voice_raw),
        "-af", "highpass=f=75,acompressor=threshold=-18dB:ratio=2.5:attack=15:release=250,loudnorm=I=-14:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "2", str(voice_norm),
    ])
    total_audio_sec = ffprobe_duration(voice_norm)

    if cursor_sec > 0 and abs(total_audio_sec - cursor_sec) > 0.02:
        ratio = total_audio_sec / cursor_sec
        beat_start_secs = [round(s * ratio, 3) for s in beat_start_secs]
        for w in all_words:
            w["startSec"] = round(w["startSec"] * ratio, 3)
            w["endSec"] = round(w["endSec"] * ratio, 3)

    # Exact transitionUtils.ts mirror -> per-beat transitionMode / transitionFramesOut / durationInFrames
    total_frames, modes, overlaps, durations = compute_synced_beat_frames(
        beats, beat_start_secs, total_audio_sec, fps, transition_frames
    )
    for idx, beat in enumerate(beats):
        beat["transitionMode"] = modes[idx]
        beat["transitionFramesOut"] = overlaps[idx]
        beat["durationInFrames"] = durations[idx]

    doc["audioDurationSec"] = round(total_audio_sec, 3)
    doc["totalFrames"] = int(total_frames)
    doc["captions"] = all_words
    doc["wordTimestamps"] = all_words

    WORD_TS_PATH.write_text(json.dumps(all_words, ensure_ascii=False, indent=2), encoding="utf-8")
    write_srt(all_words, SRT_PATH, chunk_size=6, beat_starts=beat_start_secs)

    # 3: Quota-Safe Vision Asset Intelligence + 35% B-Roll Cap + Smart rembg + CREDITS.md
    credits: List[Dict[str, str]] = []
    max_broll = max(1, math.floor(len(beats) * 0.35))
    broll_used = 0
    videos_requested = 0
    videos_resolved = 0
    photos_requested = 0
    photos_resolved = 0
    cutouts_eligible = 0
    cutouts_resolved = 0

    rembg_session = None
    try:
        from rembg import new_session  # type: ignore

        rembg_session = new_session("u2netp")
        print("[rembg] Initialized u2netp session")
    except Exception as exc:
        print(f"[rembg] Session unavailable ({exc})", file=sys.stderr)

    doc_title = str(doc.get("title") or "")
    for idx, beat in enumerate(beats):
        ra = beat.setdefault("resolvedAssets", {})
        bid = beat.get("id", f"beat_{idx:02d}")
        allowed_ctx = f"{doc_title} {beat.get('hero', '')} {beat.get('narration', '')} {beat.get('imageQuery', '')} {beat.get('videoQuery', '')}"

        entities = beat.get("entities") or []
        if entities and not ra.get("logos"):
            ra["logos"] = [{"slug": str(ent), "path": fetch_entity_logo_svg(str(ent))} for ent in entities[:4]]

        v_query = beat.get("videoQuery")
        if v_query:
            videos_requested += 1
            if ra.get("video") and (PUBLIC_DIR / ra["video"]).exists():
                videos_resolved += 1
            elif broll_used < max_broll:
                out_mp4 = VIDEOS_DIR / f"{bid}_broll.mp4"
                cred = fetch_pixabay_1080p_broll(v_query, out_mp4, pixabay_keys, allowed_ctx)
                if cred:
                    ra["video"] = f"assets/videos/{out_mp4.name}"
                    broll_used += 1
                    videos_resolved += 1
                    credits.append({"beat": bid, "asset": ra["video"], **cred})
                else:
                    print(f"[media-WARN] Beat '{bid}' videoQuery skipped/failed: {v_query!r}", file=sys.stderr)

        i_query = beat.get("imageQuery")
        vision_cutout_ok = False
        if i_query:
            photos_requested += 1
            if ra.get("photo") and (PUBLIC_DIR / ra["photo"]).exists():
                photos_resolved += 1
            else:
                out_webp = PHOTOS_DIR / f"{bid}.webp"
                cred, vision_cutout_ok = fetch_photo_with_vision(
                    i_query, out_webp, pixabay_keys, gemini_keys, doc_title, beat.get("narration", ""), allowed_ctx
                )
                if cred:
                    ra["photo"] = f"assets/photos/{out_webp.name}"
                    photos_resolved += 1
                    credits.append({"beat": bid, "asset": ra["photo"], **cred})
                else:
                    print(f"[media-WARN] Beat '{bid}' imageQuery rejected/unavailable: {i_query!r}", file=sys.stderr)

        # Smart rembg Gate: support dedicated cutoutSrc foregrounds AND verified foreground photos across animated beats
        cutout_source_rel = ra.get("cutoutSrc")
        has_dedicated_cutout_src = bool(cutout_source_rel and (PUBLIC_DIR / cutout_source_rel).exists())
        wants_cutout = (
            beat.get("allowCutout") is not False
            and (
                has_dedicated_cutout_src
                or beat.get("allowCutout") is True
                or (beat.get("style") in {"2.5d", "praman-rekha"} and vision_cutout_ok)
            )
        )
        if wants_cutout and (has_dedicated_cutout_src or ra.get("photo")):
            cutouts_eligible += 1
            if ra.get("cutout") and (PUBLIC_DIR / ra["cutout"]).exists():
                cutouts_resolved += 1
            elif rembg_session is not None:
                src_path = PUBLIC_DIR / (cutout_source_rel if has_dedicated_cutout_src else ra["photo"])
                out_cut = CUTOUTS_DIR / f"{bid}_cutout.png"
                if make_torn_paper_cutout(src_path, out_cut, rembg_session):
                    ra["cutout"] = f"assets/cutouts/{out_cut.name}"
                    cutouts_resolved += 1
        elif beat.get("allowCutout") is False and ra.get("cutout"):
            ra.pop("cutout", None)

    print(
        f"[media] Summary -> Photos: {photos_resolved}/{photos_requested} | "
        f"Cutouts: {cutouts_resolved}/{cutouts_eligible} | "
        f"B-Roll Videos: {videos_resolved}/{videos_requested}"
    )
    if (
        (photos_requested > 0 and photos_resolved == 0)
        or (videos_requested > 0 and videos_resolved == 0)
    ):
        raise RuntimeError(
            "[MEDIA HARD CHECK FAIL] Zero real media resolved! "
            f"photos={photos_resolved}/{photos_requested}, videos={videos_resolved}/{videos_requested}."
        )

    if any(b.get("style") in {"geomap", "satellite-briefing", "map-explainer", "transit-map", "dark-documentary", "praman-rekha"} for b in beats):
        credits.append({
            "beat": "maps",
            "asset": "src/data/worldLandPaths.ts",
            "source": "Natural Earth 110m Land Vectors",
            "author": "Natural Earth",
            "license": "Public Domain (CC0)",
            "url": "https://www.naturalearthdata.com/",
        })

    if credits:
        lines = ["# Third-Party Media Credits\n"]
        for c in credits:
            lines.append(f"- `{c['asset']}` (Beat `{c['beat']}`): **{c['source']}** by {c['author']} — {c['license']} ({c['url']})")
        CREDITS_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    else:
        CREDITS_PATH.write_text("# Third-Party Media Credits\n\nAll visuals rendered procedurally in code or from local verified assets.\n", encoding="utf-8")

    # 4: Master Cinema Suspense Sound Engine
    vault = resolve_vault_dir()
    if not vault or not (vault / "sound_catalog.json").exists():
        local_va = PUBLIC_DIR / "vault_audio"
        if (local_va / "sound_catalog.json").exists():
            vault = local_va
    catalog: dict = {}
    if vault and (vault / "sound_catalog.json").exists():
        catalog = json.loads((vault / "sound_catalog.json").read_text(encoding="utf-8"))

    bgm_wav = TMP_DIR / "bgm_4mood.wav"
    beat_peaks = build_4mood_bgm(vault, catalog, total_audio_sec, bgm_wav)
    BEAT_GRID_PATH.write_text(json.dumps(beat_peaks, indent=2), encoding="utf-8")
    doc["beatGrid"] = beat_peaks

    sfx_lookup = build_sfx_lookup(vault, catalog)

    beat_durs = [
        (beat_start_secs[i + 1] - beat_start_secs[i]) if i < len(beats) - 1 else max(0.2, total_audio_sec - beat_start_secs[i])
        for i in range(len(beats))
    ]

    silence_filters: List[str] = []
    climax_indices: set[int] = set()
    max_climax = max(1, min(3, int(round(total_audio_sec / 30.0)) + 1))
    last_climax_t = -99.0
    for idx, beat in enumerate(beats):
        t_cur = beat_start_secs[idx]
        dp = beat.get("dataPraman") or {}
        praman_plate = dp.get("plate")
        is_turn = idx > 0 and (
            beat.get("style") in {"chapter", "candlestick", "evidence"}
            or beat.get("reactionMood") in {"shock", "warning"}
            or praman_plate in {"counter-flip", "redflag-strip"}
            or dp.get("polarity") == "carbon"
        )
        # Apply crisp 0.28s–0.42s pre-cut silence pocket (m1/m4/m8 documentary rhythm)
        if is_turn or (idx > 0 and beat.get("style") == "praman-rekha"):
            pocket = 0.38 if is_turn else 0.24
            s0 = max(0.0, t_cur - pocket)
            s1 = max(s0 + 0.05, t_cur - 0.02)
            silence_filters.append(f"volume=enable='between(t,{s0:.3f},{s1:.3f})':volume=0.04")
        # Tight sub pulse ONLY on max <=3 well-spaced climax turns (zero riser spam!)
        if is_turn and len(climax_indices) < max_climax and (t_cur - last_climax_t) >= 8.0:
            climax_indices.add(idx)
            last_climax_t = t_cur

    bgm_chain = ",".join(silence_filters) + "," if silence_filters else ""
    ffmpeg_inputs = ["-i", str(voice_norm), "-i", str(bgm_wav)]
    filter_parts = [
        f"[1:a]{bgm_chain}anull[bgm_shaped];[bgm_shaped][0:a]sidechaincompress=threshold=0.015:ratio=7:attack=15:release=320[bgm_ducked]"
    ]
    mix_labels = ["[0:a]", "[bgm_ducked]"]

    in_idx = 2
    last_sfx = ""
    for idx, beat in enumerate(beats):
        t_cur = beat_start_secs[idx]
        if idx > 0:
            dp = beat.get("dataPraman") or {}
            rev = dp.get("reveal")
            plt = dp.get("plate")
            wanted = (
                beat.get("sfx")
                or PRAMAN_REVEAL_FOLEY.get(str(rev or ""))
                or PRAMAN_PLATE_FOLEY.get(str(plt or ""))
                or STYLE_DEFAULT_FOLEY.get(beat.get("style", "2d"), "page_curl")
            )
            if wanted in ("sub_bass_boom", "tension_riser"):
                wanted = "stamp_slam"
            if wanted == last_sfx or wanted not in sfx_lookup:
                for alt in FALLBACK_ROTATION:
                    if alt != last_sfx and alt in sfx_lookup:
                        wanted = alt
                        break
            if wanted in sfx_lookup:
                last_sfx = wanted
                ffmpeg_inputs.extend(["-i", str(sfx_lookup[wanted])])
                d_ms = max(0, int(max(0.0, t_cur - 0.06) * 1000))
                lbl = f"[sfx{in_idx}]"
                filter_parts.append(f"[{in_idx}:a]adelay={d_ms}|{d_ms},volume=0.82{lbl}")
                mix_labels.append(lbl)
                in_idx += 1

        climax_cue = "sub_pulse_tight" if "sub_pulse_tight" in sfx_lookup else "sub_bass_boom"
        if idx in climax_indices and climax_cue in sfx_lookup:
            ffmpeg_inputs.extend(["-i", str(sfx_lookup[climax_cue])])
            b_ms = int(t_cur * 1000)
            lbl = f"[sfx{in_idx}]"
            filter_parts.append(f"[{in_idx}:a]adelay={b_ms}|{b_ms},volume=0.78{lbl}")
            mix_labels.append(lbl)
            in_idx += 1

    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[master]"
    )
    run_cmd([
        "ffmpeg", "-y", *ffmpeg_inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", "[master]", "-ar", "48000", "-ac", "2", "-b:a", "192k", str(MASTER_AUDIO_PATH),
    ])

    BEATS_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"[cloud_preprocess] Done ({active_voice_label}): {total_audio_sec:.2f}s ({total_frames} frames), "
        f"{len(all_words)} words, {len(beat_peaks)} beat peaks, {len(beat_durs)} beats synced."
    )


if __name__ == "__main__":
    asyncio.run(run_pipeline())
