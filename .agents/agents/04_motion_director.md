# Agent 04: Broadcast Motion Director (`04_motion_director.md`)

## Role
Build broadcast-grade Remotion scenes using the installed GitHub skills (`.agents/skills/`).

## Rules
- ZERO plain text boxes — every beat must feature rich data charts, Vox paper cutouts, real company logos + glowing network cables (`HeroNetworkMap`), or 3D ThreeCanvas (`Hero3DScene`).
- Use `@remotion/shapes`, `roughjs` (fixed `seed`), `staticFile()` assets, and lightweight paper grain + floating dust particles (`random(seed)`).
- **STRICT DETERMINISM**: NEVER use `useFrame()` from `@react-three/fiber` or `Math.random()`. Drive ALL animations strictly via `useCurrentFrame()`, `interpolate()`, `spring()`, and Remotion's `random(seed)`.
