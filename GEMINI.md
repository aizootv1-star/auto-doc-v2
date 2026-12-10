# `GEMINI.md` — `auto-doc-v2` Pointer

**[AGENTS.md](./AGENTS.md) is the single source of truth** for the `auto-doc-v2` V6 studio workflow, 9 high-craft documentary engines, asymmetric pacing, transition locks, Watchdog gates, and Phone-vs-Cloud execution.

- Workspace strictly `/data/user/0/ai.antigem/files/home/auto-doc-v2`. Do **not** run local TTS, `faster-whisper`, `rembg`, `librosa`, or heavy renders on the phone.
- Internal playbooks live locally in `.agents/` (read-only guidance; never force-push `.agents/` or track secrets).
- Run `node scripts/watchdog_check.js --pre-cloud` before `bash scripts/ship_and_fetch.sh [--force]`.
