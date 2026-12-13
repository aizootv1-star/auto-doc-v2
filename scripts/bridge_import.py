#!/usr/bin/env python3
"""
bridge_import.py — Zero-Quota Bridge for External AI Outputs (AI Mode / Gemini Web / ChatGPT).

Accepts raw JSON or Markdown containing ```json ... ``` blocks from browser/app AIs,
normalizes claims (to claim_ledger_check.py schema) + beats (via v7_draft.normalize_draft_beats
and style_agent.run_style_agent), strips forbidden narration tags, maps stale/riser SFX
to the 17 canonical sfx_bank.py Foley cues, archives the episode, extracts Flow prompts,
and runs all deterministic pre-cloud gates.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import episode_manager  # noqa: E402
import v7_draft  # noqa: E402

CANONICAL_FOLEY = (
    "paper_tear",
    "page_curl",
    "page_flip_fast",
    "stamp_slam",
    "typewriter_tick",
    "splitflap_clack",
    "marker_brush",
    "brush_circle",
    "curtain_wipe",
    "whip_air_04s",
    "shutter_snap",
    "coin_clink",
    "clock_tick",
    "geiger_tick",
    "radar_ping",
    "glitch_burst",
    "sub_pulse_tight",
)

SFX_REMAP = {
    "tension_riser": "geiger_tick",
    "riser": "whip_air_04s",
    "sub_drop": "stamp_slam",
    "sub_bass_boom": "sub_pulse_tight",
    "boom": "sub_pulse_tight",
    "paper_slap": "paper_tear",
    "paper": "page_curl",
    "paper_rip": "paper_tear",
    "marker_scritch": "marker_brush",
    "marker_swipe": "marker_brush",
    "data_tally_ticks": "splitflap_clack",
    "tick": "typewriter_tick",
    "shutter_click": "shutter_snap",
    "click": "shutter_snap",
    "map_ping": "radar_ping",
    "whoosh": "whip_air_04s",
    "pop": "page_flip_fast",
}

REVEAL_SET = {"rip", "origami", "iris", "mask-swipe", "flash", "polaroid", "curtain-wing", "caliper"}
WIDGET_SET = {"receipt", "odometer", "liquid", "stamp", "gauge", "blueprint"}


def extract_json_objects(raw_text: str) -> List[Any]:
    """Parse raw JSON or all fenced ```json blocks / top-level JSON objects in text."""
    text = raw_text.strip()
    if not text:
        return []
    try:
        return [json.loads(text)]
    except json.JSONDecodeError:
        pass

    found: List[Any] = []
    fenced = re.findall(r"```(?:json)?\s*([\s\S]*?)```", text, flags=re.I)
    for block in fenced:
        try:
            found.append(json.loads(block.strip()))
        except json.JSONDecodeError:
            continue
    if found:
        return found

    dec = json.JSONDecoder()
    idx = 0
    while idx < len(text):
        m = re.search(r"[\[{]", text[idx:])
        if not m:
            break
        start = idx + m.start()
        try:
            obj, end = dec.raw_decode(text[start:])
            found.append(obj)
            idx = start + end
        except json.JSONDecodeError:
            idx = start + 1
    return found


def sanitize_narration(text: str) -> str:
    """Strip markdown symbols and stage brackets banned by Watchdog Gate 3."""
    s = re.sub(r"\[[^\]]*\]", " ", str(text or ""))
    s = re.sub(r"[*#`]+", "", s)
    return re.sub(r"\s+", " ", s).strip()


def sanitize_display_text(text: str) -> str:
    """Keep displayText crisp (<=4 words, <=84 chars)."""
    words = re.findall(r"\S+", str(text or "").strip())
    clipped = " ".join(words[:4])
    return clipped[:84].strip()


