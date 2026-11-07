# Android bubble helper

The shipped Android bubble is now a real Capacitor plugin:

`../android/app/src/main/java/com/aetheria/vpet/AetheriaBubblePlugin.java`

It is registered by `MainActivity` and called from the web app through
`src/native_bridge.js`. The Android project is a complete Capacitor 8 shell and
is built by `.github/workflows/android.yml`.

`AetheriaBubbleHelper.kt` is kept as the original Kotlin reference for the
Android 11+ conversation-bubble flow. It is not compiled into the app; the Java
plugin is the implementation to maintain.

See [`../docs/native-status.md`](../docs/native-status.md) for build and
verification details.
