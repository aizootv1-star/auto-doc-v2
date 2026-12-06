#!/usr/bin/env python3
"""
YouTube Thumbnail Studio (PIL) + Upload Kit Generator.
Generates THUMB_A.png, THUMB_B.png, THUMB_C.png (1280x720 16:9) + YOUTUBE_UPLOAD_KIT.md
into output/ and /sdcard/Download/Yt final video/.
"""

import json
from pathlib import Path
from typing import List

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
OUT_DIR = ROOT / "output"
SDCARD_DIR = Path("/sdcard/Download/Yt final video")


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/system/fonts/Roboto-Bold.ttf",
        "/system/fonts/DroidSans-Bold.ttf",
        "/data/user/0/ai.antigem/files/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def make_thumbnail(
    out_path: Path,
    bg_color: tuple[int, int, int],
    accent_color: tuple[int, int, int],
    headline: str,
    sub_tag: str,
    stat_text: str,
    photo_path: Path | None = None,
) -> None:
    w, h = 1280, 720
    img = Image.new("RGB", (w, h), bg_color)
    draw = ImageDraw.Draw(img)

    # Subtle editorial grid
    for x in range(0, w, 40):
        draw.line([(x, 0), (x, h)], fill=(255, 255, 255, 18) if bg_color[0] < 80 else (216, 211, 197), width=1)
    for y in range(0, h, 40):
        draw.line([(0, y), (w, y)], fill=(255, 255, 255, 18) if bg_color[0] < 80 else (216, 211, 197), width=1)

    # Photo cutout on right half if available
    if photo_path and photo_path.exists() and photo_path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}:
        try:
            with Image.open(photo_path) as ph:
                ph = ph.convert("RGB").resize((540, 560), Image.Resampling.LANCZOS)
                draw.rectangle([682, 74, 1234, 646], fill=accent_color)
                img.paste(ph, (690, 82))
        except Exception:
            pass

    # Tag pill
    f_tag = load_font(30)
    f_head = load_font(72)
    f_stat = load_font(86)

    draw.rounded_rectangle([60, 70, 440, 128], radius=12, fill=accent_color)
    draw.text((84, 82), sub_tag[:22], fill=(255, 255, 255), font=f_tag)

    # Headline
    ink = (248, 250, 252) if bg_color[0] < 80 else (17, 24, 39)
    words = headline.split()
    lines: List[str] = []
    cur = ""
    for wd in words:
        if len(cur + " " + wd) <= 16:
            cur = (cur + " " + wd).strip()
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)

    y_cursor = 175
    for ln in lines[:4]:
        draw.text((60, y_cursor), ln, fill=ink, font=f_head)
        y_cursor += 86

    # Big stat badge
    draw.rounded_rectangle([60, 535, 620, 650], radius=16, fill=(220, 38, 38))
    draw.text((88, 548), stat_text[:16], fill=(255, 255, 255), font=f_stat)

    img.save(out_path, format="PNG")


def format_ts(sec: float) -> str:
    m = int(sec // 60)
    s = int(sec % 60)
    return f"{m:02d}:{s:02d}"


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SDCARD_DIR.mkdir(parents=True, exist_ok=True)

    doc = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
    title = doc.get("title", "Indian Business Rise & Fall")
    beats = doc.get("beats", [])
    fps = int(doc.get("fps", 60))

    # Find first real raster photo
    first_photo: Path | None = None
    for b in beats:
        p = b.get("resolvedAssets", {}).get("photo")
        if p and not p.endswith(".svg"):
            cand = ROOT / "public" / p
            if cand.exists():
                first_photo = cand
                break

    specs = [
        ("THUMB_A.png", (246, 244, 238), (217, 119, 6), "HOW $22B VANISHED", "INVESTIGATION", "$22B -> $0"),
        ("THUMB_B.png", (20, 22, 25), (220, 38, 38), "INDIA'S BIGGEST EDTECH CRASH", "CASE STUDY", "-95% DROP"),
        ("THUMB_C.png", (11, 37, 69), (2, 132, 199), "INSIDE THE DEBT TRAP", "DEEP DIVE", "$1.2B LOAN"),
    ]
    for fname, bg, acc, head, tag, stat in specs:
        p1 = OUT_DIR / fname
        make_thumbnail(p1, bg, acc, head, tag, stat, first_photo)
        (SDCARD_DIR / fname).write_bytes(p1.read_bytes())

    # Chapters
    chapters: List[str] = []
    cursor_sec = 0.0
    for b in beats:
        chapters.append(f"{format_ts(cursor_sec)} {b.get('hero', b.get('id'))}")
        cursor_sec += float(b.get("durationInFrames", 240)) / fps

    kit = f"""# YouTube Upload Kit — {title}

## 3 High-CTR Title Options
1. How India's $22 Billion EdTech Giant Collapsed Overnight (Full Investigation)
2. The Rise & Fall of Byju's: Inside the $1.2 Billion Debt Trap
3. From $22B Decacorn to Insolvency — What Really Happened?

## SEO Description
Is investigative business documentary mein humne real filings, financial charts, aur audit timelines ke saath dekha ki kaise ek $22 Billion startup debt aur governance crisis ke chalte collapse hua.

### Chapters
{chr(10).join(chapters)}

## Pinned Comment
Aapke hisaab se is collapse ka sabse bada turning point kaunsa tha — aggressive M&A ya $1.2B Term Loan? Comments mein batayein!
"""
    (OUT_DIR / "YOUTUBE_UPLOAD_KIT.md").write_text(kit, encoding="utf-8")
    (SDCARD_DIR / "YOUTUBE_UPLOAD_KIT.md").write_text(kit, encoding="utf-8")
    print("[package_youtube] Generated THUMB_A/B/C.png + YOUTUBE_UPLOAD_KIT.md in output/ and /sdcard/Download/Yt final video/")


if __name__ == "__main__":
    main()
