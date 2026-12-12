#!/usr/bin/env python3
"""
Dynamic YouTube Thumbnail Studio (PIL) + Upload Kit Generator.
Generates THUMB_A.png, THUMB_B.png, THUMB_C.png (1280x720 16:9) + YOUTUBE_UPLOAD_KIT.md
(preferring rembg transparent cutouts when present, and embedding CREDITS.md + SRT status).
"""

import json
import os
import re
from pathlib import Path
from typing import List, Optional

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
OUT_DIR = ROOT / "output"
CREDITS_PATH = OUT_DIR / "CREDITS.md"
SRT_PATH = OUT_DIR / "subtitles.srt"
SDCARD_DIR = Path("/sdcard/Download/Yt final video")


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        str(ROOT / "public" / "vault_fonts" / "Anton-Regular.ttf"),
        str(ROOT / "public" / "vault_fonts" / "SpaceGrotesk-700.ttf"),
        str(ROOT / "public" / "vault_fonts" / "Inter-900.ttf"),
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/system/fonts/Roboto-Bold.ttf",
        "/data/user/0/ai.antigem/files/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_pill_text(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    text: str,
    start_font_size: int,
    max_width: int,
    pad_x: int,
    pad_y: int,
    radius: int,
    fill: tuple[int, int, int, int],
    text_color: tuple[int, int, int, int] = (255, 255, 255, 255),
) -> None:
    """Measure text dynamically with textbbox() and shrink font if needed so text never overflows."""
    font = load_font(start_font_size)
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    sz = start_font_size
    while tw + pad_x * 2 > max_width and sz > 28:
        sz -= 4
        font = load_font(sz)
        bbox = draw.textbbox((0, 0), text, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]

    box_w = tw + pad_x * 2
    box_h = th + pad_y * 2
    draw.rounded_rectangle([x, y, x + box_w, y + box_h], radius=radius, fill=fill)
    draw.text((x + pad_x - bbox[0], y + pad_y - bbox[1]), text, fill=text_color, font=font)


def make_thumbnail(
    out_path: Path,
    bg_color: tuple[int, int, int],
    accent_color: tuple[int, int, int],
    headline: str,
    sub_tag: str,
    stat_text: str,
    photo_path: Optional[Path] = None,
    cutout_path: Optional[Path] = None,
) -> None:
    w, h = 1280, 720
    img = Image.new("RGBA", (w, h), (*bg_color, 255))
    draw = ImageDraw.Draw(img)

    grid_col = (42, 46, 54, 255) if bg_color[0] < 80 else (216, 211, 197, 255)
    for x in range(0, w, 40):
        draw.line([(x, 0), (x, h)], fill=grid_col, width=1)
    for y in range(0, h, 40):
        draw.line([(0, y), (w, y)], fill=grid_col, width=1)

    # Prefer transparent rembg cutout on glowing accent backdrop; fallback to rectangular photo
    has_visual = False
    if cutout_path and cutout_path.exists():
        try:
            draw.ellipse([700, 90, 1210, 620], fill=(*accent_color, 235))
            with Image.open(cutout_path) as cut:
                cut = cut.convert("RGBA")
                cut.thumbnail((560, 600), Image.Resampling.LANCZOS)
                cx = 955 - cut.width // 2
                cy = 370 - cut.height // 2
                img.alpha_composite(cut, (cx, cy))
                has_visual = True
        except Exception as exc:
            print(f"[package_youtube] Cutout composite failed ({exc}); falling back to photo")

    if not has_visual and photo_path and photo_path.exists() and photo_path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}:
        try:
            with Image.open(photo_path) as ph:
                ph = ph.convert("RGBA").resize((540, 560), Image.Resampling.LANCZOS)
                draw.rectangle([682, 74, 1234, 646], fill=(*accent_color, 255))
                img.paste(ph, (690, 82))
        except Exception:
            pass

    f_head = load_font(68)

    # Dynamic sub-tag pill measured via textbbox
    draw_pill_text(
        draw,
        x=60,
        y=68,
        text=sub_tag[:24].upper(),
        start_font_size=30,
        max_width=580,
        pad_x=24,
        pad_y=14,
        radius=12,
        fill=(*accent_color, 255),
    )

    ink = (248, 250, 252, 255) if bg_color[0] < 80 else (17, 24, 39, 255)
    words = headline.upper().split()
    lines: List[str] = []
    cur = ""
    for wd in words:
        if len(cur + " " + wd) <= 15:
            cur = (cur + " " + wd).strip()
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)

    y_cursor = 164
    for ln in lines[:4]:
        draw.text((60, y_cursor), ln, fill=ink, font=f_head)
        y_cursor += 82

    # Dynamic red stat pill measured via textbbox so text never overflows
    draw_pill_text(
        draw,
        x=60,
        y=538,
        text=stat_text[:24].upper(),
        start_font_size=68,
        max_width=610,
        pad_x=28,
        pad_y=20,
        radius=16,
        fill=(220, 38, 38, 255),
    )

    img.convert("RGB").save(out_path, format="PNG")


