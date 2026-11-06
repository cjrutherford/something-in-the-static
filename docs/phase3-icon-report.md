# Phase 3 — PWA Icon Artwork Report

Date: 2026-11-05
App: Aetheria: Monster V-Pet Neo
Scope: replace the flat cyan placeholder install icons with drawn pixel art, add an
honest maskable asset, and make the output reproducible.
No changes were made to `src/`, `index.html`, or `package.json`. `public/sw.js` was updated separately to cache v5 and precache the maskable icon.

## Files changed

| File | Change |
| --- | --- |
| `public/pwa-192x192.png` | Replaced flat `#00f2fe` placeholder with the 192×192 LANCZOS downsample of the new master. |
| `public/pwa-512x512.png` | Replaced flat placeholder with the 512×512 master (`purpose: "any"`). |
| `public/pwa-maskable-512x512.png` | New 512×512 full-bleed safe-zone-aware maskable icon. |
| `public/manifest.json` | Added the `maskable` icon entry. The existing 192/512 entries already used `purpose: "any"` and were kept; both shortcuts are unchanged. |
| `scripts/generate-icons.py` | New reproducible generator (Python 3 + Pillow, no network, no external assets). |
| `docs/phase3-icon-report.md` | This report. |

## Exact generation command

```bash
python3 scripts/generate-icons.py
```

The script is the single source of truth: it re-renders all three PNGs every run.
Requires Pillow (validated with Pillow 12.1.1). It writes only the three files in
`public/` listed above.

## Output facts

| Asset | Dimensions | Mode | Bytes | Manifest purpose |
| --- | --- | --- | --- | --- |
| `public/pwa-192x192.png` | 192×192 | RGB (no alpha) | 9,809 | `any` |
| `public/pwa-512x512.png` | 512×512 | RGB (no alpha) | 3,669 | `any` |
| `public/pwa-maskable-512x512.png` | 512×512 | RGB (no alpha) | 3,213 | `maskable` |

- Master pipeline: artwork is authored on a **64×64 logical pixel grid**, then
  upscaled **8× with NEAREST** to the 512×512 master, so every pixel block has
  hard 8 px edges. No gradients, no anti-aliased shapes.
- The 192×192 file is a single **LANCZOS** downsample of the 512×512 master (as
  requested), not a second hand-drawn size.
- PNGs are saved with `optimize=True` in RGB mode, which avoids transparent
  corners that some launchers render as black.

## Manifest diff (icons only)

```json
"icons": [
  { "src": "/pwa-192x192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
  { "src": "/pwa-512x512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
  { "src": "/pwa-maskable-512x512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
]
```

`shortcuts` (Konfabulator Widget and Mobile Bubble Orb) are unchanged and still
use `/pwa-192x192.png`; the working tree already carried their `type` and
`purpose` fields before this task.

## Design

- **Background:** full-bleed `#07090e`, the app shell color, with three flat
  concentric glow bands (no radial blur), so the icon matches the dark UI.
- **Motif:** a dim cyan flat-top hex ring with pixel solder nodes, plus short PCB
  traces and cyan corner brackets on the `any` icons. No text anywhere.
- **Creature:** a chunky cyber cat / V-Pet monster centered in the frame.
  - Cyan `#00f2fe` 1-cell rim around a dark navy body (`#0f1a2a`), with a lighter
    crown band and darker base band.
  - Two pointed ears with ember inner-ear pixels.
  - Two large square amber `#ffb703` eyes with hot 2×2 catchlights and ember
    lower edges.
  - Wide ember `#f97316` smile with an amber center pixel.
  - Antenna ended by a 5-cell amber orb with an ember rim.
  - Two ember feet with dark tread, joined to the body silhouette.
- **Why it survives 48 px:** the read order is silhouette → two amber eyes →
  orange smile → antenna dot. The 48 px LANCZOS preview resolves all four; the
  hex ring and frame become quiet texture rather than competing detail.
- **Palette check:** only the app tokens `#07090e`, `#00f2fe`, `#ffb703`,
  `#f97316` plus dark navy/cyan supporting shades.

## Maskable safe zone

The maskable file is rendered full-bleed and deliberately omits the decorative
rounded frame, PCB corner traces, and sparkles. Only the hex ring and creature
remain, so nothing meaningful sits near the crop edge.

Measured on the final PNG (pixels clearly brighter than the background family):

- Content bounding box: `x 64..447`, `y 56..423` on the 512 canvas.
- Padding: left **64 px**, top **56 px**, right **64 px**, bottom **88 px**
  (requirement: ≥ 40 px / central 80 %).
- Maximum content radius from center: **200.1 px**, against the stricter Android
  circular safe radius of **204.8 px** (40 % of 512). The creature, antenna orb,
  ears, and feet all survive a circular mask; the outer background is `#07090e`
  so any remaining mask shape blends in.

## Verification

```bash
node scripts/pwa-check.mjs
```

Result: **exit 0, 14/14 checks passed** (headless Chrome `/usr/bin/google-chrome`).

Relevant output:

```json
"summary": { "total": 14, "passed": 14, "failed": 0 }
```

```json
{
  "name": "manifest-icons",
  "ok": true,
  "detail": [
    { "src": "/pwa-192x192.png", "status": 200, "bytes": 9809, "dimensions": { "width": 192, "height": 192 } },
    { "src": "/pwa-512x512.png", "status": 200, "bytes": 3669, "dimensions": { "width": 512, "height": 512 } },
    { "src": "/pwa-maskable-512x512.png", "status": 200, "bytes": 3213, "dimensions": { "width": 512, "height": 512 } }
  ]
}
```

The checker validated each declared size against the real PNG header, the
`image/png` content type, the `maskable` purpose value, and both shortcut URLs.
`pwa-check` still reports the same 14 checks and the same 8-entry service-worker
cache; the icon URL checks changed only by gaining the third (maskable) entry.

Pillow readback:

```
pwa-192x192.png: 192x192 RGB 9809 bytes
pwa-512x512.png: 512x512 RGB 3669 bytes
pwa-maskable-512x512.png: 512x512 RGB 3213 bytes
```

Reproducibility spot-check: running the generator a second time produced the
same SHA-256 for all three PNGs (`sha256sum -c` passed).

## Notes / known limits

- `public/sw.js` was updated to cache v5 and precache all three icons;
  the maskable PNG is an `image` destination request and falls into the
  existing same-origin runtime cache on first fetch. Adding it to the install
  the maskable asset is now in the install-time precache list.
- The manifest is already `#07090e` for both `theme_color` and
  `background_color`, so the icon's outer area matches the installed-app shell
  and splash screen.
- Byte sizes are deterministic for the stated Pillow/zlib combination; a
  different Pillow build may recompress the PNG to a slightly different size
  while the pixels stay identical.
