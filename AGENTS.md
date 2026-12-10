# `auto-doc-v2` — Single Source of Truth (`V6 Studio`)

**Workspace Lock**: `/data/user/0/ai.antigem/files/home/auto-doc-v2` (Android phone = lightweight planning/QA; GitHub Actions = heavy TTS/Whisper/media/4K60 render).

---

## 1. Story, Hook & Episode Modes
- **Conflict / Stakes Cold-Open Hook**: Open EVERY episode in seconds `0–10` with concrete stakes, conflict, money trapped, or systemic paradox — **never** a Wikipedia summary or chronological bio intro.
- **Narration & Evidence**: Natural Hinglish/Hindi spoken text (`0` markdown/`[tags]`/`*`), backed by `python3 scripts/web_research.py` (`output/research_brief.json`) and genuine per-beat `sourceCitation` (zero invented URLs, years, or fake quotes).
- **Episode Modes (`episodeMode` in `beats.json`)**:
  - `full` (default, 16:9 `1920x1080`): `>= 70` beats, `>= 480s` (`8–12 min` target).
  - `short-test`: explicit engine QA (`>= 10` beats).
  - `shorts-9x16`: explicit vertical `1080x1920` (`>= 8` beats, `<= 90s`).

## 2. Asymmetric Pacing & Editorial Rhythm
- Mix `~1.8s–3s` sharp punch beats with `4s–6s+` deep evidence/data breakdowns (`subBeats` staggered reveals + continuous `CameraRig25D` micro-drift).
- **Anti-Robotic Lock**: When `beats.length >= 8`, narration word-count `stdDev >= 2.5` and **zero** `3+` consecutive beats cloned within a `±1` word band. Any beat `> 3.5s` must carry real sub-motion (`subBeats`, `entities`, `imageQuery`, `videoQuery`, `reactionMood`, or multi-item chart/table data).

## 3. 9 High-Craft Core Engines & Visual Rules
Prioritize these 9 purpose-built engines in `src/engine/` (out of 19 Core + 99 Lemo-Opuscar `src/engine/families/` = 118 styles; **zero consecutive duplicate `style`**, **zero consecutive duplicate `sfx`**):
1. `2.5d` (`Hero25DVox`) — Cutout/portrait hook (`fullbleed` / `editorial`, `CameraRig25D`)
2. `dossier` (`HeroDossierCard`) — Forensic case dossier with verified `facts[]` & header `stamp`
3. `candlestick` (`HeroCandlestickWipe`) — **`chartMode: 'area-trend'` mandatory for `%`/share data** (`'candles'` strictly for OHLC price data)
4. `archival` (`HeroArchivalVideo`) — Full-bleed documentary video/evidence (`shellMode: 'dark-cinema'` / `'fullbleed'`)
5. `geomap` (`HeroGeoMap`) — Natural Earth routes (`src/data/worldLandPaths.ts`), `r=5..6` pulsing pin & multi-`destinations[]`
6. `evidence` (`HeroEvidenceBoard`) — Noir evidence wall & linked investigation nodes
7. `newswall` (`HeroNewsWall`) — Sequential press clipping cards with yellow highlighter marker sweep
8. `rivalry` (`HeroSplitRivalry`) — Head-to-head dual-entity comparison (`leftName`/`rightName` + SVG logos)
9. `unitecon` (`HeroUnitEconomics`) — Cost/revenue breakdown (`steps[]`: `in`/`cost`/`loss`)

- **One Focal Text (`<= 4` words)**: Short punchy `displayText` (`<= 4` words ideal, `>= 48px–140px` hammer scale). **Never duplicate** focal text (`hero === displayText`, `displayText === subtext/caption`, or `displayText === data25d.headline`).
- **Burned Subtitles**: Off by default (`showBurnedSubtitles: false`, `subtitles.srt` handles YouTube CC). Whenever enabled, respect bottom safe-zone (`>= 168–195px`).
- **Deterministic Transitions (`0ms` A/V Sync Lock)**: `src/engine/transitionUtils.ts` ↔ `scripts/cloud_preprocess.py` ↔ `scripts/watchdog_check.js` share identical `transitionFramesOut` (`0` for `hard-cut`/last beat, `12` otherwise) with **max `2` consecutive `'pan'`** transitions.

## 4. Media, Audio & Security Locks
- **ZERO AI-Generated Images**: Real stock photos/videos (Pixabay/Openverse/Wikimedia) filtered by `METADATA_BLOCKLIST` + single-call Gemini Vision relevance scoring, `rembg` cutouts only on isolated foreground subjects (`allow_cutout` + not panoramas/crowds), vector SVGs (`public/assets/logos/`), and code graphics only. `videoQuery` capped at `<= 35%` beats.
- **Audio & Single-Voice Lock (`scripts/cloud_preprocess.py`)**: 3–5 beat paragraph batches to Gemini `Achird` TTS (`timeout=45s`, `2s/5s/10s` backoff, whole-episode `edge-tts` fallback only — never mid-video voice switch), `faster-whisper` (`language="hi"`) + Hinglish/Devanagari DP + silence-valley snap, broadcast vocal chain (`-14 LUFS`, `-1.5 dBTP`).
- **Remotion Determinism & Privacy**: Use `useCurrentFrame()`, `spring()`, `interpolate()` cleanly; never hooks inside `.map()`, never `useFrame()`, never `Math.random()`. Never track `.env` or `.agents/` (`.agents/` internal playbooks stay local via `.gitignore`).

## 5. Phone-to-Cloud Pipeline Commands
1. Research & 4-pass script: `python3 scripts/web_research.py "<topic>"` → craft `beats.json` (guided by `.agents/` playbooks).
2. Pre-cloud QA: `node scripts/watchdog_check.js --pre-cloud` (all 9 gates, including Gate 6 quality locks).
3. Ship & fetch 4K master: `bash scripts/ship_and_fetch.sh [--force] ["commit msg"]` (blocks duplicate `beats.json` SHA256 via `.last_shipped_beats.sha256` unless `--force`; runs `.github/workflows/parallel-render.yml` Jobs 1–4 with `VAULT_DEPLOY_KEY` + 4K stitch + 12-tile QA freeze check → delivers to phone + `output/`).