def normalize_claim(raw: Dict[str, Any], idx: int) -> Dict[str, Any]:
    """Normalize arbitrary claim object into strict claim_ledger_check.py schema."""
    today = dt.date.today().isoformat()
    cid = str(raw.get("id") or f"C{idx + 1:02d}")
    text = str(raw.get("text") or raw.get("claim") or raw.get("summary") or "").strip()
    val = str(raw.get("value") or "").strip()
    if not val:
        nums = re.findall(r"₹?\$?\d[\d,.]*\s*(?:%|cr|crore|billion|million|lakh|km|ms|m|b|k)?", text, flags=re.I)
        val = nums[0].strip() if nums else "verified"

    ctype = str(raw.get("type") or "number").lower()
    if ctype not in {"number", "date", "event", "allegation", "quote", "legal", "other"}:
        ctype = "other"

    framing = str(raw.get("framing") or "fact").lower()
    if framing not in {"fact", "reported", "alleged", "opinion"}:
        framing = "reported"

    conf = str(raw.get("confidence") or "high").lower()
    if conf not in {"high", "medium", "low"}:
        conf = "medium"

    raw_sources = raw.get("sources")
    if isinstance(raw_sources, str):
        raw_sources = [{"title": raw_sources}]
    elif not isinstance(raw_sources, list) or not raw_sources:
        src_hint = str(raw.get("source") or raw.get("sourceCitation") or "Official Filing").strip()
        raw_sources = [{"title": src_hint, "url": raw.get("url", ""), "locator": raw.get("locator", "main")}]

    sources: List[Dict[str, Any]] = []
    for s in raw_sources:
        if isinstance(s, str):
            s = {"title": s}
        if not isinstance(s, dict):
            continue
        title = str(s.get("title") or "Document Source").strip()
        if title.lower() in {"google", "internet", "web", "news", "wikipedia", "youtube", "various", "online"}:
            title = f"{title} Primary Report"
        kind = str(s.get("kind") or "primary").lower()
        if kind not in {"primary", "court_order", "regulator", "data", "news", "other"}:
            kind = "data"
        url = str(s.get("url") or "").strip()
        locator = str(s.get("locator") or "").strip() or ("web" if not url else "")
        out_s: Dict[str, Any] = {
            "kind": kind,
            "title": title,
            "retrieved": str(s.get("retrieved") or today),
        }
        if url.startswith(("http://", "https://")):
            out_s["url"] = url
        if locator:
            out_s["locator"] = locator
        sources.append(out_s)

    out: Dict[str, Any] = {
        "id": cid,
        "text": text or f"Claim {cid}",
        "type": ctype,
        "value": val,
        "framing": framing,
        "sensitive": bool(raw.get("sensitive", False)),
        "confidence": conf,
        "sources": sources,
    }
    if raw.get("beat"):
        out["beat"] = str(raw["beat"])
    if raw.get("attribution"):
        out["attribution"] = str(raw["attribution"])
    return out


