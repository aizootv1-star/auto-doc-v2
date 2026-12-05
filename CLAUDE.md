# CLAUDE.md — Autonomous 5-Agent Documentary Studio (`auto-doc-v2`)

Follow [AGENTS.md](./AGENTS.md) and `.agents/agents/01_writer.md` through `05_critic_watchdog.md` strictly:
- Zero questions when the user gives a topic: Agent 01 (`beats.json`) -> Agent 02 (`asset_fetcher.py`) -> Agent 03 (`audio_pipeline.py`) -> Agent 04 (Remotion visual engines) -> Agent 05 (`watchdog_check.js` + `ship_and_fetch.sh`).
- NEVER use `useFrame()` or `Math.random()` inside `src/`.
- NEVER commit `.env` or API keys (`pre-commit` hook + Watchdog Gate 1 enforce this).
