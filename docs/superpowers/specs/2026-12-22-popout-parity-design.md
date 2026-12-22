# Slice 6: Web & Desktop Pop-Out Parity with Mobile — Design Spec

## Problem Statement
Mobile (Android) pops the companion out onto the user's screen as a real always-on-top roaming floating overlay with 1-tap launch (`✦ FLOAT`), drag-to-move, tap-to-expand live DigiVice care, and inline care feedback.

By contrast, both Desktop (Electron) and Web currently fail to deliver real on-screen pop-out parity:

### Desktop (Electron) Failures
1. **Invisible / blank roamer window race**: `electron/roamer.cjs` sends the initial `'pet:frame'` inside `ready-to-show` before `roamer.js` may have registered its IPC listener, and `publishCompanion()` deduplicates identical signatures — leaving a permanently blank transparent window.
2. **Early-toggle silent no-op**: If `window.desktopPet.toggle()` runs before the first snapshot arrives, `roamer.cjs` silently returns `false`.
3. **Linux transparency, click-through, z-order, and HiDPI drift**:
   - `electron/main.cjs` omits `enable-transparent-visuals` on Linux and `roamer.cjs` omits `backgroundColor: '#00000000'`.
   - `setIgnoreMouseEvents(true, { forward: true })` is never used, so the full transparent box steals clicks from apps underneath.
   - `setAlwaysOnTop(true, 'floating')` and `setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })` are not applied.
   - `setPosition()` drifts size on fractional HiDPI scaling (use `setBounds`).
   - No `Tray` icon when the sanctuary window hides while roaming.
4. **No drag, no quick care, no floating feedback**: Users cannot drag the desktop companion across screens, and tapping the sprite yanks the full 1280×900 window instead of toggling a compact floating care card (Warm/Feed/Clean/Pet + vitals + receipt).
5. **Broken `Float on Top` inside Electron**: Leaving `btnFloatOnTop` unconnected to `desktopPet` opens a plain opaque, non-always-on-top `460×700` `about:blank` window instead of floating the companion.

### Web (Browser / PWA) Failures
1. **No prominent `✦ FLOAT` button on Web**: `#floatCompanion` is hidden on web, burying pop-out inside Tools behind in-tab overlays (`Konfab` / `Bubble`).
2. **Clipped / non-functional controls inside the pop-out window**:
   - `launchAlwaysOnTopWidget()` closes the radial wheel (leaving zero care buttons inside the pop-out window), while hardware `A`/`B`/`C` open drawers in the hidden parent tab.
   - `showToast()` renders in the parent tab, giving zero visual feedback inside the popped-out window.
3. **Animation freezes when switching tabs or minimizing the browser**: `widgetCtrl.renderFrame()` is driven solely by the parent tab's `requestAnimationFrame`, which browsers suspend when backgrounded.
4. **Broken drag, scale, and stale-handle bugs**: Konfab drag binds to parent `window`, breaking inside `pipWin`; `pipWindow.closed` can go stale on `about:blank` popups and strand `#konfabWidgetRoot`.
5. **No always-on-top float on non-Chromium / mobile browsers**: `documentPictureInPicture` is Chromium-desktop only; Firefox, Safari, and Mobile Web fall back to an ordinary non-floating popup (or get popup-blocked). Canvas-stream Video PiP (`canvas.captureStream()` → `<video>` → `requestPictureInPicture()`) provides true OS-level always-on-top floating on Safari, Chrome, Edge, and Mobile Web!

---

## Architecture & Parity Design

### 1. Desktop (Electron) Roamer + Expandable Quick-Care Overlay
- **`electron/main.cjs`**:
  - On Linux, append `enable-transparent-visuals` before `app.ready`.
  - In `setWindowOpenHandler`, allow `alwaysOnTop: true` option for companion pop-out windows.
- **`electron/roamer.cjs`, `electron/roamer-preload.cjs`, `electron/roamer.html`, `electron/roamer.js`**:
  - **Handshake & State**: `roamer.js` invokes `window.sill.ready()` on load; `roamer.cjs` immediately pushes the latest `snapshot` (and requests a fresh snapshot from `main.webContents` via `'pet:request-snapshot'` if none cached yet). Broadcast `'pet:state'` (`{ open: boolean }`) to `main.webContents` on open/close.
  - **True Transparent Overlay**: `backgroundColor: '#00000000'`, `html, body { background: transparent; overflow: hidden; }`, `win.setAlwaysOnTop(true, 'floating')`, `win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })` (guarded in `try/catch`).
  - **Selective Click-Through**: Default `win.setIgnoreMouseEvents(true, { forward: true })`. When pointer enters `#spriteBtn`, `#careCard`, or `nav`, `roamer.js` sends `'pet:interactive'` (`true`) → `win.setIgnoreMouseEvents(false)`; on leave, restores click-through.
  - **Pointer Dragging across Displays**: Dragging `#spriteBtn` past a `6px` threshold sends `'pet:drag'` `{ dx, dy }` (or screen delta) and moves the roamer with `win.setBounds({ x, y, width, height })` clamped to the active display `workArea`.
  - **Compact Roaming vs Expanded Quick-Care Card**:
    - Compact size: `148×152` (roaming sprite + subtle hover controls).
    - Single-click on sprite toggles an inline glassmorphic **Quick-Care Card** (`268×276`) directly attached to the sprite:
      - Companion name, status/speech, live vitals (`Satiety`, `Energy`, `Happiness`), and feedback banner.
      - Direct care buttons: `🔥 Warm` (if egg) or `🍖 Feed`, `🧹 Clean`, `💖 Pet`, plus `📌 Pin/Roam`, `🎮 Play`, `🏛️ Sanctuary`, `× Close`.
    - Double-click on sprite opens fullscreen Sanctuary immediately (`showHome()`).
    - Care clicks send `pet:care` `{ action }` → `roamer.cjs` → `main.webContents` (`'pet:care'`) → `applyFloatingCare` / `handleWidgetCareAction` → reply `'pet:feedback'` `{ message }` rendered as an inline feedback pill inside the roamer card!
  - **Minimize-to-Pop-Out & System Tray**:
    - Launching the roamer optionally lowers/minimizes the sanctuary (or keeps it out of the way via `showInactive()` + always-on-top `'floating'`).
    - When roamer is active, create a lightweight Electron `Tray` (`build/icon.png`) with menu: *Show Sanctuary*, *Pin / Roam*, *Close Floating Companion*, *Quit*. Destroy tray when roamer closes and main window is visible.
