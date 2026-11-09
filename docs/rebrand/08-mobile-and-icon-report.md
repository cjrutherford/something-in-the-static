# Mobile Controls and Icon Report

**Executed:** 2026-11-08
**Scope:** mobile dungeon controls, touch layout, icon redesign
**Verdict:** dungeon runs are playable by touch. The hand-authored icon described here was superseded by the approved v1.2 asset — see [`09-asset-pack-v12-report.md`](09-asset-pack-v12-report.md).

---

## Mobile defect

The dungeon assumed a keyboard:

- movement was `WASD` / arrow keys only
- doors were 8px shapes with ~32px hitboxes
- prompts said “WASD / ARROWS TO MOVE · [E] INTERACT”
- the command panel and header collided with the wrapped HUD and dock on small screens
- the touch controls did not exist at all

Canvas tapping already worked for doors and props, but the targets were too small and undiscoverable to count as mobile support.

## Fix

### Touch overlay

`src/ui/touch_controls.js` + `touch_controls.css` add:

- a 48×48 D-pad with a 3×2 grid
- a context action button that becomes `INTERACT` or `DESCEND`
- an `EXTRACT` button after the guardian is defeated
- safe-area positioning above the A/B/C row

The overlay is gated by `src/touch_state.js`:

- visible only in an active, idle dungeon expedition
- hidden during encounters, puzzles, timing games, reward cards and modals
- hidden entirely on fine-pointer desktop widths

### Door targets

Dungeon door hitboxes are now at least 48×48 on touch/compact layouts, independent of the 8px drawn door.

### Mobile dungeon layout

- `renderer.safeTop` and `safeBottom` are measured from the real HUD and A/B/C positions instead of hard-coded pixels.
- On phones, entering a dungeon hides the top HUD and the six-button dock, keeping only A/B/C and the touch controls. The HUD returns on retreat.
- Compact header shows `SUNLIT PLAINS · F1/5` and `3/7` so the two labels cannot overlap.
- Entity badges are clamped so they do not collide with the room name.

### Prompts

On touch devices the dungeon prompt now reads:

```text
TAP A DOOR TO MOVE · TAP AN OBJECT TO INTERACT
```

### Other screens

Puzzles, timing games, combo runes and battle actions already had canvas hitboxes and A/B/C paths; battle guard is a canvas `battleGuardBtn`. The missing piece was dungeon movement and the tiny door targets.

---

## Verification

Automated Playwright runs at **390×844** and **360×640** with touch enabled:

| Check | Result |
|---|---|
| D-pad visible in dungeon | pass, 48×48 buttons |
| D-pad moves rooms | pass |
| Context button becomes `INTERACT` | pass |
| Tapping `INTERACT` starts an encounter | pass |
| Controls hide during encounters | pass |
| Controls hide while a confirm modal is open | pass |
| Retreat restores HUD and dock | pass |
| No horizontal overflow | pass |

Unit tests: `tests/touch_controls.test.js` covers the visibility and action gates.

Full gates after the change: **198 / 198** tests, lint, e2e, save-cycle, visual, canvas, device matrix, PWA all pass.

---

## Icon

The image-generation account had no credits, so the icon was hand-authored instead:

- `art-source/something-in-the-static/icon-source.svg` — full-bleed icon
- `art-source/something-in-the-static/icon-mark.svg` — transparent mark for adaptive foreground and splash
- rendered to 1024px PNG with headless Chrome
- `scripts/build-brand-assets.py` now produces favicon 16/24/32/48, apple-touch, PWA 192/512/maskable, desktop, Android launcher/round/adaptive foreground and every splash size from the new master

Design: a cream egg with a mint signal waveform, layered mint/violet waves, a halo and a faint static grid on midnight. It remains legible at 16px.

To replace it: overwrite the two SVGs, re-render the 1024px PNGs, then run `npm run assets:build`. No app code changes are needed.

---

## Artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `release/android/SomethingInTheStatic-1.0.0-debug.apk` | 5,359,295 B | `dcc4a97c54f741e72b83e8c6e970a72095c9a83488cbc8d29d081506d3e77321` |
| `release/desktop/SomethingInTheStatic-1.0.0-x86_64.AppImage` | 126,595,203 B | `835e607e323293a93eefde9c22f794c7ee8bec11b2f4d46cfed4f3a46980ef6f` |
| `release/desktop/SomethingInTheStatic-1.0.0-amd64.deb` | 101,982,724 B | `aef068b39764968e9960fffceffb74647cd8641c4c7371966aaee611ab4cd1b0` |

Android `install -r` over the previous build kept `app_webview` storage.

---

## Still open

- The icon is a first pass; the art direction is easy to swap.
- Touch controls cover the dungeon. The rest of the game already uses tappable canvas regions and A/B/C, but a dedicated mobile pass on battles and drills would still help.
- No physical-device sign-off yet; verification used emulated mobile metrics and an Android emulator.
