#!/usr/bin/env python3
"""
Zero-Crash Asset, Logo & Reaction Fetcher for auto-doc-v2 (100% Free, No API Key).
Downloads real company logos, Wikimedia Commons documentary photos, and generates
expressive situation reaction SVGs locally into public/assets/ for staticFile().
"""

import base64
import html as html_lib
import io
import json
import os
import re
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
ASSETS_DIR = ROOT / "public" / "assets"
LOGOS_DIR = ASSETS_DIR / "logos"
PHOTOS_DIR = ASSETS_DIR / "photos"
VIDEOS_DIR = ASSETS_DIR / "videos"
REACTIONS_DIR = ASSETS_DIR / "reactions"

USER_AGENT = "AutoDocV2/1.0 (https://github.com/aizootv1-star/auto-doc-v2; contact@autodoc.local)"

BRAND_META: Dict[str, Dict[str, str]] = {
    "amazonaws": {"label": "AWS", "color": "FF9900", "sub": "Amazon Web Services"},
    "aws": {"label": "AWS", "color": "FF9900", "sub": "Amazon Web Services"},
    "googlecloud": {"label": "GCP", "color": "4285F4", "sub": "Google Cloud"},
    "google": {"label": "Google", "color": "4285F4", "sub": "Google"},
    "microsoft": {"label": "Azure", "color": "00A4EF", "sub": "Microsoft Cloud"},
    "microsoftazure": {"label": "Azure", "color": "0078D4", "sub": "Microsoft Azure"},
    "nvidia": {"label": "NVIDIA", "color": "76B900", "sub": "NVIDIA"},
    "openai": {"label": "OpenAI", "color": "10A37F", "sub": "OpenAI"},
    "apple": {"label": "Apple", "color": "111827", "sub": "Apple"},
    "meta": {"label": "Meta", "color": "0668E1", "sub": "Meta"},
    "visa": {"label": "VISA", "color": "1A1F71", "sub": "Visa Network"},
    "mastercard": {"label": "Mastercard", "color": "EB001B", "sub": "Mastercard"},
    "razorpay": {"label": "Razorpay", "color": "0C2451", "sub": "Razorpay"},
    "paytm": {"label": "Paytm", "color": "00BAF2", "sub": "Paytm"},
    "upi": {"label": "UPI", "color": "097939", "sub": "Unified Payments"},
    "phonepe": {"label": "PhonePe", "color": "5F259F", "sub": "PhonePe"},
    "stripe": {"label": "Stripe", "color": "635BFF", "sub": "Stripe"},
    "tata": {"label": "TATA", "color": "1D4ED8", "sub": "Tata Trent"},
    "trent": {"label": "TRENT", "color": "1D4ED8", "sub": "Trent Ltd"},
    "zudio": {"label": "ZUDIO", "color": "111827", "sub": "Tata Zudio"},
    "zara": {"label": "ZARA", "color": "111827", "sub": "Inditex Zara"},
    "hm": {"label": "H&M", "color": "E50010", "sub": "H&M India", "simpleicon": "handm"},
}

REACTION_SPECS: Dict[str, Dict[str, str]] = {
    "shock": {
        "bg": "#DC2626",
        "accent": "#FEF08A",
        "title": "MASSIVE SCALE",
        "symbol": "!",
    },
    "secret": {
        "bg": "#1E293B",
        "accent": "#F59E0B",
        "title": "HIDDEN LAYER",
        "symbol": "?",
    },
    "boom": {
        "bg": "#D97706",
        "accent": "#FFFFFF",
        "title": "HYPER GROWTH",
        "symbol": "▲",
    },
    "tech": {
        "bg": "#0284C7",
        "accent": "#E0F2FE",
        "title": "CORE ENGINE",
        "symbol": "⚡",
    },
    "warning": {
        "bg": "#991B1B",
        "accent": "#FCA5A5",
        "title": "CRITICAL ALERT",
        "symbol": "⚠",
    },
}


def http_get_bytes(url: str, timeout: int = 20) -> Optional[bytes]:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status == 200:
                return resp.read()
    except Exception:
        return None
    return None


