# Phase 2 Accessibility Audit — Aetheria: Monster V-Pet Neo

**Scope:** `index.html`, `src/style.css`, `src/main.js`, `src/renderer.js`, `src/widget.js`,
`src/telemetry.js`, `src/adventure.js`, `src/battle.js`, `public/manifest.json`.
**Target:** WCAG 2.2 Level AA.
**Method:** static source inspection + computed contrast ratios (WCAG relative-luminance formula) +
layout arithmetic. No screenshots or runtime captures were produced for this audit; anything that
depends on a browser/viewport is marked **needs runtime verification**.

> `src/style.css` and `index.html` line numbers come from the working tree at 2026-11-05 09:50 EST and
> were stable during the audit. `src/main.js` was actively being edited while the audit ran, so its
> citations use **selectors and function names** instead of line numbers. Treat selectors as the
> authoritative anchors everywhere.

---

## 1. Executive summary

**Overall risk rating: HIGH — the app does not currently meet WCAG 2.2 AA.**

Five P0 issues block core gameplay for four broad user groups:

| User group | Blocker |
| --- | --- |
| Low vision | Pinch-zoom and text scaling are disabled (`maximum-scale=1, user-scalable=no`) while the UI ships 7.4–11 px labels and 10 px canvas text. |
| Keyboard-only | A single global `keydown` router steals `Enter`, `Space`, `a`/`c`/`w`/`s`/`d` and arrow keys even when focus is in a text field or on a specific button, so activating the focused control often runs a *different* action. |
| Screen reader | Expedition puzzles, dungeon rooms, battle turns and every minigame prompt exist only as canvas pixels, with no text equivalent and no live announcement. |
| Keyboard + screen reader | No dialog semantics, no focus move/trap/restore for drawers and modals; focus is destroyed on every drawer re-render. |
| Mobile (≤ ~385 px wide) | The 6-button dock has a hard minimum width of ~368 px and is clipped by `#app { overflow:hidden }`; the SYSTEM button becomes partly or fully unreachable at 320–360 px. |

**Conformance gaps by criterion (AA):** 1.1.1, 1.3.1, 1.4.3, 1.4.4, 1.4.10, 2.1.1, 2.4.1, 2.4.3,
2.4.6, 2.4.11 (2.2), 2.5.8 (2.2), 3.3.2, 4.1.2, 4.1.3. 2.3.1 (flashing) was not
assessed in depth; no rapid-flash sequence was found in source.

**Estimated effort:** ~4 engineering days for P0/P1, ~1 day for P2, ~1 day verification
(keyboard-only pass, NVDA/VoiceOver pass, 320/375/390 px matrix, Android + iOS soft-keyboard pass).

**Severity model used below**
- **P0** — blocks task completion for a disability group, or causes a wrong/destructive action.
- **P1** — AA failure with significant friction or a non-obvious workaround.
- **P2** — polish, resilience, or best practice without a direct AA failure.

### What already works (do not regress)

- `<html lang="en">`, `<title>`, description, manifest and `color-scheme: dark` are present (`index.html:2,9,13,15`).
- `:focus-visible` ring exists for buttons/inputs/canvas with a high-contrast cyan outline (`src/style.css:1793-1799`).
- A global `prefers-reduced-motion` CSS override exists (`src/style.css:1801-1808`).
- `.sr-only` utility is defined but **currently unused** (`src/style.css:1781-1791`).
- `.hud-layer` already respects `env(safe-area-inset-*)` (`src/style.css:80`).
- No native `alert()` / `confirm()` / `prompt()` anywhere in `src/` — all confirmations are in-game cards (matches AGENTS.md).
- Dock, cards and modal actions are real `<button>` elements (keyboard focusable by default).
- `#hudToast` is already `role="status" aria-live="polite"` (in the `#app` template).
- Pet names are sanitized at the storage boundary (`src/storage.js:30-39`), so the heavy `innerHTML` templating is not a stored-XSS vector.

---

## 2. Findings

