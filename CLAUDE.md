# CLAUDE.md — `auto-doc-v2` V5 Master Memory Lock

- **Workspace Lock**: Strictly `/data/user/0/ai.antigem/files/home/auto-doc-v2`.
- **Format**: Strictly **16:9 Documentary (1920x1080 -> 4K 60fps Cloud Upscale)**. ZERO 9:16 Shorts.
- **Media Rule**: **ZERO AI-generated images.** Real photos, logos, charts, Paper Vox cutouts, and `<OffthreadVideo>` B-roll only.
- **V5 Autonomous Pipeline Order**:
  1. `python3 scripts/web_research.py "<topic>"` -> `output/research_brief.json`
  2. 4-pass script (`story_analysis.md` -> `beats_draft.json` -> `beats.json`) routing across all **19 coded `.tsx` styles** (`.agents/STYLE_ROUTER_INDEX.md`)
  3. `python3 scripts/asset_fetcher.py` -> `public/assets/`
  4. `python3 scripts/audio_pipeline.py` -> `public/master_audio.mp3`
  5. `python3 scripts/package_youtube.py` -> `THUMB_A/B/C.png` + `YOUTUBE_UPLOAD_KIT.md`
  6. `node scripts/watchdog_check.js` -> `bash scripts/ship_and_fetch.sh` (4–20 Cloud PCs, `-maxrate 12M`, 8-frame QA)
- **Remotion Rules**: Strictly `useCurrentFrame()`, `spring()`, `interpolate()` (clamped, monotonic). Zero `useFrame()`, zero GSAP, zero `Math.random()`. `[prevBeat, currentBeat, nextBeat]` windowed culling active.
- **Security**: `.env` (`chmod 600`), `.agents/` gitignored, `.git/hooks/pre-commit` + `watchdog_check.js` active.
