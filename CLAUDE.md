# CLAUDE.md — `auto-doc-v2` Studio Rules
- Working Dir: `/data/user/0/ai.antigem/files/home/auto-doc-v2`
- Format: Strictly 16:9 4K 60fps (ZERO 9:16 shorts).
- Media: ZERO AI-generated images. Real photos, logos, charts, Paper Vox cutouts, and `<OffthreadVideo>` B-roll only.
- Remotion: Strictly `useCurrentFrame()` + `spring()` / `interpolate()`. Zero `useFrame()` / GSAP.
- Windowing: `InfiniteWorldCanvas` mounts `[prevBeat, currentBeat, nextBeat]`.
- Security: `.env` (`chmod 600`), `.agents/` gitignored, `.git/hooks/pre-commit` + `watchdog_check.js` active.
