# Slice 3: Lore & Secrets Loop — Design Spec

Date: 2026-12-22
Status: Approved for execution
Part of 6-slice roadmap:
1. UI Usability & Layout Audit *(completed)*
2. First-Pet Guidance *(completed)*
3. **Lore & Secrets Loop** *(this spec)*
4. In-App Update Notifications
5. Reaching Existing Users on Older Versions
6. Web & Desktop Pop-Out Parity

---

## Problem Statement

Today, most of *Something in the Static*'s lore is tucked away inside collapsible `<details>` sections in Signal Codex, and everyday gameplay loops (care, evolution, training drills, circadian time-of-day, dungeon rifts/campfires/befriending, and multi-pet visits) rarely surface new story beats or mysteries. Once a player finishes basic care, the experience risks feeling like a complex keychain instead of a living mystery worth returning to unlock.

## Goals & Non-Goals

### Goals
- Turn everyday gameplay actions into a **curiosity-driven mystery loop**:
  - **6 Multi-Clue Mystery Threads** (3 clues each = 18 clues + 6 synthesized revelations) spanning everyday care, time-of-day/host telemetry, drill mastery, evolution stages, sill finds/multi-pet visits, and dungeon anomalies/rifts.
  - **Interactive "Static Intercept" encounters**: atmospheric in-game signal cards (never native dialogs) triggered organically during play (e.g., visiting at Night/Dawn, earning drill mastery, hatching/evolving, forging a relic, befriending a wild beast, resting at a dungeon campfire, solving a Spacetime Rift). Each intercept offers 2 meaningful caretaker choices that log a clue and hint at where to look next.
  - **Complete 6-Zone Warden Dossiers & Seventh-Frequency Archive** inside Signal Codex alongside a new **"🔎 Mysteries & Signals"** archive showing progress (`2/3 clues`), cryptic next-lead hints for locked clues, and unlocked revelations.
  - **Visible curiosity cue**: subtle unread discovery badge on `SYSTEM` / Signal Codex when new mysteries, clues, or dossiers are waiting to be read.
- Strictly preserve **all world invariants**:
  - The 3 egg-origin theories (`signal-bloom`, `warden-seeding`, `drift-confluence`) remain equal-weight and unconfirmed (no text uses `confirmed`, `proven`, or `canon`).
  - `DRAGON` stays a lineage label; `BIOHAZARD` stays a cross-family anomaly.
  - All lore is additive and permanent; never gates evolution or expires.
  - Existing `tests/journal.test.js` and `tests/lore.test.js` contracts stay green.
- Respect `scripts/lint.mjs` budgets:
  - Reclaim ~50 lines from `src/main.js` by moving `codexDrawerMarkup` into `src/ui/codex_view.js`.
  - Keep `src/style.css` untouched (put new styles in `src/ui/lore_loop.css`).
  - Lazy-load the prose-heavy mystery archive & encounter copy (`src/lore/mystery_data.js`) via dynamic `import()` so `dist/assets/index-*.js` stays comfortably under 600 KiB!

### Non-Goals
- Changing core evolution recipes, combat balance, or sync snapshot schema version (`schema: 1`).
- Adding external network calls (Slice 4).

---

## Architecture & Component Design

### 1. Bounded Lore Persistence (`src/season_records.js`)
- Increase `MAX_KEYS` from `64` to `256` so `pet.seasonRecords.lore` can hold all existing keys (`sigil-*`, `echo-*`, `inscription-*`, `far-harmonics`, `harmonic-lullaby`) plus all new clue keys (`clue-*`), mystery synthesis keys (`mystery-*`), and intercept keys (`intercept-*`) without ever dropping records or bumping `snapshot.schema`.
- All IDs match `ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/` and values are strictly `true`, keeping `safeTree` and legacy save compatibility 100% intact.

