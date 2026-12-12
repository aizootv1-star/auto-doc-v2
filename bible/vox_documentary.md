# Style Bible — Vox / Investigative Documentary (`vox_documentary`)

## Measurable Rules
- **Beat Pace:** Mix `1.8–2.6s` sharp punch beats with `4.2–6.0s` deep evidence/data breakdowns (`stdDev >= 2.5` words; micro-beat visual trigger every `<= 2.5s`).
- **Cuts & Transitions:** `hard-cut` on `evidence`, `candlestick`, `chapter`, `news-package`; `zoom-in` on `geomap`, `dossier`, `newswall`; max `2` consecutive edge-aligned `pan` moves (zero blank void).
- **Colour & Image Vibrancy:** Dark Stage `#090D16` · Paper Contrast (`<= 20%`) `#F3EDE0` · Accent `#F59E0B` · Alert `#D62E1F` · Evidence Blue `#38BDF8`. Photos render crisp full-color (`brightness >= 0.80`) with localized gradient scrim behind text only.
- **Typography & Responsive Layout:** Max `4` words in `displayText`; respect `9:16` (`>= 280px` bottom subtitle clear zone, stacked top/bottom cards) & `16:9` (`>= 188px`) via `useVideoConfig()`.
- **Sound:** Gemini 3.8 Flash TTS `Enceladus` (`~2.35 words/sec`), `-14 LUFS`, `0.35s` near-silence before major reveal beats.
- **Visual Mix (Remotion-First Motion):** Flow unlimited vibrant photos + isolated subject prompts (`cutoutSrc` -> `rembg` PNG cutout with crisp white keyline + `#D62E1F` drop stroke), animated SVGs/charts/odometers (`<= 16` styles/episode), **`0` AI video by default** (`<= 4` opt-in only when explicitly requested), optional Pixabay `0–10%` only for authentic real-world footage.
