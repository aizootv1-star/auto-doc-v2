#!/usr/bin/env python3
"""
4-Source Pure-Python Live Web Research Engine (Termux-safe, zero C/Rust deps).
Sources: Wikipedia API, Google News RSS, DuckDuckGo Instant Answer, Yahoo Finance Chart JSON.
Outputs: output/research_brief.json
"""

import argparse
import json
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT / "output" / "research_brief.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36"}


def fetch_json(url: str, timeout: int = 12) -> Any:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def fetch_text(url: str, timeout: int = 12) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def search_wikipedia(topic: str) -> Dict[str, Any]:
    try:
        q = urllib.parse.quote(topic)
        search_url = f"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={q}&format=json&srlimit=3"
        data = fetch_json(search_url)
        hits = data.get("query", {}).get("search", [])
        if not hits:
            return {}
        title = hits[0]["title"]
        summary_url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(title)}"
        summary = fetch_json(summary_url)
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
        xml_txt = fetch_text(rss_url)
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


def search_ddg_instant(topic: str) -> Dict[str, Any]:
    try:
        q = urllib.parse.quote(topic)
        url = f"https://api.duckduckgo.com/?q={q}&format=json&no_html=1&skip_disambig=1"
        data = fetch_json(url)
        return {
            "heading": data.get("Heading", ""),
            "abstract": data.get("AbstractText", ""),
            "source": data.get("AbstractSource", ""),
            "related": [t.get("Text", "") for t in data.get("RelatedTopics", [])[:5] if isinstance(t, dict) and t.get("Text")],
        }
    except Exception:
        return {}


def fetch_yahoo_finance(ticker: str) -> Dict[str, Any]:
    if not ticker:
        return {}
    try:
        t = urllib.parse.quote(ticker)
        url = f"https://query1.finance.yahoo.com/v8/finance/chart/{t}?range=5y&interval=3mo"
        data = fetch_json(url)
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
    args = parser.parse_args()

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    brief = {
        "topic": args.topic,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "wikipedia": search_wikipedia(args.topic),
        "duckduckgo": search_ddg_instant(args.topic),
        "news": search_google_news(args.topic),
        "finance": fetch_yahoo_finance(args.ticker) if args.ticker else {},
    }
    OUTPUT_PATH.write_text(json.dumps(brief, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[web_research] Saved research brief to {OUTPUT_PATH} ({len(brief.get('news', []))} news items)")


if __name__ == "__main__":
    main()