Priority | Area | WCAG criterion | Evidence | User impact | Recommended fix
--- | --- | --- | --- | --- | ---
**P0-01** | Viewport / zoom | **1.4.4** Resize Text (AA) | `index.html:6` — `maximum-scale=1.0, user-scalable=no, shrink-to-fit=no`; `src/style.css:31-32` — `position:fixed; overflow:hidden` on `html, body` | Low-vision users cannot pinch-zoom or magnify. At 200 % the fixed, overflow-hidden shell clips the HUD instead of reflowing. Combined with 7.4–11 px labels this is unreadable for a large share of users. | Remove `maximum-scale` and `user-scalable`; add `interactive-widget=resizes-content`. Final tag: `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content`. Replace `position:fixed` on `html, body` with `overflow:hidden` + `min-height:100dvh` and verify 200 % zoom.
**P0-02** | Keyboard router | **2.1.1** Keyboard (A), **2.4.3** Focus Order (A), **3.3.2** Labels (A) | `src/main.js` — the global `window.addEventListener('keydown', …)` router has no `e.target`/`isContentEditable`/`ctrlKey` guard; its final branch maps `e.key === 'Enter'` and `' '` straight to `handleButtonB()` with `preventDefault()` | Typing a peer code in `#remoteCodeInput` fires game actions on `a`, `c`, `Space` and `Enter` (and on `w`/`a`/`s`/`d` inside a dungeon run). Tab to any button and press `Enter`/`Space`: the global handler runs `handleButtonB()` and `preventDefault()` kills the focused button's native activation, so the focused control never runs. Example: focus `#btn-a`, press `Enter` → Button B runs. | Add a guard at the top of the handler (code in checklist step 2). Bail on modifier keys, on `INPUT`/`TEXTAREA`/`SELECT`/`contenteditable`, and on `Enter`/`Space` when `e.target.closest('button, a, [role="button"], input')`. Only use letter shortcuts when no control has focus.
**P0-03** | Canvas-only information | **1.1.1** Non-text Content (A), **1.3.1** Info & Relationships (A), **4.1.2** Name/Role/Value (A) | `src/renderer.js:939-987` (puzzle title/prompt/options drawn with `fillText`, hitboxes only), `1813-1870` nursery banner, `1880-1929` target toss, `1975` meditation, `handleCanvasClickCoords()` click-only hit-testing; battle log is `console.log` only (`new BattleEngine(…, onLog: (msg) => console.log(msg))`) | A screen-reader user gets no prompt, no options, no result and no battle turn text — expeditions, dungeons, battles and all three minigames are unplayable. Keyboard-only users can act blindly (`A/B/C`) but cannot know the target. | Add one persistent hidden live region (`#gameStatus`, `role="status" aria-live="polite"`) and a `describeScreen()` function that mirrors: puzzle title + prompt + options, encounter text, minigame banner, dungeon room name/exits, battle round result. Call it from `setScreenMode`, `solvePuzzleChoice`, `pressTimingAction`, `runBattleTurn` and `moveRoom`.
**P0-04** | Keyboard parity (puzzles) | **2.1.1** Keyboard (A) | `src/adventure.js:314` — shrine puzzle has **4** glyph options; `handleButtonA()` (index 0), `handleButtonB()` (index 1), `handleButtonC()` (index 2). Pixel hit-testing in `handleCanvasClickCoords()` is the only path to index 3. | One quarter of the shrine puzzle's answers cannot be selected without a pointer, and the player cannot even read which one they are missing (see P0-03). | Add digit shortcuts while `expedition.activePuzzle`: `if (/^[1-4]$/.test(e.key)) expedition.solvePuzzleChoice(Number(e.key)-1)`. Mirror the same mapping for encounter choices. Add `aria-keyshortcuts` / visible `[1]..[4]` labels in the canvas renderer.
**P0-05** | Modal & drawer focus | **2.4.3** Focus Order (A), **4.1.2** Name/Role/Value (A), **2.4.11** Focus Not Obscured (AA, 2.2) | `showConfirmModal()`, `showTutorialDialog()`, `showProngLinkModal()`, `showIncomingChallengeModal()`, `showWidgetHubModal()` in `src/main.js`; `src/style.css:1013-1029,1122-1137,1229-1243` — plain `div` backdrops/cards | No `role="dialog"`, no `aria-modal`, no `aria-labelledby`. Opening any modal leaves focus on the button behind the backdrop; Tab then lands on dock/controller controls that are visually obscured (invisible focus). Escape does not close `confirm` or `tutorial` (it runs `handleButtonC()` and leaves the card on screen). Closing destroys the focused node, so focus falls to `<body>`. | Introduce `openOverlay(el, {labelledby, trap:true})` / `closeOverlay()` helpers: set `role="dialog" aria-modal="true" aria-labelledby`, `#app.inert = true`, focus the first action (Cancel for destructive confirms), trap Tab, close on `Escape`, restore focus to the invoker. For the non-modal `#hudPanelDrawer`, use `role="dialog" aria-modal="false"` + `aria-labelledby="drawerTitle"` and move focus into it without inerting the page.
**P1-01** | Drawer live region | **4.1.3** Status Messages (AA), **2.4.3** | `#hudPanelDrawer` in the `#app` template — `<section class="hud-panel-drawer" id="hudPanelDrawer" aria-live="polite">` | Every re-render replaces the whole subtree, so a screen reader announces the entire menu — title, every card, every subtitle — on open, on arrow-key navigation, and after every selection. Usable but extremely noisy. | Remove `aria-live` from `#hudPanelDrawer`. Announce only a short string ("Care menu, 8 actions, first: Feed Meat") through the `#gameStatus` live region.
**P1-02** | Heading / landmark structure | **1.3.1** (A), **2.4.1** Bypass Blocks (A), **2.4.6** Headings & Labels (AA) | `.brand-title` (`src/main.js` template) is a `<span>`; `.drawer-title` is a `<div>` (`src/style.css:510-516`); there is no `<h1>`/`<h2>`, no `<main>`; `<section id="hudPanelDrawer">` has no accessible name | Screen-reader users cannot navigate by heading or landmark; the drawer is an anonymous region. | Add `<h1 class="sr-only">Aetheria: Monster V-Pet Neo</h1>`, wrap the drawer + canvas in `<main>`, make `.drawer-title` an `<h2 id="drawerTitle">` (or add `role="heading" aria-level="2"`).
**P1-03** | Focus destroyed by re-render | **2.4.3** (A), **2.4.7** Focus Visible (AA) | `renderDOMDrawer()` clears/replaces `drawer.innerHTML`; the arrow-key menu branch of the global `keydown` router re-renders on every press; `updateLiveBars()` rebuilds `#liveVitalsStrip`, destroying `#topTrajectoryPill` every 15 s (heartbeat `setInterval`) | A keyboard user who Tabs to a card loses focus to `<body>` on every arrow press; a user who focuses the trajectory pill loses focus every 15 s. | Before every re-render, capture `document.activeElement`'s stable key (`data-menu-idx`, `data-card-idx`, `id`), then restore it after render; or update in place instead of `innerHTML` for `#liveVitalsStrip`. Never re-render while `drawer.contains(document.activeElement)` unless restoring focus.
**P1-04** | Toast announcement | **4.1.3** (AA), **2.2.1** Timing Adjustable (A, arguable) | `showToast()` and `#hudToast` in `src/main.js`, `src/style.css:1203-1226` (opacity 0, 3 s default) | The live region is also the visible toast. When hidden it keeps stale text in the accessibility tree, and setting identical text twice does not re-announce. Care/evolution/restore feedback is lost for screen-reader users, and 3 s is too short for many. | Keep `#hudToast` visual and `aria-hidden="true"`; add a separate `<div id="toastLive" class="sr-only" role="status" aria-live="polite" aria-atomic="true">`. In `showToast`, clear then set on the next frame to force re-announcement (`live.textContent=''; requestAnimationFrame(()=>live.textContent=msg)`). Raise failure messages to ≥6 s.
**P1-05** | Click-only controls | **2.1.1** (A), **4.1.2** (A) | `#prongPort` is a `<div class="action-pill-btn">` with a click handler; `#statusHint` is a `<div>` with `cursor:pointer` and a click handler; `#copyCodeBox` is a click-to-copy `<div>`; `src/widget.js:245` `#bubbleOrbCore` is a `<div>` with only mouse/touch handlers | These four controls cannot be reached or activated by keyboard, and are announced as plain text, not as controls. | Convert to `<button type="button">` (keep classes, add `background:none;border:0;font:inherit;color:inherit;text-align:left` where needed) or add `role="button" tabindex="0"` + `keydown` Enter/Space.
**P1-06** | Input labelling / mobile entry | **3.3.2** Labels or Instructions (A), **1.3.1** (A), **2.1.1** (A) | `#remoteCodeInput` in `showProngLinkModal()` — `<input type="text" class="link-input-field" id="remoteCodeInput" placeholder="…" />` with no `<label>`/`aria-label`; no `autocapitalize`/`spellcheck`/`autocomplete`; `src/style.css:1183` `outline:none` | Placeholder is the only label and disappears on typing, so the field has no accessible name. Mobile keyboards auto-capitalize and autocorrect the code. Enter is hijacked by P0-02 instead of submitting. | Add `<label class="sr-only" for="remoteCodeInput">Rival link code</label>`, `autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"`, and handle `Enter` locally to connect.
**P1-07** | Accessible names | **4.1.2** (A), **2.4.6** (AA) | Icon-only buttons use `title` only: `src/widget.js:198-202` (🎨 🔍 💠 📌 ⛶), `260-265` (bubble tray); `#btn-a/b/c` — `<button id="btn-a">A<span class="sub-key">A</span></button>` names as "A A"; `.dock-badge` "!" / "READY" is inside the button, so CARE names as "🍖 CARE !" | Screen readers announce "paint palette", "magnifying glass", "A A" or "meat on bone CARE exclamation" — unclear or duplicated control names. | Give each icon-only control `aria-label` (e.g. `aria-label="Cycle hardware skin"`), set `aria-hidden="true"` on the emoji glyph and on `.dock-badge`/`.sub-key`, and give `#btn-a/b/c` explicit `aria-label="Button A — next"` etc.
**P1-08** | Touch targets | **2.5.8** Target Size Minimum (AA, 2.2) | `src/style.css:1432-1445` `.konfab-mini-btn { width:22px; height:22px }`; `137-149` `.action-pill-btn` (4 px vertical padding + 0.7 rem ≈ 23 px); `161-171` `.sfx-toggle-btn` ≈ 23 px; `182-192` `.pet-slot-tab` ≈ 21 px; `252-264` `.trajectory-pill` ≈ 19 px | Controls below 24×24 are hard to hit reliably, especially the seven-button top deck on a phone, and 22 px is far below the 44 px platform guidance. | Set `min-height:44px; min-width:44px` (or at least `min-height:24px` + 24 px spacing) on `.action-pill-btn, .sfx-toggle-btn, .pet-slot-tab, .trajectory-pill, .konfab-mini-btn`; on mobile allow the top deck to wrap to 2 rows. Keep `.dock-btn` ≥ 48 px, `.control-btn` 44 px.
**P1-09** | Contrast | **1.4.3** Contrast Minimum (AA) | Computed ratios: `.control-btn.btn-b` white on `#ffb703` = **1.75:1** (`src/style.css:442-445`), `.btn-c` = **2.43:1**, `.btn-a` = **3.21:1** (`437-450`); `.dock-badge` white on `#ef4444` = **3.76:1** (`362-374`); `.codex-card.undiscovered` with `opacity:.55` yields **2.0:1** for `#64748b` "???" and **3.39:1** for `#38bdf8` metadata (`923-951`, codex card template in `src/main.js`); input placeholder ≈ **3.9:1** | The three primary controller buttons fail 4.5:1 (and even 3:1), so their letters/labels are unreadable in sunlight or for low-vision users. Badges and undiscovered codex entries also fail. | Darken the gradients or switch to dark text where the gradient stays light (exact values in checklist Step 8); change `.dock-badge` to `#b91c1c`; remove `opacity:.55` from `.codex-card.undiscovered` and use explicit `#94a3b8` text + dashed border; set `::placeholder { color:#94a3b8 }`.
**P1-10** | Mobile dock overflow | **1.4.10** Reflow (AA) | `src/style.css:296-309` — `grid-template-columns: repeat(6, minmax(56px,1fr))`, `gap:6px`, `padding:6px 10px`, `width:min(680px,96vw)`; mobile `gap:4px; padding:5px 6px` (`983-990`); `#app { overflow:hidden }` (`37-45`) | Minimum grid width ≈ 6×56 + 5×4 + 12 = **368 px** > 96 vw at 320–385 px viewports, so the right-hand **SYSTEM** button (and part of STATUS) is clipped by `#app`. Deterministic from the CSS; exact clip needs runtime verification at 320/360/375 px. | `repeat(6, minmax(0,1fr))` + `gap:clamp(2px,1vw,6px)` + `min-width:0` on `.dock-btn`; add `@media (max-width:400px){ .hud-dock{grid-template-columns:repeat(3,1fr)} }`. Acceptance: `scrollWidth === clientWidth` at 320 px and all six labels visible.
**P1-11** | Mobile soft keyboard | **2.4.11** Focus Not Obscured (AA, 2.2), **1.4.10** | `src/style.css:1124-1127` `.link-modal-backdrop { height:100vh }`; `1229-1243` confirm; `1014-1020` tutorial; `html, body { position:fixed }` (`24-35`); viewport meta has no `interactive-widget` | On Android/iOS, focusing `#remoteCodeInput` opens the keyboard over a `position:fixed` 100vh overlay; the field and the LINK button can end up behind the keyboard with no way to scroll. Needs runtime verification on iOS Safari and Android Chrome. | Use `height:100dvh; max-height:100dvh; overflow-y:auto` on all three backdrops, `align-items:flex-start` under `@media (max-height:520px)`, safe-area padding (`max(16px, env(safe-area-inset-*))`), and `interactive-widget=resizes-content` from P0-01.
**P1-12** | Mobile drawer sizing | **1.4.10** Reflow (AA) | `src/style.css:1877-1883` — mobile `top:170px; max-height:calc(100dvh - 406px)`; on a 667 px viewport the panel is **261 px** tall, on 568 px it is **162 px**; the earlier block at `1006-1010` sets `top:68px; bottom:112px` and is overridden, leaving two conflicting definitions | Only one or two menu cards are visible at a time; long menus (System, Codex, Keymap) become scroll mazes on small phones. Landscape rule at `1923` (`top:58px; bottom:88px`) fights the base `max-height`. | Collapse to one mobile rule: `inset: max(64px, env(safe-area-inset-top)) 2vw max(96px, env(safe-area-inset-bottom)); max-height:none;` so the drawer owns the available space, and delete the duplicate block.
**P1-13** | Invisible focusable petals | **2.4.7** (AA), **2.4.3** (A) | `src/style.css:1577-1602` — `.konfab-petal-btn { opacity:0; pointer-events:none }` until `.radial-open`; the six `<button>`s remain in the DOM and tab order (`src/widget.js:182-191`) | Keyboard users Tab into six invisible buttons in Konfab mode and get no visible focus or idea what is focused. | Add `visibility:hidden` to the closed state (removes from tab order and AT) or toggle the `inert` attribute on `.konfab-radial-ring` from `toggleRadialMenu()`.
**P1-14** | Bubble mode keyboard path | **2.1.1** (A) | `src/widget.js:245, 428-450` — `#bubbleOrbCore` opens the tray only via `mousedown`/`touchstart`; `endBubbleDrag()` calls `toggleBubbleTray()` when movement < 12 px | Bubble mode cannot be entered into or operated from the keyboard at all; the tray is unreachable. | Make `#bubbleOrbCore` a `<button aria-expanded aria-controls="bubbleQuickTray">` with a click handler that toggles the tray, and keep drag as a pointer-only enhancement.
**P1-15** | Urgent state announcements | **4.1.3** (AA) | `updateCompanionCard()` writes `#companionSpeechBubble.textContent` on every telemetry/render update; `src/telemetry.js:111-161` produces `priority:'urgent'` for dead/sick/hungry/hygiene; `src/style.css:1353-1357` marks urgency with color only | Hunger, sickness, hygiene-critical and evolution-ready states change silently for screen-reader users; urgency is conveyed by red border/background plus text, so the text is the only non-color cue and it is not announced. | Use the `#gameStatus` region to announce *transitions into* `urgent`/`evolution` only (dedupe by `moodTag`), not every 15 s tick.
**P2-01** | Reduced motion (JS) | **2.3.3** Animation from Interactions (AAA) / best practice | CSS override exists (`src/style.css:1801-1808`) but no `matchMedia('(prefers-reduced-motion: reduce)')` anywhere in `src/`; `confetti(...)` at three call sites (expedition extraction in `src/main.js`, evolution ceremony in `render()`, and `src/battle.js:151`); screen shake `renderer.triggerShake` (`src/renderer.js:46-50`, `66-77`) called from `launchTargetOrb()` and `handleButtonA()`; walk bob in the `petWalkOffset` interval | Vestibular-sensitive users still get confetti bursts, 8 px screen shake and continuous pet bobbing despite the OS setting. | Add a `prefersReducedMotion` module-level flag; skip `confetti(...)` and `triggerShake`, freeze `petWalkOffset`, and render a static banner for the evolution ceremony.
**P2-02** | Global `user-select:none` | No direct SC (affects 1.4.4 / 1.4.12 usability) | `src/style.css:15-22` — `* { user-select:none; -webkit-tap-highlight-color:transparent }` | Users cannot select lore, stats, evolution requirements or the peer code (except `.link-code-box`, which opts back in at `1164`). Breaks copy/translate/read-aloud workflows, and hurts users with dyslexia who highlight text. | Scope it: remove the `*` rule and apply `user-select:none` only to `.hud-top-bar, .hud-dock, .control-btn, .dock-btn, canvas, .konfab-hardware-casing`. Leave prose, card text, inputs and `.link-code-box` selectable.
**P2-03** | Touch feedback | Best practice (2.4.7 adjacent) | `src/style.css:20` removes the tap highlight globally; `.action-pill-btn`/`.sfx-toggle-btn`/`.pet-slot-tab` have `:hover` but no `:active` state | On touch there is no visual confirmation that a small control registered, which compounds P1-08. | Add `:active` styles (background/scale) for every top-bar control, or drop the global tap-highlight suppression.
**P2-04** | State semantics | **4.1.2** (A), **1.4.1** Use of Color (A) | `renderSanctuaryTabs()` — `.pet-slot-tab.active` (color only, no `aria-current`); `.status-tab-btn.active` in the status dashboard template; `.dock-btn.active` in the dock template with no `aria-expanded`/`aria-controls` | Tab/active state is color-only and not exposed programmatically, so screen readers cannot tell which pet slot, status tab or dock section is current. | Add `aria-current="true"` to the active slot, `role="tab"`/`aria-selected` to status tabs, and `aria-expanded` + `aria-controls="hudPanelDrawer"` to the six dock buttons.
**P2-05** | Forced colors / high contrast | **1.4.11** Non-text Contrast (AA) adjacent | No `@media (forced-colors: active)` rule; the HUD depends on `backdrop-filter`, glass gradients and box shadows (`src/style.css:474-481`, `1208-1216`) | In Windows High Contrast the glass panels can collapse to the page background, hiding separators and focus boundaries. Needs runtime verification in Edge forced-colors mode. | Add a `forced-colors` block: `border:1px solid ButtonText; background:Canvas; box-shadow:none; forced-color-adjust:auto` for `.hud-panel-drawer, .dom-action-card, .confirm-modal-card, .link-modal-card, .dock-btn, .control-btn`.
**P2-06** | Boot fallback | Best practice (recovery path) | `index.html:23-46` — `setTimeout(showBootError, 4000)`; card is injected with `innerHTML`, has no `role="alert"`, no focus move, and its reload button is ~33 px tall, below the 44 px comfort target (`index.html:34`); `app.dataset.booted` is only set at the end of `src/main.js` (after the render loop starts) | A slow device can false-positive at 4 s and **replace the live HUD** with the error card. Screen-reader users are not told the app failed; keyboard users must hunt for `RELOAD SANCTUARY`. | Raise the timeout to 10 s, add `role="alert"` + `aria-live="assertive"`, focus the reload button, and guard with `if (app.dataset.booted === 'true' \|\| app.children.length > 0) return;`.
**P2-07** | Decorative images / emoji | **1.1.1** (A) minor | `<img class="evo-sprite-thumb" alt="${sp.name}">` beside the same visible name in the evolution/status/codex templates; emoji inside every button label | Screen readers read the species name twice, and read "meat on bone / boxing glove / gear" before every label. | Use `alt=""` on decorative sprites that duplicate adjacent text; wrap decorative emoji in `<span aria-hidden="true">`.
**P2-08** | PWA metadata | **3.3.2** / install guidance | `public/manifest.json` has no `lang`/`dir`; `"theme_color":"#00f2fe"` vs `index.html:7` `#07090e`; install/test-notification paths rely on `showToast` only (`showWidgetHubModal()`) | Theme color flashes cyan in the OS chrome, and install/notification outcomes are invisible to screen-reader users (see P1-04). | Add `"lang":"en","dir":"ltr"`, align `theme_color` with `#07090e`, and route install/permission results through the `#toastLive` region.
**P2-09** | CSS duplication | Maintainability (no SC) | Two `@media (max-width:600px)` blocks with conflicting `.hud-panel-drawer` rules (`src/style.css:976-1011` and `1818-1918`); `.habitat-companion-card` gets `top:188px` (`1863-1866`) while the drawer starts at `170px` | Future edits to one block silently lose to the other; the companion card and drawer can overlap depending on which rule wins. | Merge the two blocks; keep one source of truth per selector.
**P2-10** | Focus ring clipping | **2.4.7** (AA) minor | `src/style.css:1797-1798` `outline-offset:2px` inside `overflow:hidden` containers: `.hud-panel-drawer` (`480`), `.hud-dock` (`304-309`) | The focus ring on the first/last card can be clipped by the drawer edge, reducing visibility. | Add `padding:2px` on `.drawer-body` (or `outline-offset:-2px` for cards at the scroll edges) and verify visually.

