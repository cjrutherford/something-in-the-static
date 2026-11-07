# Phase 6 / Objective 5 — Dungeon Verbs and Daily Retention

## Problems found

1. **Dungeon rooms repeated the same few verbs.** Forage, mine, chest, shrine,
   campfire, fountain and mystery covered the floor, but there was no trap or
   elite risk/reward beat.
2. **There was no daily habit loop.** Long stage epochs were the only retention
   mechanism, and nothing rewarded a player for returning on consecutive days.
3. **Motion tracking was hard to test.** The permission-gated accelerometer
   lived inside the expedition engine, so iOS behavior could only be checked by
   hand.

## Changes

### Trapped Hall (new room verb)

- A `trap` room presents a three-wire release puzzle.
- **Safe cut:** +2 Elemental Shards, +1 Ancient Rune, +20 Bond XP.
- **Wrong cut:** −12 HP, −6 Happiness, −2 lantern fuel.
- The room clears either way, so a trap is a real risk/reward decision rather
  than a dead end.

### Elite Arena (new room verb)

- An `elite` room spawns a stronger wild duel with a red aura and
  `ELITE — TAP TO ENGAGE` badge.
- Elites scale HP and ATK above normal wild encounters.
- Elites **cannot be pacified**; the player must fight or flee.
- Victory pays **8 Elemental Shards and 2 Ancient Runes** (boss pays 10/2,
  normal wild pays 5/1).

### Daily care streak

- Added persistent `careStreak: { days, lastDay, best }` to the save shape.
- The first care action of a new **local day** advances the streak.
- The same day is idempotent; a missed day resets the current streak to 1 while
  keeping the best record.
- Milestones:

| Day | Reward |
| ---: | --- |
| 3 | +2 Protein Meat, +2 Agility Berries |
| 7 | +3 Elemental Shards, +1 Ancient Rune |
| 14 | +6 Elemental Shards, +2 Ancient Runes |
| 30 | +10 Elemental Shards, +4 Ancient Runes, +4 Meat, +4 Berries |

- The care hub shows `🔥 Nd streak`; the status panel shows the same record.
- A new day raises a toast:
  `🔥 Day 3 care streak! Best: 3 days · +2 Meat, +2 Berries`.
- Streak values are sanitized on import and clamped against hostile saves.

### Supporting extraction

- `src/motion.js` now owns the permission-gated accelerometer and stride
  detection. The expedition engine delegates to it, and the iOS prompt path is
  covered by unit tests.

## Evidence

### New room verbs

![Trap and elite rooms](/tmp/opencode/compare/phase6_objective5_rooms.png)

### Daily care streak

![Daily care streak](/tmp/opencode/compare/phase6_objective5_streak.png)

### Automated coverage

- `tests/dungeon.test.js`
  - trap puzzle exists and pays the safe release,
  - a wrong cut costs HP, happiness and lantern fuel,
  - elite rooms force a stronger duel and reject pacification.
- `tests/streak.test.js`
  - same-day idempotence,
  - consecutive-day advance,
  - missed-day reset with best preserved,
  - 3-day and 7-day milestone rewards paid once,
  - real care action records the day,
  - serialization, sanitization and hostile-value clamping.
- `tests/motion.test.js`
  - unsupported environment,
  - non-iOS immediate attach,
  - stride cooldown,
  - iOS permission gate,
  - denied/throwing permission requests.

## Gate

- `node scripts/lint.mjs` — pass
- `node --test tests/*.test.js` — **117/117**
- `node scripts/e2e.mjs` — **8/8**, 0 failures, 0 runtime exceptions
- `node scripts/smoke.mjs` — pass
- `node scripts/visual.mjs` — 4/4 (care baseline refreshed)
- `node scripts/canvas-visual.mjs` — 3/3
- root PWA check — **14/14**
- subpath PWA check — **14/14**

## Score impact

| Dimension | Before | After | Δ |
| --- | ---: | ---: | ---: |
| UX & clarity | 9.3 | 9.3 | — |
| Mechanics & balance | 9.0 | 9.2 | +0.2 |
| Deployment | 8.8 | 8.8 | — |
| Portability | 8.1 | 8.1 | — |
| **Product composite** | **8.9** | **9.0** | **+0.1** |

Engineering/verification remains around **9.6**.

## Remaining content gaps

- Combat is still a short attack/special loop; elite stats add difficulty, not
  new tactical choices.
- Training still reuses a small set of timing/choice minigames.
- The streak rewards supplies and shards, but there is no stage milestone
  celebration track yet.
- Real-device streak and motion behavior still needs an iOS/Android pass.
- More room verbs (locked vaults, merchants, curses) would broaden the floor
  loop further.
