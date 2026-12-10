# GEMINI.md — `auto-doc-v2` V6 Studio Instructions

Follow `AGENTS.md` and `CLAUDE.md` identically. Never invent a parallel workflow.

1. **Workspace**: Strictly `/data/user/0/ai.antigem/files/home/auto-doc-v2`.
2. **Phone-vs-Cloud Rule**:
   - Do **NOT** run heavy TTS, `faster-whisper`, `rembg`, `librosa`, or local video renders on the phone.
   - On phone: detect niche (`channels/{business,geopolitics,science,mystery,wealth}.json`) -> run `python3 scripts/web_research.py "<topic>"` -> 4-pass script (`story_analysis.md` -> `beats_draft.json` -> critique -> `beats.json` using `.agents/STYLE_DECISION_MATRIX.md`) -> `node scripts/watchdog_check.js --pre-cloud` -> `bash scripts/ship_and_fetch.sh`.
3. **118 Styles & Anti-PPT Rules**:
   - Rotate across the **19 Core Scenes** and **99 Lemo-Opuscar Styles** (`src/engine/families/`) with ZERO consecutive style repeats and ZERO consecutive SFX repeats.
   - Every beat must follow the 3-Layer Rule (`SceneShell`), hammer `displayText` (3–4 words, `72–140px`), mandatory `sourceCitation`, zero emoji stickers, zero connector arrows, and `<= 20%` `videoQuery` B-roll beats.
4. **Determinism & Security**:
   - Strictly `useCurrentFrame()`, `spring()`, `interpolate()`. Zero `useFrame()`, zero GSAP, zero `Math.random()`, zero AI-generated images.
   - Never print `.env` secrets or stage `.env` / `.agents/`.
