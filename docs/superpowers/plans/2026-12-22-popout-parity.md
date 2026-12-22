# Slice 6: Web & Desktop Pop-Out Parity — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver true always-on-top on-screen pop-out parity with Android on both Desktop (Electron) and Web (Browser/PWA), with live animation when backgrounded, interactive quick care + inline feedback, drag-to-move, and clean cross-browser fallbacks.

**Architecture:**
- **Desktop (Electron):** Fix Linux transparency (`enable-transparent-visuals`), click-through (`setIgnoreMouseEvents`), HiDPI bounds (`setBounds`), always-on-top floating level, system `Tray`, `pet:ready` handshake, pointer dragging, and an expandable glassmorphic Quick-Care card wired to `pet:care` IPC + `pet:feedback` receipts.
- **Web (Browser/PWA):** Expose `#floatCompanion` (`✦ FLOAT`) on all platforms, add `.popout-mode` inline Care Bar + inline feedback toast inside popped-out Konfab desklets, drive rendering via an independent `pipWin.requestAnimationFrame` loop so animation never freezes when the main tab is backgrounded, harden `pipWindow` lifecycle cleanup, and add a lazy-loaded `src/popout_video_pip.js` Canvas-Stream Video PiP fallback for Safari/Mobile Web/non-Chromium browsers.

**Spec:** `docs/superpowers/specs/2026-12-22-popout-parity-design.md`

## Global Constraints
- Never use `window.alert()`, `window.confirm()`, or `window.prompt()`.
- 0 lines added to `src/style.css` (use `src/ui/popout.css`).
- Keep `src/main.js` under 3,085 lines (limit 3,100) and main JS bundle `<= 600 KiB`.

---

### Task 1 (Parallel Subagent G — Desktop Pop-Out Engineer): Electron Transparent Roamer, Drag, Click-Through, Tray & Quick-Care Card
**Owned files:**
- `electron/main.cjs`
- `electron/preload.cjs`
- `electron/roamer.cjs`
- `electron/roamer-preload.cjs`
- `electron/roamer.html`
- `electron/roamer.js`
- `electron/play.cjs` (if helper needed for drag clamping)
- `tests/desktop_play.test.js`

**Steps:**
- [ ] Add unit tests in `tests/desktop_play.test.js` covering drag bounds clamping across multi-monitor workAreas, compact vs expanded roamer window sizing/anchoring within workArea, and roamer state handshake helpers.
- [ ] Update `electron/main.cjs`: add `enable-transparent-visuals` on Linux; allow `alwaysOnTop: true` in `setWindowOpenHandler` for companion pop-outs.
- [ ] Update `electron/roamer.cjs`, `electron/roamer-preload.cjs`, `electron/preload.cjs`:
  - Add `pet:ready` handshake (immediately pushes cached snapshot, or triggers `pet:request-snapshot` on `main.webContents`).
  - Add `pet:state` (`{ open }`) broadcast on open/close.
  - Add `backgroundColor: '#00000000'`, `setAlwaysOnTop(true, 'floating')`, `setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })`, `setBounds(...)`, selective click-through (`pet:interactive`), pointer drag (`pet:drag`), compact/expanded resize (`pet:expand`), `pet:care` forwarding + `pet:feedback` reply, and a lightweight `Tray` while roaming.
- [ ] Update `electron/roamer.html` & `electron/roamer.js`:
  - Transparent background (`html, body { background: transparent; overflow: hidden; }`).
  - Single-click sprite toggles compact Quick-Care Card (vitals + status + inline `Warm`/`Feed`, `Clean`, `Pet`, `Pin/Roam`, `Play`, `Sanctuary`, `Close` + inline receipt toast); double-click opens Sanctuary.
  - Pointer drag (>6px threshold) drags the roamer smoothly across displays.
  - Selective hover reporting (`pet:interactive`) so transparent corners pass clicks straight through to desktop apps.
- [ ] Run `node --test tests/desktop_play.test.js`.

### Task 2 (Parallel Subagent H — Web Pop-Out Engineer): Pop-Out Care Bar, Independent `rAF` Loop, Video PiP Fallback & Tests
**Owned files:**
- `src/ui/popout.css` (new)
- `src/popout_video_pip.js` (new, lazy-loaded)
- `src/widget.js`
- `tests/widget.test.js`
- `tests/popout.test.js` (new)

