# Slice 1: UI Usability & Viewport Layout Audit — Design Spec

Date: 2026-12-22
Status: Approved for planning
Part of 6-slice roadmap:
1. **UI Usability & Layout Audit** *(this spec)*
2. First-Pet Guidance
3. Lore & Secrets Loop
4. In-App Update Notifications
5. Reaching Existing Users on Older Versions
6. Web & Desktop Pop-Out Parity

---

## Problem Statement

1. **Dungeon crawl overlap:** During a dungeon crawl session, the bottom pet care dock (`.hud-bottom-controls` / `.hud-dock-wrapper`) covers the bottom dungeon command panel, minimap, legend, and `DESCEND`/`EXTRACT` buttons.
   - Root cause 1: `src/ui/layout.js` measures `safeBottom` from `.controller-triad` only, ignoring `.hud-dock-wrapper` above it.
   - Root cause 2: `renderTopDownDungeon` in `src/renderer.js` caps `panelH` at `104px` (shrinking to `56px`) while drawing a `108px` minimap + `10px` top offset + `12px` legend (`130px`), overflowing the panel regardless of `safeBottom`.
   - Root cause 3: On viewports `<= 760px`, `src/ui/touch_controls.css` hides `.hud-top-bar` and `.hud-dock-wrapper` during `body.dungeon-active` (removing pet care access completely), while floating `.touch-dpad` and `.touch-actions` directly over the dungeon bottom panel and minimap.
2. **Systemic canvas & overlay collisions:** Battles (`src/render/combat.js`), Guard/Combo Drills (`src/render/combat.js`, `src/render/combo_drill.js`), Target Toss, Cosmic Meditation, Training, Evolution Ceremony, and Dungeon Puzzle/Reward cards hardcode `y` coordinates (such as `y = 118` or `y = height * 0.72`) instead of fitting within live HUD safe bounds. Short/landscape phones (`844×390`) and narrow phones (`360×640`) clip headers, cards, drawers, and coach captions.
3. **File budgets:** `src/main.js` (3090/3100 lines), `src/renderer.js` (1917/1920 lines), and `src/style.css` (2399/2400 lines) are near their `scripts/lint.mjs` caps, so layout logic and styles must live in dedicated, modular files.

## Goals & Non-Goals

### Goals
- Keep pet care (live vitals + `CARE–SYSTEM` dock) **always visible and usable** during active dungeon crawls, battles, and drills across both desktop and mobile—without ever covering gameplay UI.
- Guarantee **zero overlap and zero clipping** across every active screen, drawer, modal, and pop-out mode across five target viewports:
  - Desktop: `1280×800`
  - Narrow desktop / split-screen: `800×600`
  - Portrait phone: `390×844` and `360×640`
  - Landscape phone: `844×390`
  - Plus existing pop-out UI modes: `?mode=konfab`, `?mode=bubble`, `?mode=minimal`
- Prevent regressions via pure layout unit tests and an automated Playwright layout audit script.

### Non-Goals
- Redesigning onboarding steps, lore progression, update notifications, or desktop/web OS pop-out windowing (covered in Slices 2–6).
- Changing game balance, dungeon rules, or visual art style.
- Using native browser dialogs (`alert`/`confirm`/`prompt`, forbidden by `AGENTS.md`).

---

## Architecture & Component Design

### 1. Live Safe-Stage Viewport Contract (`src/ui/layout.js`)
Make `src/ui/layout.js` the single source of truth for the playable canvas region between the top HUD and bottom chrome.

- **Pure helper `computeSafeInsets(viewport, rects)`:**
  - Inputs: `{ width, height }` and `{ topBarRect, bottomControlsRect, touchBarRect }`.
  - `safeTop`: `topBarRect && topBarRect.height > 0 ? Math.max(0, Math.ceil(topBarRect.bottom)) : 0`.
  - `bottomEdge`: minimum non-null `top` among `bottomControlsRect` (when `height > 0`) and `touchBarRect` (when visible and `height > 0`), defaulting to `viewport.height`.
  - `safeBottom`: `Math.max(0, Math.ceil(viewport.height - bottomEdge))`.
  - Guarantees `safeTop + safeBottom < viewport.height` by clamping safely if a hostile viewport is too tiny.
