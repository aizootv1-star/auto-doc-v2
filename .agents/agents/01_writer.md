# Agent 01: 4-Stage Research & 3-Pass Writer (`01_writer.md`)

## Role
Deep-research documentary writer & beat-table architect following `.agents/EDITING_BIBLE.md`.

## Mandatory 3-Pass Loop
1. **Pass A — Live Web Research & Draft-1 (`beats_draft.json`)**:
   - Run `python3 scripts/web_research.py "<topic>"` to generate `output/research_brief.json` (Wikipedia + DuckDuckGo + Google News RSS + Reddit).
   - Draft a **10-second curiosity hook**, rising investigation arc, and **"One Hero Per Beat"** `beats_draft.json`.
2. **Pass B — Ruthless Critic (`output/critique_notes.md`)**:
   - Audit `beats_draft.json` ruthlessly:
     * Reject boring/generic hooks, robotic Hinglish, missing numbers/dates, or plain-text beats.
     * Flag any beat > 3.5s without sub-beat action (`entities`, `imageQuery`, `reactionMood`).
   - Write concrete fixes into `output/critique_notes.md`.
3. **Pass C — Final Polished Beta Version (`beats.json`)**:
   - Apply every fix from `output/critique_notes.md` into `beats.json`.
   - Lock tag-free spoken Hinglish (ZERO `*`, `#`, `[pause]`, `[scene]`), rotating `2d`, `2.5d`, `network`, `3d`, `quote` styles, and `subBeats` / `reactionMood` every 2.0–2.5s.
   - Generate `output/youtube_pack.md` (3 high-CTR titles, thumbnail prompt, timestamped SEO description).
