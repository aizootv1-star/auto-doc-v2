#!/usr/bin/env python3
"""
100% Free 4-Source Web Research Engine for auto-doc-v2.
Queries Wikipedia API, DuckDuckGo Instant Answer, Google News RSS, and Reddit public JSON
to generate output/research_brief.json for Agent 01 (Writer).
"""

import json
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "output" / "research_brief.json"
USER_AGENT = "AutoDocV2-Researcher/1.0 (https://github.com/aizootv1-star/auto-doc-v2)"


def http_get_text(url: str, timeout: int = 15) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status == 200:
                return resp.read().decode("utf-8", errors="replace")
    except Exception:
        pass
    return ""


def fetch_wikipedia(topic: str) -> Dict[str, Any]:
    q = urllib.parse.quote(topic)
    search_raw = http_get_text(
        f"https://en.wikipedia.org/w/api.php?action=opensearch&search={q}&limit=3&format=json"
    )
    titles: List[str] = []
    if search_raw:
        try:
            titles = json.loads(search_raw)[1]
        except Exception:
            pass
    summaries = []
    for t in titles[:2]:
        s_raw = http_get_text(
            f"https://en.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(t)}"
        )
        if s_raw:
            try:
                d = json.loads(s_raw)
                summaries.append({
                    "title": d.get("title", t),
                    "extract": d.get("extract", ""),
                    "url": d.get("content_urls", {}).get("desktop", {}).get("page", ""),
                })
            except Exception:
                pass
    return {"summaries": summaries}


def fetch_duckduckgo(topic: str) -> Dict[str, Any]:
    q = urllib.parse.quote(topic)
    raw = http_get_text(f"https://api.duckduckgo.com/?q={q}&format=json&no_html=1")
    if not raw:
        return {}
    try:
        d = json.loads(raw)
        related = [
            r.get("Text", "")
            for r in d.get("RelatedTopics", [])[:5]
            if isinstance(r, dict) and r.get("Text")
        ]
        return {
            "abstract": d.get("AbstractText", ""),
            "source": d.get("AbstractURL", ""),
            "related": related,
        }
    except Exception:
        return {}


def fetch_google_news_rss(topic: str) -> List[Dict[str, str]]:
    q = urllib.parse.quote(topic)
    raw = http_get_text(f"https://news.google.com/rss/search?q={q}&hl=en-IN&gl=IN&ceid=IN:en")
    items: List[Dict[str, str]] = []
    if not raw:
        return items
    try:
        root = ET.fromstring(raw)
        for item in root.findall("./channel/item")[:6]:
            title = item.findtext("title") or ""
            pub = item.findtext("pubDate") or ""
            link = item.findtext("link") or ""
            if title:
                items.append({"title": title, "pubDate": pub, "link": link})
    except Exception:
        pass
    return items


def fetch_reddit_questions(topic: str) -> List[Dict[str, Any]]:
    q = urllib.parse.quote(topic)
    raw = http_get_text(
        f"https://www.reddit.com/search.json?q={q}&sort=top&t=year&limit=6"
    )
    posts: List[Dict[str, Any]] = []
    if not raw:
        return posts
    try:
        data = json.loads(raw)
        for child in data.get("data", {}).get("children", []):
            p = child.get("data", {})
            if p.get("title"):
                posts.append({
                    "subreddit": p.get("subreddit", ""),
                    "title": p.get("title", ""),
                    "score": p.get("score", 0),
                })
    except Exception:
        pass
    return posts


def main() -> None:
    topic = " ".join(sys.argv[1:]).strip()
    if not topic:
        print("Usage: python3 scripts/web_research.py <topic>", file=sys.stderr)
        sys.exit(1)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    brief = {
        "topic": topic,
        "wikipedia": fetch_wikipedia(topic),
        "duckduckgo": fetch_duckduckgo(topic),
        "googleNews": fetch_google_news_rss(topic),
        "redditCuriosity": fetch_reddit_questions(topic),
    }
    OUT_PATH.write_text(json.dumps(brief, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[RESEARCH OK] Saved {OUT_PATH} (news={len(brief['googleNews'])}, reddit={len(brief['redditCuriosity'])})")


if __name__ == "__main__":
    main()
