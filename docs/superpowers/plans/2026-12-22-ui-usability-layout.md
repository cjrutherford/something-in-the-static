# Slice 1: UI Usability & Viewport Layout Audit — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate every UI overlap and clipping issue across all screens and viewports—specifically keeping pet care always visible and usable during dungeon crawls without covering the dungeon minimap, command panel, or controls—and lock it down with unit tests and a Playwright layout audit.

**Architecture:** Make `src/ui/layout.js` the live safe-stage viewport contract (`computeSafeInsets`, `computeStageRect`, `observeViewportLayout`) exposing both `renderer.getStageRect()` and CSS variables (`--stage-top`, `--stage-bottom`, `--hud-bottom`, `--drawer-top`, `--drawer-max-h`). Slim active-run chrome in `src/ui/viewport_layout.css` while keeping top vitals and the 6-button dock always visible on desktop and mobile; extract the dungeon renderer to `src/render/dungeon.js`; and repack every active canvas scene, drawer, and coach caption strictly inside the safe stage bounds.

**Tech Stack:** Vanilla ES modules, Vite, HTML5 Canvas 2D, Node `node:test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-ui-usability-layout-design.md`

## Global Constraints
- Never use `window.alert()`, `window.confirm()`, or `window.prompt()` (`AGENTS.md` + `scripts/lint.mjs`).
- Stay within `scripts/lint.mjs` file line budgets: `src/main.js <= 3100`, `src/renderer.js <= 1920`, `src/style.css <= 2400`, `src/adventure.js <= 1090`, `src/evolution.js <= 1300`.
- Keep the main JS bundle under 600 KiB (`scripts/lint.mjs`).
- Validate all 5 target viewports (`1280×800`, `800×600`, `390×844`, `360×640`, `844×390`) plus pop-out modes (`?mode=konfab`, `?mode=bubble`, `?mode=minimal`).
- Follow TDD: write failing tests first, verify failure, implement minimal passing code, verify green.

---

### Task 1: Pure Safe-Stage & Layout Geometry Helpers (`src/ui/layout.js` + `tests/layout.test.js`)

**Files:**
- Modify: `src/ui/layout.js`
- Test: `tests/layout.test.js`

**Interfaces:**
- Produces:
  - `computeSafeInsets({ width, height }, { topBarRect, bottomControlsRect, touchBarRect })` → `{ safeTop, safeBottom, hudBottom }`
  - `computeStageRect(width, height, safeTop, safeBottom, pad = 6)` → `{ x, y, width, height, top, bottom, compact, short }`
  - `observeViewportLayout(renderer, getTouchControls, onUpdate)` → cleanup fn
  - `applyRendererViewport(renderer, touchControls)` (preserved signature, upgraded to measure `.hud-bottom-controls` + `#touchDungeonControls` + CSS vars)
  - `setDungeonMode(active)` (preserved)

- [ ] **Step 1: Write failing tests in `tests/layout.test.js`** for `computeSafeInsets` and `computeStageRect` covering desktop, mobile with visible touch bar, missing/zero rects, and extreme small heights.
- [ ] **Step 2: Run `node --test tests/layout.test.js`** and confirm it fails because `computeSafeInsets` and `computeStageRect` are not exported yet.
- [ ] **Step 3: Implement `computeSafeInsets`, `computeStageRect`, `applyRendererViewport`, and `observeViewportLayout` in `src/ui/layout.js`.**
- [ ] **Step 4: Run `node --test tests/layout.test.js`** and confirm all pass.

---

### Task 2: Compact Always-Visible Active-Run Chrome & Docked Touch Bar (`src/ui/viewport_layout.css` + `src/ui/touch_controls.css` + `src/ui/coach.js` + `src/main.js`)

**Files:**
- Create: `src/ui/viewport_layout.css`
- Modify: `src/ui/touch_controls.css`
- Modify: `src/ui/coach.js`
- Modify: `src/main.js` (import `viewport_layout.css`, wire `observeViewportLayout`, add `aria-label` to dock buttons)

