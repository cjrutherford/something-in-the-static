# Guided first egg, tutorial and story spine: design

Status: draft for the next slice. The 64×64 sprite pass lands first.

## Goals
- New players learn every core mechanic by doing it, not by reading four pages of text.
- The story leads: the Static, the Drift, the window, the Wardens. Each mechanic is introduced as a moment in that story.
- Nothing blocks play. Per AGENTS.md: no native dialogs; feedback is canvas/HUD toasts, chimes and in-game modal cards.
- The three egg-origin accounts stay unconfirmed (lore.js invariant).

## Three layers

### 1. Prologue (story opening, about 45 s, skippable)
Plays after `chooseStart()` resolves and before the arrival card. Four full-screen pixel panels drawn on the canvas with the new sprites, with captions in the field-journal voice:
1. **The Static.** Signal snow and a faint rhythm. "There is a layer under everything, and it is never quiet."
2. **The Drift.** Currents carry glints through the snow. "Things travel in it. Weather. Voices. Sometimes, shells."
3. **The window.** A sanctuary window and a lamp. "I keep a window open onto it. I am not the first to do this."
4. **Driftfall.** The player's actual rolled egg (from `welcomeEgg()`) settles against the glass, using that egg's `arrivals` line from journal.js.

Tap or Space advances, Skip jumps to panel 4, and reduced motion swaps animations for fades. It can be replayed from Codex → "The first night".

### 2. Guided first steps: Chapter I, "Driftfall"
This is a quest chain, one step at a time. Each step does three things:
- shows a **coach mark**: a pulsing pixel bracket around the real UI target, plus a one-line caption card near it (non-modal; Esc hides it until the next step);
- completes when the player **does the action** (we listen for the existing pet and engine events);
- ends with a journal-voice line, a chime, and a toast. Where it fits, a journal entry is unlocked.

| # | Step | Target | Teaches | Completes on |
|---|------|--------|---------|--------------|
| 1 | Warm the shell | the egg on canvas | tapping the pet | 3 × `warmEgg()` |
| 2 | Give it a name | rename modal | naming | rename saved (skippable: keeps the default) |
| 3 | The first epoch | First Light pill / timer | life stages, real-time epochs, the one-time First Light | hatch (First Light or timer) |
| 4 | First meal | CARE → feed | hunger bar | `feedMeat()` |
| 5 | Keep the nest clean | CARE → clean | hygiene, sickness | `cleanPoop()`. If there's no mess yet, a starter mess spawns. |
| 6 | Lights low | CARE → lights | sleep, slowed decay | lights toggled off |
| 7 | A game together | play / nursery game | happiness, bonding | one nursery game |

When steps 1–7 are done, Chapter I closes with a chapter card and Chapter II unlocks in the ledger.

### 3. Caretaker's Ledger: chapters and checklist
A drawer (Codex tab and a small HUD badge) that lists story chapters. Each item has a hint, and completion is read from data the save already stores, so existing players get credit retroactively.

- **Chapter II, The Window:** first sill find (the call-and-response memory game), first training drill, the evolution screen, a 3-day care streak.
- **Chapter III, Into the Static:** first expedition, first solved puzzle room (riddles), first inscription, first battle win.
- **Chapter IV, The Wardens:** claim a Warden Sigil, defeat a Warden, recover a dossier.
- **Chapter V, The Far Harmonics:** the season challenge and the Prism Reach note.
- **Side items:** Driftfall scan / second slot, pop-out companion (widget or bubble), friends / P2P visit, Colosseum sparring.

Every chapter opens with a short chapter card (pixel illustration plus 2–3 lines). Each chapter's first item is coach-marked like Chapter I; the rest stay as hints only.

## Data and persistence
- New `onboarding` record in storage: `{ prologueSeen, chapter, steps: {id: true}, ledgerSeen }`.
- It's a sanctuary-wide record, not per pet. It must be added to the sync snapshot schema (`src/sync/snapshot.js` validates settings keys strictly) and to the merge rules.
- Migration: if `TUTORIAL_SEEN` is true, set `prologueSeen` and mark Chapter I complete. Ledger items are derived from stats.
- Pure module `src/onboarding.js` handles the step definitions, completion predicates and progression; tests run in node. UI goes in `src/ui/coach.js` (coach marks) and `src/ui/ledger.js`. The prologue renderer goes in `src/render/prologue.js`.
- The old `TUTORIAL_STEPS` text pages become a "Field manual" reference in SYSTEM, reachable but never forced.

## Accessibility
- Coach captions use `role="status"`. Targets get focus when a step starts. Keyboard paths (A/B/X, Space) are named in the caption.
- Reduced motion: no pulsing, static brackets.
- Prologue captions are real text (screen-reader readable) under the canvas.

## Tests
- `onboarding.test.js`: progression order; each predicate; migration for existing saves; ledger derivation from stats; chapter unlocks.
- Sync snapshot round-trip including `onboarding`.
- `renderer_views` smoke: the prologue renders each panel without throwing.
