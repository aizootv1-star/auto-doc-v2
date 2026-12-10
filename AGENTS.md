# Autonomous Documentary Studio V6 (`auto-doc-v2`)

Jab bhi user naye session mein sirf 1 line topic + duration bole (optional channel: `business`, `geopolitics`, `science`, `mystery`, `wealth`), **ZERO sawal pucho** aur poora **V6 Phone-vs-Cloud Workflow** execute karo:

## 1. Phone Brain (Lightweight Only — Zero Heavy Processing)
1. **Channel & Niche Routing (`.agents/agents/00_showrunner_router.md` + `.agents/STYLE_DECISION_MATRIX.md`)**:
   - Topic se `channels/<niche>.json` (`business`, `geopolitics`, `science`, `mystery`, `wealth`) auto-detect karo aur `beats.json` par `"channel"` lock karo.
2. **Live Web Research (`python3 scripts/web_research.py "<topic>" [--ticker SYMBOL]`)**:
   - DuckDuckGo + Reddit + Google News + Wikipedia + Yahoo Finance -> `output/research_brief.json`.
3. **4-Pass Script & 118-Style Routing (`.agents/agents/01_writer.md`)**:
   - Pass 1: `output/research_brief.json`
   - Pass 2: `output/story_analysis.md` (10s Curiosity Hook + 5-Act Rise & Fall Arc)
   - Pass 3: `output/beats_draft.json`
   - Pass 4: Self-critique -> Final `beats.json` routing across **19 Core Scenes (`src/engine/Hero*.tsx`)** + **99 Lemo-Opuscar Styles (`src/engine/families/`)** (= **118 styles**).
   - **Strict Beat Rules**: Zero consecutive same-style repeat, zero consecutive same-SFX repeat, 3–4 word hammer `displayText`, mandatory `sourceCitation`, clean Devanagari/English `narration` (zero `[tags]`/`*`/`#`), `videoQuery` on <=20% atmospheric beats only.
4. **Pre-Cloud Watchdog & Push (`bash scripts/ship_and_fetch.sh`)**:
   - Runs `node scripts/watchdog_check.js --pre-cloud` (Gates 1, 2, 3, 4, 6, 7, 8, 9), pushes lightweight `beats.json` + `src/`, and triggers `workflow_dispatch` on `.github/workflows/parallel-render.yml`.

## 2. Cloud PCs (Heavy AI & 4K60 Rendering — Automatic)
- **Job 1 (`ai-preprocess`)**: Clones `aizootv1-star/studio-vault-private` (`VAULT_DEPLOY_KEY`: 29 BGM + 253 SFX + 41 Fonts), runs `scripts/cloud_preprocess.py` (8-key Gemini `Achird` TTS + `edge-tts` fallback, `faster-whisper` `small` + DP alignment -> `word_timestamps.json` + `subtitles.srt`, SimpleIcons SVG logos, real photos + `rembg` torn-paper cutouts, Pixabay 1080p B-roll <=20% + `CREDITS.md`, 4-mood BGM + `librosa` `beat_grid.json` + zero-repeat SFX + 3s riser -> 0.45s silence -> boom + `-14 LUFS`), and passes all **9 Watchdog Gates**.
- **Job 2 (`render-shards`)**: 5 to 20 Cloud PCs render near-lossless 1080p60 (`--crf=14 --gl=swangle`).
- **Job 3 (`master-4k-stitch`)**: 32GB SSD pre-cleaned unbroken 4K60 Lanczos re-encode (zero `00:19` freeze) + `ffmpeg -v error` + `blackdetect` gate + smart `preview_720p.mp4` + `qa_grid.png` + `THUMB_A/B/C.png` + `subtitles.srt` + `YOUTUBE_UPLOAD_KIT.md` -> GitHub Release -> `ship_and_fetch.sh` delivers to `/sdcard/Download/Yt final video/`.
- **Job 4 (`cleanup`)**: Deletes temporary artifacts (`0 MB` bloat) and keeps latest 2 releases.

## Sub-Agent Team (`.agents/agents/`)
- `00_showrunner_router.md` -> Niche (`channels/*.json`) & 118-Style arc architect
- `01_writer.md` -> 4-pass live-researched Hinglish scriptwriter & self-critic
- `02_asset_hunter.md` -> Cloud media, SimpleIcons logos, `rembg` cutouts & `CREDITS.md` spec
- `03_sound_engineer.md` -> Cloud `studio-vault-private`, `Achird`, `faster-whisper`, `librosa`, `-14 LUFS`
- `04_motion_director.md` -> Anti-PPT 3-layer (`SceneShell`, `useWordReveal`, 19 Core + 11 Families)
- `05_critic_watchdog.md` -> 9-Gate Watchdog (`--pre-cloud` & full Cloud) + `blackdetect` + delivery