---

## 3. Required call-outs (the specific list)

| Requested topic | Verdict | Finding(s) |
| --- | --- | --- |
| Viewport zoom lock | **Confirmed, AA failure.** `maximum-scale=1.0, user-scalable=no` in `index.html:6`. | P0-01 |
| Global `user-select:none` | **Confirmed**, on `*` (`src/style.css:19`). Not a named SC but blocks selection/copy/translate everywhere except `.link-code-box`. | P2-02 |
| Canvas-only minigame information | **Confirmed.** Puzzle prompt/options, encounter text, nursery/toss/meditation banners, dungeon map, battle HP and battle log have no DOM or AT equivalent. | P0-03, P0-04 |
| Focus management in drawers/modals | **Confirmed absent.** No `role="dialog"`, no `aria-modal`, no focus move/trap/restore; focus is discarded by `innerHTML` re-renders. | P0-05, P1-03, P1-13 |
| Toast announcement | **Partial.** `role="status"` exists but the live node is the visual toast: stale text when hidden, no re-announce on duplicate strings, 3 s auto-dismiss. | P1-04, P1-15 |
| Button accessible names | **Partial.** Text buttons are fine (emoji pollutes the name); icon-only controls rely on `title`; `#btn-a/b/c` name as "A A"; `#prongPort` has no role at all. | P1-05, P1-07, P2-07 |
| Touch target sizes | **Confirmed < 24 px** for 5 control classes (`.konfab-mini-btn` 22 px, `.action-pill-btn` ≈23 px, `.sfx-toggle-btn` ≈23 px, `.pet-slot-tab` ≈21 px, `.trajectory-pill` ≈19 px). | P1-08 |
| Contrast of dim/ghost text | **`--text-dim #94a3b8` passes** (7.0–7.8:1 on all relevant surfaces); **`--text-ghost #475569` fails at 2.63:1 but is unused**. Real failures are elsewhere: `.control-btn` 1.75–3.21:1, `.dock-badge` 3.76:1, `.codex-card.undiscovered` 2.0–3.4:1, placeholder ≈3.9:1. | P1-09 |
| Keyboard reachability | **Confirmed gaps.** Global router misfires (P0-02), 4th puzzle option (P0-04), click-only divs (P1-05), invisible petals (P1-13), bubble orb (P1-14). | P0-02, P0-04, P1-05, P1-13, P1-14 |
| Reduced-motion coverage | **Partial.** CSS-only; JS confetti, shake and canvas animation ignore the preference. | P2-01 |
| Mobile safe-area / keyboard | **Partial.** `.hud-layer` handles insets (`src/style.css:80`), but modals use `100vh`, `body` is `position:fixed`, and the viewport meta has no `interactive-widget`; drawer height collapses to 162–261 px on common phones. | P1-11, P1-12 |
| Color-only state | **Partial.** Active tabs/dock use color only (`1.4.1`); vitals use label + % so they are fine. | P2-04 |

