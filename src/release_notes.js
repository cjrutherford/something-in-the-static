// Single-source player-facing release highlights and per-platform upgrade notes.
// Zero browser-only globals so Node build scripts, release tooling, and browser
// lazy imports can share the exact same copy.

export const RELEASE_NOTES = Object.freeze({
  headline: 'Guided Sanctuary, Mysteries & Update Alerts',
  summary:
    'A clearer sanctuary layout joins six solvable Mystery Threads and a smoother first-pet journey. Install this release once on each device to receive automatic in-app update alerts going forward.',
  highlights: Object.freeze([
    'Always-visible pet care HUD and unobstructed dungeon crawl layout across desktop and mobile.',
    'Guided first-pet journey with in-drawer spotlighting and a smooth Chapter I \u2192 II flow.',
    'Multi-tone call-and-response reliability across 3\u20136 note training sequences.',
    'Six solvable Mystery Threads, interactive Static Intercepts, dungeon room lore, and an expanded Signal Codex.',
    'Automatic in-app update notifications for Web/PWA, Android APK, and Linux Desktop going forward.',
    'Desktop transparent quick-care roaming overlay and Web always-on-top pop-out parity with inline care controls and Video PiP fallback.'
  ]),
  upgradeNotes: Object.freeze({
    web: 'Open the web app or installed PWA and reload once when prompted. Your sanctuary saves remain intact in browser storage.',
    android: 'Download and install the signed SomethingInTheStatic APK from the latest GitHub Release right over your existing app to preserve your save data.',
    androidDebug: 'If you previously installed a debug or unsigned test APK, export a backup or sign in to Sanctuary Sync before uninstalling it and installing the signed release APK.',
    linux: 'Download the latest AppImage (mark executable and run) or install the updated .deb package over your previous version; your sanctuary data stays in your user profile.',
    crossDevice: 'Playing across web, Android, or Linux? Update each companion install once to this release so future updates notify you automatically in-app on every device.'
  })
});
