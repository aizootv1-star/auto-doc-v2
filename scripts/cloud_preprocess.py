#!/usr/bin/env python3
"""
V6 Cloud AI Pre-Processor (scripts/cloud_preprocess.py)
Runs on GitHub Cloud PC (Job 1: ai-preprocess) or locally for testing.

1. Sticky 8-Key Gemini 'Achird' TTS (with edge-tts fallback)
2. Standalone faster-whisper ('small') + DP token aligner -> word_timestamps.json, subtitles.srt, synced beats.json
3. Smart Real Media + Pixabay 1080p B-Roll (15-20% atmospheric cap) + rembg torn-paper cutouts + CREDITS.md
4. 4-Mood Dynamic BGM crossfade + librosa beat_grid.json + Zero-Repeat Foley Matrix + 3s Riser -> 0.45s Silence -> Boom + -14 LUFS Master
"""

from __future__ import annotations

import asyncio
import base64
import difflib
import io
import json
import math
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageDraw, ImageFilter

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


BRAND_META: Dict[str, Tuple[str, str]] = {
    "hm": ("handm", "E50010"),
    "aws": ("amazonwebservices", "FF9900"),
    "amazonaws": ("amazonwebservices", "FF9900"),
    "visa": ("visa", "1A1F71"),
    "mastercard": ("mastercard", "EB001B"),
    "upi": ("upi", "097939"),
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
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n'
        '  <polygon points="18,12 40,32 18,52 26,32" fill="#097939"/>\n'
        '  <polygon points="30,12 52,32 30,52 38,32" fill="#FF7F00"/>\n'
        '</svg>\n'
    ),
}


def sanitize_svg_xml(svg_txt: str) -> str:
    return re.sub(r"&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)", "&amp;", svg_txt)


def fetch_entity_logo_svg(slug: str) -> str:
    safe_slug = re.sub(r"[^a-z0-9_-]", "", slug.lower()) or "brand"
    LOGOS_DIR.mkdir(parents=True, exist_ok=True)
    out_svg = LOGOS_DIR / f"{safe_slug}.svg"
    if safe_slug in CUSTOM_BRAND_SVGS:
        out_svg.write_text(CUSTOM_BRAND_SVGS[safe_slug], encoding="utf-8")
        return f"assets/logos/{safe_slug}.svg"
    if out_svg.exists() and out_svg.stat().st_size > 80:
        cleaned = sanitize_svg_xml(out_svg.read_text(encoding="utf-8", errors="ignore"))
        if "<svg" in cleaned.lower():
            out_svg.write_text(cleaned, encoding="utf-8")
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
# 1. Sticky Gemini Achird TTS + edge-tts fallback
# ---------------------------------------------------------------------------

