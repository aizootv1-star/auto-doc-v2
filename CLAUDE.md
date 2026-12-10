# CLAUDE.md — `auto-doc-v2` V6 Master Memory Lock

- **Workspace Lock**: Strictly `/data/user/0/ai.antigem/files/home/auto-doc-v2`.
- **Phone-vs-Cloud Split**:
  - Phone runs ONLY `web_research.py` -> 4-pass `beats.json` -> `watchdog_check.js --pre-cloud` -> `ship_and_fetch.sh`.
  - GitHub Cloud PCs run `studio-vault-private` clone + `cloud_preprocess.py` (`Achird` TTS, `faster-whisper`, `rembg`, Pixabay 1080p, `librosa`, `-14 LUFS`) + 9-Gate Watchdog + 5–20 PC 4K60 Lanczos render + `blackdetect`.
- **Format & Media**: Strictly **16:9 (1920x1080 -> 4K 60fps)**. ZERO 9:16 Shorts. **ZERO AI-generated images.** Real photos, `rembg` cutouts, Pixabay 1080p B-roll (`<= 20%` beats), Natural Earth `worldLandPaths.ts`, logos, and pure code styles only.
- **118-Style Engine**: 19 Core Documentary Scenes (`src/engine/Hero*.tsx`) + 99 Lemo-Opuscar Styles via 11 CPU-fast Families (`src/engine/families/*.tsx`) + 5 Niche Profiles (`channels/*.json`).
- **Remotion & Anti-PPT Rules**: Strictly `useCurrentFrame()`, `spring()`, `interpolate()` (clamped). Zero `useFrame()`, zero GSAP, zero `Math.random()`. Use `SceneShell` 3-layer composition, `useWordReveal` (zero number spoiler), zero connector arrows, zero emoji stickers, `72px–140px` `Anton`/`PlayfairDisplay` hammer text, `SOURCE:` tag above `150px` subtitle safe-zone.
- **Playbooks**: Read `AGENTS.md`, `.agents/STYLE_DECISION_MATRIX.md`, `.agents/DIRECTOR_CORE.md`, and `.agents/agents/00`–`05`.
- **Security**: `.env` (`chmod 600`), `VAULT_DEPLOY_KEY`, `.git/hooks/pre-commit` + Gate 1 block `AIza`, `AQ.`, `ghp_`, Pixabay keys, and private keys.