- **Pure helper `computeStageRect(width, height, safeTop, safeBottom, pad = 6)`:**
  - Returns `{ x, y, width, height, top, bottom, compact: width < 640, short: usableHeight < 340 }`.
  - Exposed on `renderer` as `renderer.getStageRect(pad = 6)`.
- **Live measurement (`observeViewportLayout(renderer, touchControls)`):**
  - Measures `.hud-top-bar`, `.hud-bottom-controls`, and `#touchDungeonControls` on initial mount, mode switches, `window` resize, `window.visualViewport` resize, and `ResizeObserver` callbacks on those three elements.
  - Updates `renderer.safeTop`, `renderer.safeBottom`, and CSS custom properties on `:root`:
    - `--stage-top: <safeTop>px`
    - `--stage-bottom: <safeBottom>px`
    - `--hud-bottom: <hudBottomControlsHeight>px`
    - `--drawer-top: <safeTop + 6>px`
    - `--drawer-max-h: max(180px, calc(100dvh - <safeTop + safeBottom + 12>px))`

### 2. Compact Always-Visible Active-Run Chrome (`src/ui/viewport_layout.css`)
Create `src/ui/viewport_layout.css` (imported by `src/main.js`) to keep `src/style.css` under its 2400-line budget.

- **Remove mobile dungeon chrome hiding:** Delete the `@media (max-width: 760px)` rule in `src/ui/touch_controls.css` that hides `.hud-top-bar` and `.hud-dock-wrapper` under `body.dungeon-active`.
- **Compact `body.canvas-focus` chrome (all viewports during dungeons, battles, drills, nursery, target toss, meditation, evolution ceremony):**
  - **Top bar (`.hud-top-bar`):** Slim to a single compact bar (~40–48px):
    - Hide `.brand-badge`, `.pet-slots-bar`, `.daily-goal-strip`, and secondary top-right buttons (`#prongPort`, `#btnToolsMenu`) during active runs while keeping the active companion vitals strip (`.live-vitals-strip`) and `#saveStatus` / audio toggles compact and readable.
    - On narrow viewports (`<= 640px`) or short viewports (`max-height: 500px`), render `.top-bar-meta-row` collapsed into the vitals row so total top bar height stays `<= 46px`.
  - **Bottom bar (`.hud-bottom-controls`):** Slim to a single compact row (~46–52px):
    - Keep all 6 dock buttons (`CARE`, `TRAIN`, `EXPLORE`, `EVOLVE`, `STATUS`, `SYSTEM`) always visible and clickable (minimum `44×44px` tap targets on touch).
    - On narrow (`<= 640px`) or short (`max-height: 500px`) screens in `canvas-focus`, hide `.dock-btn .label` text while preserving `aria-label` and `title` so the dock fits in `46px` height.
    - Hide `.prompt-hint` during `canvas-focus`.
    - On desktop (`min-width: 761px` and `pointer: fine`), keep `.controller-triad` compact inline beside the dock or hide the extra bottom row when viewport height `< 700px`. On touch devices while `#touchDungeonControls` is visible, hide `.controller-triad` (touch dungeon controls replace A/B/X) so vertical height is not wasted on duplicate buttons.
- **Short / landscape sanctuary layout (`max-height: 500px`, e.g., `844×390`):**
  - Even outside `canvas-focus`, compact the top bar (hide `.brand-badge` and `.daily-goal-strip`, tighten `.live-vitals-strip` padding) and use icon-only compact dock buttons so the home sanctuary companion and coach card remain unobstructed.
- **Dedicated mobile dungeon touch bar (`src/ui/touch_controls.css`):**
  - Change `#touchDungeonControls` from floating overlays over canvas corners into a docked horizontal bar positioned at `bottom: calc(var(--hud-bottom, 54px) + 4px)`, full width, `height: 76px`, containing:
    - Left: compact horizontal/cluster 4-way D-pad (`▲ ◀ ▶ ▼`, 44px touch targets in a 2-row compact grid of 36–38px rows or 4-button row on ultra-short landscape screens).
    - Right: `INTERACT`/`DESCEND` primary button and `EXTRACT` button (when unlocked).
  - Because `computeSafeInsets` measures `#touchDungeonControls.getBoundingClientRect().top`, `renderer.safeBottom` automatically reserves this bar's exact height so the canvas dungeon UI sits cleanly above it.

### 3. Modular Dungeon Renderer (`src/render/dungeon.js`)
Extract `renderTopDownDungeon` from `src/renderer.js` into `src/render/dungeon.js`, exposing both a pure `computeDungeonLayout(stage)` calculator and `renderTopDownDungeon(renderer, pet, map, zone, animFrame, engine)`.

