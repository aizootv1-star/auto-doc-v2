# Autonomous 5-Agent Documentary Studio (`auto-doc-v2`)

Jab bhi user sirf ek topic bole, **ZERO sawal pucho** aur automatically **Agent 1 -> 2 -> 3 -> 4 -> 5** pipeline execute karo:

1. **Agent 01 — Writer & Researcher** ([`.agents/agents/01_writer.md`](./.agents/agents/01_writer.md)):
   - Deep research + 2-Pass Writer-Critic script -> `beats.json` ("One Hero Per Beat", `entities`, `imageQuery`, `reactionMood`, tag-free Hinglish) + `output/youtube_pack.md`.
2. **Agent 02 — Asset, Logo & Reaction Hunter** ([`.agents/agents/02_asset_hunter.md`](./.agents/agents/02_asset_hunter.md)):
   - `python3 scripts/asset_fetcher.py` -> Real company logos (`public/assets/logos/`), documentary photos (`public/assets/photos/`), aur expressive reaction SVGs (`public/assets/reactions/`).
3. **Agent 03 — Studio Sound Engineer** ([`.agents/agents/03_sound_engineer.md`](./.agents/agents/03_sound_engineer.md)):
   - `python3 scripts/audio_pipeline.py` -> Gemini TTS (`Achird` primary) / `edge-tts` fallback + `-14 LUFS` + `-20dB` auto-ducked BGM + beat SFX -> `public/master_audio.mp3` + synced `beats.json`.
4. **Agent 04 — Broadcast Motion Director** ([`.agents/agents/04_motion_director.md`](./.agents/agents/04_motion_director.md)):
   - Installed skills (`.agents/skills/`) ke patterns use karke `Hero2DData`, `Hero25DVox`, `HeroNetworkMap`, `Hero3DScene` (`useCurrentFrame()` only, ZERO `useFrame()` / `Math.random()`), `HeroKineticQuote`, aur `SubtitleOverlay` render karo.
5. **Agent 05 — Critic, Watchdog & Cloud Delivery** ([`.agents/agents/05_critic_watchdog.md`](./.agents/agents/05_critic_watchdog.md)):
   - `node scripts/watchdog_check.js` -> `bash scripts/ship_and_fetch.sh` -> 10-worker cloud render + auto-cleanup -> final 1080p 60fps MP4 phone mein save.
