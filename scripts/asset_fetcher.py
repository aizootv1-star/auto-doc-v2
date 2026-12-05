#!/usr/bin/env python3
"""
Zero-Crash Asset, Logo & Reaction Fetcher for auto-doc-v2 (100% Free, No API Key).
Downloads real company logos, Wikimedia Commons documentary photos, and generates
expressive situation reaction SVGs locally into public/assets/ for staticFile().
"""

import json
import re
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
ASSETS_DIR = ROOT / "public" / "assets"
LOGOS_DIR = ASSETS_DIR / "logos"
PHOTOS_DIR = ASSETS_DIR / "photos"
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
    "apple": {"label": "Apple", "color": "F8FAFC", "sub": "Apple"},
    "meta": {"label": "Meta", "color": "0668E1", "sub": "Meta"},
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


def make_fallback_logo_svg(slug: str) -> str:
    meta = BRAND_META.get(slug.lower(), {})
    label = meta.get("label", slug.upper()[:6])
    color = meta.get("color", "38BDF8")
    sub = meta.get("sub", slug.title())
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120">
  <rect width="240" height="120" rx="18" fill="#0F172A" stroke="#{color}" stroke-width="4"/>
  <circle cx="42" cy="60" r="18" fill="#{color}"/>
  <text x="74" y="62" font-family="system-ui, sans-serif" font-size="30" font-weight="900" fill="#F8FAFC">{label}</text>
  <text x="74" y="88" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#94A3B8">{sub}</text>
</svg>
"""


def fetch_logo(slug: str) -> str:
    safe_slug = re.sub(r"[^a-z0-9_-]", "", slug.lower())
    out_svg = LOGOS_DIR / f"{safe_slug}.svg"
    if out_svg.exists() and out_svg.stat().st_size > 100:
        return f"assets/logos/{safe_slug}.svg"

    meta = BRAND_META.get(safe_slug, {})
    color = meta.get("color", "FFFFFF")
    cdn_url = f"https://cdn.simpleicons.org/{safe_slug}/{color}"
    raw = http_get_bytes(cdn_url, timeout=15)
    if raw and b"<svg" in raw[:400].lower():
        out_svg.write_bytes(raw)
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


def fetch_wikimedia_photo(beat_id: str, query: str) -> str:
    safe_id = re.sub(r"[^a-zA-Z0-9_-]", "_", beat_id)
    existing_jpg = PHOTOS_DIR / f"{safe_id}.jpg"
    if existing_jpg.exists() and existing_jpg.stat().st_size > 2000:
        return f"assets/photos/{safe_id}.jpg"

    params = urllib.parse.urlencode({
        "action": "query",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrsearch": f"{query} filetype:bitmap",
        "gsrlimit": "6",
        "prop": "imageinfo",
        "iiprop": "url|mime",
        "iiurlwidth": "1280",
        "format": "json",
    })
    api_url = f"https://commons.wikimedia.org/w/api.php?{params}"
    raw_json = http_get_bytes(api_url, timeout=20)
    if raw_json:
        try:
            data = json.loads(raw_json.decode("utf-8"))
            pages = list(data.get("query", {}).get("pages", {}).values())
            for page in pages:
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
                img_bytes = http_get_bytes(img_url, timeout=25)
                if img_bytes and len(img_bytes) > 5000:
                    ext = "png" if mime == "image/png" else "jpg"
                    out_file = PHOTOS_DIR / f"{safe_id}.{ext}"
                    out_file.write_bytes(img_bytes)
                    return f"assets/photos/{safe_id}.{ext}"
        except Exception:
            pass

    fallback_svg = PHOTOS_DIR / f"{safe_id}.svg"
    fallback_svg.write_text(make_fallback_photo_svg(query), encoding="utf-8")
    return f"assets/photos/{safe_id}.svg"


def ensure_reaction_svg(mood: str) -> str:
    safe_mood = mood.lower() if mood.lower() in REACTION_SPECS else "tech"
    out_svg = REACTIONS_DIR / f"{safe_mood}.svg"
    spec = REACTION_SPECS[safe_mood]
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="260" height="96" viewBox="0 0 260 96">
  <rect x="4" y="4" width="252" height="88" rx="16" fill="{spec['bg']}" stroke="#FFFFFF" stroke-width="4"/>
  <circle cx="48" cy="48" r="26" fill="{spec['accent']}"/>
  <text x="48" y="59" text-anchor="middle" font-family="system-ui, sans-serif" font-size="34" font-weight="900" fill="{spec['bg']}">{spec['symbol']}</text>
  <text x="90" y="44" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="{spec['accent']}" letter-spacing="1.5">EVIDENCE</text>
  <text x="90" y="68" font-family="system-ui, sans-serif" font-size="20" font-weight="900" fill="#FFFFFF">{spec['title']}</text>
</svg>
"""
    out_svg.write_text(svg, encoding="utf-8")
    return f"assets/reactions/{safe_mood}.svg"


def main() -> None:
    LOGOS_DIR.mkdir(parents=True, exist_ok=True)
    PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
    REACTIONS_DIR.mkdir(parents=True, exist_ok=True)

    doc: Dict[str, Any] = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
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
