// Guard timing drill round flow, scoring and reward tiers.
import test from 'node:test';
import assert from 'node:assert/strict';

import { GuardDrill, guardDrillReward } from '../src/guard_drill.js';

test('a press inside the window scores a perfect guard', () => {
  const drill = new GuardDrill();
  assert.equal(drill.phase, 'incoming');

  drill.update(50); // 0.6 progress, inside the 0.55-0.78 window
  const result = drill.press();

  assert.equal(result.perfect, true);
  assert.equal(result.perfects, 1);
  assert.equal(result.misses, 0);
  assert.equal(drill.phase, 'result');
  assert.equal(drill.lastResult, 'perfect');
});

test('an early press is a miss and a late tick auto-misses', () => {
  const early = new GuardDrill();
  const earlyResult = early.press();
  assert.equal(earlyResult.perfect, false);
  assert.equal(early.misses, 1);

  const late = new GuardDrill();
  const lateResult = late.update(100); // 1.2 -> clamped to 1
  assert.ok(lateResult);
  assert.equal(lateResult.perfect, false);
  assert.equal(late.progress, 1);
  assert.equal(late.misses, 1);
});

test('the drill advances through three rounds and then stops', () => {
  const drill = new GuardDrill();

  drill.update(50);
  drill.press();
  assert.equal(drill.done, false);
  assert.equal(drill.nextRound(), true);
  assert.equal(drill.round, 2);
  assert.equal(drill.progress, 0);
  assert.equal(drill.phase, 'incoming');

  drill.update(50);
  drill.press();
  assert.equal(drill.nextRound(), true);
  assert.equal(drill.round, 3);

  drill.update(50);
  const final = drill.press();
  assert.equal(final.done, true);
  assert.equal(drill.done, true);
  assert.equal(drill.nextRound(), false);
  assert.deepEqual(drill.score, { perfects: 3, misses: 0, round: 3, maxRounds: 3 });
});

test('reward tiers match the three-round outcome', () => {
  const flawless = guardDrillReward(3);
  assert.equal(flawless.def, 2);
  assert.equal(flawless.spi, 1);
  assert.equal(flawless.discipline, 20);

  const strong = guardDrillReward(2);
  assert.equal(strong.def, 1);
  assert.equal(strong.spi, 0);

  const effort = guardDrillReward(1);
  assert.equal(effort.def, 0);
  assert.equal(effort.discipline, 5);
});
