# Slice 4: In-App Update Notifications — Design Spec

Date: 2026-12-22
Status: Approved for execution
Part of 6-slice roadmap:
1. UI Usability & Layout Audit *(completed)*
2. First-Pet Guidance *(completed)*
3. Lore & Secrets Loop *(completed)*
4. **In-App Update Notifications** *(this spec)*
5. Reaching Existing Users on Older Versions
6. Web & Desktop Pop-Out Parity

---

## Problem Statement

Players on the Web PWA, Android APK, and Linux Desktop builds currently have no in-app way to know when a new release is available, what version they are running, or how to grab the latest signed APK / desktop package / reloaded PWA bundle.

## Goals & Non-Goals

### Goals
- Surface a single, accurate app version (`vX.Y.Z` injected from `package.json`) and runtime platform (`WEB / PWA`, `ANDROID APP`, `DESKTOP APP`) inside `TOOLS`.
- Automatically notify players via a non-blocking, dismissible in-game runtime banner (`#runtimeBannerStack`) when a newer version is available:
  - **Web / PWA:** detects new service worker activation (only when replacing an existing controller, never on first install) AND/OR a newer same-origin `./version.json`, offering one-tap **`RELOAD`** (`window.location.reload()`).
  - **Android APK:** checks GitHub Releases (`releases/latest`) with ETag + 6-hour cooldown, picks the signed `SomethingInTheStatic-*.apk` asset, and offers one-tap **`DOWNLOAD APK`** (`window.open(url, '_blank', 'noopener')`).
  - **Linux Desktop (Electron):** checks GitHub Releases (`releases/latest`) with ETag + 6-hour cooldown and offers **`VIEW RELEASE`** (`window.open(url, '_blank', 'noopener')`, automatically routed to the system browser by Electron's `setWindowOpenHandler`).
- Provide a manual **`🔄 CHECK FOR UPDATES`** button in `TOOLS` that bypasses cooldown/dismiss state and reports status via in-game toast (`Up to date`, `Update available`, or `Offline / unavailable`).
- Keep automated tests & CI deterministic: skip background remote checks on loopback origins (`localhost`/`127.0.0.1`) and when offline.
- Stay well within `scripts/lint.mjs` line & bundle budgets (zero lines added to `src/main.js` or `src/style.css`; zero native dialogs).

### Non-Goals
- Reaching users still on older already-installed APK/desktop versions before Slice 4 (covered in Slice 5).
- Auto-downloading or silently restarting without user action.

---

## Architecture

1. **Build-time version & manifest (`vite.config.js`, `public/sw.js`):**
   - Inject `__APP_VERSION__: JSON.stringify(pkg.version)` in `vite.config.js` and emit `dist/version.json` (`{ "version": "<pkg.version>", "builtAt": "<ISO>" }`) via a small Vite `generateBundle` plugin.
   - Bypass `version.json` in `public/sw.js` (`if (url.pathname === appPath('version.json')) return;`) so web version checks always hit the network cleanly without stale cache.
2. **Pure update engine (`src/updates.js`, `tests/updates.test.js`):**
   - `compareSemver(a, b)` — numeric `major.minor.patch` comparator (strips leading `v`).
   - `runtimeTarget()` — `'android' | 'desktop' | 'web'`.
   - `selectReleaseAction(release, target)` — chooses signed `.apk` asset for Android, `html_url` for Desktop, reload for Web.
   - `checkForUpdates(opts)` — throttled (6h TTL), ETag-aware (`If-None-Match` + 304 cache reuse), loopback-guarded for background checks, dismiss-aware (`dismissedVersion`), and resilient to offline/403/5xx/timeouts.
   - `dismissUpdate(version, storage)` and `watchServiceWorkerUpdate(onReady)` (guards `hadController` so first-install never shows a false banner).
3. **Runtime Status UI (`src/ui/runtime_status.js`, `src/ui/runtime_status.css`):**
   - Add dismiss (`×`) button support + `.runtime-banner-update` tone to `ensureRuntimeBanner`.
   - Show `vX.Y.Z · <PLATFORM>` in `#nativeStatus` and mount a `🔄 CHECK FOR UPDATES` button right beneath it in `#toolsMenuPanel`.
   - Run a quiet background check shortly after boot (when not loopback) and on tab resume (`visibilitychange`), showing `#updateAvailableBanner` when a newer non-dismissed version is found.
