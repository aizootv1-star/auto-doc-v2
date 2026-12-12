#!/usr/bin/env python3
"""
script_scorecard.py - objective pre-flight check for a Hinglish/Hindi documentary script.

Usage:
  python3 scripts/script_scorecard.py episodes/<slug>/script.md [--wpm 150] [--target-min 9] [--json]

What it is:  a fast, deterministic HEURISTIC gate (hook, pacing, re-hooks, slop phrases,
             specificity, evidence density). It does NOT judge truth or storytelling taste.
What it is NOT: a replacement for the LLM script-critic or a human read-through.

Script file convention (plain markdown):
  - '## ' lines are section labels (ignored for scoring, used for navigation).
  - Everything else is spoken narration. Lines starting with '>' or '<!--' are notes (ignored).
Exit code: 0 = pass, 1 = fail (any CRITICAL or overall < threshold).
"""
import argparse, json, math, re, statistics, sys
from collections import Counter

# ---------- lexicons (extend freely; keep lowercase for Latin, as-is for Devanagari) ----------
BANNED_OPENERS = [
    "नमस्कार", "नमस्ते दोस्तों", "हेलो दोस्तों", "hello friends", "hello dosto", "welcome back",
    "आज के इस वीडियो", "आज की इस वीडियो", "इस वीडियो में हम", "आज हम बात करेंगे", "आज हम जानेंगे",
    "तो दोस्तों", "दोस्तों आज", "in this video", "today we will", "today we are going",
]
SLOP_PHRASES = [  # generic AI / filler phrasing that signals mass-produced script
    "आइए जानते हैं", "चलिए जानते हैं", "आपको जानकर हैरानी होगी", "इसमें कोई शक नहीं", "यह एक रहस्यमयी",
    "रहस्यमयी दुनिया", "एक नई क्रांति", "गेम चेंजर", "game-changer", "game changer", "delve", "tapestry",
    "in today's fast-paced", "ever-evolving", "landscape", "unleash", "revolutionize", "बिल्कुल सही कहा",
    "सबसे बड़ा सवाल यह है कि क्या", "यह कहानी हमें सिखाती है", "आखिरकार, सच्चाई यह है कि",
    "लाइक और सब्सक्राइब", "बेल आइकन", "like and subscribe", "smash the like", "कमेंट में बताइए",
]
STAKES = ["करोड़", "अरब", "लाख", "crore", "billion", "million", "lakh", "₹", "$", "%", "फीसदी", "प्रतिशत",
          "डूब", "गायब", "ठगी", "घोटाला", "scam", "fraud", "bankrupt", "दिवालिया", "बंद", "नौकरी", "layoff",
          "जेल", "गिरफ्तार", "arrest", "raid", "ban", "फंसे", "stuck", "loss", "नुकसान", "धोखा", "झूठ"]
TENSION = ["लेकिन", "मगर", "पर ", "तभी", "अचानक", "पलट", "असली सवाल", "सच यह", "सच ये", "लेकिन यहीं",
           "but", "twist", "until", "except", "हैरानी", "पता चला", "फिर", "और फिर", "क्या हुआ", "कहानी यहीं"]
OPEN_LOOP_CUES = ["आगे चलकर", "इस पर आते हैं", "उससे पहले", "जवाब", "आखिर में", "आख़िर में", "बाद में बताऊंगा",
                  "बताऊंगा", "आगे देखेंगे", "लौटेंगे", "but first", "we'll come back", "hold that thought",
                  "ये सवाल", "यह सवाल", "इसकी वजह", "इसकी असली वजह"]
EVIDENCE_CUES = ["दस्तावेज", "फाइलिंग", "filing", "रिपोर्ट", "report", "ऑर्डर", "order", "कोर्ट", "court", "nclt",
                 "sebi", "rbi", "mca", "bse", "nse", "annual report", "drhp", "balance sheet", "बैलेंस शीट",
                 "ईमेल", "email", "पत्र", "letter", "चार्जशीट", "chargesheet", "audit", "ऑडिट", "prospectus",
                 "financial statement", "फाइल", "रिकॉर्ड"]
