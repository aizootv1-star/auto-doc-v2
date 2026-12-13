#!/usr/bin/env python3
"""
beats_quality_gate.py - CONTENT-quality gate for beats.json (complements watchdog_check.js, which only checks form).

Usage (from auto-doc-v2/):
  python3 scripts/beats_quality_gate.py [beats.json] [--ledger episodes/<slug>/claim_ledger.json] [--json]

Checks: hook strength, generic openers, citation specificity, claim-ledger coverage, visual identity
(style-count cap), re-hook spacing, B-roll dependence, slop phrases, act/chapter structure.
Exit 0 = pass, 1 = fail. Warnings never fail the gate.
"""
import argparse, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    from script_scorecard import BANNED_OPENERS, SLOP_PHRASES, STAKES, TENSION, NUM_RE, contains_any
except Exception:  # standalone fallback
    BANNED_OPENERS, SLOP_PHRASES, STAKES, TENSION = [], [], [], []
    NUM_RE = re.compile(r"\d+"); contains_any = lambda h, n: [x for x in n if x.lower() in h.lower()]

CORE_STYLES = {"2d", "2.5d", "dossier", "evidence", "newswall", "archival", "spreadsheet", "candlestick", "unitecon",
               "rivalry", "timeline", "network", "geomap", "chapter", "quote", "praman-rekha"}
ACCENT_OK = {"dark-documentary", "visual-investigation", "dataviz", "living-screencast", "map-explainer",
             "archive-lighttable", "briefing-board", "satellite-briefing", "text-flash-cuts", "news-package"}
HOOK_STYLES = {"2.5d", "evidence", "candlestick", "archival", "newswall", "dossier", "text-flash-cuts",
               "news-package", "quote", "geomap", "unitecon", "praman-rekha"}
GENERIC_CITES = {"google", "internet", "web", "news", "wikipedia", "youtube", "various", "online", "reddit",
                 "twitter", "social media", "stock photo", "pixabay", "source", "sources", "report", "media"}
SPECIFIC_RE = re.compile(r"(20\d\d|19\d\d|annual report|filing|drhp|prospectus|nclt|sebi|rbi|mca|bse|nse|ed |cbi|"
                         r"court|order|affidavit|press release|10-k|10-q|s-1|balance sheet|audit|chargesheet|fy\s?\d\d|q[1-4]|"
                         r"world bank|imf|fred|census|ministry|gazette|rti|investor|earnings call|transcript)", re.I)
DEV_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")

def secs(b, fps):
    d = b.get("durationInFrames") or 0
    if d > 0: return d / fps
    w = len(str(b.get("narration", "")).split())
    return max(1.2, w / 2.5)

def has_data_number(txt):
    t = txt.translate(DEV_DIGITS)
    return any(len(m.replace(",", "").replace(".", "")) >= 2 for m in re.findall(r"\d[\d,]*\.?\d*", t))

