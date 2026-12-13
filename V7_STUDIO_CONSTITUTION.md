# Smart Production V7 — Complete Runbook (`V7_STUDIO_CONSTITUTION.md`)

## Quick 1-Episode Workflow (Remotion-First Motion, Low Credit, Zero Phone Load)

1. **Pre-Flight Check (3s):**
   ```bash
   python3 scripts/v7_doctor.py
   ```
2. **Research (Free Live Web, 0 AI Credits):**
   ```bash
   python3 scripts/web_research.py "Your Topic Here"
   ```
3. **Draft Episode via AI Studio Keys OR Browser Multi-AI Sync (`sync/`):**
   ```bash
   python3 scripts/v7_draft.py "Your Topic Here" --slug my-topic --channel business --mode full --bible praman_rekha_master
   # OR import Gemini Neon + AI Mode 4 Carbon output directly (0 Antigravity quota):
   python3 scripts/bridge_import.py --input tmp/gemini_out.md --verify
   ```
4. **Extract & Run Google Flow Photo/Cutout Batch (Unlimited Photos & Subjects, 0 Video Credits):**
   ```bash
   python3 scripts/flow_manifest.py extract --max-hero-videos 0
   # Generate vibrant backdrop photos (<bid>.png) & foreground cutout subjects (<bid>_cutout.png) via Google Flow
   python3 scripts/flow_manifest.py ingest /sdcard/Download/FlowBatch
   ```
5. **Run Content, Watchdog & Local Visual Still QA (~10s on Phone):**
   ```bash
   bash scripts/run_gates.sh episodes/my-topic beats.json
   node scripts/watchdog_check.js --pre-cloud
   bash scripts/local_still_qa.sh
   ```
6. **Ship to 5–20× GitHub Cloud PCs & Fetch Master + Thumbnail Kit:**
   ```bash
   bash scripts/ship_and_fetch.sh "feat: my-topic episode"
   # Or run the full 1-command orchestrator: bash scripts/produce.sh ...
   ```
7. **Restore Any Past Episode Anytime:**
   ```bash
   python3 scripts/episode_manager.py list
   python3 scripts/episode_manager.py load <slug>
   ```
