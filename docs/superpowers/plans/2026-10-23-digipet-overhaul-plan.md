# Aetheria: Monster V-Pet Neo Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Overhaul Aetheria: Monster V-Pet Neo to deliver consistent long-term multi-month metabolism and lifecycle pacing, a deep conditional evolution web across all 113 species, an interactive Evolution Tree & Forecast with a live Evolution Ceremony, and a streamlined 6-button modern HUD.

**Architecture:** Extract evolution logic into a declarative, data-driven engine (`src/evolution.js`) shared 1:1 between gameplay evaluation and UI forecasting. Unify active and offline time simulation in `src/pet.js` via deterministic millisecond accumulators calibrated for the multi-month lifecycle (`2h -> 36h -> 7d -> 35d -> 90d`). Replace the cluttered 12-button HUD and 6-line ASCII text dumps in `src/main.js` and `src/renderer.js` with a compact Top Status Header, a 6-Button Action Dock (`CARE`, `TRAIN`, `EXPLORE`, `EVOLVE`, `STATUS`, `SYSTEM`), and interactive canvas views (`evolution_tree`, `evolution_ceremony`, `status_dashboard`).

**Tech Stack:** Vanilla ES Modules (JavaScript), HTML5 Canvas (`LCDRenderer`), CSS3, Vite, Node `node:test` for unit verification.

**Spec:** `docs/superpowers/specs/2026-10-23-digipet-overhaul-design.md`

## Global Constraints

- **NEVER use native browser popup dialogs**: `window.alert()`, `window.confirm()`, and `window.prompt()` are strictly forbidden.
- **Long-Term Multi-Month Pacing**: Stage base epochs must remain: Stage 0 (`2.0h`), Stage 1 (`36.0h`), Stage 2 (`168.0h` / `7d`), Stage 3 (`840.0h` / `35d`), Stage 4 (`2160.0h` / `90d`), with active care acceleration bonuses.
- **Deterministic Metabolism**: Active open-tab `tick()` and offline `simulateCatchUp()` must use the exact same `advanceSimulation(elapsedMs)` rate math so having the tab open never drains vitals faster than offline.
- **Single-Player Completeness**: All 113 species in `src/creatures.js` must be reachable through single-player gameplay (no hard PvP locks).

---

### Task 1: Declarative Evolution Web & Forecast Engine (`src/evolution.js` & `src/creatures.js`)

**Files:**
- Create: `src/evolution.js`
- Modify: `src/creatures.js`
- Create: `tests/evolution.test.js`

**Interfaces:**
- Consumes: `ALL_SPECIES`, `ELEMENTS` from `src/creatures.js`
- Produces:
  - `STAGE_EPOCHS_HOURS`: `{ 0: 2, 1: 36, 2: 168, 3: 840, 4: 2160, 5: Infinity }`
  - `getSpeciesBranches(speciesId)`: returns array of structured branch definitions `{ targetId, archetype, isPenalty, priority, requirements: [{ id, label, currentFn, target, comparator, formatFn }] }`
  - `evaluateBranch(pet, branch)`: returns `{ targetId, targetSpecies, archetype, isPenalty, met, metCount, totalCount, matchPercent, criteria: [{ id, label, currentText, met, progressPct }] }`
  - `getEvolutionForecast(pet)`: returns `{ stage, nextStageLabel, epochHours, targetEpochHours, epochProgressPct, remainingText, isEpochComplete, canEvolveNow, projectedBranch, branches }`
  - `resolveEvolutionTarget(pet)`: returns `targetSpeciesId | null`

- [x] **Step 1: Write unit tests for the evolution graph and forecast engine**
- [x] **Step 2: Run test to verify it fails**
- [x] **Step 3: Audit `src/creatures.js` for any orphaned species and implement `src/evolution.js`**
- [x] **Step 4: Run test to verify it passes**

---

### Task 2: Unified Deterministic Metabolism & Care Acceleration (`src/pet.js`)

**Files:**
- Modify: `src/pet.js`
- Modify: `src/storage.js`
- Modify: `src/sound.js`
- Create: `tests/pet_metabolism.test.js`

