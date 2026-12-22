# Slice 2: First-Pet Guidance — Design Spec

Date: 2026-12-22
Status: Approved for execution
Part of 6-slice roadmap:
1. UI Usability & Layout Audit *(completed in `83fef6f`)*
2. **First-Pet Guidance** *(this spec)*
3. Lore & Secrets Loop
4. In-App Update Notifications
5. Reaching Existing Users on Older Versions
6. Web & Desktop Pop-Out Parity

---

## Problem Statement

Even with the Chapter I coach caption in `src/onboarding.js`, a brand-new player's first pet still hits four major friction points that make the game feel like an overwhelming keychain instead of a guided companion journey:
1. **First Meal softlock:** A freshly hatched Baby I via First Light starts at `satiety = 100`, so `pet.feedMeat()` returns `false` ("Companion is already full") and traps the player on Step 4 (*First meal*) until hunger decays on its own.
2. **Immediate 30-minute wall in Chapter II:** Chapter I ends by turning lights *off* (`sleep`), and Chapter II immediately begins with `sill` (*Something on the sill*), which normally requires being awake for 30 minutes (`FIND_DELAY`). Even after that, `Three mornings` (a 3-day care streak) blocks Chapter III (*Into the Static* — first dungeon & lore walls) during a player's first day.
3. **Zero guidance inside drawers:** Once a player taps `CARE`, `TRAIN`, or `EXPLORE`, the coach only highlighted the dock button; inside the drawer they face 6–8 identical high-contrast cards (including late-game features like *Ancient Signal Forge* and *Target Toss* on an Egg or Baby I) with no indication of which card completes their current step.
4. **Menu hunting:** Only `name` and `hatch` have one-tap coach buttons; every other guided step forces new players to guess which submenu holds the action, and the coach card doesn't show progress within the chapter (`Step X of Y`).

## Goals & Non-Goals

### Goals
- Make the entire **first-pet arc** (Chapter I *Driftfall* → Chapter II *The Window* → opening Chapter III *Into the Static*) smooth, non-blocking, and rewarding in a player's first session.
- Eliminate the `feed` satiety softlock and the Chapter II `sill` 30-minute dead end on the first pet.
- Guide players **inside** drawers (`CARE`, `TRAIN`, `EXPLORE`) via a clear `"✦ NEXT STEP"` card spotlight + 1-line drawer guide banner, while visually softening later-stage cards on Eggs/Baby I so drawers feel calm rather than overwhelming.
- Add chapter progress pips and one-tap action shortcuts to `#coachCaption`, and hide `#coachCaption` while its target drawer is open so it never overlaps drawer cards.
- Preserve all existing onboarding save formats, sync snapshot compatibility, and `AGENTS.md` zero-native-dialog rules.

### Non-Goals
- Deepening mid/late-game lore triggers, secrets, and recurring story hooks (covered in Slice 3).
- Changing core evolution timers, combat balance, or sync schemas.

---

## Architecture & Component Design

### 1. First-Pet Progression & Step Preparation (`src/onboarding.js`)
- **Chapter II & Side Paths rebalancing:**
  - Chapter I (`driftfall`) keeps its exact 7-step order: `warm → name → hatch → feed → play → clean → sleep`.
  - Chapter II (`window`) becomes an active, fully guided 3-step bridge:
    1. `sill` (*Something on the sill*, `guided: true`, target `sill`)
    2. `train` (*First drill*, `guided: true`, target `dockBtnTrain`, `drawer: 'hub_train'`, `cardMatch: 'GUARD TIMING DRILL'`)
    3. `evolve` (*Read the trajectory*, `guided: true`, target `dockBtnEvolve`)
  - Move `streak` (*Three mornings*) into `side` (*Side paths*) so a player's first day naturally flows into Chapter III (`static` — first expedition, wall riddles, first inscription, first victory) without a 3-day gate.
  - Add `actionLabel`, `drawer`, `cardMatch`, and journal completion `line` metadata to guided steps across Chapters I–III.
- **Pure helper `prepareGuidedStep(step, pet, deps)`:**
  - `feed`: if `pet.species?.stageLevel > 0 && !pet.isDead && (pet.dietMeat || 0) + (pet.dietSnack || 0) === 0 && pet.satiety >= 95`, set `pet.satiety = 70` so the hatchling has a genuine appetite for its First Meal.
  - `clean`: if `pet.species?.stageLevel > 0 && !pet.isSleeping && !pet.isDead && !(pet.poopCount > 0)`, set `pet.poopCount = 1` (moved from `coach.js` so it is pure and unit-tested).
  - `sill`: if `pet.species?.stageLevel > 0 && !pet.isSleeping && !pet.isDead && !(pet.sill?.shared?.length) && !pet.sill?.pending`, invoke `deps.bringHome(pet, deps.findDelay)` once so the first sill treasure arrives promptly after Chapter I instead of stalling for 30 minutes.
