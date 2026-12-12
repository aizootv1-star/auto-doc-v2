# Style Bible — Geopolitics & Map Documentary (`geopolitics_map`)

## Measurable Rules
- **Beat Pace:** `2.0–2.8s` tactical cuts + `4.5–6.5s` map route & chokepoint zooms (`stdDev >= 2.5` words).
- **Primary Engines (`<= 16` styles/ep):** `geomap` (aspect-aware Natural Earth routes), `satellite-briefing`, `transit-map`, `map-explainer`, `briefing-board`, `2.5d`, `newswall`, `rivalry`.
- **Colour Palette:** Deep Atlas `#070B14` · Sea Slate `#0F172A` · Route Gold `#FBBF24` · Chokepoint Red `#EF4444` · Signal Cyan `#22D3EE`.
- **Visual Mix (Remotion-First Motion):** Crisp full-color satellite/archival scene photos + `rembg` animated PNG subject cutouts + Natural Earth vector routes (`0` AI video by default, optional `<= 3` opt-in only) + optional real-world archive clips (`0–10%`).
- **Accuracy Lock:** Every statistic/coordinate/date must cite a verified source from `output/research_brief.json` and pass `local_still_qa.sh`.
