#!/usr/bin/env python3
"""
Harvest Pro Documentary Editing Knowledge from Reddit public JSON, Wikipedia,
and installed Remotion skills into .agents/EDITING_BIBLE.md.
"""

import json
import urllib.parse
import urllib.request
from pathlib import Path
from typing import List

ROOT = Path(__file__).resolve().parent.parent
BIBLE_PATH = ROOT / ".agents" / "EDITING_BIBLE.md"
USER_AGENT = "AutoDocV2-EditorResearch/1.0 (https://github.com/aizootv1-star/auto-doc-v2)"


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status == 200:
                return json.loads(resp.read().decode("utf-8"))
    except Exception:
        pass
    return {}


def harvest_reddit(subreddit: str, query: str, limit: int = 5) -> List[str]:
    q = urllib.parse.quote(query)
    url = f"https://www.reddit.com/r/{subreddit}/search.json?q={q}&restrict_sr=1&sort=top&t=all&limit={limit}"
    data = fetch_json(url)
    results: List[str] = []
    for child in data.get("data", {}).get("children", []):
        post = child.get("data", {})
        title = post.get("title", "").strip()
        score = post.get("score", 0)
        if title:
            results.append(f"- [r/{subreddit} | {score} pts] {title}")
    return results


def harvest_wikipedia(title: str) -> str:
    url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(title)}"
    data = fetch_json(url)
    return data.get("extract", "").strip()


def main() -> None:
    reddit_tips: List[str] = []
    reddit_tips.extend(harvest_reddit("VideoEditing", "documentary pacing retention Vox Johnny Harris", 5))
    reddit_tips.extend(harvest_reddit("AfterEffects", "documentary motion graphics camera map", 5))

    wiki_editing = harvest_wikipedia("Film_editing")
    wiki_doc = harvest_wikipedia("Documentary_film")

    sections = [
        "# Auto-Doc V2 — Viral Documentary Editing Bible",
        "",
        "Synthesized from `claude-remotion-skill`, `remotion-dev/skills`, `cinematic-camera`, `article-highlights`, Reddit (`r/VideoEditing`, `r/AfterEffects`), and Wikipedia.",
        "",
        "## 1. Non-Negotiable Pacing & Retention Laws (Vox + Johnny Harris + MagnatesMedia)",
        "- **2.0–2.5 Second Micro-Beat Rule**: Never leave a static composition on screen for more than 120–150 frames (2.0–2.5s at 60fps). If a spoken beat is > 3.5s, trigger sub-beats: `0s` Hero Stat/Headline -> `2.0s` Cutout/Logo Reveal -> `4.0s` Highlight/Reaction Zoom-Punch.",
        "- **10-Second Curiosity Hook**: Open in motion (never fade in from black). First 15 frames MUST have kinetic movement + bold stakes.",
        "- **No Lone Fades / No Linear Easing**: Every entrance animates 2–3 properties together (`opacity + translateY + scale`) via `spring()` or `Easing.inOut(Easing.cubic)`. Exits are ~2x faster than entrances.",
        "- **Idle Breathing & Ken Burns**: Every photo cutout gets slow scale (`1.0 -> 1.12`) + slight tilt/pan; idle elements use `Math.sin(frame * ...)` micro-motion.",
        "- **5-Layer Visual Stack**: Background mesh/grid -> Cutout photos & logos -> Graphics/charts/markers -> Color grade -> Grain & vignette.",
        "",
        "## 2. Camera Grammar (`CameraRig25D`)",
        "- Use one shared keyframe focal-point rig (`fx`, `fy`, `z`) with `Easing.inOut(Easing.cubic)`.",
        "- **Zoom-Punch**: `1.0 -> 1.16` on key proof reveals; **Whip-Pan**: 14–20 frame lateral shift between connected nodes.",
        "- **Handheld Drift**: Subtle `Math.sin` / `Math.cos` camera micro-sway so 2.5D scenes feel alive like a physical camera.",
        "",
        "## 3. Sound Design & Sub-Beat SFX Layering",
        "- **Voiceover**: `-14 LUFS` normalized, tag-free Hinglish, Gemini `Achird` primary / `edge-tts` fallback.",
        "- **Auto-Ducked BGM**: `-20dB` dark documentary drone compressed via `sidechaincompress` under voice.",
        "- **Micro-Beat SFX**: Every scene cut AND every 2.5s sub-beat pop triggers a layered SFX (`whoosh`, `paper_rip`, `marker_swipe`, `pop`, `sub_drop`) at `-22dB` to `-24dB`.",
        "",
        "## 4. Harvested Community & Reference Insights",
        *reddit_tips,
        "",
        "### Reference Summaries",
        f"- **Film Editing**: {wiki_editing[:400]}..." if wiki_editing else "- **Film Editing**: Continuity & rhythmic montage drive viewer attention.",
        f"- **Documentary Craft**: {wiki_doc[:400]}..." if wiki_doc else "- **Documentary Craft**: Evidence-first visual storytelling.",
        "",
    ]

    BIBLE_PATH.parent.mkdir(parents=True, exist_ok=True)
    BIBLE_PATH.write_text("\n".join(sections), encoding="utf-8")
    print(f"[EDITING BIBLE OK] Wrote {BIBLE_PATH} ({len(reddit_tips)} Reddit insights)")


if __name__ == "__main__":
    main()
