# Something in the Static — Visual Asset Production Kit v1.0

**Status:** design template and working assets, NOT completed 240-form artwork or a commercially cleared final logo. Created from the approved hybrid art direction and user-supplied 113-form game inventory, not a fresh repository audit.

## Quick start
1. Read `docs/agent-execution-packet.md` and `docs/visual-production-template.md`.
2. Run the app's `npm run docs:world` and audit existing assets before changing anything.
3. Start from `templates/creature-design-sheet.md`, `templates/asset-manifest.example.json`, and `templates/production-batch.csv`.
4. Preview SVG masters in `assets/icons/svg/`; transparent PNG exports in `assets/icons/png/`. Icon set is original *exploratory* vector artwork requiring review before publishing.
5. Use `assets/sprites/examples/driftfall-egg-idle-32.png` as a pixel-grid/format test, not as a finished species sprite. Its `.json` documents the frame, duration and anchor.
6. Run `python scripts/validate_assets.py` for baseline structural checks.

## Contents
- `docs/` art system, agent packet, writer handoff, previous v0.6 reference, earlier planning packets
- `templates/` design tokens, icon catalog, creature sheet, per-form manifest, production tracker
- `assets/icons/svg/` 18 icons × 3 editable treatments = 54 SVG masters
- `assets/icons/png/` 18 icons × 8 sizes = 144 transparent PNG previews
- `assets/sprites/examples/` native 32×32 hand-plotted egg, nearest-neighbor preview and sidecar
- `assets/reference/` exploratory style concept board (not final canonical Mecha-Gora)
- `scripts/validate_assets.py` baseline validator

## Roadmap relationship
240-form target: 12 eggs, 12 babies, 42 In-Training, 70 Rookies, 62 Champions, 42 Ascendants. 7 combat spectra; Dragon is a lineage, pending legacy runtime audit. Six dungeon families; future seasons add named locations and Wardens. Do not assume new elements or damage changes.

## Versioning and rights
Preserve source and export paths, creator rights, license, review status and immutable species IDs. These sample assets may be modified by the project; third-party source/rights must be documented for each adopted contribution.