---

## 4. Phase 2 implementation checklist (ordered by impact)

Each step is independently shippable. Steps 1–4 clear all P0s.

### Step 1 — Unlock zoom, reflow, and mobile keyboard (P0-01, P1-10, P1-11, P1-12)
**Files:** `index.html`, `src/style.css`
1. `index.html:6` → `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />`
2. `src/style.css:24-35` → drop `position:fixed` from `html, body`; use `min-height:100dvh; overflow:hidden;` on `body` and `height:100dvh` on `#app`. Keep `#app { overflow:hidden }`.
3. `src/style.css:296-309` → `grid-template-columns: repeat(6, minmax(0, 1fr)); gap: clamp(2px, 1vw, 6px);` and add `min-width:0` to `.dock-btn`. Add:
   ```css
   @media (max-width: 400px) {
     .hud-dock { grid-template-columns: repeat(3, 1fr); }
   }
   ```
4. `src/style.css:1014-1029, 1124-1137, 1229-1243` → replace `height:100vh` with `min-height:100dvh; max-height:100dvh; overflow-y:auto;` and `padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));`
5. Delete the duplicate mobile block at `src/style.css:1006-1010` (keep the later one) and replace the later drawer rule (`1877-1883`) with a single `inset: max(64px, env(safe-area-inset-top)) 2vw max(96px, env(safe-area-inset-bottom)); max-height:none;`.