HOOK_ENTITY_RE = re.compile(r"[A-Z][A-Za-z0-9&.\-]{2,}")  # Latin proper-noun-ish tokens
DEV_RE = re.compile(r"[\u0900-\u097F]")
LAT_RE = re.compile(r"[A-Za-z]")
NUM_RE = re.compile(r"[0-9०-९]+(?:[.,][0-9०-९]+)?")
SENT_SPLIT = re.compile(r"(?<=[।.?!])\s+|\n+")

def load_script(path):
    raw = open(path, encoding="utf-8").read()
    raw = re.sub(r"<!--.*?-->", "", raw, flags=re.S)
    sections, body_lines = [], []
    for ln in raw.splitlines():
        s = ln.strip()
        if not s:
            body_lines.append("")
            continue
        if s.startswith("##"):
            sections.append(s.lstrip("# ").strip()); continue
        if s.startswith("#") or s.startswith(">"):
            continue
        body_lines.append(s)
    text = "\n".join(body_lines).strip()
    return text, sections

def sentences(text):
    return [s.strip() for s in SENT_SPLIT.split(text) if s and len(s.strip()) > 1]

def words(s):
    return [w for w in re.split(r"\s+", s.strip()) if w]

def contains_any(hay, needles):
    h = hay.lower()
    return [n for n in needles if n.lower() in h]

def clamp(x, lo=0.0, hi=10.0):
    return max(lo, min(hi, x))

def score_range(v, lo_bad, lo_ok, hi_ok, hi_bad):
    """10 inside [lo_ok,hi_ok]; linear fall to 0 at lo_bad / hi_bad."""
    if lo_ok <= v <= hi_ok: return 10.0
    if v < lo_ok: return clamp(10 * (v - lo_bad) / max(1e-9, lo_ok - lo_bad))
    return clamp(10 * (hi_bad - v) / max(1e-9, hi_bad - hi_ok))

