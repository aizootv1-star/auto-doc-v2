# `auto-doc-v2` — Single Source of Truth (`V7 Remotion-First Cloud Studio`)

**Workspace Lock**: `/data/user/0/ai.antigem/files/home/auto-doc-v2`
- **Phone (`Termux/AntiGem`)** = Lightweight Control Room ONLY (research, `v7_draft.py`, Flow photo/cutout batch, `watchdog_check.js --pre-cloud`, `local_still_qa.sh`, `ship_and_fetch.sh`). Never run heavy TTS, Whisper, `rembg`, or full Remotion video rendering on phone.
- **GitHub Cloud (`5–20` parallel PCs)** = TTS (`Enceladus`), `faster-whisper`, optional Pixabay, `rembg` PNG cutout extraction, 4-mood `-14 LUFS` mix, optional HyperFrames HTML-clip pass, shard rendering, `1080p`/upscaled master stitch + 12-tile QA contact sheet.
- **Remotion Motion Engine (`src/engine/`)** = Primary motion driver across `9:16`, `4:3`, and `16:9` via `useVideoConfig()`, animated PNG cutouts (`cutoutSrc` -> `rembg`), kinetic typography, rough-notation highlights, dynamic SVGs, and charts (**`0` forced AI video** by default).
- **Google Flow** = Unlimited batch scene backdrops (`flowPhotoPrompt`) + isolated foreground subjects (`flowCutoutPrompt`), `0` video credits by default (`flowVideoPrompt` strictly opt-in `<= 4` only when explicitly requested).
- **Google Colab (`T4 GPU`)** = On-demand only for custom 3D Blender / Three.js hero clips (`colab3dPrompt` via `scripts/colab_3d_worker.py`), always disconnected after export.

---

## 1. Zero-Data-Loss & Pre-Set Pipeline (Always Run in Order)
1. `python3 scripts/v7_doctor.py` — Verify local CLIs, keys, secrets, and watchdog status.
2. `python3 scripts/episode_manager.py new <slug> --channel <niche> --mode <full|short-test|shorts-9x16>` — Archives any active episode into `episodes/<slug>/` before starting fresh.
3. `python3 scripts/web_research.py "<topic>"` — Gather live factual brief into `output/research_brief.json`.
4. `python3 scripts/v7_draft.py "<topic>" --slug <slug> --channel <niche> --mode <mode>` — Uses your **Google AI Studio API keys** (`GEMINI_API_KEYS`, 0 Antigravity chat quota!) + `bible/` Style Bibles + `style_agent.py` to craft `beats.json` (`0` AI video by default).
5. `python3 scripts/flow_manifest.py extract --max-hero-videos 0` — Extracts Flow backdrop & isolated cutout prompts (`output/flow_batch_prompts.txt`).
   - Generate via `deepx-google-flow` batch → download into a folder → `python3 scripts/flow_manifest.py ingest <folder>`.
6. `bash scripts/run_gates.sh beats.json output/claim_ledger.json && node scripts/watchdog_check.js --pre-cloud && bash scripts/local_still_qa.sh` — Validates copy, ledger, schema, and renders 3 local verification PNGs before cloud dispatch.
7. `bash scripts/ship_and_fetch.sh "feat: <slug>"` (or run Steps 1–7 + thumbnail/SEO + backup via `bash scripts/produce.sh ...`).

---

## 2. Visual, Pacing & Credit Rules (V7 Remotion-First)
- **Hook & Arc**: Open `0–10s` (Beat 0) with concrete conflict/ONE NUMBER + kinetic cutout/data/map motion (`2.5d`, `candlestick`, `rivalry`, `news-package`). Never start with a slow logo or chronological bio.
- **2.0–2.5s Micro-Beat Rule & Vibrant Media**: Fire sub-beat motion every `<= 2.5s`. Keep photos full-color (`brightness >= 0.80`) with localized gradient scrims behind text ONLY — never wash imagery to muddy dark grayscale.
- **Anti-Robotic Pacing**: Mix `1.8s–2.8s` punch beats with `4.0s–6.5s` evidence breakdowns (`wordCount stdDev >= 2.5`), `<= 16` style identity per episode, zero consecutive duplicate `style` or `sfx`, max `2` consecutive cardinal `pan` transitions.
- **One Focal Text (`<= 4` words)**: Never duplicate text across `hero`, `displayText`, and `subtext`. Respect mobile safe zones (`>= 280px` bottom clear on `9:16`).
- **Voiceover & Mix**: Gemini 3.8 Flash TTS (`Enceladus`) with locked documentary `speech_metadata.style` (`-14 LUFS`, `-1.5 dBTP`, `0.35s–0.45s` silence before major reveals).

---

## 3. Agent Deployment Discipline (Save Antigravity Quota)
- **1 Main Agent** for planning, `beats.json` polish, and post-QA fixes.
- **Flow Batch Agent** deployed ONLY when generating `output/flow_manifest.json` photo/cutout assets via `deepx-google-flow`.
- **Zero local `/swarm` on fixes or rendering**: GitHub Actions (`5–20` runners) is your free parallel swarm.
