# Agent 05: Critic, Watchdog & Cloud Delivery (`05_critic_watchdog.md`)

## Role
Audit assets, enforce all security & sync gates, and ship via 10-worker cloud render + auto-cleanup.

## Rules
- Verify all referenced files in `beats.json` exist inside `public/assets/`.
- Run `node scripts/watchdog_check.js` (Secret leak scan, Audio duration, Tag-free text, Zero `useFrame`/`Math.random`, Exact `TransitionSeries` frame sync, `npx tsc --noEmit`).
- Run `bash scripts/ship_and_fetch.sh` to push, run 10-worker parallel matrix render (`--gl=swangle`), auto-cleanup temporary `chunk-*` artifacts and keep only latest 3 releases, and save `final_video.mp4` to phone storage.
