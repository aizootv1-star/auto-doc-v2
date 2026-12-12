#!/usr/bin/env python3
"""
claim_ledger_check.py - verifies that every factual claim in an episode has a real, specific source.

Usage:
  python3 scripts/claim_ledger_check.py episodes/<slug>/claim_ledger.json [--script episodes/<slug>/script.md] [--strict]

Ledger format (JSON):
{
  "episode": "novacart-postmortem",
  "claims": [
    {"id":"C01","beat":"b03","text":"Discounts and incentives were Rs 312 crore in FY22",
     "type":"number",              # number | date | event | allegation | quote | legal | other
     "value":"312 crore",
     "framing":"fact",             # fact | reported | alleged | opinion
     "sensitive":false,            # true when it can harm a named person/company
     "confidence":"high",          # high | medium | low   (low claims must NOT be stated as fact)
     "sources":[{"kind":"primary", # primary | court_order | regulator | data | news | other
                 "title":"NovaCart Annual Report FY22","url":"https://...","locator":"p.47","retrieved":"2026-12-11"}]}
  ]
}
This tool checks STRUCTURE and RULES. It cannot open URLs or prove truth - the researcher must.
Exit 0 = pass, 1 = fail.
"""
import argparse, json, re, sys
from urllib.parse import urlparse
from datetime import date, datetime

TYPES = {"number", "date", "event", "allegation", "quote", "legal", "other"}
FRAMINGS = {"fact", "reported", "alleged", "opinion"}
KINDS = {"primary", "court_order", "regulator", "data", "news", "other"}
STRONG = {"primary", "court_order", "regulator"}
GENERIC_TITLES = {"google", "internet", "web", "news", "wikipedia", "youtube", "various", "online", "reddit", "twitter", "x"}
DEV_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")

def norm_nums(s):
    s = s.translate(DEV_DIGITS)
    return {n.replace(",", "") for n in re.findall(r"\d[\d,]*(?:\.\d+)?", s)}

def domain(u):
    try: return urlparse(u).netloc.lower().replace("www.", "")
    except Exception: return ""

def check(ledger, script_text=None, strict=False):
    errs, warns = [], []
    claims = ledger.get("claims")
    if not isinstance(claims, list) or not claims:
        return ["ledger has no 'claims' list"], warns, {}
    seen = set(); stats = {"claims": len(claims), "strong_sourced": 0, "sensitive": 0}
    for i, c in enumerate(claims):
        cid = c.get("id") or f"#{i}"
        def E(m): errs.append(f"{cid}: {m}")
        def W(m): warns.append(f"{cid}: {m}")
        if cid in seen: E("duplicate id")
        seen.add(cid)
        if not str(c.get("text", "")).strip(): E("missing text")
        t = c.get("type", "other")
        if t not in TYPES: E(f"bad type '{t}'")
        fr = c.get("framing", "fact")
        if fr not in FRAMINGS: E(f"bad framing '{fr}'")
        conf = c.get("confidence", "medium")
        if conf == "low": E("confidence=low: do not state as fact; verify or cut")
        srcs = c.get("sources") or []
        if not srcs: E("no sources"); continue
        kinds, doms = [], set()
        for s in srcs:
            k = s.get("kind", "other")
            if k not in KINDS: E(f"bad source kind '{k}'")
            kinds.append(k)
            title = str(s.get("title", "")).strip()
            url = str(s.get("url", "")).strip()
            if not title: E("source missing title")
            elif title.lower() in GENERIC_TITLES: E(f"source title too generic: '{title}'")
            if not url and not s.get("locator"): E(f"source '{title}' needs url or locator (page/section)")
            if url and not url.startswith(("http://", "https://")): E(f"bad url: {url}")
            if url: doms.add(domain(url))
            if k in STRONG and not s.get("locator"): W(f"primary-type source '{title}' has no locator (page/section)")
            ret = s.get("retrieved")
            if ret:
                try:
                    age = (date.today() - datetime.strptime(ret, "%Y-%m-%d").date()).days
                    if age > 400 and k in ("data", "news"): W(f"source '{title}' retrieved {age} days ago; recheck")
                except ValueError: E(f"retrieved must be YYYY-MM-DD, got '{ret}'")
            elif strict: W(f"source '{title}' missing 'retrieved' date")
        strong = any(k in STRONG for k in kinds)
        if strong: stats["strong_sourced"] += 1
        sens = bool(c.get("sensitive")) or t in ("allegation", "legal")
        if sens:
            stats["sensitive"] += 1
            if not strong and len(doms) < 2:
                E("sensitive/allegation claim needs a primary/court/regulator source OR >=2 independent domains")
            if fr == "fact" and not any(k == "court_order" for k in kinds) and t in ("allegation", "legal"):
                E("allegation/legal claim framed as 'fact' without a court_order source: reframe as 'reported'/'alleged' and attribute")
        if t == "quote" and not strong: E("quote needs a primary source with exact locator")
        if t == "number" and not str(c.get("value", "")).strip(): W("number claim missing 'value'")
        if fr in ("reported", "alleged") and not c.get("attribution"):
            W("framing reported/alleged: add 'attribution' (who said it) so narration can name them")
    if script_text is not None:
        ledger_nums = set()
        for c in claims:
            ledger_nums |= norm_nums(str(c.get("value", "")) + " " + str(c.get("text", "")))
        script_nums = {n for n in norm_nums(script_text) if len(n.replace(".", "")) >= 2}
        missing = sorted(n for n in script_nums if n not in ledger_nums)
        share = len(missing) / max(1, len(script_nums))
        msg = f"{len(missing)}/{len(script_nums)} numbers in script not found in any ledger claim: {missing[:12]}"
        if share > (0.10 if strict else 0.25): errs.append(msg)
        elif missing: warns.append(msg)
    return errs, warns, stats

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ledger"); ap.add_argument("--script"); ap.add_argument("--strict", action="store_true")
    a = ap.parse_args()
    try: ledger = json.load(open(a.ledger, encoding="utf-8"))
    except Exception as e: print(f"Cannot read ledger: {e}"); sys.exit(2)
    st = None
    if a.script:
        sys.path.insert(0, __file__.rsplit("/", 1)[0] if "/" in __file__ else ".")
        raw = open(a.script, encoding="utf-8").read()
        raw = re.sub(r"<!--.*?-->", "", raw, flags=re.S)
        st = "\n".join(l for l in raw.splitlines() if not l.strip().startswith(("#", ">")))
    errs, warns, stats = check(ledger, st, a.strict)
    print(f"CLAIM LEDGER: {stats}")
    for w in warns: print("  [WARN]", w)
    for e in errs: print("  [FAIL]", e)
    print("RESULT:", "PASS" if not errs else f"FAIL ({len(errs)} issues)")
    sys.exit(0 if not errs else 1)

if __name__ == "__main__":
    main()
