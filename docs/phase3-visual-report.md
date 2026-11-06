# Phase 3 — Visual Regression Harness Report

Dependency-free visual regression coverage for the Aetheria V-Pet HUD, built on
the same Vite build + static server + headless Chrome + hand-written CDP stack
as `scripts/e2e.mjs`.

## Files

| Path | Purpose |
| --- | --- |
| `scripts/visual.mjs` | Build, serve, capture, diff, and report. No npm dependencies. |
| `tests/visual-baselines.json` | Manifest: viewport, scene, SHA-256, 16×16 fingerprint, layout boxes, masks. |
| `tests/visual-baseline/*.png` | Reference screenshots (canvas visible). |
| `tests/visual-baseline/*.hud.png` | Canvas-masked captures used for pixel comparison. |
| `docs/phase3-visual-report.md` | This report. |

No application source, existing test, `package.json`, or existing script was
modified. The harness is invoked directly with Node; there is no new npm
script.

## Commands

```bash
# Compare current captures against the committed baselines.
node scripts/visual.mjs

# Regenerate baselines + manifest after an intentional HUD change.
node scripts/visual.mjs --update

# Use a specific Chrome/Chromium binary.
CHROME_BIN=/path/to/chrome node scripts/visual.mjs

# Show thresholds/help.
node scripts/visual.mjs --help
```

A passing comparison exits `0` and prints a JSON summary to stdout (progress
goes to stderr). A failure exits `1`; the summary lists each failed scene and
the exact check (`layout`, `pixels`, `fingerprint`, or `baseline`).

## Coverage

| Scene | Viewport | State |
| --- | --- | --- |
| `desktop-room` | 1440×900, DPR 1 | Room after the tutorial is dismissed |
| `desktop-care` | 1440×900, DPR 1 | CARE drawer open (`SANCTUARY CARE & HYGIENE HUB`) |
| `desktop-evolve` | 1440×900, DPR 1 | EVOLVE drawer open (`EVOLUTION WEB`, 4 branch cards) |
| `mobile-room` | 390×844, DPR 1, mobile emulation | Room |

The fixture is a fixed **Baby I Puffil** (`Nova`, mid-epoch) seeded into
`localStorage` before app modules execute. This makes the room, CARE inventory
counts, and EVOLVE branch progress deterministic and non-empty. Because the
fixture is already past the egg stage, the SYSTEM “Fast-Forward (+2 Hours)” →
“ASCEND NOW” path is not required for these four scenes. `ensureHatched()` in
the harness still implements that path and runs automatically if the fixture is
ever changed to `stageLevel === 0`.

Every scene is recorded twice:

1. `<scene>.png` — reviewable reference with the habitat canvas visible.
2. `<scene>.hud.png` — identical scene with `canvas#lcdCanvas` hidden. This is
   the image used for comparison.

## Determinism controls

- **Frozen clock.** `Date` is replaced before any app module runs; wall-clock
  time is fixed at `2026-06-15T12:00:00Z`, and Chrome is launched with `TZ=UTC`.
  Epoch progress, remaining-time labels, circadian phase, and log timestamps are
  therefore stable.
- **Seeded state.** A fixed companion record (including fixed daily quests) is
  written to `AETHERIA_SANCTUARY_PETS` on every navigation.
- **Seeded PRNG.** `Math.random` is replaced with a fixed-seed mulberry32
  sequence for decorative UI randomness.
- **Battery pinned.** `navigator.getBattery()` reports 100% and *not charging*,
  so the charging symbiosis buff cannot silently advance the epoch every 15 s.
- **Reduced motion.** `Emulation.setEmulatedMedia` advertises
  `prefers-reduced-motion: reduce`, and an injected stylesheet disables CSS
  animations/transitions/keyframe effects and focus outlines.
- **Network isolation.** PeerJS broker sockets are blocked (pattern
  `*peerjs*` plus a pre-boot `WebSocket` guard), preventing the PRONG button
  from asynchronously changing from `🔗 PRONG` to a network-assigned
  `DIGI-XXXXXX` code mid-capture.
- **Stable layout gate.** Before each capture the harness waits for
  `document.fonts.ready`, two animation frames of identical HUD geometry, and
  the toast banner to be hidden.
- **Deterministic Chrome flags.** `--force-device-scale-factor=1`,
  `--force-color-profile=srgb`, `--disable-lcd-text`, `--hide-scrollbars`, and
  `--run-all-compositor-stages-before-draw`.

## Masking and tolerance rationale

The habitat canvas is a full-viewport `requestAnimationFrame` surface (walking
pet, particles, rain, glow). Any pixel diff over the live canvas is inherently
noisy even with reduced motion. Rather than weaken the HUD threshold, the
harness captures a second frame with the canvas hidden:

```css
canvas#lcdCanvas { visibility: hidden !important; }
```

This preserves layout (canvas still occupies the same box) and removes only the
animated painting. Every remaining pixel is HUD/DOM/background and is expected
to be byte-stable on the same host. The canvas is therefore **fully masked**,
not tolerated; the visible-canvas `*.png` is retained as an artifact but is not
diffed.

