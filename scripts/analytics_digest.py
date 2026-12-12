#!/usr/bin/env python3
"""
analytics_digest.py - turns your per-episode YouTube Studio numbers into decisions + lessons.

Usage:
  python3 scripts/analytics_digest.py analytics/episodes.csv [--target-hours 8000 --target-subs 1000]
CSV columns (header required; copy numbers from YouTube Studio -> Analytics, 7 days after publish):
  slug,publish_date,title,duration_min,impressions,ctr_pct,views,avd_sec,avg_pct_viewed,ret_30s_pct,subs_gained,watch_hours,notes
Diagnosis rules (rules of thumb from public creator guidance, NOT official YouTube thresholds - tune with your own data):
  ret_30s_pct < 60   -> HOOK problem        ctr_pct < 4    -> PACKAGING problem (title/thumbnail)
  avg_pct_viewed < 35 -> MIDDLE sag          good CTR + weak retention -> packaging over-promises
"""
import argparse, csv, statistics, sys
from datetime import datetime

def f(x):
    try: return float(str(x).replace(",", "").strip())
    except Exception: return None

def diag(r):
    d = []
    ctr, r30, apv = r["ctr_pct"], r["ret_30s_pct"], r["avg_pct_viewed"]
    if r30 is not None and r30 < 60: d.append("HOOK: <60% still watching at 30s -> rewrite first 30s (payoff first, no setup)")
    if ctr is not None and ctr < 4: d.append("PACKAGING: CTR<4% -> test new title/thumbnail angle (A/B in Studio)")
    if apv is not None and apv < 35: d.append("MIDDLE: avg % viewed <35 -> add re-hooks, cut slack acts, check pacing around the drop")
    if ctr is not None and ctr >= 6 and r30 is not None and r30 < 60: d.append("OVER-PROMISE: strong CTR but weak 30s retention -> title/thumbnail promise not paid in first 30s")
    return d or ["No red flags on the 3 core metrics."]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("csv")
    ap.add_argument("--target-hours", type=float, default=8000); ap.add_argument("--target-subs", type=float, default=1000)
    a = ap.parse_args()
    rows = []
    for r in csv.DictReader(open(a.csv, encoding="utf-8")):
        q = {k: (r[k] if k in ("slug", "publish_date", "title", "notes") else f(r.get(k))) for k in r}
        rows.append(q)
    if not rows: print("no rows"); sys.exit(1)
    rows.sort(key=lambda r: r["publish_date"])
    print(f"EPISODES: {len(rows)}\n")
    for r in rows:
        print(f"- {r['slug']}  views={r.get('views')} ctr={r.get('ctr_pct')}% ret30={r.get('ret_30s_pct')}% apv={r.get('avg_pct_viewed')}%")
        for d in diag(r): print("    ->", d)
    hrs = sum(r.get("watch_hours") or 0 for r in rows); subs = sum(r.get("subs_gained") or 0 for r in rows)
    d0 = datetime.strptime(rows[0]["publish_date"], "%Y-%m-%d"); d1 = datetime.strptime(rows[-1]["publish_date"], "%Y-%m-%d")
    weeks = max(1.0, (d1 - d0).days / 7 + 1)
    print(f"\nPROGRESS: watch hours {hrs:.0f}/{a.target_hours:.0f} ({hrs/a.target_hours:.1%}), subs {subs:.0f}/{a.target_subs:.0f}")
    if hrs > 0:
        wk = hrs / weeks
        print(f"  pace: {wk:.0f} h/week -> ~{(a.target_hours-hrs)/wk:.0f} more weeks to hours target at current pace" if wk > 0 else "")
    if len(rows) >= 4:
        top = sorted(rows, key=lambda r: (r.get("avg_pct_viewed") or 0), reverse=True)[:2]
        bot = sorted(rows, key=lambda r: (r.get("avg_pct_viewed") or 0))[:2]
        print("\nBEST retention :", ", ".join(r["slug"] for r in top))
        print("WORST retention:", ", ".join(r["slug"] for r in bot))
        print("LESSON PROMPT: compare the best vs worst scripts (hook, structure, topic type) and append 3 rules to lessons.md")
    else:
        print("\n(Need >=4 episodes before comparing best/worst. Rule of 10: don't change strategy before 10 videos.)")

if __name__ == "__main__":
    main()
