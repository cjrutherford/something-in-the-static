# Native Packaging Status

## Supported today

- **Web/PWA**: root and subpath hosting, installable, offline boot.
- **Android release APK**: a real Capacitor 8 project in `android/` with a
  [signed APK](https://github.com/cjrutherford/something-in-the-static/releases/latest) and a native companion-bubble plugin and a home-screen widget.
- **Linux desktop shell**: an Electron client with AppImage and deb installers,
  loading the offline build through a secure `aetheria://` protocol.
- **iPhone** has a [Capacitor project and WidgetKit extension](ios-setup.md) ready for Xcode validation.
- **Windows and macOS desktop** lack packaged installers.

## What follows you

Each installation has its own local sanctuary. A home widget reads the latest snapshot for that installation. It does not simulate another pet. Use System → Export/Restore to move a save between installations. The backup includes finds, expedition memories and sitter visits. Alert preferences stay on the device.

**Tools → Arrange a sitter** holds hunger, hygiene, energy and illness timers steady for every slot. It starts when confirmed, never retroactively, and lasts until **End visit → Resume care**. Age and the evolution clock advance. The sitter does not heal an already sick pet or spend inventory. Ordinary care rules, including mortality, resume after the visit.

**Tools → Enable alerts** allows one quiet discovery reminder per 24 hours, scheduled between 9 am and 8 pm local time. Sitter visits suppress reminders. Native builds request a local notification on backgrounding and cancel it on an early return. Browser reminders require a running page and permission. The operating system can delay delivery. Widgets show the most recent game snapshot and may be stale until the next visit.

## Linux desktop

Choose **Tools → Desktop Pet** for a transparent, borderless window. Hover to stop its walk, use **Pin** or **Roam**, and click the sprite to return. Closing the main window while the pet is out leaves one session running. Close the pet and then the game to exit. Reduced motion starts it pinned. Linux window movement uses X11 or XWayland when available. A compositor may restrict positioning.

Hover over the desktop pet and choose **Play** to enable short bouts of pointer following, perching, peeking and naps at the edge of the desktop. **Quiet** returns to ordinary roaming. **Pin** stops movement. The pet stops short of the pointer. While playing, the Linux client uses local X11 window geometry when available via `xprop` and `xwininfo`. It retains no window titles or pointer history. Without geometry it uses the sanctuary or the edge of the work area. Play starts off each time the pet window opens.

The separate **Float on top** action uses Document Picture-in-Picture or a regular pop-out. It moves the existing controls and returns them on close. A blocked pop-up leaves the game intact.

`electron/main.cjs` opens a 1280×900 window and serves `dist-desktop` through a
privileged `aetheria://` custom protocol. This is required for ES modules and
localStorage to behave like a normal origin; `file://` is not used.

```bash
npm run build:desktop
# release/desktop/SomethingInTheStatic-1.0.0-x86_64.AppImage
# release/desktop/SomethingInTheStatic-1.0.0-amd64.deb
```

The AppImage was launched on a local Wayland/Xwayland session and the game HUD
booted and rendered. The deb was extracted and its binary launched with the same
`aetheria://bundle/index.html` origin. Installers are unsigned local test builds.
Desktop saves are local to Electron and separate from browser/PWA saves; use
SYSTEM → Export/Restore to move progress.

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

### Home-screen widget

Open the game once to publish a snapshot. Long-press the launcher background, choose Widgets, and add **Something in the Static**. Tap the widget to return to the sanctuary. It requires no overlay or notification permission. The APK was built and the game opened on an Android 14 emulator. Widget placement and notification delivery still need device checks.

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

- Play Store AAB, store listing and privacy policy.
- Xcode build verification, provisioning and App Store packaging.
- Physical Android/iOS device-lab sign-off.
- Windows/macOS desktop installers and desktop code signing.
- Physical-device checks of quiet discovery delivery and launcher refresh.

## Honest claim

Something in the Static is a **web/PWA game with signed Android and unsigned Linux downloads**.
It is not a store-ready native app yet.