**Acceptance**
- 320×568, 375×667, 390×844, 667×375 landscape: `<html>.scrollWidth === <html>.clientWidth`; all six dock labels fully visible; drawer ≥ 45 % of viewport height.
- Browser zoom 200 %: no horizontal scroll; all drawer cards reachable by scrolling; no text clipped.
- Android Chrome + iOS Safari: focusing `#remoteCodeInput` keeps the field and LINK button above the keyboard (needs runtime verification on both).

### Step 2 — Fix the global keyboard router (P0-02, P0-04, P1-06)
**File:** `src/main.js` (the global `window.addEventListener('keydown', …)` handler)
```js
window.addEventListener('keydown', (e) => {
  const t = e.target;
  const typing = t instanceof HTMLElement &&
    (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  if (typing) return;                                  // 1. never hijack text entry
  if (e.ctrlKey || e.metaKey || e.altKey) return;      // 2. leave browser shortcuts

  // 3. a focused native control owns Enter/Space
  if ((e.key === 'Enter' || e.key === ' ') && t.closest?.('button, a, [role="button"]')) return;

  // 4. 4-option puzzle parity
  if (screenMode === 'expedition' && expedition.activePuzzle && /^[1-4]$/.test(e.key)) {
    e.preventDefault(); expedition.solvePuzzleChoice(Number(e.key) - 1); return;
  }
  /* …existing branches, unchanged… */
});
```
Add `aria-keyshortcuts="1 2 3 4"` on the canvas and render `[1]…[4]` prefixes on the puzzle options.

