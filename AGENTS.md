# `auto-doc-v2` — Single Source of Truth (`V7 Smart Cloud Studio`)

**Workspace Lock**: `/data/user/0/ai.antigem/files/home/auto-doc-v2`
- **Phone (`Termux/AntiGem`)** = Lightweight Control Room ONLY (research, `v7_draft.py`, Flow batch queue, `watchdog_check.js --pre-cloud`, `ship_and_fetch.sh`). Never run heavy TTS, Whisper, `rembg`, or Remotion rendering on phone.
- **GitHub Cloud (`5–20` parallel PCs)** = TTS (`Enceladus`), `faster-whisper`, optional Pixabay, `rembg`, 4-mood `-14 LUFS` mix, 4K60 Remotion shard rendering, 12-tile QA contact sheet.
- **Google Flow** = Unlimited batch photos (`flowPhotoPrompt`, 0 video credits) + strict-budget hero videos (`flowVideoPrompt`, max `3–4` per episode with Upscale from 1,050/day credits).
- **Google Colab (`T4 GPU`)** = On-demand only for custom 3D Blender / Three.js hero clips (`colab3dPrompt`), always disconnected after export.

---

## 1. Zero-Data-Loss & Pre-Set Pipeline (Always Run in Order)
1. `python3 scripts/v7_doctor.py` — Verify local CLIs, keys, secrets, and watchdog status.
2. `python3 scripts/episode_manager.py new <slug> --channel <niche> --mode <full|short-test|shorts-9x16>` — Archives any active episode into `episodes/<slug>/` before starting fresh.
3. `python3 scripts/web_research.py "<topic>"` — Gather live factual brief into `output/research_brief.json`.
4. `python3 scripts/v7_draft.py "<topic>" --slug <slug> --channel <niche> --mode <mode>` — Uses your **Google AI Studio API keys** (`GEMINI_API_KEYS`, 0 Antigravity chat quota!) + `bible/` Style Bibles + `style_agent.py` to craft `beats.json`.
5. `python3 scripts/flow_manifest.py extract --max-hero-videos 4` — Extracts unlimited Flow photo prompts + max 4 hero video prompts (`output/flow_batch_prompts.txt`).
   - Run `deepx-google-flow` batch generation → download into a folder → `python3 scripts/flow_manifest.py ingest <folder>`.
6. `bash scripts/ship_and_fetch.sh "feat: <slug>"` — Auto-archives episode, stages Flow/Colab media into rolling `media-stage` release (zero git bloat!), runs 5–20 GitHub Cloud PCs, and delivers `final_video.mp4` + `preview_720p.mp4` + `qa_grid.png` + 3 thumbnails + SRT to `/sdcard/Download/Yt final video/` and `output/`.

---

## 2. Visual, Pacing & Credit Rules (V7 Upgrade)
- **Hook & Arc**: Open `0–10s` (Beat 0) with concrete conflict/stakes + a `flowVideoPrompt` hero clip or `2.5d`/`candlestick`/`news-package`. Never start with a slow logo or chronological bio.
- **Flow-First Hybrid Media (Pixabay is OPTIONAL `0–15%`, NEVER forced)**:
  - Primary custom visuals: Unlimited Google Flow photos + Remotion 118 styles (`CameraRig25D`, `HeroGeoMap`, `HeroNewsWall`, `HeroUnitEconomics`, `HeroDossierCard`, `HeroSplitRivalry`, `HeroCandlestickWipe`).
  - Hero motion (`<= 4` clips/episode): Google Flow upscaled video hooks (`flowVideoPrompt`) or Colab T4 3D (`colab3dPrompt`).
  - Optional Stock (`0–15%`): `videoQuery` / `imageQuery` ONLY when real-world authentic footage genuinely beats custom visuals.
- **Anti-Robotic Pacing**: Mix `1.8s–2.8s` punch beats with `4.0s–6.5s` evidence breakdowns (`wordCount stdDev >= 2.5`), zero consecutive duplicate `style` or `sfx`, max `2` consecutive `pan` transitions.
- **One Focal Text (`<= 4` words)**: Never duplicate text across `hero`, `displayText`, and `subtext`. Keep `showBurnedSubtitles: false` by default (`subtitles.srt` handles CC).
- **Voiceover & Mix**: Gemini 3.8 Flash TTS (`Enceladus`) with locked documentary `speech_metadata.style` (`-14 LUFS`, `-1.5 dBTP`, `0.35s–0.45s` silence before major reveals). Whole-episode `edge-tts` fallback only — never mix voices mid-video.

---

## 3. Agent Deployment Discipline (Save Antigravity Quota)
- **1 Main Agent** for planning, `beats.json` polish, and post-QA fixes (`Medium` thinking for fixes; `High` only for final review).
- **Flow Batch Agent** deployed ONLY when generating `output/flow_manifest.json` assets via `deepx-google-flow`.
- **Zero local `/swarm` on fixes or rendering**: GitHub Actions (`5–20` runners) is your free parallel swarm.
