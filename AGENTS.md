# `auto-doc-v2` — Single Source of Truth (`V7.2 PRAMAN REKHA™ Cloud Studio`)

**Workspace Lock**: `/data/user/0/ai.antigem/files/home/auto-doc-v2`
- **Phone (`Termux/AntiGem`)** = Lightweight Control Room ONLY (research, `v7_draft.py`, Flow photo/cutout batch, `watchdog_check.js --pre-cloud`, `local_still_qa.sh`, `ship_and_fetch.sh`). Never run heavy TTS, Whisper, `rembg`, or full Remotion video rendering on phone.
- **GitHub Cloud (`5–20` parallel PCs)** = TTS (`Enceladus`), `faster-whisper`, optional Pixabay, `rembg` PNG cutout extraction, 4-mood CC0 `-14 LUFS` mix + `17` Foley cues + `earshot_qa.py`, optional HyperFrames HTML-clip pass, shard rendering, `1080p`/upscaled master stitch + 12-tile QA contact sheet.
- **Flagship Visual Engine (`PRAMAN REKHA™ v2.0`, style #119 of 119)** = `HeroPramanRekha.tsx` (`80%` Daylight Mineral Paper / Atlas Vellum `#F2EDE2`–`#F5F0E5`, `<= 20%` Matte Jet-Carbon `#111215` Guillotine polarity flips, `8` tactile reveals, `6` forensic widgets, `14` plates, invariant Vermilion `#C8321A`) + curated hybrid Core engines (`candlestick`, `rivalry`, `satellite-briefing`, `2.5d`) across `9:16`, `4:3`, and `16:9` via `useVideoConfig()` (**`0` forced AI video** by default).
- **Google Flow** = Unlimited batch scene backdrops (`flowPhotoPrompt`) + isolated foreground subjects (`flowCutoutPrompt`), `0` video credits by default (`flowVideoPrompt` strictly opt-in `<= 4` only when explicitly requested).
- **Google Colab (`T4 GPU`)** = On-demand only for custom 3D Blender / Three.js hero clips (`colab3dPrompt` via `scripts/colab_3d_worker.py`), always disconnected after export.

---

## 1. Zero-Data-Loss & Pre-Set Pipeline (Always Run in Order)
1. `python3 scripts/v7_doctor.py` — Verify local CLIs, keys, secrets, CC0 BGM + Foley vault, and watchdog status.
2. `python3 scripts/episode_manager.py new <slug> --channel <niche> --mode <full|short-test|shorts-9x16>` — Archives any active episode into `episodes/<slug>/` before starting fresh.
3. `python3 scripts/web_research.py "<topic>"` — Gather live factual brief into `output/research_brief.json`.
4. `python3 scripts/v7_draft.py "<topic>" --slug <slug> --channel <niche> --mode <mode> --bible praman_rekha_master` — Uses your **Google AI Studio API keys** (`GEMINI_API_KEYS`, 0 Antigravity chat quota!) + `bible/` Style Bibles + `style_agent.py` to craft `beats.json` (`0` AI video by default, `<= 13` words & `<= 5.5s` per beat).
   - *External Multi-AI Zero-Quota Mode (`sync/`):* Alternatively run **`sync/02_AI_MODE_CARBON_SCOUT.md`** (`AI Mode 4 Carbon`) + **`sync/03_GEMINI_NEON_GEM_SHOWRUNNER.md`** (`Gemini Neon` Jio Pro) -> `python3 scripts/bridge_import.py --input <file> --verify`.
5. `python3 scripts/flow_manifest.py extract --max-hero-videos 0` — Extracts Flow backdrop & isolated cutout prompts (`output/flow_batch_prompts.txt`).
   - Generate via `deepx-google-flow` batch → download into a folder → `python3 scripts/flow_manifest.py ingest <folder>`.
6. `bash scripts/run_gates.sh episodes/<slug> beats.json && node scripts/watchdog_check.js --pre-cloud && bash scripts/local_still_qa.sh` — Validates copy, ledger, schema, and renders 3 local verification PNGs before cloud dispatch.
7. `bash scripts/ship_and_fetch.sh "feat: <slug>"` (or run Steps 1–7 + thumbnail/SEO + backup via `bash scripts/produce.sh ...`).

---

## 2. Visual, Pacing & Credit Rules (V7.2 PRAMAN REKHA™)
- **First 6.5s Multi-Beat Hook (`>= 2` beats)**: Open immediately with concrete conflict + ONE NUMBER (`cover-monolith` + `rip`/`polaroid` + `odometerTo`/`stamp`) so visuals shift cleanly inside `0.2s`, `0.8s`, `1.6s`, `2.8s`. Never start with a slow logo or chronological bio.
- **<= 2.0s Micro-Beat Rule & <= 5.5s Beat Cap**: Fire sub-beat motion every `<= 2.0s`, cap every beat at `<= 5.5s` (`<= 13` Devanagari words; `>= 6.5s` fails Watchdog Gate 6), and keep photos crisp full-color (`brightness >= 0.80`) with localized scrims — never muddy grayscale washes.
- **Anti-Robotic Pacing**: Mix `1.8s–2.8s` punch beats with `3.5s–5.5s` evidence breakdowns (`wordCount stdDev >= 2.5`), `<= 16` style identity per episode, zero consecutive duplicate `praman-rekha:<plate>` or `sfx`, max `2` consecutive cardinal `pan` transitions, and `allowCutout: true` by default on cutout-capable plates.
- **One Focal Text (`<= 4` words) & Safe Zones**: Never duplicate text across `hero`, `displayText`, and `subtext`. Respect mobile safe zones (`>= 280px` bottom clear on `9:16`, `>= 182px` on `1080p`). Never add positive `letterSpacing` or `uppercase` to Devanagari.
- **Voiceover, Foley & Mix**: Gemini 3.8 Flash TTS (`Enceladus`) with locked documentary `speech_metadata.style` (`-14 LUFS`, `-1.5 dBTP`, `0.24s–0.38s` pre-cut silence pockets, `<= 3` spaced `sub_pulse_tight` hits, zero riser/down-bass spam, 17 tactile Foley cues from `sfx_bank.py`, 4 CC0 documentary BGM tracks verified by `earshot_qa.py`).

---

## 3. Agent Deployment Discipline (Save Antigravity Quota)
- **1 Main Agent** for planning, `beats.json` polish, and post-QA fixes.
- **Flow Batch Agent** deployed ONLY when generating `output/flow_manifest.json` photo/cutout assets via `deepx-google-flow`.
- **Zero local `/swarm` on fixes or rendering**: GitHub Actions (`5–20` runners) is your free parallel swarm.
