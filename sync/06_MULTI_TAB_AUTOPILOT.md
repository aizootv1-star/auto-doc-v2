# 06 · Browser Operator & Full Gemini Web Autopilot (`auto-doc-v2`)

## 1. Keep 2–3 Browser Tabs Open Safely (Phone RAM + Battery Lock)
1. **Android/Realme UI Setup (One-Time):** Settings -> Battery -> AntiGem -> **Unrestricted / Allow background activity**, and lock AntiGem (`🔒`) in Recent Apps so idle tabs stay alive.
2. **Light-Tab Mode (Half RAM):** For text/JSON research & scripting tabs (**AI Mode**, **Gemini**, **ChatGPT**), open via `browser_open_url` with `block: ["media", "trackers"]` in `mobile` view (`gemini.google.com` stays `mobile`, never `desktop`).
3. **Full-Mode Only on Flow:** Keep **`flow.google.com`** in standard unblocked mode so **Nano Banana 3** images and transparent cutouts render/download properly.
4. **Self-Healing URL Lookup:** Always check `browser_list_tabs` by URL (`google.com/search?udm=50`, `gemini.google.com`, `flow.google.com`, `chatgpt.com`) instead of stale `tab_id`s. Save every result immediately to `tmp/` (`0%` work loss if Android restarts tabs).

---

## 2. Gemini Web — Full Power Extraction ("Nichod")
Use ALL 5 built-in powers of Jio Gemini Pro (`jgfact04@gmail.com`) at **`0` Antigravity quota**:
1. **`PRAMAN REKHA Daily Topic Radar` (`/scheduled`):** Already active daily -> picks filing-backed topics + ONE NUMBER.
2. **Deep Research (`Tools -> Deep Research`):** Crawls 100+ sources + generates cited report (use on `full` 8–12 min episodes or heavy geopolitics/postmortem dossiers).
3. **PDF / Drive Forensic Reader (`+ -> Drive / Files`):** Upload Annual Reports, SEBI/RBI orders, CAG PDFs straight into Gemini / AI Mode `4 Carbon` -> extract exact page numbers (`locator: "p.47"`).
4. **Installed Skill (`praman-rekha-showrunner`):** Converts dossier into V7.2 `PRAMAN REKHA™` Hinglish script + strict `beats.json` JSON (`<=13` words/beat, asymmetric rhythm, 14 plates, 8 reveals, 6 widgets, 17 Foley cues, `0` AI videos).
5. **Canvas Mode (`Tools -> Canvas`):** When refining dialogue pacing or tightening hooks, toggle Canvas for side-by-side paragraph edits without regenerating the whole script.

---

## 3. 2-Wave Operator Workflow (`browser-operator` Team)
- **Wave 1 (`AI Mode 4 Carbon` + `Gemini`):**
  1. Run `02_AI_MODE_CARBON_SCOUT.md` in `google.com/search?udm=50` (`4 Carbon`) -> save JSON to `tmp/aimode_claims.json`.
  2. Feed `tmp/aimode_claims.json` into `gemini.google.com/app` using **`praman-rekha-showrunner`** skill -> save markdown/JSON to `tmp/gemini_out.md`.
  3. Run: `python3 scripts/bridge_import.py --input tmp/gemini_out.md --ledger-in tmp/aimode_claims.json --verify`
- **Wave 2 (`Google Flow` Acc 1 & 2 + optional `ChatGPT` Parallel):**
  1. Send `04_CHATGPT_REDTEAM_CRITIC.md` to `chatgpt.com` for Hook/Title critique *(user solves CAPTCHA once if prompted)*.
  2. Simultaneously generate `output/flow_batch_prompts.txt` backdrops + transparent **Nano Banana 3** cutouts on `flow.google.com` -> `python3 scripts/flow_manifest.py ingest <folder>`.
- **Handoff to Main Conductor (Antigravity):** Run `bash scripts/local_still_qa.sh`, visually inspect `3` stills, fix any layout bug, then dispatch `5–20` GitHub Cloud PCs (`bash scripts/ship_and_fetch.sh`).
