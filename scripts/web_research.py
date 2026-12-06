#!/usr/bin/env python3
"""
5-Source Pure-Python Live Web Research Engine (Termux-safe, zero C/Rust deps).
Sources:
  1. DuckDuckGo HTML Search (html.duckduckgo.com/html/)
  2. Reddit Public Search JSON (reddit.com/search.json)
  3. Google News RSS (news.google.com/rss/search)
  4. Wikipedia API (with Wikimedia-compliant User-Agent)
  5. Yahoo Finance Chart JSON
Outputs: output/research_brief.json (or --out path)
"""

import argparse
import html
import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT / "output" / "research_brief.json"
WIKI_UA = "AutoDocResearch/1.0 (https://github.com/aizootv1-star/auto-doc-v2; research@autodoc.local)"
BROWSER_UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36"


def fetch_text(url: str, ua: str = BROWSER_UA, data: bytes | None = None, timeout: int = 14) -> str:
    headers = {"User-Agent": ua, "Accept-Language": "en-US,en;q=0.9"}
    if data is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    req = urllib.request.Request(url, data=data, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def fetch_json(url: str, ua: str = BROWSER_UA, timeout: int = 14) -> Any:
    return json.loads(fetch_text(url, ua=ua, timeout=timeout))


class _DDGParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.results: List[Dict[str, str]] = []
        self._in_title = False
        self._snippet_tag = ""
        self._cur_title = ""
        self._cur_url = ""
        self._cur_snippet = ""

    def handle_starttag(self, tag: str, attrs: List[tuple[str, str | None]]) -> None:
        ad = dict(attrs)
        cls = ad.get("class") or ""
        if tag == "a" and ("result__a" in cls or "result-link" in cls):
            self._in_title = True
            self._cur_title = ""
            self._cur_url = ad.get("href") or ""
        elif tag in ("a", "div", "span", "td") and ("result__snippet" in cls or "result-snippet" in cls):
            self._snippet_tag = tag
            self._cur_snippet = ""

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self._in_title:
            self._in_title = False
        elif self._snippet_tag and tag == self._snippet_tag:
            self._snippet_tag = ""
            if self._cur_title.strip() or self._cur_snippet.strip():
                self.results.append({
                    "title": re.sub(r"\s+", " ", html.unescape(self._cur_title)).strip(),
                    "url": self._cur_url,
                    "snippet": re.sub(r"\s+", " ", html.unescape(self._cur_snippet)).strip(),
                })

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self._cur_title += data
        elif self._snippet_tag:
            self._cur_snippet += data


def search_ddg_html(topic: str) -> List[Dict[str, str]]:
    q = urllib.parse.quote(topic)
    for url in (
        f"https://html.duckduckgo.com/html/?q={q}",
        f"https://lite.duckduckgo.com/lite/?q={q}",
    ):
        try:
            raw_html = fetch_text(url, ua=BROWSER_UA)
            parser = _DDGParser()
            parser.feed(raw_html)
            if parser.results:
                return parser.results[:10]
        except Exception:
            continue
    return []


def search_discussions(topic: str) -> List[Dict[str, Any]]:
    """Fetch public startup/business discussions via Hacker News Algolia API + Reddit JSON fallback."""
    posts: List[Dict[str, Any]] = []
    short_q = " ".join(topic.split()[:2])
    for query_str in (topic, short_q):
        if posts:
            break
        q = urllib.parse.quote(query_str)
        try:
            hn = fetch_json(f"https://hn.algolia.com/api/v1/search?query={q}&hitsPerPage=6", ua=WIKI_UA)
            for h in hn.get("hits", []):
                title = h.get("title") or h.get("story_title") or ""
                if title:
                    posts.append({
                        "source": "hackernews",
                        "title": title,
                        "points": h.get("points", 0),
                        "url": h.get("url") or f"https://news.ycombinator.com/item?id={h.get('objectID', '')}",
                    })
        except Exception:
            pass
    try:
        q = urllib.parse.quote(topic)
        data = fetch_json(f"https://www.reddit.com/search.json?q={q}&limit=5&sort=relevance", ua=WIKI_UA)
        for child in data.get("data", {}).get("children", []):
            d = child.get("data", {})
            posts.append({
                "source": f"r/{d.get('subreddit', '')}",
                "title": d.get("title", ""),
                "points": d.get("score", 0),
                "url": f"https://reddit.com{d.get('permalink', '')}",
            })
    except Exception:
        pass
    return posts


def search_wikipedia(topic: str) -> Dict[str, Any]:
    try:
        q = urllib.parse.quote(topic)
        search_url = f"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={q}&format=json&srlimit=3"
        data = fetch_json(search_url, ua=WIKI_UA)
        hits = data.get("query", {}).get("search", [])
        if not hits:
            return {}
        title = hits[0]["title"]
        summary_url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(title)}"
        summary = fetch_json(summary_url, ua=WIKI_UA)
        return {
            "title": summary.get("title", title),
            "description": summary.get("description", ""),
            "extract": summary.get("extract", ""),
            "url": summary.get("content_urls", {}).get("desktop", {}).get("page", ""),
        }
    except Exception as e:
        return {"error": str(e)}


