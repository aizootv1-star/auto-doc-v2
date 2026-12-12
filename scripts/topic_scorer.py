#!/usr/bin/env python3
"""
topic_scorer.py - rank episode ideas with a fixed rubric so topic choice is not vibes.

Usage:
  python3 scripts/topic_scorer.py topics.json          # prints ranked table
  topics.json = [{"topic":"...","audience":4,"story":5,"evidence":4,"unique":3,"legal":4,"visual":4,"series":3,"timing":2,"notes":"..."}]
All ratings 1-5 (legal: 5 = low risk, 1 = high defamation/regulatory risk; evidence: 5 = primary documents publicly available).
HARD GATES (NO-GO regardless of score): evidence < 3, legal < 3, story < 3.
"""
import json, sys
W = {"audience": 2.0, "story": 2.5, "evidence": 2.5, "unique": 2.0, "legal": 1.5, "visual": 1.0, "series": 0.8, "timing": 0.7}
LABEL = {"audience": "Audience pull (would a stranger click?)", "story": "Story (stakes, reversals, a human)",
         "evidence": "Evidence (public primary docs)", "unique": "Unique angle vs top-10 results",
         "legal": "Legal safety (5=safe)", "visual": "Visual evidence available", "series": "Series/spin-off potential", "timing": "Timeliness"}

def score(t):
    tot = sum(t.get(k, 0) * w for k, w in W.items()); mx = sum(5 * w for w in W.values())
    s = round(tot / mx * 100, 1)
    gates = [f"{k}<3" for k in ("evidence", "legal", "story") if t.get(k, 0) < 3]
    return s, gates

def main():
    if len(sys.argv) < 2: print(__doc__); sys.exit(2)
    topics = json.load(open(sys.argv[1], encoding="utf-8"))
    rows = []
    for t in topics:
        s, g = score(t); rows.append((s, g, t))
    rows.sort(key=lambda r: (bool(r[1]), -r[0]))
    print(f"{'#':<3}{'SCORE':<7}{'VERDICT':<22}TOPIC")
    for i, (s, g, t) in enumerate(rows, 1):
        verdict = "NO-GO (" + ",".join(g) + ")" if g else ("GREEN" if s >= 72 else "MAYBE" if s >= 60 else "WEAK")
        print(f"{i:<3}{s:<7}{verdict:<22}{t['topic']}")
        if t.get("notes"): print(f"{'':<32}note: {t['notes']}")
    best = [r for r in rows if not r[1]]
    if best: print(f"\nPick: {best[0][2]['topic']}  (score {best[0][0]})")
    else: print("\nNo viable topic: improve evidence/legal/story first.")

if __name__ == "__main__":
    main()
