# Autonomous Documentary Studio V5 (`auto-doc-v2`)

Jab bhi user sirf ek topic aur duration bole, **ZERO sawal pucho** aur A-to-Z pipeline run karo:
1. **Research (`scripts/web_research.py`)**: Live Wikipedia, Google News RSS, DDG Instant, Yahoo Finance -> `output/research_brief.json`.
2. **4-Pass Script & Chameleon Routing (`beats.json`)**: `research_brief.json` -> `output/story_analysis.md` -> `output/beats_draft.json` -> `beats.json` using the **18 Master Scene Styles** (`src/engine/`, see `.agents/STYLE_RECIPES_VAULT.md`).
3. **Real Media Harvester (`scripts/asset_fetcher.py`)**: Brand logos, Wikimedia/Openverse photos (PIL quality gate), Archive.org video B-roll, reaction SVGs -> `public/assets/`.
4. **Studio Audio (`scripts/audio_pipeline.py`)**: Sticky `GEMINI_API_KEYS` (`Achird`) + `edge-tts` fallback + `master_vault` SFX/BGM + `-14 LUFS` -> `public/master_audio.mp3`.
5. **YouTube Pack (`scripts/package_youtube.py`)**: 3 PIL thumbnails (`THUMB_A/B/C.png`) + `YOUTUBE_UPLOAD_KIT.md` -> `output/` & `/sdcard/Download/Yt final video/`.
6. **Watchdog + 4K 60fps Cloud Render (`scripts/ship_and_fetch.sh`)**: `node scripts/watchdog_check.js` -> dynamic 4–20 Cloud PCs -> 4K 60fps MP4 + 8-frame visual QA.