- **`electron/preload.cjs` & `src/companion_surface.js`**:
  - Expose `onState`, `onCare`, `onRequestSnapshot`, `sendFeedback` on `window.desktopPet`.
  - Add `{ force: false }` option to `publishCompanion(pet, speech, opts)` and include vitals (`satiety`, `energy`, `happiness`, `poopCount`, `stageLevel`, `needsAttention`) in the desktop snapshot so the roamer card renders live stats!

### 2. Web (Browser / PWA) True Always-On-Top Pop-Out
- **Unified Top-Bar `✦ FLOAT` Shortcut (`src/ui/runtime_status.js`)**:
  - Render `#floatCompanion` (`✦ FLOAT`) on **all platforms** (Android, Desktop, AND Web).
  - Reflect active pop-out state (`aria-pressed="true"`, label `✦ FLOATING`) via a custom `aetheria-popout-state` event or callback.
  - On Electron (`window.desktopPet`), wire `widgetCtrl.launchOverlay` to toggle the Desktop Pet (forcing a fresh snapshot first) and update `widget_hub.js` so Desktop & Android both present a clean native-overlay first UI.
- **Dedicated Pop-Out Controls & Feedback (`src/widget.js` + `src/ui/popout.css`)**:
  - Add `.popout-mode` styling when `#konfabWidgetRoot` is mounted in `pipWindow`:
    - Hide overflowing `.konfab-radial-ring` cleanly (`inert = true`, `aria-hidden = "true"`).
    - Render a compact **Pop-Out Quick-Care Bar** directly beneath the LED strip (`🔥 WARM` for eggs or `🍖 FEED`, `🧹 CLEAN`, `🏋️ DRILL`, `💤 SLEEP`, `💖 PET`) and an **inline pop-out feedback toast strip** (`#konfabPopoutToast`) so every tap shows immediate confirmation right inside the floating window!
    - Clicking `⛶` closes the pop-out AND focuses the sanctuary (`window.focus()`); clicking `A`/`B`/`C` (`status`/`evolve`/`system`) focuses the sanctuary window so the user immediately sees the opened drawer.
    - Disable in-page Konfab drag while popped out (the OS titlebar / PiP bar moves the window).
- **Independent `pipWin.requestAnimationFrame` Render Loop (`src/widget.js`)**:
  - Store the last `getPet` / `getSpeech` hooks (or `onTickPopout`) so while `this.pipWindow` is open and `!this.pipWindow.closed`, a dedicated `pipWin.requestAnimationFrame` loop renders the sprite at smooth cadence (`Math.floor(performance.now() / 400) % 2`) even when the parent tab is hidden/minimized!
  - Guard against stale `this.pipWindow?.closed` handles before open/render and listen to both `pagehide` and `unload` (plus a fallback closed check) so `#konfabWidgetRoot` ALWAYS returns cleanly to `#app`.
  - Inject `<base href="${document.baseURI}">` into `about:blank` popups so relative styles/assets resolve.
- **Cross-Browser Canvas Video PiP Always-On-Top Fallback (`src/popout_video_pip.js`, lazy-loaded)**:
  - For browsers without `documentPictureInPicture` (Safari macOS/iOS, Mobile Chrome Web, Firefox where Video PiP is supported):
    - Create a dedicated `240×240` offscreen canvas rendering the live animated companion sprite, name, vitals bars, speech line, and alert indicator, piped via `canvas.captureStream(12)` into a muted playsinline `<video>` and launched with `requestPictureInPicture()` (or `webkitSetPresentationMode('picture-in-picture')`).
    - Wire `navigator.mediaSession` actions (`play`/`pause`/`nexttrack`) when available to trigger pet/feed quick care!
    - Keep `documentPictureInPicture` as Tier 1 (full interactive floating window on Chromium Desktop), Interactive Popup (`window.open`) + Video PiP option on non-Chromium Desktop, Video PiP as Tier 1 on Mobile Web (where `window.open` only opens a tab), and in-page Bubble Orb as graceful fallback if all pop-outs are blocked.

### 3. Strict Budget Guardrails
- `src/main.js`: currently 3,061 / 3,100 lines → keep additions ≤ 20 lines (wire `desktopPet` care/snapshot hooks cleanly via a helper in `src/companion_surface.js` or `src/widget.js`).
- `src/style.css`: 2,399 / 2,400 lines → **0 lines added**; put all new pop-out CSS in `src/ui/popout.css` (imported by `src/widget.js`).
- Main JS bundle `dist/assets/index-*.js`: keep `<= 600 KiB` by lazy-loading `src/popout_video_pip.js` via `import('./popout_video_pip.js')`.
- Never use `window.alert()`, `window.confirm()`, or `window.prompt()`.