- **Pure layout calculator `computeDungeonLayout(stage)`:**
  - **Standard / Portrait mode (`stage.height >= 260` or `stage.width < 600`):**
    1. `header`: `{ x: stage.x, y: stage.top, width: stage.width, height: stage.short ? 30 : 38 }`
    2. `resource`: `{ x: stage.x, y: header.y + header.height + 4, width: stage.width, height: 24 }`
    3. `panel`: anchored to `stage.bottom`:
       - `panelH = clamp(Math.floor(stage.height * 0.25), 76, 118)`
       - `panelY = stage.bottom - panelH`
       - `minimap`: strictly inside `panel` with legend clearance:
         `mapW = Math.min(panelH - 26, stage.compact ? 68 : 90)`
         `mapX = panel.x + panel.width - mapW - 10`
         `mapY = panel.y + 8`
         `legendY = mapY + mapW + 11` (guaranteed `<= panel.y + panel.height - 4`).
       - `textW = mapX - (panel.x + 12) - 10`
       - Boss defeated buttons (`DESCEND` / `EXTRACT`) sit inside `panel` below the 2 text lines (`by + btnH <= panel.y + panel.height - 6`).
    4. `arena`: fills `[resource.y + resource.height + 14, panel.y - 14]` (the `14px` top/bottom buffers guarantee `▲ [N]` and `▼ [S]` door labels never collide with the resource strip or command panel).
  - **Short Landscape mode (`stage.height < 260 && stage.width >= 600`, e.g., `844×390`):**
    1. Single combined compact top bar (`header + resource` on one `28px` strip at `stage.top`).
    2. Left column (`~64%` width): `arena` filling `[topBar.bottom + 14, stage.bottom - 14]`.
    3. Right column (`~34%` width): `panel` filling `[topBar.bottom + 4, stage.bottom]` with the minimap at the top-right (`mapW` clamped to column width and half height), prompt + subline below it, and `DESCEND`/`EXTRACT` buttons cleanly stacked at the bottom of the column.
- **Expose rendered layout rects for audit (`renderer.layoutBoxes`):**
  - Record `renderer.layoutBoxes.dungeon = { stage, header, resource, arena, panel, minimap, legend, exitBtn, extractBtn }` (and equivalent boxes for puzzle/reward overlays, battle, and drills) so automated Playwright tests can verify exact geometry against live DOM bounding rects.

### 4. All Other Active Canvas Scenes & Overlays
Update every active scene to derive all vertical positions from `const stage = renderer.getStageRect(8)`:
- **Dungeon overlays in `src/renderer.js` (`renderExpeditionScene`):**
  - **Reward Splash Card (`nodeResult`), Puzzle Modal (`activePuzzle`), Timing Bar (`timingMinigame`), and Legacy Node Picker:** Center strictly inside `[stage.top + 6, stage.bottom - 6]`, clamping `cardH <= stage.height - 12` and scaling row spacing so choice buttons and the dismiss bar are always fully inside `stage`.
- **Battle (`src/render/combat.js`):**
  - HP bars start at `stage.top + 6`; focus/status row below HP bars; rival intent banner below focus row; action chip bar (`ATTACK / SPECIAL / GUARD / FLEE`) anchored to `stage.bottom - actionH - 6`; fighter sprites vertically centered in the space between intent banner and action bar (clamping sprite size so fighters never overlap bars on `844×390` or `360×640`).
- **Guard Drill & Combo Drill (`src/render/combat.js`, `src/render/combo_drill.js`):**
  - Title + mastery anchored to `stage.top + 16`; bottom control bar + hint anchored inside `stage.bottom`; companion + timing ring/memory core centered in the middle band.
- **Training, Nursery, Target Toss, Cosmic Meditation, Evolution Ceremony (`src/renderer.js`):**
  - Anchor headers to `stage.top`, bottom counters/gauges to `stage.bottom`, and central sprites/rings to the midpoint of `[stage.top, stage.bottom]`.
- **Home Sanctuary (`src/renderer.js`, `src/ui/sanctuary.css`):**
  - Center companion sprite in `[stage.top, stage.bottom]`, keeping room above `--stage-bottom` for `#habitatCompanionCard` (nameplate, speech bubble, sill bar) without overlapping the dock.