The comparison is computed in a separate blank Chrome target using a 2D canvas
(`drawImage` on data URLs → `getImageData`), so no image-decoding dependency is
needed in Node.

The full-image SHA-256 is recorded in the manifest for artifact integrity and
audit, but it is intentionally **not** compared run-to-run: the visible canvas
animates. The canvas-masked SHA-256 *is* verified against the manifest before a
pixel comparison, so a corrupted or swapped baseline fails loudly.

Thresholds (also written into the manifest and printed by `--help`):

| Check | Limit | Notes |
| --- | --- | --- |
| Layout shift | > 2 px | `left`, `top`, `width`, `height` of `.hud-top-bar`, `.hud-dock`, `#hudPanelDrawer`, `#habitatTelemetryRail`; a `display` change also fails |
| Changed pixels | > 2.5% | Pixel counts as changed when its largest RGB channel delta exceeds 12/255 |
| Mean delta | > 8/255 | Mean per-pixel RGB delta across the compared region |
| Fingerprint drift | > 3 luma levels | Mean absolute delta of a 16×16 grayscale average fingerprint |

Both whole-image metrics and HUD-only metrics are reported; either exceeding the
pixel limits fails the scene. The HUD-only figure restricts the same comparison
to the union of HUD bounding boxes (`MASK_SELECTORS`) and is useful when
diagnosing whether background or chrome moved.

## Evidence

Environment: Node `v22.22.1`, Chrome `156.0.8078.47`, Linux x64, DPR 1.

Update run (baseline generation):

```
wrote desktop-room.png (302 KiB) and desktop-room.hud.png (133 KiB)
wrote desktop-care.png (354 KiB) and desktop-care.hud.png (200 KiB)
wrote desktop-evolve.png (344 KiB) and desktop-evolve.hud.png (217 KiB)
wrote mobile-room.png (127 KiB) and mobile-room.hud.png (72 KiB)
Wrote tests/visual-baselines.json
```

Two consecutive comparison runs both passed with **zero changed pixels** and
**zero layout movement**:

```
exit=0
ok=true duration=6864ms
  desktop-room   true  changedPx=0 changedPct=0 mean=0 hudMean=0 fp=0 maxLayout=0
  desktop-care   true  changedPx=0 changedPct=0 mean=0 hudMean=0 fp=0 maxLayout=0
  desktop-evolve true  changedPx=0 changedPct=0 mean=0 hudMean=0 fp=0 maxLayout=0
  mobile-room    true  changedPx=0 changedPct=0 mean=0 hudMean=0 fp=0 maxLayout=0

exit=0
ok=true duration=6798ms
  (same four scenes, all zero deltas)
```

Negative control: temporarily replacing `desktop-room.hud.png` with
`desktop-care.hud.png` (and refreshing its manifest hash) made the harness exit
`1` with:

```json
{
  "check": "pixels",
  "region": "full",
  "reason": "changed-pct",
  "value": 20.4819,
  "limit": 2.5
}
```

Baselines were then regenerated and the suite returned to green. This confirms
the failure path, not just the success path, is exercised.

Total committed baseline size: **~1.8 MB** for 8 PNGs. The largest single file
is `desktop-care.png` at ~355 KiB; masked comparison images range from 72–217
KiB. Files are intentionally kept as PNGs because the diff needs lossless
pixels.

## Limitations and residual risks

- **Canvas is not regression-tested.** The habitat illustration/pet rendering
  is masked. A visual change inside the canvas will not fail this harness. The
  full `*.png` artifacts still let a human notice it on baseline refresh.
- **Same-host rendering assumption.** Font rasterisation, emoji fonts, and
  Chrome version affect pixels. Baselines were generated with Chrome 156 on
  Linux; a different OS/font stack or Chrome major will likely require
  `--update`. This is why the manifest records Chrome, platform, timezone, and
  DPR.
- **Not wired into `npm run verify`.** The task forbids editing `package.json`
  or existing scripts. CI should call `node scripts/visual.mjs` explicitly.
- **Node requirement.** The harness uses the global `WebSocket`; Node 22 works
  directly. Node 20 needs `--experimental-websocket` (same caveat as
  `scripts/e2e.mjs`).
- **P2P and network UI are deliberately neutralised.** The PRONG button is kept
  in its initial state. A future change to that button’s default label will be
  caught, but broker-driven states are out of scope.
- **Fixture coupling.** The seeded record intentionally matches the current
  storage schema and HUD expectations. If the save schema or fixture-visible
  copy changes intentionally, run `--update` and review the new images.
- **Timing sensitivity.** `waitForStableLayout()` waits up to ~15 s for
  geometry to settle; the whole run currently takes ~7 s. A very slow machine
  could need a larger timeout, but no time-based image comparison is used.
- **Single DPR.** Only DPR 1 is covered. Retina/DPR 2 rendering is not
  baseline-tested.
