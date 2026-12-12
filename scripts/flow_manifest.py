#!/usr/bin/env python3
"""Flow-First Asset & Budget Router (`scripts/flow_manifest.py`).

Unifies Google Flow unlimited batch photos, strict-budget upscaled Flow hero videos,
optional Colab 3D hero clips, and optional Pixabay stock B-roll into `beats.json`
and stages referenced local assets into a zero-bloat archive for GitHub Cloud PCs.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import tarfile
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
OUTPUT_DIR = ROOT / "output"
PUBLIC_DIR = ROOT / "public"
FLOW_ASSET_DIR = PUBLIC_DIR / "assets" / "flow"
TMP_DIR = ROOT / "tmp"
MANIFEST_PATH = OUTPUT_DIR / "flow_manifest.json"
PROMPTS_TXT_PATH = OUTPUT_DIR / "flow_batch_prompts.txt"
STAGE_TAR_PATH = TMP_DIR / "media_stage.tar.gz"

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp"}
VIDEO_EXTS = {".mp4", ".mov", ".webm", ".mkv"}


def slugify(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]+", "-", str(text or "")).strip("-").lower() or "ep"


def load_beats() -> Dict[str, Any]:
    if not BEATS_PATH.exists():
        raise SystemExit(f"[flow_manifest] Missing {BEATS_PATH}")
    return json.loads(BEATS_PATH.read_text(encoding="utf-8"))


def save_beats(doc: Dict[str, Any]) -> None:
    BEATS_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def extract_manifest(max_hero_videos: int = 0) -> Dict[str, Any]:
    doc = load_beats()
    beats: List[Dict[str, Any]] = doc.get("beats") or []
    ep_slug = slugify(doc.get("slug") or doc.get("title") or "episode")

    photos: List[Dict[str, Any]] = []
    cutouts: List[Dict[str, Any]] = []
    videos: List[Dict[str, Any]] = []
    colab3d: List[Dict[str, Any]] = []
    pixabay_opt: List[Dict[str, Any]] = []

    for idx, beat in enumerate(beats):
        bid = str(beat.get("id") or f"beat_{idx:02d}")
        ra = beat.get("resolvedAssets") or {}
        if beat.get("flowPhotoPrompt"):
            photos.append({
                "index": idx,
                "beatId": bid,
                "targetRel": f"assets/flow/{ep_slug}/{bid}.webp",
                "alreadyResolved": bool(ra.get("photo") and (PUBLIC_DIR / ra["photo"]).exists()),
                "prompt": str(beat["flowPhotoPrompt"]).strip(),
            })
        if beat.get("flowCutoutPrompt"):
            cutouts.append({
                "index": idx,
                "beatId": bid,
                "targetRel": f"assets/flow/{ep_slug}/{bid}_cutout_src.webp",
                "alreadyResolved": bool(
                    (ra.get("cutoutSrc") and (PUBLIC_DIR / ra["cutoutSrc"]).exists())
                    or (ra.get("cutout") and (PUBLIC_DIR / ra["cutout"]).exists())
                ),
                "prompt": str(beat["flowCutoutPrompt"]).strip(),
            })
        if beat.get("flowVideoPrompt"):
            videos.append({
                "index": idx,
                "beatId": bid,
                "targetRel": f"assets/flow/{ep_slug}/{bid}.mp4",
                "alreadyResolved": bool(ra.get("video") and (PUBLIC_DIR / ra["video"]).exists()),
                "upscale": True,
                "prompt": str(beat["flowVideoPrompt"]).strip(),
            })
        if beat.get("colab3dPrompt"):
            colab3d.append({
                "index": idx,
                "beatId": bid,
                "targetRel": f"assets/flow/{ep_slug}/{bid}_3d.mp4",
                "alreadyResolved": bool(ra.get("video") and (PUBLIC_DIR / ra["video"]).exists()),
                "prompt": str(beat["colab3dPrompt"]).strip(),
            })
        if beat.get("videoQuery") or beat.get("imageQuery"):
            pixabay_opt.append({
                "index": idx,
                "beatId": bid,
                "videoQuery": beat.get("videoQuery"),
                "imageQuery": beat.get("imageQuery"),
            })

    if len(videos) > max_hero_videos:
        raise SystemExit(
            f"[flow_manifest] Hero video budget exceeded: {len(videos)} > max {max_hero_videos}. "
            "Keep Flow video credits for hooks/climax only, or pass --max-hero-videos N."
        )

    manifest = {
        "episodeSlug": ep_slug,
        "totalBeats": len(beats),
        "counts": {
            "flowPhotos": len(photos),
            "flowCutoutSubjects": len(cutouts),
            "flowHeroVideos": len(videos),
            "colab3dClips": len(colab3d),
            "optionalPixabayBeats": len(pixabay_opt),
            "pixabayRatio": round(len(pixabay_opt) / max(1, len(beats)), 3),
        },
        "flowPhotos": photos,
        "flowCutoutSubjects": cutouts,
        "flowHeroVideos": videos,
        "colab3dClips": colab3d,
    }
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    lines = [f"# Google Flow Batch Queue — {ep_slug}", ""]
    if cutouts:
        lines.append("## ISOLATED SUBJECT CUTOUTS (0 Video Credits — rembg in Cloud)")
        for c in cutouts:
            lines.append(f"[{c['beatId']}_cutout] {c['prompt']}")
        lines.append("")
    if videos:
        lines.append(f"## OPTIONAL HERO VIDEOS (Max {max_hero_videos})")
        for v in videos:
            lines.append(f"[{v['beatId']}] {v['prompt']}")
        lines.append("")
    if photos:
        lines.append("## UNLIMITED SCENE BACKDROPS (0 Video Credits)")
        for p in photos:
            lines.append(f"[{p['beatId']}] {p['prompt']}")
        lines.append("")
    PROMPTS_TXT_PATH.write_text("\n".join(lines), encoding="utf-8")

    print(
        f"[flow_manifest] Extracted for '{ep_slug}': "
        f"{len(photos)} backdrops, {len(cutouts)} cutout subjects, {len(videos)}/{max_hero_videos} Flow hero videos, "
        f"{len(colab3d)} Colab 3D clips, {len(pixabay_opt)} optional Pixabay beats."
    )
    return manifest


def _convert_image_to_webp(src: Path, dst: Path, width: int = 1920, height: int = 1080) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(src),
            "-vf", f"scale={width}:{height}:force_original_aspect_ratio=decrease",
            "-c:v", "libwebp", "-quality", "86", str(dst),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def _normalize_video_mp4(src: Path, dst: Path, width: int = 1920, height: int = 1080, fps: int = 30) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    vf = f"scale={width}:{height}:force_original_aspect_ratio=increase,crop={width}:{height}"
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(src), "-an",
            "-vf", vf, "-r", str(fps),
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart",
            str(dst),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def ingest_media(source_dir: Path) -> None:
    if not source_dir.is_dir():
        raise SystemExit(f"[flow_manifest] Source directory does not exist: {source_dir}")
    doc = load_beats()
    beats: List[Dict[str, Any]] = doc.get("beats") or []
    ep_slug = slugify(doc.get("slug") or doc.get("title") or "episode")
    w, h = int(doc.get("width") or 1920), int(doc.get("height") or 1080)
    fps = min(30, int(doc.get("fps") or 30))

    files = sorted(p for p in source_dir.iterdir() if p.is_file())
    by_stem = {p.stem.lower(): p for p in files}

    photo_count = 0
    cutout_count = 0
    video_count = 0
    for idx, beat in enumerate(beats):
        bid = str(beat.get("id") or f"beat_{idx:02d}").lower()
        ra = beat.setdefault("resolvedAssets", {})

        # Match backdrop photo by exact beat_id or flow_<beat_id>
        img_match = None
        for key in (bid, f"flow_{bid}", f"{idx:02d}_{bid}", f"photo_{bid}"):
            cand = by_stem.get(key)
            if cand and cand.suffix.lower() in IMAGE_EXTS:
                img_match = cand
                break
        if img_match:
            out_webp = FLOW_ASSET_DIR / ep_slug / f"{bid}.webp"
            _convert_image_to_webp(img_match, out_webp, width=w, height=h)
            ra["photo"] = f"assets/flow/{ep_slug}/{bid}.webp"
            photo_count += 1

        # Match dedicated foreground cutout subject (<bid>_cutout or cutout_<bid>)
        cut_match = None
        for key in (f"{bid}_cutout", f"cutout_{bid}", f"{idx:02d}_{bid}_cutout"):
            cand = by_stem.get(key)
            if cand and cand.suffix.lower() in IMAGE_EXTS:
                cut_match = cand
                break
        if cut_match:
            out_cut_src = FLOW_ASSET_DIR / ep_slug / f"{bid}_cutout_src.webp"
            _convert_image_to_webp(cut_match, out_cut_src, width=1080, height=1080)
            ra["cutoutSrc"] = f"assets/flow/{ep_slug}/{bid}_cutout_src.webp"
            cutout_count += 1

        # Match video by exact beat_id or flow_<beat_id> / colab_<beat_id>
        vid_match = None
        for key in (bid, f"flow_{bid}", f"colab_{bid}", f"{idx:02d}_{bid}", f"video_{bid}"):
            cand = by_stem.get(key)
            if cand and cand.suffix.lower() in VIDEO_EXTS:
                vid_match = cand
                break
        if vid_match:
            out_mp4 = FLOW_ASSET_DIR / ep_slug / f"{bid}.mp4"
            _normalize_video_mp4(vid_match, out_mp4, width=w, height=h, fps=fps)
            ra["video"] = f"assets/flow/{ep_slug}/{bid}.mp4"
            video_count += 1

    save_beats(doc)
    print(f"[flow_manifest] Ingested {photo_count} photos, {cutout_count} cutout subjects, and {video_count} videos into beats.json ({ep_slug}).")


def stage_referenced_media() -> Path | None:
    doc = load_beats()
    beats: List[Dict[str, Any]] = doc.get("beats") or []
    rels: List[Path] = []
    for beat in beats:
        ra = beat.get("resolvedAssets") or {}
        for key in ("photo", "cutoutSrc", "cutout", "video"):
            rel = ra.get(key)
            if rel and str(rel).startswith(("assets/flow/", "assets/colab/")):
                full = PUBLIC_DIR / rel
                if full.exists():
                    rels.append(Path("public") / rel)
    # Deduplicate preserving order
    unique_rels = list(dict.fromkeys(rels))
    if not unique_rels:
        if STAGE_TAR_PATH.exists():
            STAGE_TAR_PATH.unlink()
        print("[flow_manifest] No local Flow/Colab media referenced; media stage skipped.")
        return None

    TMP_DIR.mkdir(parents=True, exist_ok=True)
    with tarfile.open(STAGE_TAR_PATH, "w:gz") as tf:
        for rel in unique_rels:
            tf.add(ROOT / rel, arcname=rel.as_posix())
    mb = STAGE_TAR_PATH.stat().st_size / (1024 * 1024)
    print(f"[flow_manifest] Staged {len(unique_rels)} local media files -> {STAGE_TAR_PATH} ({mb:.2f} MB)")
    return STAGE_TAR_PATH


def main() -> None:
    parser = argparse.ArgumentParser(description="Smart Production V7 Flow-First Asset Router")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_ext = sub.add_parser("extract", help="Extract Flow/Colab prompts & verify hero video budget")
    p_ext.add_argument("--max-hero-videos", type=int, default=0)

    p_ing = sub.add_parser("ingest", help="Normalize & map downloaded Flow/Colab media into beats.json")
    p_ing.add_argument("source_dir", type=Path)

    sub.add_parser("stage", help="Pack referenced local Flow/Colab files into tmp/media_stage.tar.gz")

    args = parser.parse_args()
    if args.cmd == "extract":
        extract_manifest(max_hero_videos=args.max_hero_videos)
    elif args.cmd == "ingest":
        ingest_media(args.source_dir)
    elif args.cmd == "stage":
        stage_referenced_media()


if __name__ == "__main__":
    main()