def analyse(text, wpm=150, target_min=None):
    sents = sentences(text)
    ws = words(text)
    n_words = len(ws)
    est_sec = n_words / wpm * 60 if wpm else 0
    rep = {"critical": [], "warn": [], "info": []}
    dims = {}

    # -- length
    if target_min:
        lo, hi = target_min * 60 * 0.9, target_min * 60 * 1.12
        dims["length"] = score_range(est_sec, lo * 0.6, lo, hi, hi * 1.4)
        if est_sec < lo * 0.85 or est_sec > hi * 1.15:
            rep["warn"].append(f"Estimated {est_sec/60:.1f} min vs target {target_min} min.")
    else:
        dims["length"] = 10.0
    if est_sec < 480:
        rep["warn"].append(f"Estimated {est_sec/60:.1f} min (<8 min): no mid-roll eligibility, and engine 'full' mode needs >=480s.")

    # -- hook (first ~30 seconds)
    hook_words = max(40, int(wpm * 0.5))
    hook_text = " ".join(ws[:hook_words])
    first_line = " ".join(ws[:14]).lower()
    hook_score = 0.0
    banned_open = [b for b in BANNED_OPENERS if b.lower() in first_line or text[:90].lower().startswith(b.lower())]
    if banned_open:
        rep["critical"].append(f"Banned/generic opener: '{banned_open[0]}'. Open with the stake/conflict, not a greeting.")
    has_num = bool(NUM_RE.search(hook_text))
    stakes = contains_any(hook_text, STAKES)
    entities = set(HOOK_ENTITY_RE.findall(hook_text))
    tension = contains_any(hook_text, TENSION)
    loops = contains_any(hook_text, OPEN_LOOP_CUES) + (["?"] if "?" in hook_text else [])
    hook_score += 3.0 if has_num else 0
    hook_score += 2.5 if stakes else 0
    hook_score += 1.5 if entities else 0
    hook_score += 1.5 if tension else 0
    hook_score += 1.5 if loops else 0
    if banned_open: hook_score = min(hook_score, 3.0)
    dims["hook"] = clamp(hook_score)
    if not has_num: rep["warn"].append("Hook (first ~30s) has no concrete number.")
    if not stakes: rep["warn"].append("Hook has no stakes word (money lost, jail, collapse, deadline...).")
    if not loops: rep["warn"].append("Hook plants no open question/loop.")

    # -- sentence rhythm (spoken)
    sl = [len(words(s)) for s in sents] or [0]
    mean_len = statistics.mean(sl)
    sd_len = statistics.pstdev(sl) if len(sl) > 1 else 0
    short_share = sum(1 for x in sl if x <= 6) / len(sl)
    long_share = sum(1 for x in sl if x >= 28) / len(sl)
    r1 = score_range(mean_len, 4, 9, 17, 30)
    r2 = score_range(short_share, 0.0, 0.15, 0.40, 0.75)
    r3 = 10.0 - clamp(long_share * 40)
    dims["rhythm"] = clamp((r1 + r2 + r3) / 3)
    if mean_len > 20: rep["warn"].append(f"Avg sentence {mean_len:.1f} words: too long for spoken delivery.")
    if long_share > 0.12: rep["warn"].append(f"{long_share*100:.0f}% sentences >=28 words; break them up.")
    if short_share < 0.12: rep["warn"].append("Few punch sentences (<=6 words); add rhythm hits.")
    rep["info"].append(f"sentences={len(sl)} mean_len={mean_len:.1f} sd={sd_len:.1f} short_share={short_share:.2f}")

    # -- re-hook spacing (tension markers over time)
    t = 0.0; marks = []
    for s in sents:
        w = len(words(s)); t0 = t; t += w / wpm * 60
        if contains_any(s, TENSION) or "?" in s:
            marks.append(t0)
    max_gap, prev = 0.0, 0.0
    for m in marks + [est_sec]:
        max_gap = max(max_gap, m - prev); prev = m
    dims["rehook"] = score_range(max_gap, 200, 0, 70, 180) if est_sec > 90 else 10.0
    if max_gap > 90: rep["warn"].append(f"Longest stretch without a turn/question: ~{max_gap:.0f}s (target <=75s).")
    rep["info"].append(f"turn_markers={len(marks)} max_gap={max_gap:.0f}s")

    # -- open loops across script
    loops_all = sum(len(re.findall(re.escape(c), text, flags=re.I)) for c in OPEN_LOOP_CUES)
    per_min = loops_all / max(1.0, est_sec / 60)
    dims["loops"] = score_range(per_min, 0.0, 0.4, 2.5, 6)
    if loops_all < 2 and est_sec > 240: rep["warn"].append("Almost no open-loop cues across the script.")

    # -- slop & filler
    slop = [(p, len(re.findall(re.escape(p), text, flags=re.I))) for p in SLOP_PHRASES]
    slop = [(p, c) for p, c in slop if c]
    slop_total = sum(c for _, c in slop)
    dims["originality_voice"] = clamp(10 - slop_total * 2.0)
    if slop: rep["warn"].append("Slop/filler phrases: " + ", ".join(f"'{p}' x{c}" for p, c in slop[:8]))
    if slop_total >= 4: rep["critical"].append(f"{slop_total} slop/filler phrases: reads machine-made (monetisation + retention risk).")

    # -- repetition
    starters = Counter(words(s)[0] for s in sents if words(s))
    top_start, top_cnt = (starters.most_common(1) or [("", 0)])[0]
    start_share = top_cnt / max(1, len(sents))
    toks = [w.strip("।.,?!\"'()").lower() for w in ws]
    tri = Counter(zip(toks, toks[1:], toks[2:]))
    rep3 = [(" ".join(k), v) for k, v in tri.most_common(30) if v >= 4 and len(" ".join(k)) > 10]
    d_rep = 10 - clamp((start_share - 0.10) * 60) - min(5, len(rep3) * 1.5)
    dims["repetition"] = clamp(d_rep)
    if start_share > 0.14: rep["warn"].append(f"{start_share*100:.0f}% of sentences start with '{top_start}'.")
    if rep3: rep["warn"].append("Repeated phrases: " + "; ".join(f"'{k}' x{v}" for k, v in rep3[:4]))

    # -- specificity: numbers, proper nouns, evidence
    per100 = lambda c: c / max(1, n_words) * 100
    n_nums = len(NUM_RE.findall(text))
    n_ent = len(set(HOOK_ENTITY_RE.findall(text)))
    ev = sum(len(re.findall(re.escape(c), text, flags=re.I)) for c in EVIDENCE_CUES)
    s_num = score_range(per100(n_nums), 0.2, 1.5, 6.0, 14)
    s_ev = score_range(ev / max(1.0, est_sec / 60), 0.0, 0.8, 6, 14)
    s_ent = score_range(n_ent / max(1.0, est_sec / 60), 0.2, 1.0, 12, 30)
    dims["specificity"] = clamp((s_num + s_ev + s_ent) / 3)
    if ev / max(1.0, est_sec / 60) < 0.6: rep["warn"].append("Low evidence density: name the filing/order/report on-screen and in narration.")
    rep["info"].append(f"numbers/100w={per100(n_nums):.1f} entities={n_ent} evidence_cues={ev}")

    # -- language mix
    dev = len(DEV_RE.findall(text)); lat = len(LAT_RE.findall(text))
    lat_share = lat / max(1, lat + dev)
    dims["language_mix"] = score_range(lat_share, -0.1, 0.05, 0.38, 0.80)
    if lat_share > 0.55: rep["warn"].append(f"Latin text {lat_share*100:.0f}%: too English-heavy for a Hindi-first channel.")
    if lat_share < 0.03: rep["warn"].append("Almost no English business terms: may sound textbook-Hindi.")

    # -- hygiene
    if re.search(r"\b(TODO|TBD|XXX|lorem)\b|\[[^\]]{0,40}\]|\*\*|^#", text, flags=re.I | re.M):
        rep["critical"].append("Markdown/stage tags/placeholders in spoken text ([..], **, TODO). TTS will read them.")
    weights = {"hook": 3.0, "rhythm": 1.2, "rehook": 1.6, "loops": 1.0, "originality_voice": 1.6,
               "repetition": 0.8, "specificity": 1.8, "language_mix": 0.7, "length": 0.8}
    overall = sum(dims[k] * w for k, w in weights.items()) / sum(weights.values())
    return {"words": n_words, "est_minutes": round(est_sec / 60, 2), "dims": {k: round(v, 1) for k, v in dims.items()},
            "overall": round(overall, 2), "report": rep}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script"); ap.add_argument("--wpm", type=int, default=150)
    ap.add_argument("--target-min", type=float, default=None)
    ap.add_argument("--pass-score", type=float, default=7.0); ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    text, _ = load_script(a.script)
    if len(text.split()) < 30:
        print("Script too short / empty."); sys.exit(2)
    res = analyse(text, a.wpm, a.target_min)
    ok = res["overall"] >= a.pass_score and not res["report"]["critical"]
    res["pass"] = ok
    if a.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        print(f"SCRIPT SCORECARD  words={res['words']}  est={res['est_minutes']} min  overall={res['overall']}/10  -> {'PASS' if ok else 'FAIL'}")
        for k, v in res["dims"].items(): print(f"  {k:<18} {v:>4}/10")
        for lvl in ("critical", "warn", "info"):
            for m in res["report"][lvl]: print(f"  [{lvl.upper()}] {m}")
    sys.exit(0 if ok else 1)

if __name__ == "__main__":
    main()