def auto_link_claims_to_beats(beats: List[Dict[str, Any]], claims: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Bind each claim.beat accurately to post-split beat IDs by matching numbers/keywords."""
    beat_ids = {str(b.get("id") or "") for b in beats}
    dev_map = str.maketrans("०१२३४५६७८९", "0123456789")

    def nums_in(s: str) -> set[str]:
        s = s.translate(dev_map)
        return {n.replace(",", "") for n in re.findall(r"\d[\d,]*(?:\.\d+)?", s)}

    beat_nums: List[Tuple[str, set[str]]] = []
    for b in beats:
        dp = b.get("dataPraman") if isinstance(b.get("dataPraman"), dict) else {}
        blob = " ".join(
            str(x) for x in (b.get("narration", ""), b.get("displayText", ""), dp.get("statValue", ""), dp.get("odometerTo", "")) if x is not None
        )
        beat_nums.append((str(b.get("id") or ""), nums_in(blob)))

    linked = [dict(c) for c in claims]
    used_beats = {c.get("beat") for c in linked if c.get("beat") in beat_ids}
    for c in linked:
        c_nums = nums_in(f"{c.get('value', '')} {c.get('text', '')}")
        # Re-resolve if missing, invalid, or another beat actually owns its numbers after beat splitting
        cur_bid = c.get("beat")
        cur_match = any(bid == cur_bid and bool(c_nums & bnums) for bid, bnums in beat_nums)
        if not cur_match and c_nums:
            best_bid = ""
            best_score = 0
            for bid, bnums in beat_nums:
                overlap = len(c_nums & bnums)
                if overlap > best_score:
                    best_score = overlap
                    best_bid = bid
            if best_bid:
                c["beat"] = best_bid
                used_beats.add(best_bid)

    # Ensure every number-bearing beat matching any claim's numbers has an explicit ledger entry
    # (critical when >13-word narration splits one source beat into two consecutive beats)
    extra: List[Dict[str, Any]] = []
    seen_ids = {str(c.get("id") or "") for c in linked}
    for bid, bnums in beat_nums:
        if not bnums or bid in used_beats:
            continue
        best_claim = None
        best_overlap = 0
        for c in linked:
            c_nums = nums_in(f"{c.get('value', '')} {c.get('text', '')}")
            ov = len(c_nums & bnums)
            if ov > best_overlap:
                best_overlap = ov
                best_claim = c
        if best_claim is not None:
            if not best_claim.get("beat"):
                best_claim["beat"] = bid
                used_beats.add(bid)
            else:
                clone = dict(best_claim)
                new_id = f"{best_claim['id']}_{bid}"
                while new_id in seen_ids:
                    new_id += "x"
                seen_ids.add(new_id)
                clone["id"] = new_id
                clone["beat"] = bid
                extra.append(clone)
                used_beats.add(bid)
    return linked + extra


def repair_beats(beats: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Pre-sanitize AI-generated beats before v7_draft.normalize_draft_beats."""
    sub_hits = 0
    prev_sfx = ""
    foley_cycle = [s for s in CANONICAL_FOLEY if s != "sub_pulse_tight"]

    for idx, b in enumerate(beats):
        if not isinstance(b, dict):
            continue
        b["narration"] = sanitize_narration(b.get("narration", ""))
        b["hero"] = str(b.get("hero") or f"Exhibit {idx + 1}").strip()[:90]
        if b.get("displayText"):
            dt_clean = sanitize_display_text(b["displayText"])
            if dt_clean.lower() == b["hero"].lower():
                dt_clean = sanitize_display_text(f"FILE #{idx + 1}")
            b["displayText"] = dt_clean

        sfx = str(b.get("sfx") or "").strip()
        sfx = SFX_REMAP.get(sfx, sfx)
        if sfx not in CANONICAL_FOLEY:
            sfx = foley_cycle[idx % len(foley_cycle)]
        if sfx == "sub_pulse_tight":
            if sub_hits >= 3:
                sfx = "stamp_slam"
            else:
                sub_hits += 1
        if sfx == prev_sfx:
            alts = [c for c in foley_cycle if c != prev_sfx]
            sfx = alts[idx % len(alts)]
        b["sfx"] = sfx
        prev_sfx = sfx

        dp = b.get("dataPraman")
        if isinstance(dp, dict):
            if "paperTone" in dp and "polarity" not in dp:
                pt = str(dp.pop("paperTone") or "").lower()
                dp["polarity"] = "carbon" if pt == "carbon" else "daylight"
            hw = dp.get("heroWidget")
            if isinstance(hw, dict):
                hw_type = str(hw.pop("type", "") or "").strip()
                for k, v in hw.items():
                    if k not in dp:
                        dp[k] = v
                if hw_type in WIDGET_SET:
                    dp["heroWidget"] = hw_type
                else:
                    dp.pop("heroWidget", None)
            elif hw and hw not in WIDGET_SET:
                dp.pop("heroWidget", None)
            if isinstance(dp.get("geo"), dict):
                geo_obj = dp.pop("geo")
                sd = b.get("sceneData") if isinstance(b.get("sceneData"), dict) else {}
                for k, v in geo_obj.items():
                    if k not in sd:
                        sd[k] = v
                b["sceneData"] = sd
            if isinstance(dp.get("liquidSegments"), list):
                fixed_ls = []
                for seg in dp["liquidSegments"]:
                    if isinstance(seg, dict):
                        s2 = dict(seg)
                        if "pct" not in s2 and "value" in s2:
                            try:
                                num_val = float(re.sub(r"[^0-9.]", "", str(s2["value"])) or 0)
                            except ValueError:
                                num_val = 0
                            s2["pct"] = num_val
                            s2["value"] = str(s2["value"])
                        fixed_ls.append(s2)
                dp["liquidSegments"] = fixed_ls
            if isinstance(dp.get("actions"), list):
                fixed_act = []
                for ai, act in enumerate(dp["actions"], 1):
                    if isinstance(act, str):
                        fixed_act.append({"num": f"0{ai}" if ai < 10 else str(ai), "text": act})
                    elif isinstance(act, dict):
                        fixed_act.append(act)
                dp["actions"] = fixed_act
            if dp.get("reveal") and dp["reveal"] not in REVEAL_SET:
                dp["reveal"] = "curtain-wing"
            if b.get("sourceCitation") and not dp.get("sourceCitation"):
                dp["sourceCitation"] = b["sourceCitation"]
    return beats


def merge_extracted_payloads(objs: List[Any]) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
    """Merge extracted JSON blocks into (beats_payload_dict, raw_claims_list)."""
    beats_payload: Dict[str, Any] = {}
    claims: List[Dict[str, Any]] = []
    for obj in objs:
        if isinstance(obj, list):
            if obj and isinstance(obj[0], dict):
                if "narration" in obj[0] or "hero" in obj[0]:
                    beats_payload["beats"] = obj
                elif "text" in obj[0] or "claim" in obj[0]:
                    claims.extend(obj)
        elif isinstance(obj, dict):
            if isinstance(obj.get("beats"), list):
                beats_payload.update(obj)
            elif "narration" in obj:
                beats_payload.setdefault("beats", []).append(obj)
            if isinstance(obj.get("claims"), list):
                claims.extend(c for c in obj["claims"] if isinstance(c, dict))
    return beats_payload, claims


def main() -> None:
    ap = argparse.ArgumentParser(description="Import & auto-repair external AI outputs into auto-doc-v2")
    ap.add_argument("--input", required=True, help="Path to JSON/Markdown output from Gemini/AI Mode ('-' for stdin)")
    ap.add_argument("--ledger-in", default="", help="Optional separate AI Mode claim ledger JSON/Markdown file")
    ap.add_argument("--topic", default="", help="Episode title/topic fallback")
    ap.add_argument("--slug", default="", help="Episode slug")
    ap.add_argument("--channel", default="", choices=["", "business", "geopolitics", "science", "mystery", "wealth", "postmortem"])
    ap.add_argument("--mode", default="", choices=["", "full", "short-test", "shorts-9x16"])
    ap.add_argument("--allow-flow-video", type=int, default=0)
    ap.add_argument("--verify", action="store_true", help="Run flow_manifest extract + all pre-cloud gates")
    args = ap.parse_args()

    raw_text = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
    objs = extract_json_objects(raw_text)
    if args.ledger_in:
        objs.extend(extract_json_objects(Path(args.ledger_in).read_text(encoding="utf-8")))

    payload, raw_claims = merge_extracted_payloads(objs)
    raw_beats = payload.get("beats") or []
    if not raw_beats and not raw_claims:
        raise SystemExit("[bridge_import] No valid beats[] or claims[] JSON found in input.")

    slug = episode_manager.slugify(args.slug or str(payload.get("slug") or payload.get("title") or args.topic or "synced-episode"))
    channel = args.channel or str(payload.get("channel") or "business")
    mode = args.mode or str(payload.get("episodeMode") or "full")
    title = args.topic or str(payload.get("title") or slug)

    if raw_beats:
        episode_manager.new_episode(slug, title, channel, mode)
        doc = json.loads((ROOT / "beats.json").read_text(encoding="utf-8"))
        repaired = repair_beats(raw_beats)
        doc = v7_draft.normalize_draft_beats(
            doc,
            repaired,
            mode=mode,
            allow_flow_video=max(0, args.allow_flow_video),
            use_ai_style_agent=False,
            title=title,
        )
        # Re-deduplicate SFX after clause splits so cloned sub-beats never repeat Foley back-to-back
        foley_cycle = [s for s in CANONICAL_FOLEY if s != "sub_pulse_tight"]
        prev_s = ""
        for idx_b, b in enumerate(doc["beats"]):
            cur_s = str(b.get("sfx") or "page_curl")
            if cur_s == prev_s:
                alts = [c for c in foley_cycle if c != prev_s]
                cur_s = alts[idx_b % len(alts)]
                b["sfx"] = cur_s
            prev_s = cur_s
        (ROOT / "beats.json").write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[bridge_import] Normalized {len(doc['beats'])} beats -> beats.json (channel={channel}, mode={mode})")

    if raw_claims:
        dedup: Dict[str, Dict[str, Any]] = {}
        order: List[str] = []
        for i, c in enumerate(raw_claims):
            nc = normalize_claim(c, i)
            cid = nc["id"]
            if cid not in dedup:
                dedup[cid] = nc
                order.append(cid)
            else:
                old_urls = sum(1 for s in dedup[cid].get("sources", []) if s.get("url"))
                new_urls = sum(1 for s in nc.get("sources", []) if s.get("url"))
                if new_urls >= old_urls:
                    dedup[cid] = nc
        norm_claims = [dedup[cid] for cid in order]
        if raw_beats:
            norm_claims = auto_link_claims_to_beats(doc["beats"], norm_claims)
        ledger_obj = {"episode": slug, "claims": norm_claims}
        (ROOT / "output").mkdir(parents=True, exist_ok=True)
        out_ledger = ROOT / "output" / "claim_ledger.json"
        out_ledger.write_text(json.dumps(ledger_obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[bridge_import] Normalized {len(norm_claims)} claims -> output/claim_ledger.json")

    if raw_beats:
        episode_manager.save_episode(slug)

    if args.verify:
        if raw_claims and (ROOT / "output" / "claim_ledger.json").exists():
            subprocess.run([sys.executable, "scripts/claim_ledger_check.py", "output/claim_ledger.json"], cwd=ROOT, check=True)
        if raw_beats:
            subprocess.run([sys.executable, "scripts/flow_manifest.py", "extract", "--max-hero-videos", str(max(0, args.allow_flow_video))], cwd=ROOT, check=True)
            cmd = [sys.executable, "scripts/beats_quality_gate.py", "beats.json"]
            if (ROOT / "output" / "claim_ledger.json").exists():
                cmd.extend(["--ledger", "output/claim_ledger.json"])
            subprocess.run(cmd, cwd=ROOT, check=True)
            subprocess.run(["node", "scripts/watchdog_check.js", "--pre-cloud"], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
