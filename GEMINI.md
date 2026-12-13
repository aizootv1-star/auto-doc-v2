# `GEMINI.md` — `auto-doc-v2` Pointer

**[AGENTS.md](./AGENTS.md) is the single source of truth** for the `auto-doc-v2` **V7.2 PRAMAN REKHA™** Remotion-First Cloud Studio workflow (`119` styles anchored on `praman-rekha` + curated core engines), asymmetric `<= 5.5s` pacing, transition locks, Watchdog gates, and Phone-vs-Cloud execution.

- Workspace strictly `/data/user/0/ai.antigem/files/home/auto-doc-v2`. Do **not** run local TTS, `faster-whisper`, `rembg`, `librosa`, or heavy video renders on the phone.
- Internal playbooks live locally in `.agents/` (read-only guidance; never force-push `.agents/` or track secrets).
- Run `bash scripts/run_gates.sh episodes/<slug> beats.json && node scripts/watchdog_check.js --pre-cloud && bash scripts/local_still_qa.sh` before `bash scripts/ship_and_fetch.sh`.
