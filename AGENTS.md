# Autonomous Documentary Studio V5 (`auto-doc-v2`)

Jab bhi user naye session mein sirf 1 line topic + duration bole, **ZERO sawal pucho** aur poora **V5 Autonomous Pipeline** A-to-Z execute karo:

1. **Step 1 — 5-Source Live Web Research (`python3 scripts/web_research.py "<topic>" [--ticker SYMBOL]`)**:
   - DuckDuckGo HTML Search + Reddit JSON + Google News RSS + Wikipedia API + Yahoo Finance Chart JSON -> `output/research_brief.json`.
2. **Step 2 — 4-Pass Script & 19-Scene Chameleon Router**:
   - Pass 1: `output/research_brief.json`
   - Pass 2: `output/story_analysis.md` (Cold-Open + 5-Act Rise & Fall Arc)
   - Pass 3: `output/beats_draft.json`
   - Pass 4: Fact-checked final `beats.json` using **19 Master Scene Components** (`src/engine/`, see `.agents/STYLE_ROUTER_INDEX.md` & `.agents/DIRECTOR_CORE.md`).
   - **Dual-Script**: `narration` (clean Devanagari + English business terms, zero stage tags), `displayText`, and `sourceCitation`.
   - **Format**: Strictly **16:9 Documentary Master** (1–15 min, ZERO 9:16 Shorts, ZERO AI-generated images).
3. **Step 3 — 7-Source Real Media Harvester (`python3 scripts/asset_fetcher.py`)**:
   - SimpleIcons (brand colors), Wikimedia SVGs, Google High-Res Favicon, FlagCDN, Wikimedia Commons & Openverse photos (PIL `>= 800px` `.webp` gate; Gemini Vision only on ambiguous fallbacks), Archive.org video B-roll (`1080p 30fps -g 15` normalized for `<OffthreadVideo>`), reaction SVGs -> `public/assets/`.
4. **Step 4 — Sticky Key-Pool Gemini `Achird` TTS + Master Vault (`python3 scripts/audio_pipeline.py`)**:
   - Reads `.env` (`GEMINI_API_KEYS` sticky rotation on `Achird` + `edge-tts` fallback) + `~/youtube master studio/master_vault/` SFX/BGM + silence drops + `-14 LUFS` `dynaudnorm`/`loudnorm` -> `public/master_audio.mp3` + word-synced `beats.json`.
5. **Step 5 — Windowed 19-Scene Remotion Engine (`src/`)**:
   - `InfiniteWorldCanvas` mounts `[prevBeat, currentBeat, nextBeat]` (safe for 54,000+ frames / 15 min) with 60fps continuous camera + 12fps tactile Vox cutouts (`useTactileFrame(12)`), `PaperRoughDefs`, zero `useFrame()`/GSAP/`Math.random()`.
6. **Step 6 — YouTube Thumbnail Studio & Kit (`python3 scripts/package_youtube.py`)**:
   - Generates `THUMB_A.png`, `THUMB_B.png`, `THUMB_C.png` (1280x720 PIL cutouts) + `YOUTUBE_UPLOAD_KIT.md` in `output/` and `/sdcard/Download/Yt final video/`.
7. **Step 7 — Triple-Locked Watchdog & Auto-Scaling 4K Cloud Render**:
   - `node scripts/watchdog_check.js` (all 7 gates) -> `bash scripts/ship_and_fetch.sh` -> `.github/workflows/parallel-render.yml` auto-scales **4 to 20 Cloud PCs**, encodes 4K 60fps (`-maxrate 12M` safe < 2GB GitHub Release), downloads MP4 + extracts 8 QA frames to `/sdcard/Download/Yt final video/`.