**Acceptance**
- Typing `digi-a1c9` in `#remoteCodeInput` changes no game state and fires no action (assert `screenMode` unchanged).
- Focus `#btn-a` → `Enter` runs `handleButtonA`; focus `#btn-b` → `Space` runs `handleButtonB`; focus `#btn-c` → `Enter` runs `handleButtonC`.
- Shrine puzzle: keys `1 2 3 4` select all four glyphs; `4` resolves the puzzle.
- `npm test` unchanged.

### Step 3 — Give canvas state a text equivalent (P0-03, P1-15)
**Files:** `src/main.js`, `src/adventure.js`, `src/battle.js`, `src/renderer.js`
1. Add to the `#app` template:
   ```html
   <div id="gameStatus" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
   ```
2. Implement `announce(msg)` (dedupe + clear-then-set on `requestAnimationFrame`) and `describeScreen()` that returns: puzzle `title`, `prompt`, `options.join(', ')`; encounter `speciesName/element/HP` + three choices; `nurseryState.bannerText`; `tossState.bannerText`; `medState.bannerText`; dungeon `roomTitle` + available exits; battle round result.
3. Call `announce(describeScreen())` from `setScreenMode()`, `solvePuzzleChoice()`, `pressTimingAction()`, `moveRoom()`, `runBattleTurn()` and after `battleEngine.executeTurn`.
4. Pass a real logger to the battle engine: `onLog: (msg) => announce(msg)` instead of `console.log`.
5. Add to the canvas element: `aria-label="Habitat and minigame view" aria-describedby="gameStatus" tabindex="0"`. Add `role="img"` only for the static habitat view; drop the role while a minigame is active so the described-by text, not a single graphic node, carries the state.

**Acceptance**
- With a screen reader, starting an expedition announces the dungeon entry, every room name + exits, every puzzle prompt + options, and every battle round outcome.
- `describeScreen()` has a unit test for each `screenMode` used by the canvas (`expedition`, `battle`, `training`, `nursery`, `target_toss`, `meditation`).

### Step 4 — Overlay/focus system (P0-05, P1-01, P1-03, P1-13)
**Files:** `src/main.js`, `src/style.css`
1. Add helpers:
   ```js
   let overlayReturnFocus = null;
   function openOverlay(root, { labelledby, modal = true }) {
     overlayReturnFocus = document.activeElement;
     const dialog = root.querySelector('[data-dialog]');
     dialog.setAttribute('role', 'dialog');
     dialog.setAttribute('aria-modal', String(modal));
     if (labelledby) dialog.setAttribute('aria-labelledby', labelledby);
     if (modal) document.getElementById('app').inert = true;
     (dialog.querySelector('[data-autofocus]') || dialog.querySelector('button'))?.focus();
   }
   function closeOverlay(root) {
     document.getElementById('app').inert = false;
     root.innerHTML = '';
     overlayReturnFocus?.focus?.();
   }
   ```