### 2. Pure Mystery Engine & Lazy Lore Content (`src/mysteries.js` + `src/lore/mystery_data.js`)
- **`src/mysteries.js` (tiny, eager, zero heavy prose, unit-testable in Node):**
  - Compact structural manifest `MYSTERY_META` (6 threads × 3 clue IDs + lightweight trigger predicates over `(pet, ctx)`):
    1. `the-quiet-window` (*The Quiet Window*): triggered by care/circadian moments (`clue-night-watch` at dusk/night, `clue-steady-hands` on 3+ care streak or Trust Repair/heal, `clue-lamp-echo` on first sill find or lullaby).
    2. `resonance-and-rhythm` (*Resonance & Rhythm*): triggered by training & bonding (`clue-drill-pulse` on any Guard/Combo drill run, `clue-mastery-mark` on Silver/Gold mastery or 3+ trainings, `clue-echo-memory` on sharing 2+ sill finds or a 3+ note call-and-response).
    3. `the-seventh-trace` (*The Seventh Trace*): triggered by Bio-Hazard & anomaly observations (`clue-rift-static` on solving a Dungeon Spacetime Rift, `clue-wild-truce` on befriending a wild beast or healing sickness, `clue-sigil-hum` on claiming any Warden Sigil).
    4. `shells-in-the-current` (*Shells in the Current*): explores the Drift & evolution without confirming any origin theory (`clue-first-molt` on reaching Stage 2+, `clue-forged-resonance` on forging a relic or reaching Stage 3+, `clue-two-windows` on raising 2+ companions or friend visit).
    5. `notes-between-walls` (*Notes Between Walls*): triggered by dungeon exploration (`clue-campfire-whisper` on resting at a dungeon campfire or fountain, `clue-wall-script` on recovering any wall inscription, `clue-warden-pause` on defeating any Warden).
    6. `the-third-note` (*The Third Note*): late-game synthesis (`clue-deep-descent` on reaching floor 3+ or extracting with runes, `clue-three-wardens` on defeating 2+ distinct Wardens or Prism Reach, `clue-six-treasures` on sharing 4+ sill finds or completing a season challenge).
  - Exports:
    - `evaluateMysteries(pet, ctx)` → evaluates all clue predicates & event triggers, unlocks new `clue-*` IDs via `pet.unlockLore()`, automatically unlocks `mystery-<threadId>` when all 3 clues of a thread are unlocked, and returns `{ newClues, newMysteries }`.
    - `mysteryProgress(pet)` → returns per-thread counts, unlocked clue IDs, next locked clue ID, and total unlocked/remaining counts.
    - `unreadMysteryCount(pet, seenIds)` → counts unlocked clues/mysteries not yet viewed in Codex.
    - `loadMysteryCatalog()` → dynamically imports `./lore/mystery_data.js` (Vite code-splits all prose into a lazy chunk!).
- **`src/lore/mystery_data.js` (lazy-loaded prose & choices):**
  - Rich field-journal prose for every thread (`title`, `subtitle`, `revelation`), every clue (`title`, `leadHint` for locked state, `interceptPrompt`, `choices` [2 meaningful caretaker replies with tailored responses], `journalNote`), and all 6 Warden Dossiers + remaining Seventh-Frequency field notes.
  - Zero prose may contain `/confirmed|proven|canon/i` (enforced by unit test!).

### 3. Dungeon Room Lore Hooks (`src/dungeon_riddles.js` + `src/adventure.js`)
- Add `resolveRoomLore(pet, zoneId, roomType)` in `src/dungeon_riddles.js` returning optional atmospheric lore text & unlocking appropriate `clue-*` / inscription keys on:
  - Spacetime Rift (`mystery`) clean solves → unlocks `clue-rift-static` + zone inscription if available.
  - Campfire (`campfire`) / Fountain (`fountain`) rest → unlocks `clue-campfire-whisper` with an atmospheric campfire note.
  - Befriending a wild beast (`befriendEncounter`) → unlocks `clue-wild-truce` with an observation about the wild creature pausing to listen.
- Wire into `src/adventure.js` cleanly in <= 8 lines (staying under its 1090-line budget).

### 4. In-Game Static Intercept Cards & Signal Codex Mysteries UI (`src/ui/codex_view.js`, `src/ui/lore_loop.js`, `src/ui/lore_loop.css`)
- **Extract Codex drawer into `src/ui/codex_view.js`:** Move `menu_codex` markup out of `src/main.js` into `codexDrawerMarkup(...)`, reclaiming ~50 lines in `src/main.js`, and add a collapsible **"🔎 Mysteries & Static Intercepts"** archive section (hydrated asynchronously from `loadMysteryCatalog()` so heavy prose stays lazy-loaded!).
- **Static Intercept Controller (`src/ui/lore_loop.js` + `src/ui/lore_loop.css`):**
  - Listens quietly to gameplay moments (pet actions, circadian check on return, evolution, drill completions, sill shares, dungeon events) via `check(event)` — rate-limited so players see at most one interactive Intercept card at a natural pause in sanctuary mode (never interrupting mid-dungeon, mid-battle, mid-drill, or during onboarding Chapter I!).
  - Displays an in-game retro **Static Intercept** modal card (using `activateModal`) with the clue's atmospheric observation + 2 caretaker response buttons, recording the clue, awarding a small bond/curiosity resonance chime, and surfacing a **"🔎 Mystery Solved"** celebration card whenever a 3rd clue completes a thread!
  - Adds a clean unread counter badge on `#dockBtnSystem` (using existing `.dock-badge` styling) when unread mysteries/clues wait in Signal Codex, clearing it when the player opens Signal Codex.
