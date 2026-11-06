# Phase 5 — Warden Dungeon & Release Readiness

## Why the dungeon changed

The original expedition offered a 4×4 map but resolved a whole floor on one room
interaction, then silently created a new map. The map read as decoration, the
objective was invisible, and the guardian could be skipped entirely.

Phase 5 makes the floor the unit of play.

## Dungeon loop

1. Enter a zone's Warden Dungeon.
2. Explore the 4×4 fog-of-war floor with WASD/arrow keys or door clicks.
3. Find the **Warden Sigil Vault**. The sigil puzzle can be retried; a failed
   cast does not clear the vault.
4. Claiming the sigil unseals the guardian room.
5. Defeat the guardian in a forced duel. Defeat ejects the run with half loot.
6. At the open stairs, choose:
   - **Descend** for another, deeper floor and a refilled lantern.
   - **Extract** to end the run and keep the full haul.
7. Clear the final floor to extract automatically.

## Readable HUD

The dungeon canvas now shows:

- Zone, floor number, and the current objective.
- A lantern meter (12 fuel per floor; movement drains it; campfires/springs refill it).
- Loot counters and sigil state.
- A fog-of-war minimap with `★` sigil and `♛` guardian markers.
- A room-name banner, door labels, interaction badge and bottom command panel.
- Explicit `SEALED — SIGIL REQUIRED`, `DESCEND`, and `EXTRACT` states.

## Mechanics

- **Lantern fuel** creates route tension. At zero fuel each step costs 2 energy
  and 1 happiness.
- **One-time rooms** resolve in place; they no longer advance the floor.
- **Campfires/springs** restore fuel (and fountain fully restores).
- **Guardian gate** blocks entry until the sigil is claimed.
- **Boss loss** retreats with half shards/runes rather than teleporting to a new
  floor.
- **Early extraction** is a real risk/reward choice.
- **Battle wins** clear the room; non-boss encounters can still be avoided.

## Controls

| Action | Keyboard |
| --- | --- |
| Move | WASD / arrow keys |
| Interact / descend | E / Enter / B / Space |
| Solve puzzle choice | 1–4 / A–C |
| Extract after guardian | X |
| Retreat from dungeon | C / Escape → confirm |

## Release readiness

- Added `scripts/lint.mjs` dependency-free policy checks:
  native dialogs, `eval`, source-size budgets, required release artifacts,
  script presence, JS/CSS bundle budgets.
- Added `.github/workflows/ci.yml`: `npm ci`, lint, unit tests, production build,
  startup smoke, E2E, PWA/offline checks on Node 22.
- Added 6 dungeon tests for sigil/boss/floor/retreat/extraction invariants.

## Verification

```bash
node --test tests/*.test.js
node scripts/lint.mjs
node scripts/e2e.mjs
node scripts/canvas-visual.mjs
```

The final Phase 5 gate is recorded in the session report; expected totals are
93 unit tests, 7 E2E flows, 14 PWA checks, 4 HUD scenes, 3 canvas scenes, 89
device checks and 7 save-cycle steps.

## Remaining risks

- Real device/screen-reader sign-off is still manual.
- The dungeon balance is intentional but not yet tuned against long-player data.
- Canvas baselines are Chrome/Linux/DPR-sensitive.
- P2P trust remains an allowlist, not cryptographic identity.
- `main.js` is still the largest coordinator; the next extraction is per-screen
  controllers rather than more view markup.