**Interfaces:**
- Consumes: `STAGE_EPOCHS_HOURS`, `getEvolutionForecast`, `resolveEvolutionTarget` from `src/evolution.js`
- Produces on `Pet`:
  - `advanceSimulation(elapsedMs)`: deterministic metabolism update used by both `tick()` and `simulateCatchUp(elapsedMs)`
  - `applyCareAcceleration(minutes)`: shaves time off the current stage epoch (with daily/stage cap or direct timestamp adjustment) and returns bonus text
  - `needsAttention`: boolean getter (`true` when `satiety <= 15` or `poopCount >= 3` or `isSick`)
  - `evolutionReady`: boolean getter (`true` when `getEvolutionForecast(this).canEvolveNow` is true)
  - `evolveNow()`: executes the evolution transition, records `lastEvolutionCeremony` payload `{ fromSpecies, toSpecies, statGains, isPenalty }`, and saves

- [x] **Step 1: Write unit tests for deterministic metabolism and care acceleration**
- [x] **Step 2: Run test to verify it fails**
- [x] **Step 3: Implement deterministic `advanceSimulation(elapsedMs)`, care acceleration, and `evolution.js` integration in `src/pet.js` and `src/storage.js`**
- [x] **Step 4: Run tests to verify they pass**

---

### Task 3: Visual Evolution Tree, Ceremony & Status Dashboard Renderers (`src/renderer.js`)

**Files:**
- Modify: `src/renderer.js`
- Create: `tests/renderer_views.test.js`

**Interfaces:**
- Produces on `LCDRenderer`:
  - `renderEvolutionTreeScreen(pet, forecast, selectedBranchIdx)`: renders the visual node graph (Current Species $\rightarrow$ Branch Nodes), Live Trajectory Banner, Selected Branch Recipe Card with progress bars, and `[✨ EVOLVE NOW]` / `[🔄 RETRY STAGE]` action buttons with hitboxes in `this.hitboxes.evoBranches` and `this.hitboxes.evoActionBtn`.
  - `renderEvolutionCeremony(ceremonyState)`: renders the animated particle convergence, morphing sprite reveal, and New Stage Ascension Card with stat deltas.
  - `renderStatusDashboard(pet, activeTab)`: renders a clean 2-tab visual dashboard (`[1] VITALS & RPG ATTRIBUTES`, `[2] STAGE BOUNTIES & LINEAGE`) with visual progress meters instead of raw scrolling text lines.
  - `renderQuickHubOverlay(title, subtitle, cards, selectedIndex)`: renders a clean grid/card hub for `CARE`, `TRAIN`, and `EXPLORE` docks with touch hitboxes.

- [x] **Step 1: Add `renderEvolutionTreeScreen`, `renderEvolutionCeremony`, `renderStatusDashboard`, and `renderQuickHubOverlay` to `src/renderer.js`**
- [x] **Step 2: Verify `vite build` and `tests/renderer_views.test.js` succeed with zero syntax or import errors**

---

### Task 4: Streamlined Modern HUD & 6-Button Dock Integration (`src/main.js` & `src/style.css`)

**Files:**
- Modify: `src/main.js`
- Modify: `src/style.css`

**Interfaces:**
- Replaces the 5-row header + 12-button dock with:\n  - **Compact Top Bar**: Sanctuary Pet Switcher + Attention Alert Badge, 4 Live Vitals & Epoch Forecast Bars (`FOOD`, `NRG`, `HAP`, `STAGE EPOCH / NEXT FORM`), and compact utility toggles (`SFX`, `BGM`, `POP OUT`, `DOCK`, `GUIDE`).
  - **6-Button Bottom Dock**:
    1. `🍖 CARE` (Feed Meat, Feed Berry, Clean Habitat, Toggle Sleep, Cure Sickness — with live notification badges)
    2. `🥊 TRAIN` (Stage Bonding Activity, Heavy Power Drill, Target Toss, Ancient Relic Forge)
    3. `🧭 EXPLORE` (Dungeon Expeditions, Colosseum Arena, P2P Prong Duel)
    4. `🧬 EVOLVE` (Interactive Evolution Tree & Live Trajectory Forecast + Manual/Ready Ascension Ceremony)
    5. `📊 STATUS` (Visual RPG Attributes, Care Record & Daily Bounties Dashboard)
    6. `⚙️ SYSTEM` (Aether-Codex, Cyber Boutique, Sanctuary Manager, Keymapper, Backup/Restore, Dev Time Controls)
- Wires `pet.tick()` in `main.js` to check `pet.evolutionReady` and trigger the Evolution Ceremony or pulse the `✨ EVOLVE READY!` button.

- [x] **Step 1: Update `src/style.css` for the streamlined 2-bar HUD, notification badges, and responsive 6-button dock**
- [x] **Step 2: Update `src/main.js` with the 6-button dock, `evolution_tree`, `evolution_ceremony`, `status_dashboard`, and hub screen modes**
- [x] **Step 3: Run `npm run build` and start dev server for review**
