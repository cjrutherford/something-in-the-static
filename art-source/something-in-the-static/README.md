# Art Source — Something in the Static

Vendored from the supplied **visual asset production kit v1.1** (docs/templates synced 2026-11-09). The v1.1 asset binaries are byte-identical to the earlier pack; only documentation and templates were added.

**App icon note:** the shipped app icon is a hand-authored master (`icons/icon-source.svg` + `icon-mark.svg`) because the pack marks are explicitly exploratory. The pack's 18 glyph masters remain the source for spectra, lineages and brand motifs.

## Contents

| Path | What it is |
|---|---|
| `assets/icons/svg/` | 18 master glyphs (3 brand, 7 spectra, 8 lineages) in color/dark/light |
| `assets/icons/png/` | 144 raster exports at 16, 24, 32, 48, 64, 128, 256, 512 |
| `assets/sprites/examples/` | one 32×32 egg sprite sheet + preview + JSON metadata |
| `assets/reference/` | exploratory concept board |
| `templates/` | icon catalog, design tokens, design-sheet and batch templates |
|  `scripts/validate_assets.py` | dependency-free pack validator |

## Approved for launch

- **Brand mark:** Driftfall (egg carried on signal waves).
- **Spectra:** Ignis, Terra, Abyssal, Volt, Void, Astral, Bio-Hazard.
- **Lineages:** Beast, Construct, Verdant, Aquatic, Specter, Aberrant, Celestial, Dragon.

Dragon is a lineage, never a combat element. Bio-Hazard is the POISON display label; the dungeon anomaly overlay is separate.

## Build

```bash
python3 scripts/build-brand-assets.py   # app icons, splash, glyph libraries
node scripts/build-design-sheets.mjs    # 113 per-species sheets
python3 art-source/something-in-the-static/scripts/validate_assets.py
```

## Provenance

Icons are marked `project-original-template; review before release` in the supplied catalog. Review licence and provenance before a store submission. Existing creature silhouettes are procedural and were not replaced.
