# Smart Production V7 — Complete Runbook (`V7_STUDIO_CONSTITUTION.md`)

## Quick 1-Episode Workflow (Low Credit, Zero Phone Load)

1. **Pre-Flight Check (3s):**
   ```bash
   python3 scripts/v7_doctor.py
   ```
2. **Research (Free Live Web, 0 AI Credits):**
   ```bash
   python3 scripts/web_research.py "Your Topic Here"
   ```
3. **Draft Episode via AI Studio Keys (0 Antigravity Chat Quota):**
   ```bash
   python3 scripts/v7_draft.py "Your Topic Here" --slug my-topic --channel business --mode full --bible vox_documentary
   ```
4. **Extract & Run Google Flow Batch (Optional Hero Videos <= 4, Unlimited Photos):**
   ```bash
   python3 scripts/flow_manifest.py extract --max-hero-videos 4
   # Generate images/videos via deepx-google-flow using output/flow_batch_prompts.txt
   python3 scripts/flow_manifest.py ingest /sdcard/Download/FlowBatch
   ```
5. **Ship to 20× GitHub Cloud PCs & Fetch 4K Master:**
   ```bash
   bash scripts/ship_and_fetch.sh "feat: my-topic episode"
   ```
6. **Restore Any Past Episode Anytime:**
   ```bash
   python3 scripts/episode_manager.py list
   python3 scripts/episode_manager.py load <slug>
   ```
