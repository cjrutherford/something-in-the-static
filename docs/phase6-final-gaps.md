# Phase 6 — Final Gap Slices

Two slices close the remaining product gaps: long-term stage pacing and the
last training/combat depth items.

## Slice 1 — Stage milestones and pacing

### Problem

The 35-day Rookie and 90-day Champion epochs had no intermediate payoff. The
only visible milestone was the final evolution, so long stretches felt like
waiting rather than progress.

### Changes

- Added persistent `stageMilestones: { stageStartedAt, claimed[] }` to the save.
- Added rewards at **25 / 50 / 75 / 100%** of each stage epoch:

| Progress | Reward |
| ---: | --- |
| 25% | +2 Protein Meat, +2 Agility Berries, +10 Bond XP |
| 50% | +3 Elemental Shards, +1 Ancient Rune, +20 Bond XP |
| 75% | +5 Elemental Shards, +2 Ancient Runes, +30 Bond XP |
| 100% | +8 Shards, +3 Runes, +3 Meat, +3 Berries, +50 Bond XP |

- Milestones are granted once per stage, on `tick()`, fast-forward, or a
  catch-up constructor pass. They reset when the stage changes or a failed
  stage rewinds.
- The status dashboard now has a **STAGE MILESTONES** track with claimed /
  next / locked chips and the next reward.
- The live epoch meter title reports the next milestone.
- A toast announces milestone crossings; multiple catch-up crossings are
  reported together.
- Claimed values are sanitized against hostile saves.

### Evidence

![Stage milestones and pacing](/tmp/opencode/compare/phase6_slice1_milestones.png)

### Tests

`tests/milestones.test.js`:

- 25% grants once and does not repeat,
- a single catch-up can grant 25/50/75/100 together,
- state reports progress and the first unclaimed milestone,
- a new stage cannot claim old milestones,
- persistence and hostile claim filtering.

## Slice 2 — Training mastery and enraged phase

### Training mastery

- Added persistent `drillMastery` for Guard and Combo:
  `{ best, runs, rank }`.
- Rank thresholds: 1 = BRONZE, 2 = SILVER, 3 = GOLD.
- The TRAIN hub cards show the rank badge and `Best X/3 · N runs`.
- Both drill scenes show `MASTERY <rank> · BEST X/3`.
- Finishing a drill updates the best score, run count and rank, and the toast
  includes the resulting rank.
- Values are sanitized on import; a lower later run never demotes the rank.

### Enraged phase

- When the rival drops below **35% HP**, it enrages once.
- Enraged attacks deal **+25% damage**.
- The intent cycle accelerates to:
  `attack → heavy → hex → attack → brace → heavy`.
- HUD shows a red aura and `🔥 ENRAGED` tag on the rival.
- Enrage is one-way and persisted in the battle state.

### Evidence

![Training mastery](/tmp/opencode/compare/phase6_slice2_mastery.png)

![Enraged phase](/tmp/opencode/compare/phase6_slice2_enraged.png)

### Tests

- `tests/training_mastery.test.js` — rank tiers, best/run persistence, no
  demotion, hostile score clamping.
- `tests/battle.test.js` — enrage trigger, accelerated cycle, +25% damage.
- Existing battle, milestone, dungeon, streak and UI tests remain green.

## Gate

- `node scripts/lint.mjs` — pass
- `node --test tests/*.test.js` — **142/142**
- `node scripts/e2e.mjs` — **8/8**, 0 failures, 0 runtime exceptions
- `node scripts/smoke.mjs` — pass
- `node scripts/visual.mjs` — 4/4
- `node scripts/canvas-visual.mjs` — 3/3
- root PWA check — **14/14**
- subpath PWA check — **14/14**

## Score impact

| Dimension | Before | After | Δ |
| --- | ---: | ---: | ---: |
| UX & clarity | 9.5 | 9.6 | +0.1 |
| Mechanics & balance | 9.5 | 9.6 | +0.1 |
| Deployment | 8.8 | 8.8 | — |
| Portability | 8.1 | 8.1 | — |
| **Product composite** | **9.2** | **9.3** | **+0.1** |

Engineering/verification remains around **9.6**.

## Remaining gaps

- Real iOS/Android and screen-reader sign-off is still manual.
- Native shells are not packaged; P2P identity is still an allowlist.
- Multi-tab saves use a conflict guard, not a transactional merge.
- More enemy patterns, cleanses and multi-stage bosses would deepen combat
  further.
- Training has two ranked verbs, but long-term mastery rewards beyond ranks are
  still open.