CUSTOM_BRAND_SVGS: Dict[str, str] = {
    "amazonaws": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="6" y="8" width="52" height="36" rx="10" fill="#FF9900"/>
  <rect x="14" y="16" width="36" height="6" rx="3" fill="#111827"/>
  <rect x="14" y="28" width="24" height="6" rx="3" fill="#111827"/>
  <path d="M12 50 Q32 60 52 48" fill="none" stroke="#FF9900" stroke-width="5" stroke-linecap="round"/>
  <polygon points="55,46 46,45 51,53" fill="#FF9900"/>
</svg>
""",
    "aws": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="6" y="8" width="52" height="36" rx="10" fill="#FF9900"/>
  <rect x="14" y="16" width="36" height="6" rx="3" fill="#111827"/>
  <rect x="14" y="28" width="24" height="6" rx="3" fill="#111827"/>
  <path d="M12 50 Q32 60 52 48" fill="none" stroke="#FF9900" stroke-width="5" stroke-linecap="round"/>
  <polygon points="55,46 46,45 51,53" fill="#FF9900"/>
</svg>
""",
    "microsoft": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="8" y="8" width="22" height="22" rx="3" fill="#F25022"/>
  <rect x="34" y="8" width="22" height="22" rx="3" fill="#7FBA00"/>
  <rect x="8" y="34" width="22" height="22" rx="3" fill="#00A4EF"/>
  <rect x="34" y="34" width="22" height="22" rx="3" fill="#FFB900"/>
</svg>
""",
    "microsoftazure": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <polygon points="34,10 12,52 26,52 38,28" fill="#0078D4"/>
  <polygon points="36,16 52,52 24,52 32,40 42,40" fill="#00A4EF"/>
</svg>
""",
    "upi": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <polygon points="18,12 40,32 18,52 26,32" fill="#097939"/>
  <polygon points="30,12 52,32 30,52 38,32" fill="#FF7F00"/>
</svg>
""",
}


def make_fallback_logo_svg(slug: str) -> str:
    meta = BRAND_META.get(slug.lower(), {})
    label = html_lib.escape(meta.get("label", slug.upper()[:4]))
    color = meta.get("color", "0284C7")
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="6" y="6" width="52" height="52" rx="14" fill="#{color}"/>
  <text x="32" y="40" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="900" fill="#FFFFFF">{label}</text>
</svg>
"""


def _is_valid_svg(raw_text: str) -> bool:
    import xml.etree.ElementTree as ET
    try:
        ET.fromstring(raw_text)
        return "<svg" in raw_text.lower()
    except Exception:
        return False


def fetch_logo(slug: str) -> str:
    safe_slug = re.sub(r"[^a-z0-9_-]", "", slug.lower())
    out_svg = LOGOS_DIR / f"{safe_slug}.svg"

    if safe_slug in CUSTOM_BRAND_SVGS:
        out_svg.write_text(CUSTOM_BRAND_SVGS[safe_slug], encoding="utf-8")
        return f"assets/logos/{safe_slug}.svg"

    if out_svg.exists() and out_svg.stat().st_size > 100:
        existing = out_svg.read_text(encoding="utf-8", errors="ignore")
        if 'viewBox="0 0 240 120"' not in existing and _is_valid_svg(existing):
            return f"assets/logos/{safe_slug}.svg"

    meta = BRAND_META.get(safe_slug, {})
    color = meta.get("color", "0F172A")
    si_slug = meta.get("simpleicon", safe_slug)
    cdn_url = f"https://cdn.simpleicons.org/{si_slug}/{color}"
    raw = http_get_bytes(cdn_url, timeout=15)
    if raw:
        raw_txt = raw.decode("utf-8", errors="ignore")
        if _is_valid_svg(raw_txt):
            out_svg.write_text(raw_txt, encoding="utf-8")
            return f"assets/logos/{safe_slug}.svg"

    out_svg.write_text(make_fallback_logo_svg(safe_slug), encoding="utf-8")
    return f"assets/logos/{safe_slug}.svg"


def make_fallback_photo_svg(query: str) -> str:
    safe_q = re.sub(r"[<>&\"']", "", query)[:42]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#334155" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1280" height="720" fill="#0F172A"/>
  <rect width="1280" height="720" fill="url(#grid)"/>
  <g fill="#1E293B" stroke="#38BDF8" stroke-width="2">
    <rect x="180" y="160" width="180" height="400" rx="8"/>
    <rect x="420" y="120" width="180" height="440" rx="8"/>
    <rect x="660" y="180" width="180" height="380" rx="8"/>
    <rect x="900" y="140" width="180" height="420" rx="8"/>
  </g>
  <g fill="#38BDF8">
    <circle cx="220" cy="210" r="6"/><circle cx="220" cy="250" r="6"/><circle cx="220" cy="290" r="6"/>
    <circle cx="460" cy="170" r="6"/><circle cx="460" cy="210" r="6"/><circle cx="460" cy="250" r="6"/>
    <circle cx="700" cy="230" r="6"/><circle cx="700" cy="270" r="6"/><circle cx="700" cy="310" r="6"/>
    <circle cx="940" cy="190" r="6"/><circle cx="940" cy="230" r="6"/><circle cx="940" cy="270" r="6"/>
  </g>
  <text x="640" y="640" text-anchor="middle" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="#94A3B8">{safe_q}</text>
</svg>
"""


BANNED_PHOTO_TERMS = {
    "portrait", "painting", "grave", "cemetery", "tomb", "monument", "statue",
    "memorial", "grant", "ulysses", "president", "general", "soldier", "historic",
    "18th", "19th", "engraving", "bust", "sketch", "headshot", "selfie", "uniform",
    "war", "battle", "coin", "stamp", "coat_of_arms", "seal_of", "flag_of",
    "drawing", "caricature", "tombstone", "obituary", "funeral", "king", "queen",
}

TECH_FINANCE_TERMS = {
    "server", "data", "center", "datacenter", "rack", "fiber", "optic", "cable",
    "network", "cloud", "computer", "office", "building", "skyline", "terminal",
    "circuit", "chip", "gpu", "modern", "city", "payment", "bank", "fintech",
    "mumbai", "hyderabad", "india", "hardware", "switch", "router", "supercomputer",
}


def _is_valid_tech_photo(title: str, url: str, info: Dict[str, Any]) -> int:
    """Return relevance score (>0) for modern landscape tech/finance photos, or -1 if rejected."""
    w = int(info.get("width") or 0)
    h = int(info.get("height") or 0)
    if w < 800 or h < 450 or h == 0 or (w / h) < 1.2:
        return -1

    ext = info.get("extmetadata") or {}
    desc = str((ext.get("ImageDescription") or {}).get("value", ""))
    cats = str((ext.get("Categories") or {}).get("value", ""))
    obj_name = str((ext.get("ObjectName") or {}).get("value", ""))
    blob = f"{title} {url} {desc} {cats} {obj_name}".lower()
    blob_clean = re.sub(r"<[^>]+>", " ", blob)

    for banned in BANNED_PHOTO_TERMS:
        if re.search(rf"\b{re.escape(banned)}\b", blob_clean) or banned in title.lower():
            return -1

    score = sum(1 for kw in TECH_FINANCE_TERMS if kw in blob_clean)
    return score if score >= 1 else -1


def fetch_wikimedia_photo(beat_id: str, query: str) -> str:
    safe_id = re.sub(r"[^a-zA-Z0-9_-]", "_", beat_id)
    for stale in PHOTOS_DIR.glob(f"{safe_id}.*"):
        stale.unlink(missing_ok=True)

    params = urllib.parse.urlencode({
        "action": "query",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrsearch": f"{query} filetype:bitmap",
        "gsrlimit": "15",
        "prop": "imageinfo",
        "iiprop": "url|mime|size|extmetadata",
        "iiurlwidth": "1280",
        "format": "json",
    })
    api_url = f"https://commons.wikimedia.org/w/api.php?{params}"
    raw_json = http_get_bytes(api_url, timeout=20)
    if raw_json:
        try:
            data = json.loads(raw_json.decode("utf-8"))
            pages = list(data.get("query", {}).get("pages", {}).values())
            candidates: List[tuple[int, str, str]] = []
            for page in pages:
                title = page.get("title", "")
                info_list = page.get("imageinfo", [])
                if not info_list:
                    continue
                info = info_list[0]
                mime = info.get("mime", "")
                if mime not in ("image/jpeg", "image/png"):
                    continue
                img_url = info.get("thumburl") or info.get("url")
                if not img_url:
                    continue
                score = _is_valid_tech_photo(title, img_url, info)
                if score > 0:
                    candidates.append((score, mime, img_url))

            candidates.sort(key=lambda item: item[0], reverse=True)
            for _, mime, img_url in candidates:
                img_bytes = http_get_bytes(img_url, timeout=25)
                if img_bytes and len(img_bytes) > 8000 and _pil_quality_ok(img_bytes):
                    out_file = PHOTOS_DIR / f"{safe_id}.webp"
                    _save_webp_1920(img_bytes, out_file)
                    return f"assets/photos/{safe_id}.webp"
        except Exception:
            pass

    # Fallback 2: Openverse free CC photo API (full query, then 2-word core fallback)
    short_q = " ".join(w for w in query.split() if len(w) > 2)[:40]
    two_words = " ".join(query.split()[:2])
    for ov_q in dict.fromkeys([query, short_q, two_words]):
        if not ov_q.strip():
            continue
        ov_url = f"https://api.openverse.org/v1/images/?q={urllib.parse.quote(ov_q)}&page_size=10"
        ov_raw = http_get_bytes(ov_url, timeout=15)
        if not ov_raw:
            continue
        try:
            ov_data = json.loads(ov_raw.decode("utf-8"))
            for item in ov_data.get("results", []):
                title = (item.get("title") or "").lower()
                if any(bad in title for bad in ("portrait", "painting", "sketch", "watermark", "logo")):
                    continue
                img_url = item.get("url")
                if not img_url:
                    continue
                img_bytes = http_get_bytes(img_url, timeout=20)
                if img_bytes and len(img_bytes) > 8000 and _pil_quality_ok(img_bytes):
                    if ov_q != query and not _gemini_vision_ok(img_bytes, query):
                        continue
                    out_file = PHOTOS_DIR / f"{safe_id}.webp"
                    _save_webp_1920(img_bytes, out_file)
                    return f"assets/photos/{safe_id}.webp"
        except Exception:
            pass

    fallback_svg = PHOTOS_DIR / f"{safe_id}.svg"
    fallback_svg.write_text(make_fallback_photo_svg(query), encoding="utf-8")
    return f"assets/photos/{safe_id}.svg"


def _load_gemini_key() -> str:
    env_p = ROOT / ".env"
    if env_p.exists():
        for line in env_p.read_text(encoding="utf-8").splitlines():
            if line.startswith("GEMINI_API_KEY=") or line.startswith("GEMINI_API_KEYS="):
                val = line.split("=", 1)[1].strip().strip('"').strip("'").split(",")[0].strip()
                if val:
                    return val
    return os.environ.get("GEMINI_API_KEY", "").strip()


def _gemini_vision_ok(img_bytes: bytes, query: str) -> bool:
    """Quota-smart Vision Gate: only called on ambiguous fallback images; fails open on quota error."""
    api_key = _load_gemini_key()
    if not api_key:
        return True
    try:
        with Image.open(io.BytesIO(img_bytes)) as im:
            thumb = im.convert("RGB")
            thumb.thumbnail((512, 512))
            buf = io.BytesIO()
            thumb.save(buf, format="JPEG", quality=75)
            b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        payload = {
            "contents": [{
                "parts": [
                    {"text": f"Does this image match '{query}' cleanly WITHOUT watermarks, blurry text, or random close-up portraits? Reply ONLY YES or NO."},
                    {"inline_data": {"mime_type": "image/jpeg", "data": b64}},
                ]
            }]
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        ans = data["candidates"][0]["content"]["parts"][0]["text"].strip().upper()
        return "NO" not in ans
    except Exception:
        return True


def _pil_quality_ok(img_bytes: bytes) -> bool:
    """Local PIL Smart Quality Gate: >= 800px wide, clean landscape/editorial aspect ratio."""
    try:
        with Image.open(io.BytesIO(img_bytes)) as im:
            w, h = im.size
            if w < 800 or h < 420:
                return False
            ratio = w / max(1, h)
            return 0.75 <= ratio <= 2.6
    except Exception:
        return False


def _save_webp_1920(img_bytes: bytes, out_path: Path) -> None:
    with Image.open(io.BytesIO(img_bytes)) as im:
        im = im.convert("RGB")
        if im.width > 1920:
            new_h = int(im.height * (1920 / im.width))
            im = im.resize((1920, new_h), Image.Resampling.LANCZOS)
        im.save(out_path, format="WEBP", quality=86, method=4)


def fetch_archive_broll(beat_id: str, query: str, duration_sec: float = 5.0) -> Optional[str]:
    """Fetch real CC/public-domain video B-roll from Archive.org and normalize to 1080p 30fps -g 15."""
    safe_id = re.sub(r"[^a-z0-9_-]", "_", beat_id.lower())
    out_mp4 = VIDEOS_DIR / f"{safe_id}.mp4"
    q = urllib.parse.quote(f"({query}) AND mediatype:movies")
    search_url = f"https://archive.org/advancedsearch.php?q={q}&fl[]=identifier&rows=5&output=json"
    raw = http_get_bytes(search_url, timeout=15)
    if not raw:
        return None
    try:
        docs = json.loads(raw.decode("utf-8")).get("response", {}).get("docs", [])
        for d in docs:
            ident = d.get("identifier")
            if not ident:
                continue
            meta_raw = http_get_bytes(f"https://archive.org/metadata/{ident}", timeout=15)
            if not meta_raw:
                continue
            files = json.loads(meta_raw.decode("utf-8")).get("files", [])
            mp4_file = next(
                (f["name"] for f in files if f.get("name", "").lower().endswith(".mp4") and int(f.get("size", 0) or 0) < 40_000_000),
                None,
            )
            if not mp4_file:
                continue
            dl_url = f"https://archive.org/download/{ident}/{urllib.parse.quote(mp4_file)}"
            tmp_raw = VIDEOS_DIR / f"{safe_id}_raw.mp4"
            vid_bytes = http_get_bytes(dl_url, timeout=35)
            if not vid_bytes or len(vid_bytes) < 50_000:
                continue
            tmp_raw.write_bytes(vid_bytes)
            subprocess.run(
                [
                    "ffmpeg", "-y", "-i", str(tmp_raw),
                    "-t", f"{max(2.0, min(duration_sec, 8.0)):.2f}",
                    "-vf", "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080",
                    "-r", "30", "-an", "-c:v", "libx264", "-preset", "veryfast",
                    "-crf", "23", "-g", "15", "-pix_fmt", "yuv420p", str(out_mp4),
                ],
                capture_output=True,
                check=True,
            )
            tmp_raw.unlink(missing_ok=True)
            return f"assets/videos/{safe_id}.mp4"
    except Exception:
        pass
    return None


def ensure_reaction_svg(mood: str) -> str:
    safe_mood = mood.lower() if mood.lower() in REACTION_SPECS else "tech"
    out_svg = REACTIONS_DIR / f"{safe_mood}.svg"

    if safe_mood == "secret":
        # Magnifying glass over hidden server racks (Vox cutout illustration)
        svg = """<svg xmlns="http://www.w3.org/2000/svg" width="240" height="170" viewBox="0 0 240 170">
  <rect x="8" y="8" width="224" height="154" rx="22" fill="#FFFBEB" stroke="#111827" stroke-width="5"/>
  <rect x="34" y="34" width="62" height="102" rx="8" fill="#1E293B" stroke="#111827" stroke-width="4"/>
  <rect x="44" y="48" width="42" height="12" rx="3" fill="#38BDF8"/>
  <rect x="44" y="70" width="42" height="12" rx="3" fill="#F59E0B"/>
  <rect x="44" y="92" width="42" height="12" rx="3" fill="#38BDF8"/>
  <circle cx="138" cy="76" r="42" fill="#FEF08A" fill-opacity="0.85" stroke="#111827" stroke-width="6"/>
  <circle cx="138" cy="76" r="24" fill="none" stroke="#DC2626" stroke-width="5" stroke-dasharray="6 4"/>
  <line x1="168" y1="106" x2="206" y2="144" stroke="#111827" stroke-width="12" stroke-linecap="round"/>
  <line x1="168" y1="106" x2="206" y2="144" stroke="#D97706" stroke-width="6" stroke-linecap="round"/>
</svg>
"""
    elif safe_mood == "boom":
        # Surging fintech rupee/dollar growth chart
        svg = """<svg xmlns="http://www.w3.org/2000/svg" width="240" height="170" viewBox="0 0 240 170">
  <rect x="8" y="8" width="224" height="154" rx="22" fill="#ECFDF5" stroke="#111827" stroke-width="5"/>
  <rect x="34" y="102" width="28" height="36" rx="4" fill="#94A3B8" stroke="#111827" stroke-width="3"/>
  <rect x="74" y="82" width="28" height="56" rx="4" fill="#38BDF8" stroke="#111827" stroke-width="3"/>
  <rect x="114" y="58" width="28" height="80" rx="4" fill="#10B981" stroke="#111827" stroke-width="3"/>
  <rect x="154" y="34" width="28" height="104" rx="4" fill="#F59E0B" stroke="#111827" stroke-width="3"/>
  <polyline points="28,96 86,70 128,46 196,24" fill="none" stroke="#DC2626" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <polygon points="208,18 182,16 194,38" fill="#DC2626" stroke="#111827" stroke-width="2"/>
</svg>
"""
    elif safe_mood == "tech":
        # Glowing cloud server rack + live pulse nodes
        svg = """<svg xmlns="http://www.w3.org/2000/svg" width="240" height="170" viewBox="0 0 240 170">
  <rect x="8" y="8" width="224" height="154" rx="22" fill="#EFF6FF" stroke="#111827" stroke-width="5"/>
  <rect x="64" y="28" width="112" height="32" rx="8" fill="#0F172A" stroke="#0284C7" stroke-width="3"/>
  <rect x="64" y="70" width="112" height="32" rx="8" fill="#0F172A" stroke="#0284C7" stroke-width="3"/>
  <rect x="64" y="112" width="112" height="32" rx="8" fill="#0F172A" stroke="#F59E0B" stroke-width="3"/>
  <circle cx="84" cy="44" r="6" fill="#34D399"/><circle cx="104" cy="44" r="6" fill="#38BDF8"/>
  <circle cx="84" cy="86" r="6" fill="#34D399"/><circle cx="104" cy="86" r="6" fill="#38BDF8"/>
  <circle cx="84" cy="128" r="6" fill="#F59E0B"/><circle cx="104" cy="128" r="6" fill="#34D399"/>
  <path d="M 32 44 L 64 44 M 176 86 L 208 86 M 32 128 L 64 128" stroke="#0284C7" stroke-width="4" stroke-linecap="round"/>
</svg>
"""
    elif safe_mood == "warning":
        # Bold editorial warning stamp
        svg = """<svg xmlns="http://www.w3.org/2000/svg" width="240" height="170" viewBox="0 0 240 170">
  <rect x="8" y="8" width="224" height="154" rx="22" fill="#FEF2F2" stroke="#111827" stroke-width="5"/>
  <polygon points="120,24 202,142 38,142" fill="#F59E0B" stroke="#111827" stroke-width="6" stroke-linejoin="round"/>
  <rect x="113" y="64" width="14" height="42" rx="7" fill="#111827"/>
  <circle cx="120" cy="122" r="9" fill="#111827"/>
</svg>
"""
    else:
        # 'shock': Explosive editorial starburst + 4X scale visual
        svg = """<svg xmlns="http://www.w3.org/2000/svg" width="240" height="170" viewBox="0 0 240 170">
  <rect x="8" y="8" width="224" height="154" rx="22" fill="#FEF2F2" stroke="#111827" stroke-width="5"/>
  <polygon points="120,16 144,54 190,34 172,76 216,96 170,114 188,154 142,134 120,160 98,134 52,154 70,114 24,96 68,76 50,34 96,54" fill="#FACC15" stroke="#DC2626" stroke-width="5" stroke-linejoin="round"/>
  <text x="120" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-size="40" font-weight="900" fill="#111827">4X!</text>
</svg>
"""
    out_svg.write_text(svg, encoding="utf-8")
    return f"assets/reactions/{safe_mood}.svg"


def main() -> None:
    LOGOS_DIR.mkdir(parents=True, exist_ok=True)
    PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    REACTIONS_DIR.mkdir(parents=True, exist_ok=True)

    # Clean stale episode photos/videos to prevent Git bloat across episodes
    for old_f in list(PHOTOS_DIR.glob("*")) + list(VIDEOS_DIR.glob("*")):
        if old_f.is_file():
            old_f.unlink(missing_ok=True)

    doc: Dict[str, Any] = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
    fps = int(doc.get("fps", 60))
    for beat in doc.get("beats", []):
        resolved: Dict[str, Any] = {}
        entities: List[str] = beat.get("entities", [])
        if entities:
            resolved["logos"] = [
                {"slug": slug, "path": fetch_logo(slug)} for slug in entities
            ]
        image_query = beat.get("imageQuery")
        if image_query:
            resolved["photo"] = fetch_wikimedia_photo(beat["id"], image_query)
        video_query = beat.get("videoQuery")
        if video_query:
            dur_sec = max(3.0, float(beat.get("durationInFrames", 240)) / fps)
            vid_rel = fetch_archive_broll(beat["id"], video_query, dur_sec)
            if vid_rel:
                resolved["video"] = vid_rel
        reaction_mood = beat.get("reactionMood")
        if reaction_mood:
            resolved["reaction"] = ensure_reaction_svg(reaction_mood)

        if resolved:
            beat["resolvedAssets"] = resolved

    BEATS_PATH.write_text(
        json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print("[ASSET FETCHER OK] Resolved logos, photos, and reactions into public/assets/.")


if __name__ == "__main__":
    main()