**Interfaces:**
- Consumes: CSS variables `--stage-top`, `--stage-bottom`, `--hud-bottom`, `--drawer-top`, `--drawer-max-h` from Task 1.
- Produces: Always-visible compact top vitals + slim 6-button care dock during `body.canvas-focus` and short landscape screens; docked `#touchDungeonControls` bar above `.hud-bottom-controls`; coach marks hidden during `body.canvas-focus` and clamped inside safe stage.

- [ ] **Step 1: Create `src/ui/viewport_layout.css`** styling:
  - `body.canvas-focus` compact top bar & slim bottom dock (keeping vitals and all 6 care buttons visible on desktop & mobile).
  - `@media (max-height: 500px)` compact sanctuary + active-run layout for landscape phones (`844×390`).
  - `.hud-panel-drawer` using `top: var(--drawer-top)` and `max-height: var(--drawer-max-h)` with `min-height: 0` on `.drawer-body` so drawers never overlap top/bottom bars or clip items.
  - `#habitatCompanionCard` safe positioning.
- [ ] **Step 2: Update `src/ui/touch_controls.css`**:
  - Remove the `@media (max-width: 760px)` rule hiding `.hud-top-bar` and `.hud-dock-wrapper` in `body.dungeon-active`.
  - Dock `#touchDungeonControls` as a horizontal bottom strip at `bottom: calc(var(--hud-bottom, 54px) + 4px)` with compact D-pad left and `INTERACT`/`EXTRACT` right, and hide redundant `.controller-triad` on touch viewports while dungeon touch controls are visible.
- [ ] **Step 3: Update `src/ui/coach.js`** so `#coachCaption` and `#coachRing` stay hidden when `body.classList.contains('canvas-focus')` is true and clamp inside `--stage-top` / `--stage-bottom`.
- [ ] **Step 4: Wire `viewport_layout.css`, dock `aria-label`s, and `observeViewportLayout` in `src/main.js`** (ensuring `src/main.js` stays under 3100 lines).

---

### Task 3: Modular Dungeon Renderer (`src/render/dungeon.js`) + Unit Geometry Invariants

**Files:**
- Create: `src/render/dungeon.js`
- Modify: `src/renderer.js` (add `getStageRect`, `this.layoutBoxes`, delegate `renderTopDownDungeon` to `src/render/dungeon.js`)
- Modify: `tests/layout.test.js` (add `computeDungeonLayout` overlap/bounds tests across all 5 viewports)

**Interfaces:**
- Consumes: `renderer.getStageRect(pad)` from Task 1/3.
- Produces:
  - `computeDungeonLayout(stage)` → `{ mode, header, resource, arena, panel, minimap, legendY, textBox, exitBtn, extractBtn }`
  - `renderTopDownDungeon(renderer, pet, map, zone, animFrame, engine)`
  - `renderer.layoutBoxes.dungeon` populated on each frame for Playwright verification.

- [ ] **Step 1: Add failing `computeDungeonLayout` tests in `tests/layout.test.js`** testing all 5 viewports (`1280×800`, `800×600`, `390×844`, `360×640`, `844×390`) for:
  - Every box within `[stage.top, stage.bottom]` and `[0, stage.width]`.
  - Minimap + legend strictly inside `panel`.
  - Arena + 14px door-label clearance never intersecting `resource` or `panel`.
  - `exitBtn` and `extractBtn` strictly inside `panel` and not intersecting `minimap`.
- [ ] **Step 2: Run `node --test tests/layout.test.js`** and verify failure.
- [ ] **Step 3: Implement `src/render/dungeon.js`** (supporting both standard bottom-panel layout and short-landscape right-column layout) and wire it into `src/renderer.js` (removing the old inline `renderTopDownDungeon`).
- [ ] **Step 4: Run `node --test tests/layout.test.js tests/renderer_views.test.js`** and confirm green.

---

### Task 4: Repack Battle, Drills, Dungeon Overlays & Remaining Canvas Scenes Inside `stage`