def generate_gemini_tts_chunk(text: str, out_mp3: Path, api_key: str, voice: str = "Achird") -> bool:
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}
            },
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        part = body["candidates"][0]["content"]["parts"][0]["inlineData"]
        pcm_bytes = base64.b64decode(part["data"])
        mime = (part.get("mimeType") or "").lower()
        rate_m = re.search(r"rate=(\d+)", mime)
        sr = int(rate_m.group(1)) if rate_m else 24000

        tmp_wav = out_mp3.with_suffix(".raw.wav")
        with wave.open(str(tmp_wav), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(pcm_bytes)

        run_cmd([
            "ffmpeg", "-y", "-i", str(tmp_wav),
            "-af", "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,aresample=48000",
            "-ac", "1", "-b:a", "192k", str(out_mp3),
        ])
        tmp_wav.unlink(missing_ok=True)
        return out_mp3.exists() and out_mp3.stat().st_size > 1500
    except urllib.error.HTTPError as exc:
        print(f"[TTS] Gemini chunk warning: HTTPError {exc.code}", file=sys.stderr)
        return False
    except Exception as exc:
        print(f"[TTS] Gemini chunk warning: {type(exc).__name__}", file=sys.stderr)
        return False


async def generate_edge_tts_chunk(text: str, out_mp3: Path, voice: str = "hi-IN-MadhurNeural", rate: str = "+3%") -> None:
    import edge_tts  # type: ignore

    for attempt in range(1, 5):
        try:
            comm = edge_tts.Communicate(text, voice=voice, rate=rate)
            raw_mp3 = out_mp3.with_suffix(".edge.mp3")
            await comm.save(str(raw_mp3))
            run_cmd([
                "ffmpeg", "-y", "-i", str(raw_mp3),
                "-af", "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,aresample=48000",
                "-ac", "1", "-b:a", "192k", str(out_mp3),
            ])
            raw_mp3.unlink(missing_ok=True)
            return
        except Exception as exc:
            print(f"[edge-tts] Attempt {attempt}/4 failed: {exc}", file=sys.stderr)
            await asyncio.sleep(1.5 * attempt)
    raise RuntimeError("edge-tts failed after 4 attempts")


# ---------------------------------------------------------------------------
# 2. Standalone faster-whisper + DP Word Alignment + SRT Generator
# ---------------------------------------------------------------------------

def _token_weights(tokens: List[str]) -> List[float]:
    return [float(max(1, len(re.sub(r"[^\w]", "", t)))) for t in tokens]


def _align_tokens_dp(
    tokens: List[str],
    asr_words: List[Tuple[str, float, float]],
    total_dur: float,
) -> List[Dict[str, Any]]:
    """Align recognized spoken words onto exact script tokens via SequenceMatcher (ported standalone)."""
    if not tokens:
        return []
    norm = lambda s: re.sub(r"[^\w]", "", s.lower())
    ref_norm = [norm(t) for t in tokens]
    asr_norm = [norm(w) for w, _, _ in asr_words]
    sm = difflib.SequenceMatcher(None, ref_norm, asr_norm, autojunk=False)

    assigned: List[Optional[Tuple[float, float]]] = [None] * len(tokens)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                _, st, en = asr_words[j1 + k]
                assigned[i1 + k] = (st, max(st + 0.05, en))
        elif tag == "replace" and j2 > j1 and i2 > i1:
            span_st = asr_words[j1][1]
            span_en = max(span_st + 0.08, asr_words[j2 - 1][2])
            sub_toks = tokens[i1:i2]
            weights = _token_weights(sub_toks)
            w_sum = sum(weights) or 1.0
            cur = span_st
            for k, wt in enumerate(weights):
                dur = (wt / w_sum) * (span_en - span_st)
                en = span_en if k == len(weights) - 1 else (cur + dur)
                assigned[i1 + k] = (cur, max(cur + 0.04, en))
                cur = en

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


def align_chunk_with_whisper(
    whisper_model: Any,
    script_text: str,
    audio_path: Path,
    total_dur: float,
) -> List[Dict[str, Any]]:
    tokens = [t for t in script_text.split() if t]
    if not tokens:
        return []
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
            segs, _ = whisper_model.transcribe(
                audio_arr,
                word_timestamps=True,
                vad_filter=True,
                beam_size=1,
            )
            asr_words: List[Tuple[str, float, float]] = []
            for seg in segs:
                for w in (seg.words or []):
                    w_txt = (w.word or "").strip()
                    if w_txt:
                        asr_words.append((w_txt, float(w.start), float(w.end)))
            if asr_words:
                return _align_tokens_dp(tokens, asr_words, total_dur)
        except Exception as exc:
            print(f"[whisper] Chunk align fallback ({exc})", file=sys.stderr)

    # Proportional fallback
    weights = _token_weights(tokens)
    w_sum = sum(weights) or 1.0
    cur = 0.0
    out: List[Dict[str, Any]] = []
    for tok, wt in zip(tokens, weights):
        dur = (wt / w_sum) * total_dur
        out.append({"text": tok, "startSec": round(cur, 3), "endSec": round(cur + max(dur, 0.05), 3)})
        cur += dur
    return out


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


def write_srt(words: List[Dict[str, Any]], out_srt: Path, chunk_size: int = 6) -> None:
    out_srt.parent.mkdir(parents=True, exist_ok=True)
    blocks: List[str] = []
    idx = 1
    for i in range(0, len(words), chunk_size):
        sl = words[i : i + chunk_size]
        if not sl:
            continue
        t0 = _srt_ts(sl[0]["startSec"])
        t1 = _srt_ts(sl[-1]["endSec"])
        txt = " ".join(w["text"] for w in sl)
        blocks.append(f"{idx}\n{t0} --> {t1}\n{txt}\n")
        idx += 1
    out_srt.write_text("\n".join(blocks), encoding="utf-8")


# ---------------------------------------------------------------------------
# 3. Pixabay 1080p B-Roll + Real Photo Fetch + rembg Torn-Paper Cutouts
# ---------------------------------------------------------------------------

def build_query_variants(query: str) -> List[str]:
    """Generate full -> 3-word -> 2-word fallback queries so stock APIs always return hits."""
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


def download_file(
    url: str,
    dest: Path,
    min_bytes: int = 2000,
    referer: Optional[str] = None,
    expected_kind: Optional[str] = None,
    user_agent: str = BROWSER_USER_AGENT,
) -> bool:
    dest.parent.mkdir(parents=True, exist_ok=True)
    headers = {"User-Agent": user_agent, "Accept": "*/*"}
    if referer:
        headers["Referer"] = referer
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            ct = resp.headers.get("Content-Type", "")
            data = resp.read()
        if len(data) < min_bytes:
            return False
        if not _valid_payload_for_kind(data, ct, expected_kind):
            print(f"[dl-reject] {url.split('?')[0]} invalid CT={ct!r} bytes={len(data)}", file=sys.stderr)
            return False
        dest.write_bytes(data)
        return True
    except Exception as exc:
        print(f"[dl-err] {url.split('?')[0]}: {exc}", file=sys.stderr)
        return False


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


def fetch_pixabay_1080p_broll(query: str, out_mp4: Path, pixabay_keys: List[str]) -> Optional[Dict[str, str]]:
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
                    if not download_file(
                        vurl,
                        raw_dl,
                        min_bytes=50_000,
                        referer="https://pixabay.com/",
                        expected_kind="video",
                    ):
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


def fetch_pixabay_photo(query: str, out_webp: Path, pixabay_keys: List[str]) -> Optional[Dict[str, str]]:
    if not pixabay_keys or not query:
        return None
    for q_var in build_query_variants(query):
        q = urllib.parse.quote_plus(q_var)
        for key in pixabay_keys:
            url = (
                f"https://pixabay.com/api/?key={urllib.parse.quote(key)}&q={q}"
                "&image_type=photo&orientation=horizontal&per_page=8&safesearch=true&min_width=800"
            )
            data = http_get_json(url, referer="https://pixabay.com/")
            if not data or not data.get("hits"):
                continue
            for hit in data["hits"]:
                img_url = hit.get("largeImageURL") or hit.get("webformatURL")
                if not img_url:
                    continue
                tmp_img = TMP_DIR / f"{out_webp.stem}_px_raw"
                if download_file(
                    img_url,
                    tmp_img,
                    min_bytes=15_000,
                    referer="https://pixabay.com/",
                    expected_kind="image",
                ):
                    ok_img = _save_webp_from_file(tmp_img, out_webp)
                    tmp_img.unlink(missing_ok=True)
                    if ok_img:
                        return {
                            "source": "Pixabay Photo",
                            "author": str(hit.get("user") or "Pixabay Creator"),
                            "url": str(hit.get("pageURL") or "https://pixabay.com/"),
                            "license": "Pixabay Content License (Free for commercial use, no attribution required)",
                        }
                tmp_img.unlink(missing_ok=True)
    return None


def fetch_wikimedia_or_openverse_photo(query: str, out_webp: Path) -> Optional[Dict[str, str]]:
    if not query:
        return None
    for q_var in build_query_variants(query):
        q = urllib.parse.quote_plus(q_var)
        # Try Openverse first (clean CC licensing)
        ov = http_get_json(f"https://api.openverse.org/v1/images/?q={q}&page_size=6&mature=false")
        if ov and ov.get("results"):
            for item in ov["results"]:
                img_url = item.get("url")
                if not img_url or img_url.lower().endswith(".svg"):
                    continue
                tmp_img = TMP_DIR / f"{out_webp.stem}_raw"
                if download_file(img_url, tmp_img, min_bytes=15_000, expected_kind="image"):
                    ok_img = _save_webp_from_file(tmp_img, out_webp)
                    tmp_img.unlink(missing_ok=True)
                    if ok_img:
                        return {
                            "source": "Openverse",
                            "author": str(item.get("creator") or "Unknown"),
                            "url": str(item.get("foreign_landing_url") or img_url),
                            "license": str(item.get("license") or "CC").upper(),
                        }
                tmp_img.unlink(missing_ok=True)

        # Fallback Wikimedia Commons
        wm_url = (
            "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
            f"&gsrnamespace=6&gsrsearch={q}&gsrlimit=6&prop=imageinfo&iiprop=url|extmetadata&format=json"
        )
        wm = http_get_json(wm_url, user_agent=USER_AGENT)
        pages = (wm or {}).get("query", {}).get("pages", {})
        for pg in pages.values():
            infos = pg.get("imageinfo") or []
            if not infos:
                continue
            iurl = infos[0].get("url")
            if not iurl or iurl.lower().endswith(".svg"):
                continue
            tmp_img = TMP_DIR / f"{out_webp.stem}_wm"
            if download_file(iurl, tmp_img, min_bytes=15_000, expected_kind="image"):
                ok_img = _save_webp_from_file(tmp_img, out_webp)
                tmp_img.unlink(missing_ok=True)
                if ok_img:
                    meta = infos[0].get("extmetadata") or {}
                    lic = (meta.get("LicenseShortName") or {}).get("value", "CC BY-SA / Public Domain")
                    art = re.sub(r"<[^>]+>", "", (meta.get("Artist") or {}).get("value", "Wikimedia Contributor"))
                    return {"source": "Wikimedia Commons", "author": art.strip(), "url": iurl, "license": str(lic)}
            tmp_img.unlink(missing_ok=True)
    return None


def fetch_photo_with_fallbacks(query: str, out_webp: Path, pixabay_keys: List[str]) -> Optional[Dict[str, str]]:
    return fetch_pixabay_photo(query, out_webp, pixabay_keys) or fetch_wikimedia_or_openverse_photo(query, out_webp)


def make_torn_paper_cutout(photo_path: Path, cutout_png: Path, rembg_session: Any) -> bool:
    """Use rembg to isolate subject and wrap in a crisp white torn-paper outline + soft drop shadow."""
    if not photo_path.exists():
        return False
    try:
        from rembg import remove  # type: ignore

        with Image.open(photo_path) as src:
            fg = remove(src.convert("RGBA"), session=rembg_session)
        alpha = fg.split()[-1]
        # Skip if foreground mask is nearly empty
        if alpha.getbbox() is None:
            return False

        pad = 28
        w, h = fg.size
        canvas = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        a_pad = Image.new("L", canvas.size, 0)
        a_pad.paste(alpha, (pad, pad))

        # Thick white paper rim + subtle drop shadow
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
    """Resolve symlinks and Windows/Git plain-text symlink stubs in studio-vault-private."""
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
        # Broken git symlink stored as short plain-text relative path
        try:
            rel_target = p.read_text(encoding="utf-8", errors="ignore").strip()
        except Exception:
            return None
        if not rel_target or "\n" in rel_target or len(rel_target) > 260:
            return None
        nxt = (p.parent / rel_target)
        if not nxt.exists() and vault:
            nxt = vault / rel_target
        p = nxt
    return p if p.exists() and p.stat().st_size >= 1024 else None


def pick_vault_bgm(vault: Optional[Path], catalog: dict, mood_key: str) -> Optional[Path]:
    if not vault:
        return None
    mood_list = (catalog.get("moods") or {}).get(mood_key) or []
    for rel in mood_list:
        resolved = resolve_vault_audio(vault / rel, vault)
        if resolved:
            return resolved
    all_bgm = catalog.get("bgm") or []
    for rel in all_bgm:
        resolved = resolve_vault_audio(vault / rel, vault)
        if resolved:
            return resolved
    return None


def build_4mood_bgm(vault: Optional[Path], catalog: dict, total_sec: float, out_bgm_wav: Path) -> List[float]:
    """Crossfade 4 narrative mood BGMs across episode duration and return librosa beat peaks."""
    dur = max(total_sec + 0.8, 2.0)
    act_keys = ["hook_mystery", "rise_corporate", "suspense_crime_tension", "climax_outro"]
    tracks = [pick_vault_bgm(vault, catalog, k) for k in act_keys]

    built_vault = False
    if all(t is not None for t in tracks):
        try:
            seg_dur = dur / 4.0
            parts: List[Path] = []
            for idx, tr in enumerate(tracks):
                seg_wav = TMP_DIR / f"bgm_act_{idx}.wav"
                run_cmd([
                    "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(tr),
                    "-t", f"{seg_dur + 1.2:.3f}",
                    "-af", "volume=-19dB,aresample=48000",
                    "-ac", "2", str(seg_wav),
                ])
                parts.append(seg_wav)

            if seg_dur > 1.5:
                # Smooth 1.0s crossfades across 4 acts (afade merged into filter_complex; never mix with -af)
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
            else:
                run_cmd([
                    "ffmpeg", "-y", "-i", str(parts[0]), "-t", f"{dur:.3f}",
                    "-af", f"afade=t=in:st=0:d=0.3,afade=t=out:st={max(dur-0.5,0.1):.3f}:d=0.5",
                    "-ar", "48000", "-ac", "2", str(out_bgm_wav),
                ])
            built_vault = True
            print(f"[bgm] Built 4-mood vault BGM ({dur:.2f}s) from: {[t.name for t in tracks if t]}")
        except Exception as exc:
            print(f"[bgm] WARNING: Vault 4-mood fallback ({exc})", file=sys.stderr)
    else:
        print(f"[bgm] WARNING: Missing vault tracks (vault={vault}, tracks={tracks})", file=sys.stderr)

    if not built_vault:
        # Clean atmospheric drone fallback
        run_cmd([
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", f"sine=frequency=55:sample_rate=48000:duration={dur}",
            "-f", "lavfi", "-i", f"anoisesrc=color=pink:sample_rate=48000:duration={dur}",
            "-filter_complex",
            f"[0:a]volume=0.25[s];[1:a]lowpass=f=220,volume=0.07[n];[s][n]amix=inputs=2,afade=t=in:st=0:d=0.5,afade=t=out:st={max(dur-0.8,0.2):.3f}:d=0.8,volume=-20dB[out]",
            "-map", "[out]", "-ac", "2", str(out_bgm_wav),
        ])

    # Extract librosa beat peaks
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
    """Map semantic foley names -> best matching WAV/MP3 in vault (with local public/vault_audio fallback)."""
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

    mapping = {
        "paper_slap": find_match(["paper_flip", "paper_rip", "paper"]),
        "marker_scritch": find_match(["marker_scribble", "marker_swipe", "pen_scratch"]),
        "data_tally_ticks": find_match(["mechanical_flip", "digital_tick", "clock_tick", "tick"]),
        "map_ping": find_match(["shimmer", "click", "stock_bell"]),
        "shutter_click": find_match(["press_camera_shutters", "camera", "click"]),
        "sub_bass_boom": find_match(["sub_impact", "cinema_boom", "sub_drop", "hit"]),
        "tension_riser": find_match(["tension_riser", "riser", "whoosh"]),
        "heartbeat": find_match(["shock_heartbeat", "heartbeat", "thump"]),
        "whoosh": find_match(["deep_whoosh", "soft_swish", "whoosh"]),
        "pop": find_match(["pop", "click"]),
    }
    out: Dict[str, Path] = {}
    for k, src in mapping.items():
        if src and src.exists():
            wav = TMP_DIR / f"sfx_{k}.wav"
            run_cmd([
                "ffmpeg", "-y", "-i", str(src),
                "-af", "volume=-15dB,aresample=48000",
                "-ac", "2", str(wav),
            ])
            out[k] = wav
    return out


STYLE_DEFAULT_FOLEY = {
    "2.5d": "paper_slap",
    "dossier": "paper_slap",
    "newswall": "shutter_click",
    "evidence": "shutter_click",
    "geomap": "map_ping",
    "network": "map_ping",
    "2d": "data_tally_ticks",
    "spreadsheet": "data_tally_ticks",
    "unitecon": "data_tally_ticks",
    "candlestick": "sub_bass_boom",
    "chapter": "sub_bass_boom",
    "quote": "marker_scritch",
    "timeline": "paper_slap",
    "rivalry": "whoosh",
    "archival": "shutter_click",
    "terminal": "data_tally_ticks",
    "isometric": "map_ping",
    "saas": "pop",
    "3d": "whoosh",
}
FALLBACK_ROTATION = ["whoosh", "paper_slap", "data_tally_ticks", "marker_scritch", "map_ping", "pop"]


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

    gemini_keys = parse_key_pool("GEMINI_API_KEYS", "GEMINI_API_KEY")
    pixabay_keys = parse_key_pool("PIXABAY_API_KEYS", "PIXABAY_API_KEY")
    gemini_voice = os.environ.get("GEMINI_TTS_VOICE", "Achird").strip() or "Achird"
    edge_voice = os.environ.get("EDGE_TTS_VOICE", "hi-IN-MadhurNeural").strip() or "hi-IN-MadhurNeural"
    edge_rate = os.environ.get("EDGE_TTS_RATE", "+3%").strip() or "+3%"

    # Load faster-whisper once
    whisper_model = None
    try:
        from faster_whisper import WhisperModel  # type: ignore

        whisper_model = WhisperModel("small", device="cpu", compute_type="int8")
        print("[whisper] Loaded faster-whisper small (cpu/int8)")
    except Exception as exc:
        print(f"[whisper] Unavailable ({exc}), will use DP proportional fallback", file=sys.stderr)

    # 1 & 2: Voiceover + Exact Whisper DP Alignment
    sticky_idx = 0
    chunk_files: List[Path] = []
    chunk_durs: List[float] = []
    all_words: List[Dict[str, Any]] = []
    cursor_sec = 0.0

    for idx, beat in enumerate(beats):
        clean_text = sanitize_spoken_text(beat.get("narration", ""))
        beat["narration"] = clean_text
        chunk_mp3 = TMP_DIR / f"voice_{idx:03d}.mp3"

        used_gemini = False
        while sticky_idx < len(gemini_keys):
            if generate_gemini_tts_chunk(clean_text, chunk_mp3, gemini_keys[sticky_idx], gemini_voice):
                used_gemini = True
                break
            sticky_idx += 1

        if not used_gemini:
            await generate_edge_tts_chunk(clean_text, chunk_mp3, edge_voice, edge_rate)

        dur = ffprobe_duration(chunk_mp3)
        chunk_files.append(chunk_mp3)
        chunk_durs.append(dur)

        words = align_chunk_with_whisper(whisper_model, clean_text, chunk_mp3, dur)
        for w in words:
            all_words.append({
                "text": w["text"],
                "startSec": round(cursor_sec + w["startSec"], 3),
                "endSec": round(cursor_sec + w["endSec"], 3),
            })
        cursor_sec += dur

    concat_txt = TMP_DIR / "voice_concat.txt"
    concat_txt.write_text("\n".join(f"file '{p.as_posix()}'" for p in chunk_files) + "\n", encoding="utf-8")
    voice_raw = TMP_DIR / "voice_raw.wav"
    run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt), "-ar", "48000", "-ac", "2", str(voice_raw)])

    voice_norm = TMP_DIR / "voice_norm.wav"
    run_cmd([
        "ffmpeg", "-y", "-i", str(voice_raw),
        "-af", "dynaudnorm=f=150:g=15,loudnorm=I=-14:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "2", str(voice_norm),
    ])
    total_audio_sec = ffprobe_duration(voice_norm)

    # Sync exact frame counts for 12-frame overlap InfiniteWorldCanvas & Gate 5 (0ms A/V sync drift)
    n_beats = len(beats)
    overlap = max(0, n_beats - 1) * transition_frames
    total_frames = math.ceil(total_audio_sec * fps)

    beat_start_secs: List[float] = []
    acc_sec = 0.0
    for d in chunk_durs:
        beat_start_secs.append(acc_sec)
        acc_sec += d

    start_frames = [round(s * fps) for s in beat_start_secs]
    if start_frames:
        start_frames[0] = 0

    raw_frames: List[int] = []
    for idx in range(n_beats):
        if idx < n_beats - 1:
            dur_f = (start_frames[idx + 1] - start_frames[idx]) + transition_frames
        else:
            dur_f = total_frames - start_frames[idx]
        raw_frames.append(max(1, int(dur_f)))

    diff = (total_frames + overlap) - sum(raw_frames)
    if raw_frames and diff != 0:
        raw_frames[-1] = max(1, raw_frames[-1] + diff)

    for beat, f_len in zip(beats, raw_frames):
        beat["durationInFrames"] = int(f_len)

    doc["audioDurationSec"] = round(total_audio_sec, 3)
    doc["totalFrames"] = int(total_frames)
    doc["captions"] = all_words
    doc["wordTimestamps"] = all_words

    WORD_TS_PATH.write_text(json.dumps(all_words, ensure_ascii=False, indent=2), encoding="utf-8")
    write_srt(all_words, SRT_PATH)

    # 3: Smart Real Media + Pixabay 1080p B-Roll (15-20% cap) + rembg Cutouts + CREDITS.md
    credits: List[Dict[str, str]] = []
    max_broll = max(1, math.floor(len(beats) * 0.20))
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

    for idx, beat in enumerate(beats):
        ra = beat.setdefault("resolvedAssets", {})
        bid = beat.get("id", f"beat_{idx:02d}")

        # Fetch entity brand logos (SimpleIcons + XML &amp; sanitizer) if not yet resolved
        entities = beat.get("entities") or []
        if entities and not ra.get("logos"):
            ra["logos"] = [{"slug": str(ent), "path": fetch_entity_logo_svg(str(ent))} for ent in entities[:4]]

        # Cap Pixabay 1080p B-roll strictly to <=20% atmospheric beats
        v_query = beat.get("videoQuery")
        if v_query:
            videos_requested += 1
            if ra.get("video") and (PUBLIC_DIR / ra["video"]).exists():
                videos_resolved += 1
            elif broll_used < max_broll:
                out_mp4 = VIDEOS_DIR / f"{bid}_broll.mp4"
                cred = fetch_pixabay_1080p_broll(v_query, out_mp4, pixabay_keys)
                if cred:
                    ra["video"] = f"assets/videos/{out_mp4.name}"
                    broll_used += 1
                    videos_resolved += 1
                    credits.append({"beat": bid, "asset": ra["video"], **cred})
                else:
                    print(f"[media-ERROR] Beat '{bid}' videoQuery failed: {v_query!r}", file=sys.stderr)

        # Fetch real photo (Pixabay Photos -> Openverse -> Wikimedia) if missing and beat has imageQuery
        i_query = beat.get("imageQuery")
        if i_query:
            photos_requested += 1
            if ra.get("photo") and (PUBLIC_DIR / ra["photo"]).exists():
                photos_resolved += 1
            else:
                out_webp = PHOTOS_DIR / f"{bid}.webp"
                cred = fetch_photo_with_fallbacks(i_query, out_webp, pixabay_keys)
                if cred:
                    ra["photo"] = f"assets/photos/{out_webp.name}"
                    photos_resolved += 1
                    credits.append({"beat": bid, "asset": ra["photo"], **cred})
                else:
                    print(f"[media-ERROR] Beat '{bid}' imageQuery failed: {i_query!r}", file=sys.stderr)

        # Run rembg transparent Vox cutout on hero cutout-friendly beats
        if beat.get("style") in {"2.5d", "dossier", "rivalry", "evidence"} and (i_query or ra.get("photo")):
            cutouts_eligible += 1
            if ra.get("cutout") and (PUBLIC_DIR / ra["cutout"]).exists():
                cutouts_resolved += 1
            elif rembg_session is not None and ra.get("photo"):
                src_photo = PUBLIC_DIR / ra["photo"]
                out_cut = CUTOUTS_DIR / f"{bid}_cutout.png"
                if make_torn_paper_cutout(src_photo, out_cut, rembg_session):
                    ra["cutout"] = f"assets/cutouts/{out_cut.name}"
                    cutouts_resolved += 1

    print(
        f"[media] Summary -> Photos: {photos_resolved}/{photos_requested} | "
        f"Cutouts: {cutouts_resolved}/{cutouts_eligible} | "
        f"B-Roll Videos: {videos_resolved}/{videos_requested}"
    )
    if (
        (photos_requested > 0 and photos_resolved == 0)
        or (videos_requested > 0 and videos_resolved == 0)
        or (rembg_session is not None and cutouts_eligible > 0 and cutouts_resolved == 0)
    ):
        raise RuntimeError(
            "[MEDIA HARD CHECK FAIL] Zero real media resolved! "
            f"photos={photos_resolved}/{photos_requested}, "
            f"cutouts={cutouts_resolved}/{cutouts_eligible}, "
            f"videos={videos_resolved}/{videos_requested}. "
            f"pixabay_keys_count={len(pixabay_keys)}"
        )

    if any(b.get("style") in {"geomap", "satellite-briefing", "map-explainer", "transit-map", "dark-documentary"} for b in beats):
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
    catalog: dict = {}
    if vault and (vault / "sound_catalog.json").exists():
        catalog = json.loads((vault / "sound_catalog.json").read_text(encoding="utf-8"))

    bgm_wav = TMP_DIR / "bgm_4mood.wav"
    beat_peaks = build_4mood_bgm(vault, catalog, total_audio_sec, bgm_wav)
    BEAT_GRID_PATH.write_text(json.dumps(beat_peaks, indent=2), encoding="utf-8")
    doc["beatGrid"] = beat_peaks

    sfx_lookup = build_sfx_lookup(vault, catalog)

    # Twist / Silence Drop windows (3s tension riser + heartbeat -> 0.45s silence drop -> sub_bass_boom)
    silence_filters: List[str] = []
    twist_times: List[float] = []
    t_cur = 0.0
    for idx, beat in enumerate(beats):
        is_twist = idx > 0 and (
            beat.get("style") in {"chapter", "candlestick", "evidence"}
            or beat.get("reactionMood") in {"shock", "warning"}
        )
        if is_twist:
            s0 = max(0.0, t_cur - 0.45)
            s1 = t_cur
            silence_filters.append(f"volume=enable='between(t,{s0:.3f},{s1:.3f})':volume=0.02")
            twist_times.append(t_cur)
        t_cur += chunk_durs[idx]

    bgm_chain = ",".join(silence_filters) + "," if silence_filters else ""
    ffmpeg_inputs = ["-i", str(voice_norm), "-i", str(bgm_wav)]
    filter_parts = [
        f"[1:a]{bgm_chain}anull[bgm_shaped];[bgm_shaped][0:a]sidechaincompress=threshold=0.02:ratio=6:attack=25:release=350[bgm_ducked]"
    ]
    mix_labels = ["[0:a]", "[bgm_ducked]"]

    in_idx = 2
    last_sfx = ""
    t_cur = 0.0
    for idx, beat in enumerate(beats):
        if idx > 0:
            wanted = beat.get("sfx") or STYLE_DEFAULT_FOLEY.get(beat.get("style", "2d"), "whoosh")
            if wanted == last_sfx or wanted not in sfx_lookup:
                for alt in FALLBACK_ROTATION:
                    if alt != last_sfx and alt in sfx_lookup:
                        wanted = alt
                        break
            if wanted in sfx_lookup:
                last_sfx = wanted
                ffmpeg_inputs.extend(["-i", str(sfx_lookup[wanted])])
                d_ms = max(0, int((t_cur - 0.12) * 1000))
                lbl = f"[sfx{in_idx}]"
                filter_parts.append(f"[{in_idx}:a]adelay={d_ms}|{d_ms}{lbl}")
                mix_labels.append(lbl)
                in_idx += 1

        # Twist riser + heartbeat + boom
        if t_cur in twist_times:
            if "tension_riser" in sfx_lookup:
                ffmpeg_inputs.extend(["-i", str(sfx_lookup["tension_riser"])])
                r_ms = max(0, int((t_cur - 3.0) * 1000))
                lbl = f"[sfx{in_idx}]"
                filter_parts.append(f"[{in_idx}:a]adelay={r_ms}|{r_ms},volume=0.85{lbl}")
                mix_labels.append(lbl)
                in_idx += 1
            if "sub_bass_boom" in sfx_lookup:
                ffmpeg_inputs.extend(["-i", str(sfx_lookup["sub_bass_boom"])])
                b_ms = int(t_cur * 1000)
                lbl = f"[sfx{in_idx}]"
                filter_parts.append(f"[{in_idx}:a]adelay={b_ms}|{b_ms},volume=1.1{lbl}")
                mix_labels.append(lbl)
                in_idx += 1

        t_cur += chunk_durs[idx]

    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[master]"
    )
    run_cmd([
        "ffmpeg", "-y", *ffmpeg_inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", "[master]", "-ar", "48000", "-ac", "2", "-b:a", "192k", str(MASTER_AUDIO_PATH),
    ])

    BEATS_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[cloud_preprocess] Done: {total_audio_sec:.2f}s ({total_frames} frames), {len(all_words)} words, {len(beat_peaks)} beat peaks.")


if __name__ == "__main__":
    asyncio.run(run_pipeline())
