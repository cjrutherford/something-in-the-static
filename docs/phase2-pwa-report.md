# Phase 2 — PWA / Offline Hardening Report

Date: 2026-11-05
App: Aetheria: Monster V-Pet Neo (vanilla ES modules + Vite)
Scope: `public/sw.js`, `public/manifest.json`, new `scripts/pwa-check.mjs`, this report.
No changes were made to `src/`, `tests/`, `package.json`, `index.html`, or existing files outside that list.

## Files changed

| File | Change |
| --- | --- |
| `public/sw.js` | Cache v3 → v4; install-time precache of hashed build assets; safe navigation fallback chain; stricter cache eligibility; cross-origin and `/sw.js` bypass; resilient install/activate; cache cap; preserved notification actions. |
| `public/manifest.json` | Added `id`, `scope`, `lang`, `dir`; corrected `theme_color`; made icon purposes honest; typed shortcut icons. |
| `scripts/pwa-check.mjs` | New dependency-free Node 20+ build/serve/Chrome-CDP PWA checker. |
| `docs/phase2-pwa-report.md` | This report. |

## Before / after findings

### Manifest (before)

- `theme_color` was `#00f2fe`, but `index.html` declares `<meta name="theme-color" content="#07090e">`. Installed-app chrome and the in-page browser chrome disagreed.
- No `id`, `scope`, `lang`, or `dir`. `start_url` was `/`, but the manifest did not state an explicit identity or navigation scope.
- Icons were declared `"purpose": "any maskable"`. The actual files are 192×192 and 512×512 PNGs (sizes are honest), but both are flat `#00f2fe` placeholders (411 B and 1493 B, single color). Claiming a designed maskable icon is not honest; a maskable-aware install/launcher would show a blank cyan shape.
- Shortcut icons omitted `type` and `purpose`.
- `display_override`, orientation, categories, and both shortcut URLs (`/?mode=konfab`, `/?mode=bubble`) were valid and in scope.
- No screenshots were present, and none were invented.

### Manifest (after)

- `id: "/"`, `scope: "/"`, `lang: "en"` (matches `<html lang="en">`), `dir: "ltr"`.
- `theme_color` and `background_color` are both `#07090e`, matching the HTML meta theme color and the app's dark shell.
- Icons keep honest 192/512 sizes and `image/png` types; purpose is now `"any"` rather than overclaiming maskable. A real maskable asset would need new artwork, which is outside this task's allowed files.
- Shortcut icon entries now include `type` and `purpose`.
- Existing shortcuts, display modes, orientation, and categories are unchanged; the checker validates their URLs resolve inside scope.

### Service worker (before, v3)

- Navigation was network-first, but the offline branch was only `caches.match('/index.html')`. If neither network nor cache had the shell, the response promise resolved to `undefined`, producing the browser's own network-error page. There was no safe fallback page.
- Navigation cached any status-200 response without checking `response.type`, so an opaque/cross-origin navigation response could be stored.
- The precache list contained only the HTML shell, manifest, favicon, and icons. Vite's hashed `/assets/index-*.js` and `*.css` are requested by the page before the newly installed worker controls it, so they were not in the cache on a first offline launch. This was the most serious real-world gap: **install the PWA from one online visit, go offline, and the app showed the fatal boot overlay.**
- All same-origin `GET` requests, including `/sw.js`, were intercepted. Cross-origin GETs were also intercepted (cache writes were skipped, but the interception was unnecessary).
- Cache writes in the fetch handlers were fire-and-forget (`caches.open(...).then(put)`), so the worker could be terminated before a write completed.
- Install used one `cache.addAll`, so a single missing optional asset failed the entire install.
- Activate deleted every cache on the origin that was not the current one, rather than only this app's caches.
- The runtime cache had no size cap.
- `skipWaiting()` and `clients.claim()` were already present, and the notification action handler worked.

### Service worker (after, v4)

- `CACHE_NAME` is now built from `aetheria-vpet-` + `v4`. Activate deletes only older `aetheria-vpet-*` caches, then calls `clients.claim()`.
- Install precaches the shell **and** discovers Vite's hashed `/assets/*.js|css` from a fresh `index.html`, then fetches and stores those assets. This closes the first-offline-launch gap. The observed cache contains 8 entries: `/`, `/index.html`, `/favicon.svg`, `/manifest.json`, both icons, one JS bundle, and one CSS bundle.
- Navigation remains network-first and still writes the fresh shell to `/index.html` for the next offline launch. On failure the chain is: cached `/index.html` → self-contained branded 503 offline page (`data-aetheria-offline="true"`, dark theme, retry button). No native dialogs are used.
- Cache eligibility is restrictive: same-origin, `GET`, status 200, `response.type === 'basic'`, and a static asset destination/path. Opaque, CORS, redirect, and 206 responses are never cached. Cross-origin requests and `/sw.js` are passed straight through.
- Asset strategy is still stale-while-revalidate, but the background revalidation is registered with `event.waitUntil()` synchronously, and navigation cache writes are awaited. A failed uncached asset returns a clean 504 instead of `undefined`.
- Install is resilient: each precache asset is settled independently, so a missing favicon cannot block the worker. Activate/prune failures are bounded to this app's cache prefix.
- Runtime cache is capped at 80 entries, evicting oldest non-shell entries; all shell paths are protected.
- The `notificationclick` handler — focusing an existing window, posting `AETHERIA_NOTIFICATION_ACTION`, or opening `/?mode=bubble[&care=...]` — is preserved unchanged, so the Feed / Clean / Open Bubble flow is not altered.
- New deploys are picked up on the next navigation because navigation is network-first; `skipWaiting()` + `clients.claim()` make the new worker take control immediately, and the cache version bump removes v3 storage.