### 5. DOM Drawers, Modals, Coach Marks & Pop-Out Modes
- **Drawers (`.hud-panel-drawer`):**
  - Use `top: var(--drawer-top)` and `max-height: var(--drawer-max-h)` across all viewports so opening `CARE`, `TRAIN`, `EXPLORE`, `EVOLVE`, `STATUS`, or `SYSTEM`—including mid-dungeon—never covers `.hud-top-bar` or `.hud-bottom-controls`, and `.drawer-body` always scrolls cleanly to its last item.
- **Coach caption (`#coachCaption` in `src/ui/coach.js`):**
  - Hide `#coachCaption` and `#coachRing` while `document.body.classList.contains('canvas-focus')` is true so tutorial cards never cover dungeon maps, puzzles, battles, or drills.
  - When visible in sanctuary mode, clamp strictly within `[--stage-top, viewportHeight - --stage-bottom]`.
- **Pop-out mode UIs (`?mode=konfab`, `?mode=bubble`, `?mode=minimal`):**
  - Audit each mode's rendered DOM in Playwright to confirm zero clipped controls, readable labels, and unobstructed care actions.

---

## Error Handling & Edge Cases

- **Missing DOM nodes during early boot or unit tests:** `computeSafeInsets` treats null/zero-height rects as `0` inset and never throws.
- **Extreme small viewports:** If `safeTop + safeBottom` ever exceeds `height - 120`, `computeStageRect` still produces positive non-NaN dimensions and `computeDungeonLayout` gracefully scales arena/minimap minimums so canvas rendering never throws `RangeError` or negative rect sizes.
- **Dynamic banner changes:** Runtime banners (`.runtime-banner-stack` inside `.hud-top-bar`) change `.hud-top-bar` height; `ResizeObserver` triggers an immediate recalculation so canvas scenes shift down automatically instead of rendering underneath a sync/resume banner.
- **Touch vs pointer devices:** Touch dungeon controls only render on touch/narrow screens (`<= 760px` or coarse pointer) during active dungeon runs; desktop retains full canvas height and keyboard/click navigation.

---

## Testing & Verification Plan

1. **Unit tests (`tests/layout.test.js`):**
   - `computeSafeInsets` with full HUD, compact active-run HUD, mobile touch bar visible/hidden, and missing/zero rects.
   - `computeDungeonLayout` across all 5 target viewports (`1280×800`, `800×600`, `390×844`, `360×640`, `844×390`):
     - Zero vertical/horizontal overlap among `header`, `resource`, `arena` (+ door label clearances), `panel`, `minimap`, `legend`, and `DESCEND`/`EXTRACT` buttons.
     - Every box fits strictly inside `[stage.top, stage.bottom]` and `[0, width]`.
   - `computeBattleLayout` across all 5 target viewports verifying zero overlap among HP bars, intent banner, fighters, and action chips.
2. **Automated Playwright usability audit (`scripts/ui-usability-audit.mjs`):**
   - Runs against a local Vite build (`dist/`) across all 5 viewports (`1280×800`, `800×600`, `390×844`, `360×640`, `844×390`) + 3 pop-out modes (`konfab`, `bubble`, `minimal`).
   - Checks every core screen:
     - Sanctuary home + `CARE`, `EVOLVE`, `STATUS`, `SYSTEM` drawers
     - Active dungeon crawl (normal room, boss-defeated room with `DESCEND`/`EXTRACT`, puzzle modal, reward card, AND opening `CARE` drawer mid-dungeon)
     - Active battle scene
     - Combo drill and Guard drill
     - Nursery game
   - Asserts:
     - `.hud-top-bar` vitals and `.hud-dock` (`#dockBtnCare`, etc.) are **visible and clickable** during dungeon runs on both desktop and mobile.
     - Zero bounding-box overlap between HUD bars, `#touchDungeonControls`, `renderer.layoutBoxes` (dungeon header, arena, command panel, minimap, legend, puzzle/reward cards, battle chips), and open `.hud-panel-drawer`.
     - Zero horizontal overflow (`scrollWidth <= innerWidth`) and no clickable control outside viewport bounds.
3. **Full existing verification suite:**
   - `npm test`
   - `npm run lint` (confirming `main.js`, `renderer.js`, `style.css`, and bundle size all stay within budget)
   - `npm run build`
   - `node scripts/e2e.mjs`
