# Native Packaging Status

## Supported today

- **Web/PWA**: root and subpath hosting, installable, offline boot.
- **Android release APK**: a real Capacitor 8 project in `android/` with a
  [signed APK](https://github.com/cjrutherford/something-in-the-static/releases/latest) and an adaptive floating companion and a home-screen widget.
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
# release/desktop/SomethingInTheStatic-1.0.2-x86_64.AppImage
# release/desktop/SomethingInTheStatic-1.0.2-amd64.deb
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

Open **Tools → Install / Widget Hub → Add Habitat** and confirm placement. Launchers without pinning support can use **Widgets → Something in the Static**. The 3×2 twilight habitat shows the current companion under the moon. The launcher alternates two frames, with a still scene during sleep and reduced motion. It needs no background polling.

Tap the habitat to open the live DigiVice. The first launch may ask for Android’s **Display over other apps** permission. Without it the sanctuary remains available full screen.

### Floating companion on Android

In the installed APK, tap **✦ Float** beside the companion slots or choose **Tools → Float Companion**. Select Something in the Static in Android’s **Display over other apps** list, allow access and return to the game. The same control is in the widget hub. Declining leaves the game usable. This permission is optional and separate from alerts.

The foreground service displays the last two sprite frames shared by the sanctuary. After 12 quiet seconds it walks along the row where you placed it. An outside touch sends it to the nearest edge. The service ignores outside touch coordinates and never reads other apps. Sleep and reduced motion suspend wandering. Some Android screens hide overlays.

Drag to place, tap to open the DigiVice, double-tap to return to the full app or drag onto **Dismiss**. The DigiVice borrows the live sanctuary WebView, including menus and expeditions. Use **−** or tap outside to collapse it. **Full** restores the game to its normal window. The quick Warm or Feed button applies the usual care rules and shows the result in the header.

The overlay sends one care request at a time to the game. If Android suspends the game, the pet may show “Waiting for game…” until the sanctuary resumes. Requests expire after one minute. Each request targets the displayed companion and includes an ID so reconnecting cannot apply it twice.

Dragging onto Dismiss or using the notification’s Dismiss action ends the service. Restart it manually after a reboot.

## Not delivered

- Play Store AAB, store listing and privacy policy.
- Xcode build verification, provisioning and App Store packaging.
- Physical Android/iOS device-lab sign-off.
- Windows/macOS desktop installers and desktop code signing.
- Physical-device checks of quiet discovery delivery and launcher refresh.

## Honest claim

Something in the Static is a **web/PWA game with signed Android and unsigned Linux downloads**.
It is not a store-ready native app yet.
