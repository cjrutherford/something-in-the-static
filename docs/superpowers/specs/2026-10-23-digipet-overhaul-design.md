# Aetheria: Monster V-Pet Neo — Overhaul Design Specification

**Date:** 2026-10-23
**Status:** Draft for User Review

---

## 1. Executive Summary & Design Goals

This overhaul resolves the core architectural inconsistencies in **Aetheria: Monster V-Pet Neo** while preserving its vision as a **long-term, multi-month virtual pet and monster-raising companion** inspired by classic Tamagotchi and Digimon V-Pet devices.

### Core Objectives
1. **Authentic Multi-Month Lifecycle & Consistent Metabolism**: Preserve the deep, involved multi-week/multi-month evolution spans (2h Egg $\rightarrow$ 36h Baby I $\rightarrow$ 7d In-Training $\rightarrow$ 35d Rookie $\rightarrow$ 90d Champion $\rightarrow$ Eternal Ascendant), while fixing the broken metabolism math where having the browser tab open drained vitals 5x faster than offline catch-up.
2. **Streamlined Modern HUD**: Replace the cluttered 5-bar interface and cramped 6-line ASCII canvas overlays with a clean **Compact Top Status Bar**, a **6-Button Bottom Action Dock** (`CARE`, `TRAIN`, `EXPLORE`, `EVOLVE`, `STATUS`, `SYSTEM`), and crisp visual canvas panels.
3. **Transparent Phase Transitions & Evolution Ceremony**: Separate **Stage Epoch Timer** from **Branch Qualification**, add an **Interactive Evolution Tree & Live Trajectory Forecast** screen, and replace silent background evolutions with a dramatic **Evolution Ceremony** sequence.
4. **Deep Conditional Evolution Web (`src/evolution.js`)**: Replace hardcoded, generic `if/else` checks with a unified, data-driven evolution graph across all 113 species where every branch has a distinct, transparent recipe (Stats, Diet/Weight, Care/Discipline, Arena/Expeditions, and Relics/Shards) that matches the UI 1:1.

---

## 2. Long-Term Lifecycle Pacing & Deterministic Metabolism

### 2.1 Stage Epochs & Active Care Acceleration
The multi-month lifecycle rewards long-term dedication while allowing daily active care (warming, nursery games, training drills, expeditions, arena wins) to grant meaningful milestone progress:

| Stage | Name | Base Epoch Duration | Active Care Bonus | Max Daily Decay & Care Rhythm |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 0** | **Egg (Incubation)** | **2.0 Hours** | Warming shell (`-30s`), Egg Carrier step (`-2m/step`) | Warmth builds 0% $\rightarrow$ 100%; no hunger/poop |
| **Stage 1** | **Baby I (Micro-Sprout)** | **36.0 Hours (1.5 Days)** | Nursery activities (`-15m` each, up to 4x/day) | Satiety `-6%/hr`, Energy `-5%/hr`, 1 Poop / `4h` |
| **Stage 2** | **In-Training (Adolescent)** | **7.0 Days (168 Hours)** | Target Toss / Training (`-30m` each, up to 4x/day) | Satiety `-4%/hr`, Energy `-3%/hr`, 1 Poop / `6h` |
| **Stage 3** | **Rookie (Guardian)** | **35.0 Days (840 Hours)** | Arena Win / Dungeon Floor (`-1h` each, up to 4x/day) | Satiety `-3%/hr`, Energy `-2.5%/hr`, 1 Poop / `8h` |
| **Stage 4** | **Champion (Mature)** | **90.0 Days (2160 Hours)** | Colosseum Trial / Relic Forge (`-2h` each, up to 4x/day) | Satiety `-2.5%/hr`, Energy `-2%/hr`, 1 Poop / `8h` |
| **Stage 5** | **Ascendant (Mega Apex)** | **Eternal Apex** | Celestial Harmonization buffs all stats & restores vitals | Satiety `-2%/hr`, Energy `-2%/hr`, 1 Poop / `10h` |

### 2.2 Unified Delta-Time Metabolism Engine (`src/pet.js`)
- **Single Simulation Function (`advanceSimulation(elapsedMs)`)**: Both the 15-second active heartbeat (`tick()`) and offline catch-up (`simulateCatchUp()`) route through `advanceSimulation(elapsedMs)`.
- **Fractional Accumulators**: Instead of random `Math.random() < 0.03` rolls on 15-second intervals, `Pet` tracks fractional millisecond accumulators (`satietyAccumMs`, `energyAccumMs`, `poopAccumMs`, `sicknessAccumMs`, `careMistakeTimerMs`).
  - Leaving the game open in a desktop tab or pop-out window now decays vitals at the **exact same real-world rate** as when the tab is closed.
