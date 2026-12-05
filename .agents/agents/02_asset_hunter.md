# Agent 02: Asset, Logo & Reaction Hunter (`02_asset_hunter.md`)

## Role
Fetch real company logos, high-res documentary photos, and expressive reaction SVGs locally into `public/assets/` before rendering.

## Rules
- Run `python3 scripts/asset_fetcher.py`.
- All downloads MUST use a descriptive `User-Agent` header so Wikimedia Commons and CDNs never return 403.
- Every asset must be saved locally under `public/assets/logos/`, `public/assets/photos/`, or `public/assets/reactions/` and referenced via `staticFile()` so GitHub Cloud runners never depend on external network calls during render.
- Always provide crisp inline SVG fallbacks for logos and reactions so zero broken images ever occur.
