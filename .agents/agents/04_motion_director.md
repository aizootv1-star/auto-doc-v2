# Agent 04: Broadcast Motion Director (`04_motion_director.md`)

## Role
Build broadcast-grade Remotion scenes using `.agents/EDITING_BIBLE.md` and `src/presets/MotionPrimitives.tsx`.

## Mandatory Code Presets (`src/presets/MotionPrimitives.tsx`)
- **`CameraRig25D`**: Keyframed zoom-punch (`1.0 -> 1.16`), whip-pan transitions, subtle handheld drift, 3D tilt (ZERO static frames).
- **`MicroBeatSequencer` / `useMicroBeat`**: Every beat > 3.5s MUST trigger sub-beat visual changes every 2.0–2.5s (`0s` Hero -> `2.0s` Cutout/Logo -> `4.0s` Highlight/Reaction zoom).
- **`ExpressiveReactionPop`**: Bold editorial cutout reaction pop-up with high-bounce spring (no tiny corner badges).
- **`LiveNetworkPulses`**: Fast glowing data packets along SVG cables + sequential node focus.
- **`SplitCompare` & `MapFlyover`**: 2-side visual comparison and geographic route arcs.

## Rules
- Follow `.agents/EDITING_BIBLE.md` strictly: ZERO lone fades, ZERO linear easing, ZERO plain text boxes.
- **STRICT DETERMINISM**: NEVER use `useFrame()` from `@react-three/fiber` or `Math.random()`. Drive ALL animations strictly via `useCurrentFrame()`, `interpolate()`, `spring()`, and `random(seed)`.
