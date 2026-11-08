# Release Audit — Something in the Static 1.0.0

**Date:** 2026-11-08  
**Version:** 1.0.0  
**Verdict:** **GO for web/PWA release candidate and Android internal testing.**  
**NO-GO for store submission** until signing, iOS packaging and physical-device sign-off are complete.

## What was audited

- Web/PWA build, offline boot, subpath deployment and security headers.
- Unit, browser E2E, visual, canvas, soak, device-matrix and save-cycle gates.
- Capacitor Android project generation and debug APK build.
- Native bubble plugin wiring, notification permission and runtime invocation.
- Release metadata, version consistency and required artifacts.

## Release identity

| Item | Value |
| --- | --- |
| Product name | `Something in the Static` |
| Web/package version | `1.0.0` |
| Android applicationId | `com.aetheria.vpet` |
| Android versionName / code | `1.0.0` / `1` |
| Min / target / compile SDK | 24 / 36 / 36 |
| Capacitor | 8.6.0 |
| Debug APK | `android/app/build/outputs/apk/debug/app-debug.apk` |
| APK size | 4.7 MB |
| APK SHA-256 | `484640c7bed1722c4a9acc4a9fcbea7e9a384224c12609d41ff32e0226ff94ba` |

## Verification gate

| Gate | Result |
| --- | --- |
| `node scripts/lint.mjs` | pass |
| `node --test tests/*.test.js` | **172 / 172** |
| `node scripts/e2e.mjs` | **8 / 8**, 0 failures, 0 runtime exceptions |
| `node scripts/smoke.mjs` | pass |
| `node scripts/pwa-check.mjs` (root) | **14 / 14** |
| `node scripts/pwa-check.mjs` (`BASE_PATH=/aetheria-test/`) | **14 / 14** |
| `node scripts/soak.mjs` | pass — 0.52 MiB heap growth, 0 runtime errors |
| `node scripts/visual.mjs` | 4 / 4 |
| `node scripts/canvas-visual.mjs` | 3 / 3 |
| `node scripts/device-matrix.mjs` | 9 viewports, 89 / 89 checks |
| `node scripts/save-cycle.mjs` | 7 / 7 |
| Android `./gradlew assembleDebug` | **pass** (Java 21, Gradle 8.14.3) |
| `npm run audit:release` | pass |

## Native packaging

### Android project

- `android/` is a real Capacitor 8 project, not a placeholder.
- `MainActivity` registers `AetheriaBubblePlugin`.
- The plugin creates a high-importance conversation channel, a long-lived
  shortcut, `BubbleMetadata`, and a MessagingStyle notification for
  `https://localhost/?mode=bubble`.
- `POST_NOTIFICATIONS` and `VIBRATE` are declared.
- The notification icon is `ic_stat_aetheria`; launcher and splash assets are
  branded from the PWA icon.
- `.github/workflows/android.yml` builds the debug APK in CI and uploads it.

### Emulator evidence

- APK installed on the `Medium_Phone_API_36.1` emulator.
- `topResumedActivity` was `com.aetheria.vpet/.MainActivity`.
- The game rendered the full HUD, Tools panel, save pill, dock and canvas.
- Tools reported `NATIVE: ANDROID APP`, `ALERTS: ON`, `ALERTS: NATIVE GRANTED`.
- Tapping **PIN NATIVE BUBBLE** produced:
  - Capacitor bridge call `pluginId: AetheriaBubble, methodName: show`,
  - result `{"shown":true,"api":36,"autoExpand":true}`,
  - a posted notification with key `0|com.aetheria.vpet|4102|null`,
  - a visible heads-up companion notification.

### Not yet true

- The APK is a **debug** build and is not release-signed.
- There is **no iOS project**.
- The bubble was verified on an emulator, not a physical Android device.
- The emulator produced WebView tile-memory warnings under software rendering;
  a physical-device pass is still required.
- Play Store listing, signing, privacy policy and store screenshots are not
  prepared.

## Desktop installers

| Artifact | Size | SHA-256 |
| --- | ---: | --- |
| `release/desktop/SomethingInTheStatic-1.0.0-x86_64.AppImage` | 126,099,145 B (~120 MiB) | `0012442ef76d4dd26d962d097e307ebc651a4b4994ed9d91d4c6f211a972e916` |
| `release/desktop/SomethingInTheStatic-1.0.0-amd64.deb` | 101,490,560 B (~97 MiB) | `c390a6e2f55961a5e05af058ebb6bf69cb5225bb1802f9263d013566d4218d84` |

- Built with Electron 45.2.3 and electron-builder 26.18.0.
- The actual AppImage was launched on a local Wayland/Xwayland session; the HUD
  booted at `aetheria://bundle/index.html` with the window title
  `Something in the Static`.
- Electron's `userData` directory is pinned to the pre-rebrand
  `~/.config/Aetheria V-Pet Neo`; the launched build loaded the existing save
  with its original companion name.
- The deb was extracted and its binary launched with the same origin.
- The desktop shell uses a privileged custom protocol instead of `file://` so
  ES modules and localStorage work normally.
- `.github/workflows/desktop.yml` rebuilds both installers in CI.
- Installers are unsigned. Windows/macOS packaging and desktop code signing are
  not done.

## Deployment and portability

- Root and `/aetheria-test/` PWA builds both boot, cache, and run offline.
- Netlify `_headers`, Vercel `vercel.json`, nginx and Docker recipes are present.
- CSP uses `script-src 'self'` with no `unsafe-inline`.
- `localStorage` remains origin-bound; multi-tab writes use a revision conflict
  guard, not a transactional merge.
- P2P identity remains a trusted-ID allowlist.
- Real screen-reader/TalkBack/VoiceOver sign-off remains manual.

## Residual risks

1. Debug-only Android artifact; no release signing or store packaging.
2. No iOS shell.
3. No physical Android device or device-lab pass.
4. Native bubble behavior on Android 11–15 and vendor skins is untested.
5. P2P trust is allowlist-based, not cryptographic identity.
6. Cross-tab saves pause on conflict rather than merging.
7. Web bundle is 518 KB JS / 148 KB gzip; within budget but not code-split.
8. Long-term balance lacks live telemetry data.

## Go / no-go

- **Web/PWA:** GO for release candidate.
- **Android:** GO for internal debug distribution and device testing.
- **App stores:** NO-GO until a signed release AAB/APK, iOS project, privacy
  policy, store assets and physical-device sign-off are complete.

## Score

| Dimension | Score |
| --- | ---: |
| UX & clarity | 9.6 |
| Mechanics & balance | 9.6 |
| Deployment | 9.2 |
| Portability | 8.8 |
| **Product composite** | **9.4** |
| Engineering / verification | 9.7 |
