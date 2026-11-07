# Native packaging status

## What ships today

Aetheria ships as an **installable PWA**. That is the supported mobile and
desktop install path:

- Android: Chrome → Install app; the companion bubble mode and notifications
  work inside the PWA.
- iOS: Safari → Share → Add to Home Screen. Use **TOOLS → ENABLE MOTION** and
  **ENABLE ALERTS** to trigger the user-gesture permission prompts; without that
  gesture iOS will not grant device motion.
- Desktop: Chrome/Edge install, offline boot, window-controls overlay, and
  Document Picture-in-Picture where the browser supports it.

## What is experimental

Two files describe a possible Capacitor Android shell:

- `capacitor.config.json`
- `android-bubble/AetheriaBubbleHelper.kt`

They are **not a buildable native project**. This repository does not contain an
`android/` or `ios/` directory, does not depend on `@capacitor/core`,
`@capacitor/cli`, or `@capacitor/android`, and does not build or test a native
artifact in CI.

The Kotlin helper is an unconnected reference implementation. Nothing copies it
into an Android module, registers it as a Capacitor plugin, or requests the
`SYSTEM_ALERT_WINDOW` permission.

## What would make it real

To produce an Android shell you would need to:

1. Install the Capacitor toolchain:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   ```
2. Generate and sync the project:
   ```bash
   npx cap add android
   BASE_PATH=/ npx cap sync android
   ```
3. Add the bubble plugin:
   - copy `android-bubble/AetheriaBubbleHelper.kt` into the app module,
   - register it with `registerPlugin(AetheriaBubble.class)`,
   - add the manifest permissions and notification-channel metadata,
   - forward `/?mode=bubble` intents into the WebView.
4. Provide native icons, splash assets, signing configuration, and a device/CI
   test path.

Until those steps are done, the native claim is **experimental**, not delivered.

## Why this is documented rather than removed

The web app and the PWA bubble mode are real. The helper and Capacitor config
record an intended Android integration so it can be finished deliberately. The
project does not describe it as a shipped native app.