2. Use it in `showConfirmModal`, `showTutorialDialog`, `showProngLinkModal`, `showIncomingChallengeModal`, `showWidgetHubModal`; add `data-dialog`, `data-autofocus` (Cancel for destructive confirms), and a `keydown` Tab trap on each dialog.
3. Add global `Escape` handling *inside* the overlay helper (close the top-most overlay before `handleButtonC` runs).
4. `#hudPanelDrawer`: remove `aria-live="polite"`; add `role="dialog" aria-modal="false" aria-labelledby="drawerTitle"`; focus `#drawerCloseBtn` on open; restore focus to the invoking dock button on close.
5. Preserve focus across `renderDOMDrawer()` re-renders: before `innerHTML`, record `{ attr, value }` of `document.activeElement`; after render, `drawer.querySelector('[data-menu-idx="…"]')?.focus()`.
6. `.konfab-radial-ring`: set `inert` when `.radial-open` is absent (in `toggleRadialMenu()`), or `visibility:hidden` in the closed CSS state.

**Acceptance**
- Open each modal: focus lands inside; Tab cycles only inside; `Escape` closes; focus returns to the exact invoking control.
- Open CARE, press `ArrowDown` three times: the third card still has focus and a visible ring.
- Focus `#topTrajectoryPill`, wait 20 s: focus is still on the pill.
- Konfab mode with the radial wheel closed: Tab never lands on `.konfab-petal-btn`.

### Step 5 — Real buttons for click-only controls (P1-05, P1-14)
**Files:** `src/main.js`, `src/widget.js`, `src/style.css`
- `#prongPort` (top-right deck template) → `<button type="button" class="action-pill-btn" id="prongPort">`
- `#statusHint` (bottom meta row template) → `<button type="button" class="prompt-hint" id="statusHint">` (the class already supplies background/border/text styles)
- `#copyCodeBox` (in `showProngLinkModal()`) → `<button type="button" class="link-code-box" id="copyCodeBox">` + `role="status" aria-live="polite"` on `#linkFeedback`
- `#bubbleOrbCore` (`src/widget.js:245`) → `<button type="button" aria-expanded="false" aria-controls="bubbleQuickTray">`; toggle `aria-expanded` in `toggleBubbleTray()`
- Remove `cursor:pointer` from `#companionSpeechBubble` (`src/style.css:1350`) — it has no click handler.

**Acceptance:** every one of these is reachable by Tab, shows a focus ring, and activates with `Enter` and `Space`; `#bubbleQuickTray` opens from the keyboard.

### Step 6 — Accessible names and state (P1-07, P2-04, P2-07)
**Files:** `src/main.js`, `src/widget.js`, `src/style.css`
- `aria-label` on the five `.konfab-mini-btn`s and six `.bubble-act-btn`s; `aria-hidden="true"` on all decorative emoji, `.dock-badge`, `.sub-key`.
- `#btn-a/b/c`: `aria-label="Button A — next"` / `"Button B — select"` / `"Button C — back"`.
- Active slot: `aria-current="true"`. Status tabs: `role="tablist"`/`role="tab"`/`aria-selected`. Dock: `aria-expanded` + `aria-controls="hudPanelDrawer"`.
- Decorative `<img class="evo-sprite-thumb">` that sits next to the same name → `alt=""`.

**Acceptance:** an accessibility-tree dump (Chrome DevTools → Accessibility) shows one unambiguous name per control, no name containing an emoji, and `aria-selected`/`aria-expanded` flipping on interaction.

### Step 7 — Touch target pass (P1-08)
**File:** `src/style.css`
```css
.action-pill-btn, .sfx-toggle-btn { min-height: 44px; padding-block: 10px; }
.pet-slot-tab { min-height: 32px; padding-block: 6px; }
.trajectory-pill { min-height: 32px; padding-block: 6px; }
.konfab-mini-btn { width: 32px; height: 32px; }
@media (max-width: 600px) {
  .action-pill-btn, .sfx-toggle-btn { font-size: 0.7rem; min-height: 40px; }
}
```
Do not shrink `.dock-btn` below 48 px (`src/style.css:989` sets 42 px, `1925` sets 38 px in landscape — raise both to ≥44 px).

**Acceptance:** measure with DevTools at 375 px: every interactive element's rendered box is ≥24×24 (target: ≥44×44 for primary controls), with ≥8 px spacing between adjacent targets.

### Step 8 — Contrast corrections (P1-09)
**Files:** `src/style.css`, `src/main.js`
```css
/* B: dark text on the light amber gradient (10.2:1 / 7.2:1) */
.control-btn.btn-b { background: linear-gradient(135deg, #ffb703, #fb8500); color: #0f172a; }
/* A/C: keep white text, darken the gradients (6.3:1 / 5.9:1) */
.control-btn.btn-a { background: linear-gradient(135deg, #be123c, #9f1239); color: #fff; }
.control-btn.btn-c { background: linear-gradient(135deg, #0369a1, #075985); color: #fff; }
.control-btn .sub-key { opacity: 1; }
.dock-badge { background: #b91c1c; }             /* white text → 6.47:1 */
.codex-card.undiscovered { opacity: 1; border-style: dashed; color: #94a3b8; }
.link-input-field::placeholder { color: #94a3b8; }
```
The `???` glyph in the codex/status templates (`src/main.js`, two occurrences: `.evo-sprite-thumb` "???" divs) carries an inline `color:#64748b`; change it to `#94a3b8` in the template (a CSS rule cannot override the inline style). Verify each pair with a contrast checker before merge.

**Acceptance:** `.control-btn` text ≥4.5:1 on every gradient stop; badges ≥4.5:1; undiscovered codex text ≥4.5:1; placeholder ≥4.5:1. `--text-ghost` either removed or raised to `#64748b` (4.6:1) if it is ever used.

### Step 9 — Split visual toast from announcements (P1-04, P2-08)
**Files:** `src/main.js`, `src/style.css`
```html
<div class="hud-toast-banner" id="hudToast" aria-hidden="true"></div>
<div class="sr-only" id="toastLive" role="status" aria-live="polite" aria-atomic="true"></div>
```
```js
function showToast(message, duration = 3000) {
  const toast = document.getElementById('hudToast');
  const live  = document.getElementById('toastLive');
  toast.textContent = message;
  toast.classList.add('show');
  live.textContent = '';
  requestAnimationFrame(() => { live.textContent = message; });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}
```
Use ≥6000 ms for failures (`❌`, `⚠️`, restore errors) and route install/notification results (`showWidgetHubModal()`) through the same function.