def run(doc, ledger=None):
    F, W, I = [], [], []
    beats = doc.get("beats") or []
    if not beats: return ["no beats"], W, I
    fps = doc.get("fps") or 60
    mode = doc.get("episodeMode", "full")
    t = 0.0; starts = []
    for b in beats:
        starts.append(t); t += secs(b, fps)
    total = t; I.append(f"beats={len(beats)} est_duration={total:.0f}s mode={mode}")

    # 1. hook
    first = beats[0]
    n0 = str(first.get("narration", ""))
    ht = " ".join(str(b.get("narration", "")) for b, s in zip(beats, starts) if s < 30)
    if contains_any(n0[:80], BANNED_OPENERS): F.append(f"beat0 opens with a generic greeting/opener ('{n0[:40]}...').")
    if not NUM_RE.search(ht.translate(DEV_DIGITS)): W.append("first 30s of narration has no concrete number.")
    if not contains_any(ht, STAKES): W.append("first 30s has no stakes word.")
    if first.get("style") not in HOOK_STYLES: W.append(f"beat0 style '{first.get('style')}' is a weak hook visual; prefer {sorted(HOOK_STYLES)[:5]}...")
    nb30 = sum(1 for s in starts if s < 30)
    if mode != "shorts-9x16" and nb30 < 7: W.append(f"only {nb30} beats in first 30s: hook pacing too slow (aim 8-14).")
    nb6 = sum(1 for s in starts if s < 6.5)
    if len(beats) >= 3 and total >= 12 and nb6 < 2:
        W.append(f"first 6.5s has only {nb6} beat(s): split hook into >=2 punchy micro-beats.")
    long_beats = [f"{b.get('id')}({secs(b, fps):.1f}s)" for b in beats if secs(b, fps) > 6.5]
    warn_long = [f"{b.get('id')}({secs(b, fps):.1f}s)" for b in beats if 5.5 < secs(b, fps) <= 6.5]
    if long_beats: F.append(f"beat duration exceeds 6.5s max cap (stalls retention): {long_beats[:6]}")
    elif warn_long: W.append(f"beats exceed 5.5s target: {warn_long[:6]}")

    # 2. citations
    def _has_praman_num(b):
        dp = b.get("dataPraman") or {}
        blob = " ".join(str(x) for x in (b.get("narration", ""), dp.get("statValue", ""), dp.get("odometerTo", "")) if x is not None)
        return has_data_number(blob)
    data_beats = [b for b in beats if _has_praman_num(b)]
    weak = []
    for b in data_beats:
        c = str(b.get("sourceCitation", "")).strip()
        base = re.sub(r"^source:\s*", "", c, flags=re.I).strip().lower()
        if not c or base in GENERIC_CITES or not SPECIFIC_RE.search(c): weak.append(b.get("id"))
    if data_beats:
        share = len(weak) / len(data_beats)
        I.append(f"data beats={len(data_beats)} weak/missing citations={len(weak)}")
        if share > 0.30 and mode != "short-test": F.append(f"{len(weak)}/{len(data_beats)} data beats have missing/generic sourceCitation (e.g. {weak[:6]}). Name the filing/order/report + year.")
        elif weak: W.append(f"weak citations on {weak[:8]}")

    # 3. ledger coverage
    if ledger is not None:
        by_beat = {}
        for c in ledger.get("claims", []): by_beat.setdefault(c.get("beat"), []).append(c)
        unc = [b.get("id") for b in data_beats if b.get("id") not in by_beat]
        ids = {b.get("id") for b in beats}
        ghost = sorted(k for k in by_beat if k and k not in ids)
        if data_beats and len(unc) / len(data_beats) > 0.15: F.append(f"{len(unc)}/{len(data_beats)} number-bearing beats have no claim in the ledger: {unc[:8]}")
        elif unc: W.append(f"beats without ledger claims: {unc[:8]}")
        if ghost: W.append(f"ledger references unknown beat ids: {ghost[:6]}")
    else:
        W.append("no --ledger given: claim coverage NOT verified.")

    # 4. identity / style discipline
    styles = [b.get("style") for b in beats]
    distinct = len(set(styles)); core_share = sum(1 for s in styles if s in CORE_STYLES) / len(styles)
    accent_share = sum(1 for s in styles if s in ACCENT_OK and s not in CORE_STYLES) / len(styles)
    I.append(f"distinct_styles={distinct} core_share={core_share:.0%} accent_share={accent_share:.0%}")
    if distinct > 24: F.append(f"{distinct} distinct styles: no visual identity (cap 24, target <=16).")
    elif distinct > 16: W.append(f"{distinct} distinct styles (target <=16).")
    if core_share < 0.70: W.append(f"only {core_share:.0%} beats use the 15 core scenes (target >=80%).")
    other = sorted({s for s in styles if s not in CORE_STYLES and s not in ACCENT_OK})
    if other and len(other) > 4: W.append(f"{len(other)} off-identity styles used: {other[:8]}")
    praman_beats = [b for b in beats if b.get("style") == "praman-rekha"]
    if len(praman_beats) >= 6:
        plates = [str((b.get("dataPraman") or {}).get("plate") or "cover-monolith") for b in praman_beats]
        if len(set(plates)) < 4:
            W.append(f"only {len(set(plates))} distinct PRAMAN REKHA plates across {len(praman_beats)} beats (aim >=4).")

    # 5. re-hook spacing
    marks = [s for b, s in zip(beats, starts) if contains_any(str(b.get("narration", "")), TENSION) or "?" in str(b.get("narration", ""))
             or b.get("style") in ("chapter", "quote", "evidence")]
    gap, prev = 0.0, 0.0
    for m in marks + [total]: gap = max(gap, m - prev); prev = m
    I.append(f"turn/re-hook markers={len(marks)} max_gap={gap:.0f}s")
    if gap > 140 and total > 150: F.append(f"{gap:.0f}s without a turn/question/chapter/evidence beat.")
    elif gap > 80 and total > 150: W.append(f"max gap between re-hooks {gap:.0f}s (target <=75s).")

    # 6. B-roll dependence & V7 Flow budget
    vq = sum(1 for b in beats if b.get("videoQuery")) / len(beats)
    flow_photos = sum(1 for b in beats if b.get("flowPhotoPrompt"))
    flow_videos = sum(1 for b in beats if b.get("flowVideoPrompt"))
    I.append(f"flow_photos={flow_photos} flow_hero_videos={flow_videos} stock_video={vq:.0%}")
    if flow_videos > 4: F.append(f"{flow_videos} flowVideoPrompt beats exceed max 4 hero-video budget.")
    if vq > 0.35: F.append(f"{vq:.0%} beats rely on stock video (cap 35%, target <=15%).")
    elif vq > 0.20: W.append(f"stock-video share {vq:.0%} (target <=15%).")

    # 7. slop in narration
    alltxt = " ".join(str(b.get("narration", "")) for b in beats)
    slop = [p for p in SLOP_PHRASES if p.lower() in alltxt.lower()]
    if len(slop) >= 3: F.append(f"slop phrases in narration: {slop[:6]}")
    elif slop: W.append(f"slop phrases: {slop}")

    # 8. structure
    chapters = sum(1 for s in styles if s == "chapter")
    if mode == "full" and total >= 420 and chapters < 3: W.append(f"{chapters} chapter beats; a 7+ min episode wants 3-5 act markers.")
    if mode == "full" and total > 14 * 60: W.append(f"duration {total/60:.1f} min > 14: retention risk for a new channel.")
    return F, W, I

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("beats", nargs="?", default="beats.json"); ap.add_argument("--ledger"); ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    doc = json.load(open(a.beats, encoding="utf-8"))
    if doc.get("title") == "Idle" and not doc.get("beats"):
        print("Idle slate: nothing to check."); sys.exit(0)
    ledger = json.load(open(a.ledger, encoding="utf-8")) if a.ledger and os.path.exists(a.ledger) else None
    F, W, I = run(doc, ledger)
    if a.json: print(json.dumps({"fail": F, "warn": W, "info": I, "pass": not F}, ensure_ascii=False, indent=2))
    else:
        for i in I: print("  [INFO]", i)
        for w in W: print("  [WARN]", w)
        for f in F: print("  [FAIL]", f)
        print("CONTENT GATE:", "PASS" if not F else f"FAIL ({len(F)})")
    sys.exit(0 if not F else 1)

if __name__ == "__main__":
    main()
