# Aetheria: Konfabulator Floating Widget, Borderless Desktop App & Android Bubble Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform Aetheria: Monster V-Pet Neo from a standard fullscreen web canvas into an iconic, multi-mode virtual companion featuring a **Konfabulator-style sculptured hardware widget** (draggable, radial quick-action wheel, LCD screen bezel, tactile micro-buttons), an **always-on-top borderless floating desktop widget** (via Document Picture-in-Picture + Window Controls Overlay PWA), a **Mobile Edge-Snap Floating Bubble** (`SYSTEM_ALERT_WINDOW` / Capacitor Android Bubble & in-app magnetic chat-head orb), and **Ambient Living Telemetry** (real-time system battery/network/clock reactive moods, speech bubbles, and desktop/mobile notifications).

**Architecture:**
- **`src/widget.js`**: Self-contained Konfabulator Widget & Mobile Bubble controller managing 4 seamless presentation modes:
  1. **Sanctuary Studio Mode**: Clean fullscreen habitat with a collapsible glass command bar and ambient living telemetry.
  2. **Konfabulator Widget Mode (`konfab-widget`)**: Sculpted translucent Digivice/V-Pet hardware shell floating on screen—draggable by its bezel, scalable (`0.75x`, `1.0x`, `1.25x`), with an interactive radial petal wheel (`🍖 Feed`, `🧹 Clean`, `🏋️ Drill`, `💡 Sleep`, `🧬 Evolve`, `📊 Status`) and hardware A/B/C micro-switches.
  3. **Borderless Always-On-Top Desktop Widget (`documentPictureInPicture` + `window-controls-overlay` PWA)**: True OS-level always-on-top chromeless window using the Chromium Document Picture-in-Picture API (with graceful fallback to a borderless standalone window and PWA `display_override: ["window-controls-overlay", "standalone"]`).
  4. **Android / Mobile Floating Bubble Mode (`mobile-bubble`)**: Magnetic edge-snapping circular orb (68×68px) displaying the live animated monster sprite, a circular SVG vital/epoch progress ring, attention badge, and tap-to-expand radial mini-card—paired with an Android Capacitor Bubble & Notification Channels manifest/guide so it can run as a native Android Bubble (`Notification.BubbleMetadata` / `SYSTEM_ALERT_WINDOW`).
- **`src/telemetry.js`**: Ambient Living Companion engine that hooks into real device telemetry (`navigator.getBattery()`, online/offline state, time-of-day circadian rhythm, and idle mouse proximity) to drive organic speech/thought bubbles, mood buffs (e.g., Cyber/Electric pets supercharge while your device is charging!), and Web/Service-Worker Notifications when vitals are critical or evolution is ready.

**Tech Stack:** Vanilla ES Modules, HTML5 Canvas, CSS3 Hardware Widget Skins & Radial Animations, Document Picture-in-Picture API, Web App Manifest (`window-controls-overlay`), Service Worker Notification API, Capacitor Android Bubble configuration, Node `node:test`.

---

### Task 1: Ambient Living Telemetry & Organic Companion Speech Engine (`src/telemetry.js`)

**Files:**
- Create: `src/telemetry.js`
- Create: `tests/telemetry.test.js`

**Interfaces:**
- Produces `CompanionTelemetry`:
  - `evaluateEnvironment(pet, envSnapshot)`: deterministic evaluation of `{ batteryLevel, isCharging, isOnline, hourOfDay }` returning `{ moodTag, speechText, elementBuff, circadianPhase }`.
    - Charging device boosts `CYBER` / `ASTRAL` energy regen and triggers `"⚡ Feeding on AC current! Energy surging!"`.
    - Low battery (`< 20%`) triggers `"🪫 Host battery low... conserving Aether power."`.
    - Time-of-day phases (`DAWN`, `DAY`, `DUSK`, `NIGHT`) shift ambient thoughts and habitat lighting hints.
  - `getContextualSpeech(pet, envSnapshot)`: returns live speech bubble text + icon based on hunger, poop, sickness, evolution readiness, or ambient curiosity.
  - `notifyTamerIfNeeded(pet, swRegistration)`: dispatches non-intrusive OS/PWA notification (with cooldown) when evolution epoch completes or vitals drop below critical threshold.

- [ ] **Step 1: Write unit tests in `tests/telemetry.test.js` for `evaluateEnvironment` and `getContextualSpeech`**
- [ ] **Step 2: Run tests to verify RED**
- [ ] **Step 3: Implement `src/telemetry.js` with full browser/headless guards**
- [ ] **Step 4: Run tests to verify GREEN**

---

### Task 2: Konfabulator Hardware Widget & Magnetic Mobile Bubble Engine (`src/widget.js` & `src/style.css`)

**Files:**
- Create: `src/widget.js`
- Modify: `src/style.css`
- Create: `tests/widget.test.js`