**Acceptance:** repeating the same toast twice is announced twice; the visible toast produces no duplicate announcement; failure toasts remain ≥6 s.

### Step 10 — Reduced motion in JS (P2-01)
**Files:** `src/main.js`, `src/battle.js`, `src/renderer.js`
```js
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
```
Gate every `confetti(...)` call (two in `src/main.js`, one in `src/battle.js:151`), `renderer.triggerShake(...)` and the `petWalkOffset` increment. In `renderer.clear()`, skip the shake translate when a `reduceMotion` flag on the renderer is true.

**Acceptance:** with the OS reduced-motion flag on, no confetti canvas appears, the stage does not shake, the pet does not bob, and the ceremony renders without the scale/fade transitions.

### Step 11 — Structure and selection hygiene (P1-02, P2-02, P2-03, P2-10)
**Files:** `src/main.js`, `src/style.css`
- Add `<h1 class="sr-only">Aetheria: Monster V-Pet Neo</h1>` and wrap the canvas + drawer in `<main>`; make `.drawer-title` an `<h2 id="drawerTitle">`.
- Scope `user-select`: replace the `*` rule with `body { user-select: text }` and `user-select: none` on `.hud-top-bar, .hud-dock, .control-btn, .dock-btn, canvas, .konfab-hardware-casing, .mobile-bubble-root`.
- Add `:active` feedback for `.action-pill-btn`, `.sfx-toggle-btn`, `.pet-slot-tab`, `.trajectory-pill`.
- Fix focus-ring clipping: `padding: 2px` on `.drawer-body`.

**Acceptance:** heading navigation lists the app title and each open drawer; long-press/drag selects card text and the peer code; every top-bar control visibly depresses on tap; focus rings on edge cards are complete.

### Step 12 — Resilience: PWA, forced colors, boot fallback (P2-05, P2-06, P2-08)
- `@media (forced-colors: active)` block for drawer/cards/modals/dock/controller.
- `public/manifest.json`: add `"lang":"en","dir":"ltr"`, set `"theme_color":"#07090e"`.
- `index.html` boot fallback: timeout 10 s, `role="alert"`, focus the reload button, 44 px button, and skip when `app.children.length > 0`.

**Acceptance:** Edge forced-colors shows visible borders on all panels; manifest validates; simulated slow boot (throttle 6× CPU) does not replace a healthy HUD.

### Step 13 — Add regression guards
**Files:** `scripts/smoke.mjs`, `tests/`
- Extend `scripts/smoke.mjs` (`--dump-dom` already runs the app) with assertions:
  - viewport meta does not contain `maximum-scale` or `user-scalable=no`;
  - `document.querySelectorAll('[role="dialog"]').length` matches open overlays;
  - no `[onclick]` in the DOM; `#prongPort`, `#statusHint`, `#copyCodeBox` are `BUTTON`;
  - `#hudPanelDrawer` has no `aria-live`;
  - `#lcdCanvas` has `aria-label`;
  - `#toastLive` exists and is `.sr-only`.
- Add `tests/a11y_contract.test.js` (pure functions): `describeScreen()` output for each canvas mode, `announce()` dedupe, and a regex test that `style.css` contains no `user-scalable=no`.

**Acceptance:** `npm test` and `npm run smoke` fail if any of the above regress.

---

## 5. Verification plan

**Automated**
1. `npm test` (existing 6 suites must stay green).
2. `npm run smoke` after extending it with the Step 13 assertions.
3. Contrast script over every text/background pair in `src/style.css` (the ratios in P1-09 were produced this way; keep the script in `scripts/`).

**Manual matrix (must be run before sign-off)**
| Pass | Viewports | Checks |
| --- | --- | --- |
| Keyboard-only | 1280×800 | Tab through header → cards → dock; activate every control with Enter and Space; Escape closes every overlay and returns focus; arrow-key menu navigation keeps focus |
| Screen reader | NVDA + Firefox, VoiceOver + Safari | Drawer open announces once, not the whole menu; every modal is a named dialog; puzzle prompt and options are read; battle round is announced; toast repeats are announced |
| Low vision | 200 % zoom, 400 % zoom, Windows High Contrast | No clipped text or controls; focus ring visible; panels keep borders |
| Mobile | 320×568, 375×667, 390×844, 667×375 landscape + soft keyboard open | All six dock buttons visible; drawer ≥45 % height; input visible above keyboard; safe-area insets respected (notch + home indicator) |
| Reduced motion | OS flag on | No confetti, no shake, no bobbing |

**Still needs runtime verification (cannot be settled statically)**
- Exact dock clipping widths at 320/360/375 px (arithmetic says ~368 px min; confirm the rendered boxes).
- Chrome's computed placeholder color on `.link-input-field` (estimated 3.9:1).
- iOS Safari behaviour of `position:fixed` + `100dvh` with the keyboard open.
- Whether Android Chrome applies `user-scalable=no` (it does; iOS ≥10 ignores it — both must be assumed hostile).
- `aria-live` announcement behaviour of `#hudPanelDrawer` in NVDA/VoiceOver (fix regardless).
- `inert` interaction with the Document PiP window (`src/widget.js:548-586`) — the PiP document does not inherit `inert`.
- Forced-colors behaviour of `backdrop-filter` panels.

---

## 6. Adjacent risk (not scored as accessibility)

`showConfirmModal(title, message)` and several drawer templates interpolate strings into `innerHTML`
(the confirm, hub-card, codex and generic menu-card templates). Pet names are stripped of `<>"'\`` at the storage
boundary (`src/storage.js:30-39`), so this is currently safe, but any new user-controlled string
(quest text, imported labels, peer `challenger.name`) must go through `escapeHtml()` before reaching a
template literal. This is worth a lint rule while the a11y refactor is touching those templates.