## Verification

Command:

```bash
node scripts/pwa-check.mjs
```

The checker has no npm dependencies. It:

1. Runs `node node_modules/vite/bin/vite.js build`.
2. Serves `dist/` from a Node `http` server on `127.0.0.1` with an ephemeral port.
3. Launches `/usr/bin/google-chrome` (or `CHROME_BIN`) headless with `--remote-debugging-port=0`.
4. Connects to CDP over a small built-in RFC 6455 WebSocket client (no Playwright/Puppeteer).
5. Checks: online boot, active controlling service worker, manifest fetch/JSON/required fields/icons/shortcuts/theme/lang, CacheStorage app shell, network-first deploy pickup (injects a new meta marker into the served shell and verifies it appears on the next online reload), offline reload with `#app[data-booted="true"]` plus live vitals, and the last-resort offline page.
6. Prints a JSON summary and exits non-zero on failure; Chrome, the server, the temporary profile, and sockets are cleaned up in `finally`.

### Evidence

v3 (original `sw.js`, same checker) — **11/14 passed, exit 1**:

- `cache-app-shell`: failed — cache had no build JS or CSS asset.
- `offline-boot`: failed — after an offline reload, `failedOverlay: true` (the fatal "AETHERIA FAILED TO BOOT" card); the shell HTML was cached but the JS/CSS were not.
- `offline-fallback-page`: failed — no fallback page when both network and cache were unavailable.

v4 (final) — **14/14 passed, exit 0**, reproduced on consecutive runs:

```json
{
  "ok": true,
  "summary": { "total": 14, "passed": 14, "failed": 0 }
}
```

Key offline evidence:

```json
{
  "booted": true,
  "vitals": true,
  "vitalsText": "🔥 WARMTH 0% 🥚 HATCH: 2.0h remaining 🔌 CHARGING 🔮 NEXT: Puffil",
  "controller": true,
  "online": false,
  "failedOverlay": false,
  "offlineShell": false
}
```

Fallback evidence:

```json
{
  "status": 503,
  "title": "Aetheria — Offline",
  "text": "AETHERIA // OFFLINE … RETRY CONNECTION"
}
```

Other checks:

- `node --test tests/*.test.js`: 31 tests pass, 0 fail.
- `node scripts/smoke.mjs`: "Startup smoke passed: HUD mounted with live vitals."
- `npm` is not on `PATH` in this environment; the underlying `node` commands were used directly.

## Remaining limitations / risks

1. **Icons are still placeholder art.** Both PNGs are a single flat `#00f2fe` color. The manifest now declares their real size/type honestly and no longer claims maskable, but an installed app will show a blank cyan square. Real 192/512 artwork (and optional safe-zone maskable artwork) is needed; the binaries are outside this task's allowed files.
2. **No screenshots.** Chrome's richer install UI and app-store-style listing will be unpopulated. No screenshots were fabricated.
3. **Only assets referenced by the built `index.html` are install-precached.** The current build emits one JS and one CSS file, which the checker verifies. If code-splitting or CSS `url()` font/image assets are added later, they will be SWR-cached on first use but may be absent on the first offline launch. Extend `precacheBuildAssets()` if the build output changes.
4. **Network-first has no timeout.** A failing network falls back quickly; a hanging connection can delay startup until the browser's network timeout. A future improvement would race the navigation fetch against an `AbortController` deadline while still preferring the network.
5. **No in-app update prompt.** `skipWaiting()` + `clients.claim()` means a new worker takes over promptly, but an already-open tab keeps running its old JS until reloaded. New deploys are picked up on the next navigation/launch, which is the intended behavior here.
6. **Runtime cache cap is simple FIFO (80 entries).** Shell paths are protected; older hashed chunks are evicted first. This is adequate for the current two-asset build but not a formal budget.
7. **Notification actions are preserved, not automated.** Verifying `notificationclick` end-to-end needs Notification permission and a user gesture; code review plus unchanged behavior is the evidence.
8. **Checker harness caveat.** CDP `Network.emulateNetworkConditions({offline:true})` applies to the page target, not the service-worker target, so SW-initiated `fetch()` calls can still reach the network. To make the offline test real, the checker closes the origin HTTP server before the offline phase (and still uses CDP offline emulation for `navigator.onLine === false` and to block PeerJS). This is a harness limitation, not an app behavior.
9. **Verification is DOM/vitals-based, not visual.** Offline boot is confirmed by `#app[data-booted="true"]` and populated vitals, not by pixel comparison.
10. **Browser coverage.** Verified in Chrome 156 headless on Linux; Firefox/Safari were not exercised. `display_override` is Chromium-only and degrades gracefully.
11. **Expected offline console noise.** PeerJS logs a failed `wss://0.peerjs.com` connection while offline. The app still boots and is usable; this is not treated as a failure.
12. **The OS install prompt itself was not exercised.** Headless Chrome validates the manifest, icons, service worker, and offline behavior structurally; it does not click through an actual browser/OS install dialog.

## Out-of-scope issue found

- The two PWA icon files are flat-color placeholders, not branded artwork. This was reported rather than fixed because binary assets are outside the allowed file list.
- No application-code bug prevented offline boot once the build assets were cached; no edits to `src/` were needed.