- **Pure helper `resolveStepPresentation(step, pet)`:**
  - Returns `{ title, hint, target, actionKey, actionLabel, stepIndex, stepTotal }`.
  - Handles the waking-up bridge automatically: if `step.id === 'sill'` and `pet?.isSleeping`, overrides the presentation to `"Wake your companion — something arrived on the sill while you rested."`, targeting `dockBtnCare`, with `actionKey: 'wake'` and `actionLabel: '☀️ Wake up'`!
  - Computes `stepIndex` (1-based) and `stepTotal` within `step.chapter`.
- **Pure helper `guidedCardState(step, screenMode, card, pet)`:**
  - Returns `{ spotlight, laterStage }`:
    - `spotlight: true` when `step?.guided && step.drawer === screenMode && cardMatches(step, card)` (and when `step.id === 'sill' && pet?.isSleeping && screenMode === 'hub_care' && /WAKE/i.test(card.title)`).
    - `laterStage: true` when `pet?.species?.stageLevel <= 1` and the card is gated or meant for a later stage (on Egg: `PROTEIN MEAT`, `AGILITY BERRY`, `GUARD TIMING DRILL`, `COMBO SEQUENCE DRILL`, `TARGET TOSS DRILL`, `ANCIENT SIGNAL FORGE`, `NURSERY & LULLABY`; on Baby I: `TARGET TOSS DRILL`, `ANCIENT SIGNAL FORGE`). Never disables the button — purely visual calm/de-emphasis.

### 2. In-Drawer Spotlight & Upgraded Coach UI (`src/ui/coach.js`, `src/ui/onboarding.css`, `src/main.js`)
- **Coach caption (`#coachCaption`):**
  - Displays chapter title + step progress (`I · DRIFTFALL · STEP 3 OF 7`) + slim visual progress bar.
  - Shows a direct primary action button for every guided step (`warm`, `name`, `hatch`, `feed`, `play`, `clean`, `sleep`, `wake`, `train`, `evolve`, `expedition`), wired cleanly through `actions` passed from `src/main.js`.
  - Automatically hides `#coachCaption` and `#coachRing` while `drawerOpen` matches the current step's `drawer` (since the in-drawer banner + card spotlight takes over cleanly without overlapping the drawer!).
  - Keeps `#coachCaption` strictly inside `[--stage-top, viewportHeight - --stage-bottom]`.
- **In-drawer guidance (`src/main.js` + `src/ui/onboarding.css`):**
  - When a hub drawer (`hub_care`, `hub_train`, `hub_explore`) opens and `onboarding.activeGuide(screenMode)` matches that drawer, render a crisp 1-line `.drawer-guide-banner` at the top of `.drawer-body` showing the current step title & hint, and tag the matching card with `.coach-spotlight-card` + `"✦ NEXT STEP"` badge.
  - Apply `.stage-later-card` to later-stage cards on Egg/Baby I so the relevant first-pet actions stand out immediately.
  - When `sill` step triggers a starter find via `prepareGuidedStep`, immediately call `sill.sync()` so the find appears on the sill without requiring a page reload.

---

## Testing & Verification Plan

1. **Unit tests (`tests/onboarding.test.js`):**
   - `prepareGuidedStep` drops fresh hatchling satiety from 100 to 70 on `feed`, spawns starter mess on `clean`, and triggers starter sill find on `sill` when awake (and does not trigger while sleeping or after already sharing a find).
   - `resolveStepPresentation` returns wake-up prompt on `sill` when sleeping, and returns accurate `stepIndex`/`stepTotal` across chapters.
   - `guidedCardState` spotlights the exact card for `feed`, `play`, `clean`, `sleep`, `wake`, `train`, `expedition` and marks later-stage cards on Egg/Baby I without marking them on Rookie+.
   - Chapter III (`static`) unlocks right after Chapter II's 3 active steps (`sill`, `train`, `evolve`) without requiring a 3-day streak; `streak` lives in `side`.
2. **Browser E2E & UI audit:**
   - Walk a brand-new first pet through Prologue → Warm → Name → First Light Hatch → First Meal (verifying it actually succeeds immediately!) → First Game → Clean → Sleep → Wake → Starter Sill Find in Chrome, verifying zero overlaps and zero runtime errors.
   - Run full `npm test && npm run lint && npm run build && node scripts/e2e.mjs && node scripts/ui-usability-audit.mjs`.
