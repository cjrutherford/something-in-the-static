# Phase 6 / Objective 1 — Consumable Food Economy

## Problem

`feedMeat()` and `feedSnack()` increased satiety/energy/happiness but never
decremented `inventory.meat` or `inventory.energyBerries`. The care hub showed
`x6`, but the stock never fell. This made food infinite, made diet-based
evolution branches farmable, and made dungeon food loot meaningless.

## Changes

- `Pet.feedMeat()` consumes **1 Protein Meat** only on a successful feed.
- `Pet.feedSnack()` consumes **1 Agility Berry** only on a successful feed.
- Feeding with zero stock is refused before any stat changes.
- The care hub and desklet/bubble handlers now distinguish:
  - out of stock,
  - asleep,
  - already full,
  - successful feed with the remaining count in the toast.
- Daily reset grants **+4 Protein Meat and +4 Agility Berries** (capped at 99),
  and queues a one-time `📦 Daily supply drop` toast so a player cannot soft-lock
  with an empty pantry.
- Dungeon forage, quest rewards and existing inventory remain valid supply
  sources.

## Tests

- Feed consumes inventory and refuses at zero.
- Failed feeds do not consume stock.
- Daily reset grants the supply drop once, not on every tick.
- E2E Konfabulator feed now asserts meat decreases by exactly one.
- Soak/save fixtures explicitly restock to isolate lifecycle behavior from the
  new economy.

## Evidence

- Care hub: Protein Meat `x6 → x5`, Satiety `80% → 100%`, weight `5g → 7g`.
- Toast: `Fed Protein Meat! (5 left, +30% Satiety)`.
- Focused gate: lint pass, **95/95 tests**, E2E 0 failures, smoke pass.

## Remaining work in this improvement plan

- Make retreat/defeat actually remove unbanked loot.
- Reconcile `lootCollected` with `pet.inventory`.
- Then deployment/base-path, UX trust, and portability items.