- **Sleep / Lights-Off Protection**:
  - When `isSleeping === true`, metabolic satiety decay is reduced by **70%** (`0.30x` multiplier), poop generation is paused while sleeping, and Energy regenerates at **`+15%/hr`**.
- **Attention Call (`!`) & Care Mistake Grace Window**:
  - When `satiety === 0` or `poopCount >= 4` or `isSick === true`, the pet enters an **Attention Call** state (`needsAttention = true`).
  - A **2-hour grace window** (`careMistakeTimerMs`) begins. If the player feeds, cleans, or heals the pet within 2 hours, no Care Mistake is accrued.
  - If neglected past 2 hours, `careMistakes` increments by `1` (capped at at most 1 mistake per 6 hours offline so a single busy day doesn't instantly kill a 3-month pet).
- **Sickness & Mortality Safeguards**:
  - Untreated `poopCount >= 4` for 6 hours triggers `isSick = true`.
  - Death only occurs after prolonged severe neglect (`satiety === 0` for 48+ hours continuously, `isSick === true` for 36+ hours continuously, or exceeding stage max Care Mistakes by +8).

---

## 3. Deep Conditional Evolution Web (`src/evolution.js` & `src/creatures.js`)

### 3.1 Single Source of Truth Schema
Every species in `ALL_SPECIES` defines structured branch rules via `evolutionBranches` (or computed deterministically by `src/evolution.js` from species metadata: `element`, `secondaryElement`, base stat archetype, and `evolvesTo`).

Each branch entry contains:
- `targetId`: Species ID of the evolution target.
- `archetype`: `'Power Vanguard'` | `'Swift Tactician'` | `'Sovereign Mystic'` | `'Corrupted Mutant'`.
- `priority`: Tie-breaker priority when multiple branches have 100% met criteria.
- `requirements`: Array of structured requirement objects evaluated directly against the `Pet` instance:
  - `minAtk`, `minDef`, `minSpd`, `minSpi` (Attribute thresholds)
  - `minWeight`, `maxWeight` (Body mass class)
  - `dietPreference`: `'meat'` | `'snack'` | `'balanced'`
  - `minDiscipline`, `maxCareMistakes`, `minBondLevel`
  - `minTrainings`, `minTargetHits`, `minNurseryGames`, `minLullabies`, `minCrawls`
  - `minBattlesWon`, `minWinRate`, `minStepsWalked`, `minRelicsForged`, `minRunes`

### 3.2 Multi-Stage Branching Architecture Across All 113 Species
1. **Stage 0 $\rightarrow$ Stage 1 (Eggs $\rightarrow$ 6 Elemental Babies)**:
   - Requires: `2.0h` incubation time AND `25` Egg Carrier steps (or `8` Hearth Warmth taps).
2. **Stage 1 $\rightarrow$ Stage 2 (6 Babies $\rightarrow$ 18 In-Training + Slime-Sludge)**:
   - Epoch: `36.0h`.
   - Penalty Gate: If `careMistakes >= 5` or (`discipline < 35` and `nurseryGamesPlayed < 2`) $\rightarrow$ degrades into `slimesludge`.
   - Each Baby has 3 distinct In-Training branches:
     - **Branch A (Vanguard)**: Favors Protein Meat diet (`dietMeat >= dietSnack + 2`), `weight >= 10g`, and Crawl Drills (`crawlsCompleted >= 2`).
     - **Branch B (Swift/Bulwark)**: Favors Agility Berry diet (`dietSnack >= dietMeat + 2`) or high `spd`/`def`, and Peek-A-Boo sessions (`nurseryGamesPlayed >= 3`).
     - **Branch C (Awakened Dual-Type / Mystic)**: Favors balanced care (`discipline >= 55`, `lullabiesSung >= 2`, `careMistakes <= 2`).
3. **Stage 2 $\rightarrow$ Stage 3 (18 In-Training $\rightarrow$ 31 Rookies)**:
   - Epoch: `7.0d`.
   - Penalty Gate: If `careMistakes >= 6` or `discipline < 45` $\rightarrow$ degrades into `toxicgunk` (or evolves along Poison line if already `slimesludge`).
   - Each In-Training species branches into 3 Rookies based on distinct **Stat Mastery + Activity Recipes**:
     - **Branch 1 (Power/Apex Line)**: Requires species-scaled `ATK` threshold (e.g., `atk >= 24`), `weight >= 16g`, `trainingsCount >= 12`.
     - **Branch 2 (Speed/Technical Line)**: Requires species-scaled `SPD` threshold (e.g., `spd >= 24`), `targetDrillsHit >= 5`, `stepsWalked >= 80`.
     - **Branch 3 (Hybrid/Elemental Specialist Line)**: Requires species-scaled `DEF + SPI` threshold, `discipline >= 65`, `tamerBondLevel >= 2`.
4. **Stage 3 $\rightarrow$ Stage 4 (31 Rookies $\rightarrow$ 28 Champions)**:
   - Epoch: `35.0d`.
   - Penalty Gate: If `careMistakes >= 8` or `discipline < 55` $\rightarrow$ degrades into `bioabomination`.
   - Each Rookie branches into 3 Champions based on **Combat, Exploration & Relic Mastery**:
     - **Branch 1 (Warlord Champion)**: `battlesWon >= 12`, `atk >= 48` (or primary stat), `discipline >= 75`.
     - **Branch 2 (Guardian/Explorer Champion)**: `stepsWalked >= 250`, `def >= 42` or `spd >= 45`, `relicsForged >= 1`.
     - **Branch 3 (Ascendant Lineage Champion)**: `tamerBondLevel >= 4`, `discipline >= 85`, `careMistakes <= 3`, `battlesWon >= 15`.
5. **Stage 4 $\rightarrow$ Stage 5 (28 Champions $\rightarrow$ 23 Ascendant Mega Gods)**:
   - Epoch: `90.0d`.
   - **Intentional Toxic Godheads (3 Forms)**: Triggered if raising a Poison/Mutant Champion or accumulating `careMistakes >= 12` with specific extreme traits (`weight >= 40g` $\rightarrow$ `apex_kingsludge`, `dietMeat >= 25` $\rightarrow$ `apex_chernobyl`, `discipline <= 20` $\rightarrow$ `apex_glitchender`).
   - **20 Noble Ascendant Convergences**: All 100% single-player obtainable (PvP wins count as bonus progress towards Arena Wins, never a hard lock):
     - **Branch 1 (Sovereign Mythic)**: `tamerBondLevel >= 6`, `discipline >= 88`, `battlesWon >= 25`, `relicsForged >= 2`.
     - **Branch 2 (Colosseum Conqueror)**: `battlesWon >= 30`, Combat Win Rate `>= 70%`, `trainingsCount >= 40`, primary stat `>= 90`.
     - **Branch 3 (Cosmic Explorer)**: `stepsWalked >= 500`, `ancientRunes >= 3`, `tamerBondLevel >= 5`, `careMistakes <= 4`.

---

## 4. Phase Transitions: Interactive Evolution Tree, Forecast & Ceremony

### 4.1 Honest Two-Part Progress & Live Forecast
- **Epoch Progress (%)**: Measures `(stageElapsedHours / targetEpochHours) * 100`. It never jumps to 86% on minute 1 or stalls unpredictably.
- **Branch Qualification**: Evaluated independently for each possible next-stage species in `getEvolutionForecast(pet)`.
- **Live Trajectory Calculation**:
  - At any moment, `getEvolutionForecast(pet)` returns:
    1. `epochProgress`: Current time / target time (`%`, hours/days remaining).
    2. `projectedTarget`: The specific species branch the pet is currently on track to become when the epoch completes (either the highest-priority qualified branch, the closest qualifying branch, or the Penalty Mutation if care is currently failing).
    3. `branches`: Detailed breakdown for each possible evolution branch with individual requirement bars (`current`, `target`, `met`).
- **Ready-to-Evolve State & Evolution Ceremony**:
  - When `epochProgress >= 100%` and a valid branch is unlocked, `pet.evolutionReady` becomes `true`.
  - The top bar and `EVOLVE` dock button pulse **`✨ EVOLVE READY!`**.
  - Clicking `EVOLVE` (or pressing `[B]` on the ready banner) triggers the **Interactive Evolution Ceremony (`screenMode = 'evolution_ceremony'`)**:
    - 3.5-second animated canvas sequence: elemental energy rings converge, current sprite flashes and morphs into the new species sprite, confetti & WebAudio evolution fanfare play.
    - Displays the **Stage Ascension Card**: New Species Name, Stage Title, Dual-Element Badges, Passive Ability, Stat Boost summary (`+HP`, `+ATK`, `+DEF`, `+SPD`), and newly unlocked stage activities.

---

## 5. Streamlined Modern HUD & Visual Screens

### 5.1 Decluttered 2-Bar Layout (`src/main.js`, `src/style.css`)
We remove the 5 competing rows and consolidate into:

1. **Compact Top Header (`.hud-top-bar`)**:
   - **Left Cluster**: Sanctuary Pet Switcher pill (`Slot 1/4: Aetheria [Rookie]`) + quick `+ Egg` button + **Attention Call Badge (`⚠️ CARE NEEDED`)** when active.
   - **Center Vitals Strip (`.live-vitals-strip`)**:
     - `🍖 FOOD` (Satiety %)
     - `⚡ NRG` (Energy % + `💤` indicator when sleeping)
     - `💖 HAP` (Happiness %)
     - `🧬 STAGE EPOCH` (Shows `Time Remaining` + `Projected Form` name, or pulses `✨ EVOLVE READY!`)
   - **Right Utility Cluster**: Compact icon buttons for `🔊 SFX`, `🎵 BGM`, `🗗 Pop-out`, `📌 Dock`, and `❓ Guide`.

2. **6-Button Bottom Action Dock (`.hud-dock`)**:
   - **`🍖 CARE`**: Opens a crisp visual Care Popover/Screen with 4 tactile cards: **Feed Protein Meat**, **Feed Agility Berry**, **Clean Habitat (`poopCount` badge)**, **Toggle Sleep Lights (`isSleeping`)**, and **Administer Medicine (`isSick` badge)**.
   - **`🥊 TRAIN`**: Opens the Training & Bonding Hub:
     - *Stage-Specific Activity* (Egg Warmth, Baby Nursery Peek-a-Boo/Lullaby/Crawl, Target Toss, Sparring, Cosmic Meditation)
     - *Heavy Bag Power Drill* (Timing minigame)
     - *Ancient Aether Forge* (Craft Stat Relics from Shards & Runes)
   - **`🧭 EXPLORE`**: Opens the Adventure & Arena Hub:
     - *Rogue-lite Dungeon Expeditions* (5 elemental zones, top-down dungeon crawl, Egg Carrier walks)
     - *Colosseum Arena* (Ranked NPC Challengers)
     - *P2P Prong Link* (WebRTC Peer code & QR duel)
   - **`🧬 EVOLVE`**: Opens the **Interactive Evolution Tree & Live Forecast** canvas screen (with `[✨ ASCEND NOW]` button when ready, or `[🔄 RETRY STAGE]` if in a failed mutant form).
   - **`📊 STATUS`**: Opens the **Visual Status & Quests Dashboard** (two-column card layout on canvas showing RPG Attributes, Diet/Weight, Care Mistakes, Bond XP bar, and Daily Bounties).
   - **`⚙️ SYSTEM`**: Opens the System Hub (Aether-Codex Bestiary, Cyber Boutique Shells/Shaders/Biomes, Sanctuary Slot Manager, Keymapper, Save Export/Import, and Dev Time Controls).

3. **Hardware A/B/C Triad**:
   - Compact retro button triad integrated cleanly at the bottom edge for keyboard/handheld-style navigation (`[A]` Cycle / Left, `[B]` Confirm / Action, `[C]` Back / Cancel).

---

## 6. File Architecture & Module Boundaries

- **`src/evolution.js` (NEW)**:
  - Pure declarative evolution rules engine and forecast calculator for all 113 species.
  - Exports `getSpeciesBranches(speciesId)`, `evaluateBranchRequirements(pet, branch)`, `getEvolutionForecast(pet)`, and `resolveNextEvolution(pet)`.
- **`src/pet.js` (MODIFY)**:
  - Replace dual random/catch-up decay with unified `advanceSimulation(elapsedMs)` using deterministic millisecond accumulators and long-term multi-month stage durations (`STAGE_EPOCHS_HOURS`).
  - Add active care time-bonus methods (`applyCareAcceleration(minutes)`).
  - Add `needsAttention` getter, 2-hour grace window before incrementing `careMistakes`, and `triggerEvolution()` for the Evolution Ceremony.
- **`src/creatures.js` (MODIFY)**:
  - Enrich species metadata and ensure every species from Stage 0 to Stage 4 has valid, balanced progression paths into all 113 species (fixing any orphaned species).
- **`src/renderer.js` (MODIFY)**:
  - Add `renderEvolutionTreeScreen(pet, forecast, selectedBranchIndex)` — draws the visual branching graph, clickable branch nodes, live trajectory badge, and requirement progress bars.
  - Add `renderEvolutionCeremony(ceremonyState)` — draws the animated evolution transformation and ascension summary card.
  - Add `renderStatusDashboard(pet, tabIndex)` — replaces the 13-line scrolling text dump with a clean visual RPG stat & quest card dashboard.
- **`src/main.js` & `src/style.css` (MODIFY)**:
  - Reorganize top bar and 6-button bottom dock (`CARE`, `TRAIN`, `EXPLORE`, `EVOLVE`, `STATUS`, `SYSTEM`).
  - Wire up `evolution_tree`, `evolution_ceremony`, and `status_dashboard` screen modes with full mouse/touch hitbox support and A/B/C button navigation.
  - Fix the 15-second heartbeat loop so evolution readiness triggers a visible toast/alert and ceremony rather than being silently ignored.
