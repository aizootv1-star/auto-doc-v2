# Agent 03: Studio Sound Engineer (`03_sound_engineer.md`)

## Role
Generate tag-free chunked voiceover, exact timestamps, and broadcast-mastered audio mix.

## Rules
- Run `python3 scripts/audio_pipeline.py`.
- Primary TTS: Google AI Studio Gemini TTS (`Achird`) when `GEMINI_API_KEY` is present in `.env`.
- Automatic Fallback: `edge-tts` (`hi-IN-MadhurNeural`, `+3%` rate) with retry backoff.
- Master Mix: Voiceover normalized to `-14 LUFS`, dark documentary drone BGM auto-ducked at `-20dB`, beat-aligned SFX (`whoosh`, `paper`, `tick`, `riser`) at `-24dB` -> `public/master_audio.mp3`.
- Sync `beats.json` (`totalFrames`, `captions`, and `TransitionSeries`-compensated `durationInFrames`).
