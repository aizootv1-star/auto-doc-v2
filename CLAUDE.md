# CLAUDE.md — `auto-doc-v2` V6 Master Memory Lock

- **Workspace Lock**: Strictly `/data/user/0/ai.antigem/files/home/auto-doc-v2`.
- **Format**: Strictly **16:9 Documentary (1920x1080 -> 4K 60fps Unbroken Lanczos Cloud Master)**. ZERO 9:16 Shorts.
- **Media Rule**: **ZERO AI-generated images.** Real photos, `rembg` transparent Vox cutouts, Pixabay 1080p B-roll (`<= 20%` scenes), logos, Geo/SVG data, and pure code families only.
- **118-Style Engine**:
  - 19 Core Documentary Scenes (`src/engine/Hero*.tsx`)
  - 99 Lemo-Opuscar Styles via 11 CPU-fast Families (`src/engine/families/*.tsx`)
  - 5 Channel Profiles (`channels/{business,geopolitics,science,mystery,wealth}.json`)
- **Remotion & Anti-PPT Rules**: Strictly `useCurrentFrame()`, `spring()`, `interpolate()` (clamped). Zero `useFrame()`, zero GSAP, zero `Math.random()`. Use `SceneShell` 3-layer composition, `useWordReveal` (zero number spoiler), zero connector arrows, zero emoji stickers, `72px–140px` `Anton`/`PlayfairDisplay` hammer text.
- **9-Gate Watchdog**: `scripts/watchdog_check.js` (`--pre-cloud` locally, full 9 gates on Cloud Job 1).
- **Security**: `.env` (`chmod 600`), `studio-vault-private` RO deploy key (`VAULT_DEPLOY_KEY`), `.git/hooks/pre-commit` + Gate 1 block `AIza`, `AQ.`, `ghp_`, Pixabay keys, and private keys.
