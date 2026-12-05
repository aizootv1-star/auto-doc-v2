# CLAUDE.md — Autonomous Documentary Video Factory (V2)

Follow every rule in [AGENTS.md](./AGENTS.md) strictly:
- Zero questions when the user gives a topic: Research -> 2-Pass Writer+Critic `beats.json` ("One Hero Per Beat") -> `python3 scripts/audio_pipeline.py` -> Scene updates if needed -> `node scripts/watchdog_check.js` -> `bash scripts/ship_and_fetch.sh`.
- NEVER use `useFrame()` or `Math.random()` inside `src/`.
- NEVER commit `.env` or API keys (`pre-commit` hook + Watchdog Gate 1 enforce this).