**Interfaces:**
- Produces `WidgetController`:
  - Modes: `'sanctuary'` | `'konfab'` | `'bubble'` | `'pip'`
  - **Konfabulator Hardware Shell**:
    - Draggable floating hardware casing with customizable shell skin (Translucent Atomic Purple, Cyber Cyan Glass, Solar Gold, Matte Obsidian).
    - Embedded live mini-canvas or re-parented `#lcdCanvas` inside a backlit LCD bezel with scanline/matrix overlay, live speech bubble pill, 4 micro-LED vital indicators, physical A/B/C micro-switches, and a **Radial Petal Action Wheel** that fans out around the widget.
    - Pin/Lock toggle, Scale cycler (`S / M / L`), and 1-click **"Float Always-On-Top (PiP)"** button.
  - **Borderless Always-On-Top Desktop Widget (`launchDocumentPiP()`)**:
    - Uses `window.documentPictureInPicture.requestWindow({ width: 320, height: 390 })` when supported to move the live Konfabulator widget into a true chromeless, always-on-top OS window that floats over VS Code, terminals, or games, syncing state back to the main window seamlessly.
    - Falls back cleanly to a frameless popup companion window + `beforeinstallprompt` PWA installer trigger (`window-controls-overlay`).
  - **Android / Mobile Edge-Snap Bubble (`'bubble'` mode)**:
    - Collapses into a 72×72px circular floating chat-head orb with physics-based drag and left/right screen-edge magnetic snapping.
    - Renders an SVG circular progress ring around the orb (outer ring = Stage Epoch progress, inner glow = Satiety/Attention state) + live animated monster sprite canvas.
    - Tapping the bubble pops out a compact floating radial tray (`🍖 Feed`, `🧹 Clean`, `🏋️ Drill`, `💡 Sleep`, `🧬 Evolve`, `⛶ Expand`) without leaving the current view.

- [ ] **Step 1: Write unit tests in `tests/widget.test.js` for mode transitions, magnetic edge-snap math, and radial action dispatching**
- [ ] **Step 2: Run tests to verify RED**
- [ ] **Step 3: Implement `src/widget.js` and add Konfabulator / Bubble / WCO styles in `src/style.css`**
- [ ] **Step 4: Run tests to verify GREEN**

---

### Task 3: Borderless PWA (`window-controls-overlay`) & Android Bubble Native Config (`public/manifest.json`, `public/sw.js`, `capacitor.config.json`, `android-bubble/`)

**Files:**
- Modify: `public/manifest.json`
- Modify: `public/sw.js`
- Modify: `capacitor.config.json`
- Create: `android-bubble/AetheriaBubbleHelper.kt`

**Interfaces:**
- Updates `public/manifest.json` with `"display_override": ["window-controls-overlay", "minimal-ui", "standalone"]`, app shortcuts (`Launch Floating Widget`, `Launch Mobile Bubble`, `Evolution Tree`), and protocol handlers.
- Updates `public/sw.js` to handle `notificationclick` actions (`feed`, `clean`, `open_bubble`) so tapping an Android/Desktop notification can feed or clean the pet directly.
- Adds `android-bubble/AetheriaBubbleHelper.kt` + `capacitor.config.json` Bubble metadata configuration documenting and implementing Android 11+ `Notification.BubbleMetadata` (`setAutoExpandBubble`, `setSuppressNotification`, `PendingIntent` to `/?mode=bubble`) so building with Capacitor on Android produces a real OS-level Android Bubble overlay.

- [ ] **Step 1: Update `public/manifest.json`, `public/sw.js`, and `capacitor.config.json`, and create `android-bubble/AetheriaBubbleHelper.kt`**
- [ ] **Step 2: Verify JSON validity and Service Worker syntax**

---

### Task 4: Full UI Integration, Install / Widget Launcher Modal & Verification (`src/main.js`)

**Files:**
- Modify: `src/main.js`

**Interfaces:**
- Integrates `WidgetController` and `CompanionTelemetry` into `src/main.js`:
  - Declutters the top bar: replaces the crowded row of 8 tiny utility pills with a sleek **Mode Switcher Pill Bar** (`🏛️ SANCTUARY` | `📟 KONFAB WIDGET` | `🫧 BUBBLE ORB` | `📌 ALWAYS-ON-TOP PiP` | `📲 INSTALL APP`) + audio toggles.
  - Renders a live **Companion Nameplate & Speech Bubble** directly above the creature in the habitat (`"⚡ Feeding on AC current!"`, `"🍖 Getting hungry..."`, `"✨ Ready to evolve into Pyrodrake!"`).
  - Adds an interactive **"Widget & Android Bubble Launcher" Modal** explaining and triggering:
    1. **On-Screen Konfabulator Widget** (instant draggable hardware gadget with radial petal menu)
    2. **Borderless Always-On-Top Window** (one-click Document PiP floating window + Desktop WCO PWA install)
    3. **Android Bubble / Chat-Head Mode** (instant magnetic bubble mode + Android Bubble notification test trigger)

- [ ] **Step 1: Wire `WidgetController`, `CompanionTelemetry`, the decluttered Mode Switcher, and the live Habitat Speech Bubble into `src/main.js`**
- [ ] **Step 2: Run full test suite (`npm test`) and production build (`npm run build`)**
- [ ] **Step 3: Verify Vite server is running and responsive on `http://localhost:5173/`**