def format_ts(sec: float) -> str:
    m = int(sec // 60)
    s = int(sec % 60)
    return f"{m:02d}:{s:02d}"


def extract_stat_badge(beats: List[dict]) -> str:
    for b in beats:
        disp = b.get("displayText") or ""
        if disp:
            return disp[:24]
    for b in beats:
        m = re.search(r"([₹$]\s?[\d,.]+\s?(?:Cr|B|M|%)|\d+\+?\s?(?:STORES|Cr))", b.get("hero", ""), re.I)
        if m:
            return m.group(1).upper()
    return "CASE STUDY"


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    use_sdcard = Path("/sdcard/Download").exists() and os.access("/sdcard/Download", os.W_OK)
    if use_sdcard:
        SDCARD_DIR.mkdir(parents=True, exist_ok=True)

    doc = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
    title = doc.get("title", "Indian Business Case Study")
    beats = doc.get("beats", [])
    fps = int(doc.get("fps", 60))

    first_photo: Optional[Path] = None
    first_cutout: Optional[Path] = None
    for b in beats:
        ra = b.get("resolvedAssets", {})
        if not first_cutout and ra.get("cutout"):
            cand_c = ROOT / "public" / ra["cutout"]
            if cand_c.exists():
                first_cutout = cand_c
        if not first_photo and ra.get("photo") and not str(ra["photo"]).endswith(".svg"):
            cand_p = ROOT / "public" / ra["photo"]
            if cand_p.exists():
                first_photo = cand_p

    hook_hero = (beats[0].get("hero") if beats else None) or title
    short_title = title.split(":")[0][:36]
    stat_badge = extract_stat_badge(beats)
    second_stat = (beats[2].get("displayText") if len(beats) > 2 else None) or "FULL BREAKDOWN"

    specs = [
        ("THUMB_A.png", (246, 244, 238), (217, 119, 6), hook_hero, "INVESTIGATION", stat_badge),
        ("THUMB_B.png", (20, 22, 25), (220, 38, 38), short_title, "BUSINESS WAR", second_stat),
        ("THUMB_C.png", (11, 37, 69), (2, 132, 199), f"INSIDE {short_title[:24]}", "DEEP DIVE", stat_badge),
    ]
    for fname, bg, acc, head, tag, stat in specs:
        p1 = OUT_DIR / fname
        make_thumbnail(p1, bg, acc, head, tag, stat, first_photo, first_cutout)
        if use_sdcard:
            (SDCARD_DIR / fname).write_bytes(p1.read_bytes())

    chapters: List[str] = []
    cursor_sec = 0.0
    for b in beats:
        chapters.append(f"{format_ts(cursor_sec)} {b.get('hero', b.get('id'))}")
        cursor_sec += float(b.get("durationInFrames", 240)) / fps

    credits_block = CREDITS_PATH.read_text(encoding="utf-8").strip() if CREDITS_PATH.exists() else "No third-party assets."
    srt_note = "Included (`subtitles.srt`)" if SRT_PATH.exists() else "Burned-in captions only"

    kit = f"""# YouTube Upload Kit — {title}

## 3 High-CTR Title Options
1. {title} (Full Financial Breakdown)
2. How {short_title} Changed India's Market Forever
3. {hook_hero}: The Hidden Unit Economics & Strategy

## SEO Description
Is investigative business documentary mein humne verified financial filings, store counts, aur unit economics ke saath decode kiya: **{title}**.

### Chapters
{chr(10).join(chapters)}

### Subtitles
{srt_note}

### Media Attribution & Credits
{credits_block}

## Pinned Comment
Is case study ka sabse smart business move aapko kaunsa laga? Comments mein zaroor batayein!
"""
    (OUT_DIR / "YOUTUBE_UPLOAD_KIT.md").write_text(kit, encoding="utf-8")
    if use_sdcard:
        (SDCARD_DIR / "YOUTUBE_UPLOAD_KIT.md").write_text(kit, encoding="utf-8")
    print("[package_youtube] Generated THUMB_A/B/C.png + YOUTUBE_UPLOAD_KIT.md")


if __name__ == "__main__":
    main()
