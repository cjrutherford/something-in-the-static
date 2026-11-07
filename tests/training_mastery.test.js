// Training mastery rank and persistence math.
import test from 'node:test';
import assert from 'node:assert/strict';

import { createDrillMastery, rankForScore, updateDrillMastery } from '../src/training_mastery.js';

test('rank tiers match the three-point drill scale', () => {
  assert.equal(rankForScore(0), 'NONE');
  assert.equal(rankForScore(1), 'BRONZE');
  assert.equal(rankForScore(2), 'SILVER');
  assert.equal(rankForScore(3), 'GOLD');
  assert.equal(rankForScore(99), 'GOLD');
});

test('mastery keeps the best score, counts runs and never demotes', () => {
  let mastery = createDrillMastery();
  mastery = updateDrillMastery(mastery, 'guard', 3);
  assert.deepEqual(mastery.guard, { best: 3, runs: 1, rank: 'GOLD' });

  mastery = updateDrillMastery(mastery, 'guard', 1);
  assert.deepEqual(mastery.guard, { best: 3, runs: 2, rank: 'GOLD' });

  mastery = updateDrillMastery(mastery, 'combo', 2);
  assert.deepEqual(mastery.combo, { best: 2, runs: 1, rank: 'SILVER' });
  assert.equal(mastery.guard.best, 3, 'the other drill is untouched');
});

test('hostile scores are clamped into the drill scale', () => {
  let mastery = createDrillMastery();
  mastery = updateDrillMastery(mastery, 'combo', 1e999);
  assert.deepEqual(mastery.combo, { best: 3, runs: 1, rank: 'GOLD' });

  mastery = updateDrillMastery(mastery, 'guard', -20);
  assert.deepEqual(mastery.guard, { best: 0, runs: 1, rank: 'NONE' });
});
