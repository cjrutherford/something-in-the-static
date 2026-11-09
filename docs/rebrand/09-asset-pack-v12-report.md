# Asset Pack v1.2 Report

**Executed:** 2026-11-09
**Scope:** approved icon, six zone backgrounds, marketing key visual
**Verdict:** the approved v1.2 artwork is integrated; the previous hand-authored icon is retired.

---

## Approved icon

The pack's **second selected design** is now the app icon:

- source of truth: `art-source/something-in-the-static/icon-primary/source-neon-signal-egg.png`
- the pack's exact exports are copied for favicon 16/24/32/48, apple-touch 180, PWA 192/512, maskable 512, desktop 512 and ICO
- Android launcher densities are derived from the square 1024 master; the round variant is circle-masked
- Android adaptive foreground uses the transparent 1024 master at 56% safe-area scale
- splash screens use the transparent master on midnight
- the old `favicon.svg` and the hand-authored icon are removed from the build

The icon is legible at 16px and has been verified on a light and dark contact sheet.

## Zone backgrounds

All six environment paintings are now live:

| Zone | Art |
|---|---|
| `sunlit_plains` | `terra-sunlit-plains.webp` |
| `ember_ridge` | `ignis-ember-ridge.webp` |
| `abyssal_reef` | `abyssal-sunken-signal.webp` |
| `cyber_grid` | `volt-cyber-grid.webp` |
| `void_nexus` | `void-nexus.webp` |
| `prism_reach` | `astral-observatory.webp` |

- Optimized from 1672×941 PNG to 1600px WebP (~200–380 KB each).
- Rendered with cover-crop plus a top/bottom legibility scrim, and a gradient fallback while loading.
- Applied to the expedition gateway and the dungeon floor.
- No zone IDs or save data changed.

## Other integrations

- Key visual exported to `public/og-image.jpg` with Open Graph and Twitter meta tags.
- The gateway card text now wraps on narrow screens instead of overflowing.
- Service worker precache updated: `favicon.svg` replaced by PNG favicons; cache version bumped to `v7`.
- PWA check updated to assert the PNG favicon.
- Android 12+ splash theme and status bar corrected to the brand background with light icons.

---

## Verification

| Gate | Result |
|---|---|
| `node --test tests/*.test.js` | **198 / 198** |
| lint | pass |
| e2e | 0 failures, 0 runtime exceptions |
| save-cycle | pass, legacy fixture restored |
| visual | pass |
| canvas visual | pass after intentional baseline update |
| device matrix | 9/9 viewports, 89/89 checks |
| PWA | pass |
| content + season validators | pass |

Android `install -r` kept `app_webview` storage. The APK includes the new launcher, adaptive and splash assets.

### Artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `release/android/SomethingInTheStatic-1.0.0-debug.apk` | 7,461,667 B | `8d8d05f6c3dd7a5215cc3aaeba7d964607981840d35ace1f92320087f0879b58` |
| `release/desktop/SomethingInTheStatic-1.0.0-x86_64.AppImage` | 128,255,871 B | `835e607e323293a93eefde9c22f794c7ee8bec11b2f4d46cfed4f3a46980ef6f` |
| `release/desktop/SomethingInTheStatic-1.0.0-amd64.deb` | 103,682,992 B | `aef068b39764968e9960fffceffb74647cd8641c4c7371966aaee611ab4cd1b0` |

---

## Still open

- Per-species creature sprites are still procedural; the pack explicitly leaves those for separate production.
- The lineage emblem concept sheet is a raster composite, not sliced icons. The vector kit remains the source.
- Backgrounds are cover-cropped stills; they are not tileable or parallax-ready.
- Physical-device sign-off and store art are still open.
