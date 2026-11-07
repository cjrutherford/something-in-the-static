# Phase 6 / Objective 6 — Combat Depth and Training Variety

## Problems found

1. **Combat was a two-button loop.** Attack or special, with a random rival
   action and no defensive decision.
2. **Specials had no cost.** The special was always available, so there was no
   reason to choose a basic attack.
3. **Enemy turns were invisible.** The player could not read a heavy hit or
   prepare for it.
4. **Training reused one timing meter.** The TRAIN hub offered bonding, a power
   drill, target toss, forge, nursery and meditation, but no second
   combat-oriented verb.
5. **The battle HP bars sat under the top HUD**, and there were no on-canvas
   action controls for touch players.

## Changes

### Focus economy

- Battles start with **1 Focus**.
- **Attack:** +1 Focus, normal damage.
- **Guard:** +2 Focus and reduces the next incoming hit by **65%**.
- **Special:** costs **3 Focus** and deals 1.5× damage.
- A special without 3 Focus is rejected with a clear message and does not
  advance the turn.

### Telegraphed heavy strikes

- After three rival attacks, the rival telegraphs **CHARGING**.
- The next rival turn deals no damage and sets **HEAVY STRIKE INCOMING**.
- The following turn is a 1.7× heavy strike; guarding blunts it by 65%.
- The HUD shows the current intent, a red/amber aura around the rival, and the
  battle log announces each phase.

### Battle HUD and controls

- HP bars moved below the DOM top bar.
- Added a three-pip **FOCUS** row and `SPECIAL READY` state.
- Added four on-canvas action chips with real hitboxes:
  - `[B] ATTACK`
  - `[A] SPECIAL 3/3`
  - `[G] GUARD`
  - `[C] FLEE`
- Keyboard `G` guards; the existing A/B/C triad still works.
- Guard draws a shield aura around the player.
- The accessibility battle description now includes the guard and Focus rules.

### Follow-up — intent variety

The rival cycle is now:

`attack → hex → attack → charge → heavy → brace`

- **Hex:** applies a two-turn **Burn** unless the player guards. Burn deals
  4% max HP at the end of each turn.
- **Brace:** the rival takes 50% less damage from the next damaging hit. The
  stance persists through a guard, so the player can build Focus instead of
  wasting a special into the brace.
- The HUD shows `HEX INCOMING`, `BURN n`, `BRACE INCOMING`, and a `BRACED` tag.
- Guarding the hex prevents the burn; guarding the heavy strike still reduces
  the hit by 65%.

![Combat intent variety](/tmp/opencode/compare/phase6_objective7_combat.png)

### Combo Sequence Drill

A second training verb for recall and attention:

- Three rounds. Each shows a sequence of 3, 4, then 5 elemental runes.
- The player repeats the sequence with keys 1–4 or by tapping the rune buttons.
- A wrong rune breaks the round; the drill moves on rather than stalling.
- Rewards:
  - **3/3 cleared:** +3 SPI, +1 SPD, +20 Discipline, +40 Bond XP, −20m epoch.
  - **2/3:** +2 SPI, +10 Discipline, +25 Bond XP, −10m epoch.
  - **1/3:** +1 SPI, +5 Discipline, +10 Bond XP, −5m epoch.
  - **0/3:** +5 Bond XP.
- Uses a pure `ComboDrill` state module and `src/training_drills.js` controller
  so the timers and scoring stay out of `main.js`.

![Combo sequence drill](/tmp/opencode/compare/phase6_objective7_training.png)

### Guard Timing Drill

- New TRAIN hub card: **GUARD TIMING DRILL**.
- Three rounds; a marker sweeps a bar and the player presses A/B or taps inside
  the green window.
- Scoring:
  - **3/3:** +2 DEF, +1 SPI, +20 Discipline, +40 Bond XP, −20m epoch.
  - **2/3:** +1 DEF, +10 Discipline, +25 Bond XP, −10m epoch.
  - **0–1/3:** +5 Discipline, +10 Bond XP, −5m epoch.
- The drill uses the same read-and-react language as the battle telegraph.
- Exiting with C cancels the drill without a reward.
- The drill state is a pure `GuardDrill` module, tested without a canvas.

### Supporting extraction

- Battle and guard-drill rendering moved to `src/render/combat.js`, keeping the
  main renderer under its size budget.

## Evidence

### Combat HUD

![Combat depth before and after](/tmp/opencode/compare/phase6_objective6_battle.png)

- Before: HP bars only, partly under the top bar.
- After: Focus pips, heavy-strike telegraph, guard/attack/special/flee chips,
  and HP bars below the HUD.

### Training hub

![Training variety before and after](/tmp/opencode/compare/phase6_objective6_training.png)

- Before: six cards, one timing drill.
- After: Guard Timing Drill added as a combat-oriented verb.

### Guard Timing Drill

![Guard drill incoming and perfect](/tmp/opencode/compare/phase6_objective6_guard.png)

## Automated coverage

- `tests/battle.test.js`
  - attacks build Focus,
  - specials spend 3 and are blocked at 0,
  - guard builds 2 and reduces damage,
  - the rival telegraphs charge → heavy,
  - guarding the heavy strike reduces the loss versus an unguarded control.
- `tests/guard_drill.test.js`
  - perfect and mistimed presses,
  - automatic miss at the end of the bar,
  - three-round completion and stop,
  - reward tiers.
- `tests/motion.test.js` and the existing dungeon/streak tests remain green.

## Gate

- `node scripts/lint.mjs` — pass
- `node --test tests/*.test.js` — **132/132**
- `node scripts/e2e.mjs` — **8/8**, 0 failures, 0 runtime exceptions
- `node scripts/smoke.mjs` — pass
- `node scripts/visual.mjs` — 4/4
- `node scripts/canvas-visual.mjs` — 3/3
- root PWA check — **14/14**
- subpath PWA check — **14/14**

## Score impact

| Dimension | Before | After | Δ |
| --- | ---: | ---: | ---: |
| UX & clarity | 9.3 | 9.5 | +0.2 |
| Mechanics & balance | 9.2 | 9.5 | +0.3 |
| Deployment | 8.8 | 8.8 | — |
| Portability | 8.1 | 8.1 | — |
| **Product composite** | **9.0** | **9.2** | **+0.2** |

Engineering/verification remains around **9.6**.

## Remaining gaps

- Combat has one deterministic intent cycle. More patterns, cleanses, elemental
  reactions and multi-stage bosses would add further depth.
- Training now has two new verbs, but long-term progression and activity
  mastery tracks are still thin.
- Stage milestone celebrations and long-term pacing are unchanged.
- Real-device iOS/Android and screen-reader sign-off remains manual.
- Native shells, P2P identity and transactional multi-tab merge remain open.
