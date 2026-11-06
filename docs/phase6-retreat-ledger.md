# Phase 6 / Objective 2 — Retreat Penalty and the Single Loot Ledger

## Problem

Two related defects made the risk/reward loop dishonest:

1. `retreatRun()` calculated a "kept" half for the reward card, but the loot had
   already been written straight into `pet.inventory`. Nothing was removed, so a
   retreat or guardian loss was free.
2. `lootCollected` and `pet.inventory` were updated independently in every reward
   path. Any future change to one could silently drift from the other.

## Changes

### One ledger

`ExpeditionEngine` now owns the only loot write path:

```js
addLoot(kind, amount)     // run totals + carried inventory
removeLoot(kind, amount)  // removes at most what this run collected
```

`LOOT_INVENTORY_KEYS` maps the summary names to inventory keys:

| Ledger | Inventory |
| --- | --- |
| `shards` | `elementalShards` |
| `runes` | `ancientRunes` |
| `meat` | `meat` |
| `berries` | `energyBerries` |

All reward paths now call `addLoot`: shrine, chest, mystery rift, forage, mine,
legacy node resolvers, and the battle callback in `src/main.js`.

### A real retreat penalty

- **Kept:** half of run shards (floored), half of run runes (floored), and all
  provisions already gathered.
- **Lost:** the other half of run shards and runes.
- **Deducted:** the lost half is removed from `pet.inventory`, not just the
  summary.
- **Protected:** `removeLoot` never removes more than the current run collected,
  so carried-in stock is safe.
- `lootCollected` is replaced with the kept totals and the dungeon map is
  cleared when the run ends.

The retreat card now shows both sides of the trade: salvaged shards/runes, kept
provisions, and red `Shards Lost` / `Runes Lost` rows. The reward card grows
with its row count so the dismiss button never overlaps loot rows.

Extraction is unchanged in intent: it ends the run and keeps the full haul.

## Tests

`tests/dungeon.test.js` adds coverage for:

- ledger and inventory stay in sync for every mapped kind,
- unknown kinds and non-positive amounts are ignored,
- retreat keeps half and deducts the lost half,
- guardian loss deducts the unbanked half,
- carried-in inventory is preserved,
- a zero-loot retreat cannot make inventory negative,
- extraction keeps the full haul.

The suite is now **100/100 passing**.

## Evidence

Seeded state before retreat:

- carried inventory: 20 shards / 10 runes / 6 meat / 6 berries
- run gains: 10 shards / 4 runes / 2 meat / 2 berries
- in-run inventory: 30 shards / 14 runes / 8 meat / 8 berries

| Result | Before | After |
| --- | ---: | ---: |
| Shards after retreat | 30 | **25** |
| Runes after retreat | 14 | **12** |
| Ledger shards | 10 | **5** |
| Ledger runes | 4 | **2** |
| Provisions | 8 / 8 | 8 / 8 |
| Card rows | 2 salvaged | 5 (salvaged, kept, lost) |

Screenshots:

- `/tmp/opencode/compare/phase6_objective2_retreat.png`
- `/tmp/opencode/compare/phase6_objective2_inventory.png`

## Verification

- `node scripts/lint.mjs` — pass
- `node --test tests/*.test.js` — 100/100
- `node scripts/e2e.mjs` — 0 failures, 0 runtime exceptions
- `node scripts/smoke.mjs` — pass