**Steps:**
- [ ] Write failing tests in `tests/popout.test.js` (and keep all existing `tests/widget.test.js` tests green):
  - `.popout-mode` renders inline care buttons (`feed`, `clean`, `train`, `sleep`, `pet_tap`), swaps `feed` to `warm` for eggs, shows inline `#konfabPopoutToast` feedback, and sets `ring.inert = true`.
  - Independent `pipWin.requestAnimationFrame` loop renders frames even when parent `renderFrame` isn't called, and cleans up on `closed === true` or `pagehide`/`unload`.
  - Capability tier selection: Document PiP → (Mobile Web / Safari) Video PiP → Desktop Popup → Bubble fallback when blocked; `selectPopoutStrategy()` pure helper tested thoroughly.
- [ ] Create `src/ui/popout.css` for `.konfab-widget-root.popout-mode`, inline `.konfab-popout-care-bar`, `.konfab-popout-toast`, and interactive cursor/active cues.
- [ ] Create `src/popout_video_pip.js` implementing `launchVideoPiP({ getPet, getSpeech, onCare, onStateChange, onToast })` using `canvas.captureStream` + `<video>` `requestPictureInPicture` / `webkitSetPresentationMode`, with live animated sprite, vitals bars, speech line, and optional `navigator.mediaSession` actions.
- [ ] Upgrade `src/widget.js`:
  - Import `./ui/popout.css`.
  - Add `.konfab-popout-care-bar` and `#konfabPopoutToast` inside `#konfabHardwareCasing` (hidden outside `.popout-mode`).
  - Add `showPopoutFeedback(message)` method to mirror feedback inside the popped-out window.
  - Disable in-page casing drag when `this.pipWindow` is active.
  - Drive `renderFrame` from `this.pipWindow.requestAnimationFrame` while popped out (using `this.getPet?.()` and `this.getSpeech?.()`).
  - Fix stale `this.pipWindow?.closed`, inject `<base href>`, handle `pagehide` + `unload`, focus opener window on `⛶` or drawer actions (`evolve`/`status`/`system`), and emit `onPopoutStateChange(active)`.
  - Support Video PiP fallback via dynamic `import('./popout_video_pip.js')` when Document PiP is unavailable and popup isn't preferred (or on mobile web / Safari).
- [ ] Run `node --test tests/widget.test.js tests/popout.test.js`.

### Task 3 (Coordinator): Wire `companion_surface.js`, `runtime_status.js`, `widget_hub.js`, `coach.js`, `main.js` + Full Verification & Commit
**Owned files:**
- `src/companion_surface.js`
- `src/ui/runtime_status.js`
- `src/ui/widget_hub.js`
- `src/ui/coach.js`
- `src/main.js` (minimal wiring, stay ≤ 3,085 lines)
- `scripts/e2e.mjs` (add Web pop-out verification test)

**Steps:**
- [ ] Enhance `src/companion_surface.js`: support `{ force: true }` in `publishCompanion`, include live vitals (`satiety`, `energy`, `happiness`, `poopCount`, `stageLevel`), and export `bindDesktopRoamer({ getPet, getSpeech, onCare, onState })` to keep `src/main.js` slim.
- [ ] Update `src/ui/runtime_status.js`: show `#floatCompanion` (`✦ FLOAT`) on ALL platforms (Android, Desktop, Web), sync `aria-pressed` & active label (`✦ FLOATING`) with pop-out state, and label Desktop's `btnFloatOnTop` cleanly.
- [ ] Update `src/ui/widget_hub.js`: unify Desktop & Android native overlay card, and clearly distinguish Web **"✦ Float on Screen"** (Document PiP / Video PiP / Pop-Out Window) vs **"In-Tab Desklet"** & **"In-Tab Bubble"**.
- [ ] Update `src/ui/coach.js`: add `btnRoam` and `floatCompanion` to `POPOUT_BUTTONS`.
- [ ] Update `src/main.js`: wire `widgetCtrl.getSpeech`, `widgetCtrl.launchOverlay` on Desktop (`window.desktopPet`), `showPopoutFeedback` inside `showToast` when popped out, and `bindDesktopRoamer`.
- [ ] Run full verification: `npm test && npm run lint && npm run build && node scripts/pwa-check.mjs && node scripts/e2e.mjs && node scripts/ui-usability-audit.mjs`.
- [ ] Commit Slice 6 cleanly on `feat/slice1-ui-usability-layout`.