**Files:**
- Modify: `src/render/combat.js` (export `computeBattleLayout(stage)`, repack `renderBattleScene` and `renderGuardDrillScene` inside `stage`, record `renderer.layoutBoxes.battle` / `guardDrill`)
- Modify: `src/render/combo_drill.js` (repack `renderComboDrillScene` inside `stage`, record `renderer.layoutBoxes.comboDrill`)
- Modify: `src/renderer.js` (repack `renderExpeditionScene` overlays — reward card, puzzle modal, timing bar, encounter box, node picker, gateway card — plus `renderPet`, `renderTrainingScene`, `renderNurseryScene`, `renderTargetTossScene`, `renderCosmicMeditationScene`, `renderEvolutionCeremony` strictly inside `getStageRect`, recording `renderer.layoutBoxes.overlay`)
- Modify: `tests/layout.test.js` (add `computeBattleLayout` tests across all 5 viewports)

**Interfaces:**
- Consumes: `renderer.getStageRect(pad)`.
- Produces: Zero overlap with `safeTop`/`safeBottom` across every canvas mode + `renderer.layoutBoxes` for battle, drills, and dungeon overlays.

- [ ] **Step 1: Add failing `computeBattleLayout` tests in `tests/layout.test.js`** across all 5 viewports verifying HP bars, intent banner, sprites, action chips, and footer hint stay inside `stage` with zero overlap.
- [ ] **Step 2: Run `node --test tests/layout.test.js`** and verify failure.
- [ ] **Step 3: Implement `computeBattleLayout` and update `renderBattleScene`, `renderGuardDrillScene` in `src/render/combat.js` and `renderComboDrillScene` in `src/render/combo_drill.js`.**
- [ ] **Step 4: Update `src/renderer.js` overlays and scenes** (`renderExpeditionScene`, `renderPet`, `renderTrainingScene`, `renderNurseryScene`, `renderTargetTossScene`, `renderCosmicMeditationScene`, `renderEvolutionCeremony`) to use `this.getStageRect()`.
- [ ] **Step 5: Run `node --test tests/layout.test.js tests/renderer_views.test.js`** and confirm green.

---

### Task 5: Automated Playwright UI Usability Audit (`scripts/ui-usability-audit.mjs`) & Full Verification

**Files:**
- Create: `scripts/ui-usability-audit.mjs`
- Expose minimal read-only debug hook `window.__layoutState` (returning `{ safeTop, safeBottom, stage, layoutBoxes }`) in `src/main.js` (or via existing `window` state) so Playwright inspects exact rendered canvas boxes alongside DOM `getBoundingClientRect()`.

- [ ] **Step 1: Write `scripts/ui-usability-audit.mjs`** that builds/serves `dist/` and runs Playwright across all 5 viewports (`1280×800`, `800×600`, `390×844`, `360×640`, `844×390`) + 3 pop-out modes (`?mode=konfab`, `?mode=bubble`, `?mode=minimal`):
  - Verifies Sanctuary home, `CARE` / `EVOLVE` / `STATUS` / `SYSTEM` drawers, active Dungeon Crawl (normal room, boss-defeated room, puzzle modal, reward card, and opening `CARE` mid-dungeon), Battle, Guard/Combo Drills, and Nursery.
  - Asserts top vitals and bottom care dock are visible & clickable in dungeons on desktop and mobile; zero bounding-box overlap between HUD chrome, touch controls, canvas layout boxes/hitboxes, and drawers; zero horizontal overflow; all interactive controls inside viewport.
- [ ] **Step 2: Run `npm run build && node scripts/ui-usability-audit.mjs`** and fix any real layout/overlap defects caught in the browser.
- [ ] **Step 3: Run full verification suite:** `npm test && npm run lint && npm run build && node scripts/e2e.mjs && node scripts/ui-usability-audit.mjs`.
- [ ] **Step 4: Commit Slice 1 cleanly** after confirming zero failures across all checks.
