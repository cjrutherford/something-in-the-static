# Native Packaging Status

## Supported today

- **Web/PWA**: root and subpath hosting, installable, offline boot.
- **Android debug shell**: a real Capacitor 8 project in `android/` with a
  buildable debug APK and a native companion-bubble plugin.
- **iOS**: not packaged yet.

## Android

The Android project is generated and committed:

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

The debug APK is written to
`android/app/build/outputs/apk/debug/app-debug.apk`.

`.github/workflows/android.yml` runs the same build on Node 22 with Java 21 and
the Android SDK, then uploads the APK artifact.

### Native companion bubble

`AetheriaBubblePlugin.java` is registered by `MainActivity` and exposes:

- `isSupported` — Android 11+ check,
- `show` — creates the conversation channel, shortcut, BubbleMetadata and
  MessagingStyle notification,
- `hide` — cancels the notification.

The web app detects the native shell through `src/native_bridge.js` and exposes
**TOOLS → PIN NATIVE BUBBLE** with `NATIVE: ANDROID APP` status. Notification
permission is requested through Capacitor LocalNotifications.

The previous `android-bubble/AetheriaBubbleHelper.kt` is kept as a reference
implementation; the shipped plugin is the Java Capacitor plugin in
`android/app/src/main/java/com/aetheria/vpet/`.

### Verified

- Debug APK built with Gradle 8.14.3 and Java 21.
- Installed on an Android 36 emulator; `MainActivity` resumed.
- Full HUD rendered in the WebView.
- Native bubble plugin call returned `{"shown":true,"api":36}` and posted the
  notification.
- Tools panel reported `NATIVE: ANDROID APP`, `ALERTS: ON`,
  `ALERTS: NATIVE GRANTED`.

## Not delivered

- Release signing, Play Store AAB, store listing and privacy policy.
- iOS project and App Store packaging.
- Physical Android/iOS device-lab sign-off.
- Native notification scheduling for every care/evolution event. The existing
  web notification path and the native bubble are wired; a full native
  notification scheduler is the next step.

## Honest claim

Aetheria is a **web/PWA release candidate with a buildable Android debug shell**.
It is not a store-ready native app yet.
