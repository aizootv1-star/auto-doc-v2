# `CLAUDE.md` — `auto-doc-v2` Pointer

**[AGENTS.md](./AGENTS.md) is the single source of truth** for the `auto-doc-v2` V6 studio workflow, 9 high-craft documentary engines, asymmetric pacing, transition locks, Watchdog gates, and Phone-vs-Cloud execution.

- Workspace strictly `/data/user/0/ai.antigem/files/home/auto-doc-v2`. Phone runs only `web_research.py`, 4-pass `beats.json` authoring, `watchdog_check.js --pre-cloud`, and `ship_and_fetch.sh [--force]`.
- Internal playbooks live locally in `.agents/` (never expose secrets or `.agents/` in tracked commits).
- Always obey all `AGENTS.md` quality locks (ZERO AI-generated images, `chartMode: 'area-trend'` for `%`/share, `stdDev >= 2.5`, 1 focal copy, `hard-cut`/`zoom-in`/`pan` mix).