def search_google_news(topic: str) -> List[Dict[str, str]]:
    items: List[Dict[str, str]] = []
    try:
        q = urllib.parse.quote(topic)
        rss_url = f"https://news.google.com/rss/search?q={q}&hl=en-IN&gl=IN&ceid=IN:en"
        xml_txt = fetch_text(rss_url, ua=BROWSER_UA)
        root = ET.fromstring(xml_txt)
        for item in root.findall(".//item")[:8]:
            items.append({
                "title": (item.findtext("title") or "").strip(),
                "pubDate": (item.findtext("pubDate") or "").strip(),
                "link": (item.findtext("link") or "").strip(),
            })
    except Exception:
        pass
    return items


def fetch_yahoo_finance(ticker: str) -> Dict[str, Any]:
    if not ticker:
        return {}
    try:
        t = urllib.parse.quote(ticker)
        url = f"https://query1.finance.yahoo.com/v8/finance/chart/{t}?range=5y&interval=3mo"
        data = fetch_json(url, ua=BROWSER_UA)
        result = data.get("chart", {}).get("result", [{}])[0]
        meta = result.get("meta", {})
        closes = result.get("indicators", {}).get("quote", [{}])[0].get("close", [])
        clean_closes = [round(c, 2) for c in closes if isinstance(c, (int, float))]
        return {
            "symbol": meta.get("symbol", ticker),
            "currency": meta.get("currency", ""),
            "regularMarketPrice": meta.get("regularMarketPrice"),
            "fiftyTwoWeekHigh": meta.get("fiftyTwoWeekHigh"),
            "fiftyTwoWeekLow": meta.get("fiftyTwoWeekLow"),
            "historySample": clean_closes[-12:],
        }
    except Exception as e:
        return {"symbol": ticker, "error": str(e)}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("topic", nargs="?", default="Byju's Rise and Fall Indian EdTech")
    parser.add_argument("--ticker", default="")
    parser.add_argument("--out", default=str(OUTPUT_PATH))
    args = parser.parse_args()

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    brief = {
        "topic": args.topic,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "webSnippets": search_ddg_html(args.topic),
        "discussions": search_discussions(args.topic),
        "news": search_google_news(args.topic),
        "wikipedia": search_wikipedia(args.topic),
        "finance": fetch_yahoo_finance(args.ticker) if args.ticker else {},
    }
    out_path.write_text(json.dumps(brief, indent=2, ensure_ascii=False), encoding="utf-8")
    print(
        f"[web_research] Saved to {out_path} | "
        f"webSnippets={len(brief['webSnippets'])} discussions={len(brief['discussions'])} "
        f"news={len(brief['news'])} wiki={'ok' if 'extract' in brief['wikipedia'] else 'skip'}"
    )


if __name__ == "__main__":
    main()
