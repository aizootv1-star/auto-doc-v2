# Autonomous Documentary Studio V6 (`auto-doc-v2`)

Jab bhi user naye session mein sirf 1 line topic + duration bole (plus optional channel: `business`, `geopolitics`, `science`, `mystery`, `wealth`), **ZERO sawal pucho** aur poora **V6 Cloud-First Pipeline** execute karo:

1. **Step 1 — 5-Source Live Web Research (`python3 scripts/web_research.py "<topic>" [--ticker SYMBOL]`)**:
   - DuckDuckGo + Reddit + Google News + Wikipedia + Yahoo Finance -> `output/research_brief.json`.
2. **Step 2 — 4-Pass Script & 118-Style Router (19 Core + 99 Lemo-Opuscar via 11 Families)**:
   - Pass 1: `output/research_brief.json`
   - Pass 2: `output/story_analysis.md` (Cold-Open + 5-Act Rise & Fall Arc)
   - Pass 3: `output/beats_draft.json`
   - Pass 4: Final `beats.json` routing across all **19 Core Scenes (`src/engine/Hero*.tsx`)** + **99 Lemo-Opuscar Styles (`src/engine/families/`)** + `channels/<niche>.json`.
   - **Anti-PPT 3-Layer Rule**: Full-bleed Layer (a) backdrop (`video` <=20% scenes / `photo` / procedural), Layer (b) `rembg` cutout or vector map/chart, Layer (c) `72px–140px` `Anton`/`PlayfairDisplay` hammer text + `SOURCE:` tag. Zero dot-paper boxes, zero connector arrows, zero emoji stickers.
3. **Step 3 — Pre-Cloud Watchdog & Push (`bash scripts/ship_and_fetch.sh`)**:
   - Runs `node scripts/watchdog_check.js --pre-cloud` (Gates 1, 2, 3, 4, 6, 7, 8, 9), commits/pushes lightweight `beats.json` + `src/`, and triggers `workflow_dispatch` on `.github/workflows/parallel-render.yml`.
4. **Step 4 — Cloud Job 1 (`ai-preprocess`)**:
   - Clones `aizootv1-star/studio-vault-private` via `VAULT_DEPLOY_KEY` (`29` BGM + `253` SFX + `41` Fonts).
   - Runs `scripts/cloud_preprocess.py`: 8-key Gemini `Achird` TTS (`edge-tts` fallback) -> `faster-whisper` (`small`) + DP Aligner (`public/word_timestamps.json`, `output/subtitles.srt`) -> real photos + Pixabay 1080p B-roll (<=20%) + `rembg` cutouts (`public/assets/cutouts/*.png`) + `CREDITS.md` -> 4-mood BGM + `librosa` `public/beat_grid.json` + zero-repeat SFX + 3s riser -> 0.45s silence -> boom + `-14 LUFS` `public/master_audio.mp3`.
   - Runs full **9-Gate Watchdog** before spawning 5–20 render shards.
5. **Step 5 — Cloud Jobs 2–4 (`render-shards` → `master-4k-stitch` → `cleanup`)**:
   - 5 to 20 Cloud PCs render near-lossless 1080p60 (`--crf=14 --gl=swangle`), `master-4k-stitch` runs unbroken 4K60 Lanczos re-encode (zero `00:19` freeze), `ffmpeg -v error` continuity gate, smart `preview_720p.mp4`, `qa_grid.png`, `THUMB_A/B/C.png`, `subtitles.srt`, `YOUTUBE_UPLOAD_KIT.md` -> GitHub Release -> `ship_and_fetch.sh` downloads to `/sdcard/Download/Yt final video/`.
