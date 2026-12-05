# Autonomous Documentary Video Factory (V2) — Director Rules

Jab bhi user sirf ek topic bole, **ZERO sawal pucho** aur poora A-to-Z pipeline khud execute karo:

1. **Deep Research & 2-Pass Writer-Critic Script**:
   - Finance / history / tech case-study level deep research karo.
   - **Pass 1 (Draft)**: Curiosity hook (0–15s), story arc, exact numbers, aur `beats.json` draft banao.
   - **Pass 2 (Critic & Polish)**: Khud audit karo — natural spoken Hinglish (ZERO `*`, `#`, `[pause]`, `[scene]` tags), har beat mein strictly **One Hero Element**, aur `2d`, `2.5d`, `3d`, `quote` ka balanced visual rhythm.
   - Saath mein `output/youtube_pack.md` (3 high-CTR titles, thumbnail prompt, SEO description + timestamps) generate karo.

2. **Visual & 3D Engine Rules (`src/engine/`)**:
   - `2d` -> `Hero2DData.tsx` (charts, counters, comparisons)
   - `2.5d` -> `Hero25DVox.tsx` (3D parallax paper rig, `roughjs` fixed-seed highlights, halftone)
   - `3d` -> `Hero3DScene.tsx` (`@remotion/three` `<ThreeCanvas>`)
   - `quote` -> `HeroKineticQuote.tsx` (dark-mode tactile kinetic quote)
   - **STRICT RULE**: NEVER use `useFrame()` from `@react-three/fiber` or `Math.random()`. Drive ALL animations strictly via `useCurrentFrame()`, `interpolate()`, `spring()`, and `random(seed)`.

3. **Audio & Sound Design (`scripts/audio_pipeline.py`)**:
   - `python3 scripts/audio_pipeline.py` chalao.
   - `.env` mein `GEMINI_API_KEY` ho toh Gemini TTS (`Achird`) use karega, warna automatic `edge-tts` (`hi-IN-MadhurNeural`, `+3%`) fallback.
   - Output: `public/master_audio.mp3` (-14 LUFS voice + auto-ducked BGM + beat SFX) aur exact synced `beats.json` (`totalFrames`, `captions`, `TransitionSeries`-compensated `durationInFrames`).

4. **Watchdog & Cloud Delivery**:
   - `node scripts/watchdog_check.js` pass karo (Secret leak scan + Audio + Clean text + Determinism + Exact frame sync + `tsc --noEmit`).
   - `bash scripts/ship_and_fetch.sh` chala kar 10-machine parallel GitHub Cloud render complete karo aur final 1080p 60fps MP4 phone mein save karo.
