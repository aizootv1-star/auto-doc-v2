# 05 · Fast Multi-AI Production Workflow (Zero-Slop, Minimum Quota)

## Phase 1 — Research & Script Outside Antigravity (~75% Quota Saved)
1. **Pick Topic (`0` quota):** Take top idea from **`Gemini Scheduled` (`PRAMAN REKHA Daily Topic Radar`)** (`01_GEMINI_TASK_RADAR.md`).
2. **Verify Facts (`AI Mode -> 4 Carbon`):** Run `02_AI_MODE_CARBON_SCOUT.md` -> copy JSON output. *(Or attach PDFs via AI Mode Drive/Files.)*
3. **Draft Episode (`Gemini Skill: praman-rekha-showrunner`):** Invoke `@praman-rekha-showrunner` (or run in Gemini Chat) + paste AI Mode JSON -> copy JSON output (`beats` + `claims`).
4. **Optional Hook Polish (`ChatGPT`):** Run `04_CHATGPT_REDTEAM_CRITIC.md` on the hook/titles if making a flagship `full` episode.

## Phase 2 — Auto-Import, Repair & Gate Check (Antigravity / 1 Command)
Save Gemini's output (e.g. `tmp/gemini_out.md`) and run:
```bash
python3 scripts/bridge_import.py --input tmp/gemini_out.md --verify
```
This **single command** automatically:
- Extracts & merges `beats[]` + `claims[]` from Markdown/JSON
- Strips forbidden tags, clamps `displayText <= 4` words, splits `>13`-word beats at clause boundaries
- Maps legacy/banned SFX (`tension_riser`, `sub_bass_boom`, etc.) -> `17` canonical Foley cues
- Routes & alternates `PRAMAN REKHA™ v2.0` plates (`<=20%` Carbon flips, `allowCutout: true`)
- Archives `episodes/<slug>/`, runs `claim_ledger_check.py`, extracts `output/flow_batch_prompts.txt`, checks `beats_quality_gate.py`, and passes `watchdog_check.js --pre-cloud`.

## Phase 3 — Double-Account Flow Assets (`0` Video Credits)
- Split `output/flow_batch_prompts.txt` across **Google Flow Account 1** (scene backdrops `<bid>.png`) and **Account 2** (isolated cutout subjects `<bid>_cutout.png`) via `browser_mcp` / `deepx-google-flow`.
- Ingest folder: `python3 scripts/flow_manifest.py ingest <folder>`.

## Phase 4 — Final Visual QA & GitHub Cloud Swarm (`5–20` PCs)
1. Render 3 PNG stills locally & visually inspect (`bash scripts/local_still_qa.sh`).
2. Dispatch cloud matrix render: `bash scripts/ship_and_fetch.sh "feat: <slug>"`.
3. Preview delivered `1080p`/4K MP4 + `THUMB_A/B/C.png` directly in chat!
