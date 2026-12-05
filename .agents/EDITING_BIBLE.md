# Auto-Doc V2 — Viral Documentary Editing Bible

Synthesized from `claude-remotion-skill`, `remotion-dev/skills`, `cinematic-camera`, `article-highlights`, Reddit (`r/VideoEditing`, `r/AfterEffects`), and Wikipedia.

## 1. Non-Negotiable Pacing & Retention Laws (Vox + Johnny Harris + MagnatesMedia)
- **2.0–2.5 Second Micro-Beat Rule**: Never leave a static composition on screen for more than 120–150 frames (2.0–2.5s at 60fps). If a spoken beat is > 3.5s, trigger sub-beats: `0s` Hero Stat/Headline -> `2.0s` Cutout/Logo Reveal -> `4.0s` Highlight/Reaction Zoom-Punch.
- **10-Second Curiosity Hook**: Open in motion (never fade in from black). First 15 frames MUST have kinetic movement + bold stakes.
- **No Lone Fades / No Linear Easing**: Every entrance animates 2–3 properties together (`opacity + translateY + scale`) via `spring()` or `Easing.inOut(Easing.cubic)`. Exits are ~2x faster than entrances.
- **Idle Breathing & Ken Burns**: Every photo cutout gets slow scale (`1.0 -> 1.12`) + slight tilt/pan; idle elements use `Math.sin(frame * ...)` micro-motion.
- **5-Layer Visual Stack**: Background mesh/grid -> Cutout photos & logos -> Graphics/charts/markers -> Color grade -> Grain & vignette.

## 2. Camera Grammar (`CameraRig25D`)
- Use one shared keyframe focal-point rig (`fx`, `fy`, `z`) with `Easing.inOut(Easing.cubic)`.
- **Zoom-Punch**: `1.0 -> 1.16` on key proof reveals; **Whip-Pan**: 14–20 frame lateral shift between connected nodes.
- **Handheld Drift**: Subtle `Math.sin` / `Math.cos` camera micro-sway so 2.5D scenes feel alive like a physical camera.

## 3. Sound Design & Sub-Beat SFX Layering
- **Voiceover**: `-14 LUFS` normalized, tag-free Hinglish, Gemini `Achird` primary / `edge-tts` fallback.
- **Auto-Ducked BGM**: `-20dB` dark documentary drone compressed via `sidechaincompress` under voice.
- **Micro-Beat SFX**: Every scene cut AND every 2.5s sub-beat pop triggers a layered SFX (`whoosh`, `paper_rip`, `marker_swipe`, `pop`, `sub_drop`) at `-22dB` to `-24dB`.

## 4. Harvested Community & Reference Insights

### Reference Summaries
- **Film Editing**: Film editing is the creative and technical part of the post-production process of filmmaking in which shots are combined into sequences that create a finished motion picture. The term is derived from the traditional process of working with film stock but now primarily uses digital technology. The film editor works with raw footage to select, process, and structure the recorded images and sound mat...
- **Documentary Craft**: A documentary film is a nonfiction motion picture intended to "document reality, primarily for instruction, education or maintaining a historical record"....
