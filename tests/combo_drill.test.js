// Combo sequence generation, input scoring and reward tiers.
import test from 'node:test';
import assert from 'node:assert/strict';

import { ComboDrill, comboDrillReward, COMBO_SYMBOLS } from '../src/combo_drill.js';

function reveal(drill) {
  while (drill.phase === 'show') drill.advanceShow();
}

function submitAll(drill, symbol, count = drill.sequence.length) {
  let result = null;
  for (let i = 0; i < count; i++) result = drill.submit(symbol);
  return result;
}

test('sequence length grows each round and the symbols come from the rune set', () => {
  const drill = new ComboDrill({ rng: () => 0 });
  assert.equal(drill.sequence.length, 3);
  assert.equal(drill.maxRounds, 3);
  assert.ok(drill.sequence.every((id) => COMBO_SYMBOLS.some((symbol) => symbol.id === id)));

  drill.nextRound();
  assert.equal(drill.sequence.length, 4);
  drill.nextRound();
  assert.equal(drill.sequence.length, 5);
});

test('show phase advances one symbol at a time and then accepts input', () => {
  const drill = new ComboDrill({ rng: () => 0 });
  assert.equal(drill.phase, 'show');
  assert.equal(drill.showingSymbol, 'FIRE');
  assert.equal(drill.submit('FIRE'), null, 'input is ignored while the sequence is playing');

  assert.equal(drill.advanceShow(), false);
  assert.equal(drill.advanceShow(), false);
  assert.equal(drill.advanceShow(), true);
  assert.equal(drill.phase, 'input');
  assert.equal(drill.showingSymbol, null);
});

test('a full correct sequence clears the round', () => {
  const drill = new ComboDrill({ rng: () => 0 });
  reveal(drill);

  const result = submitAll(drill, 'FIRE');
  assert.equal(result.correct, true);
  assert.equal(result.complete, true);
  assert.equal(result.cleared, 1);
  assert.equal(result.done, false);
  assert.equal(drill.phase, 'result');
});

test('a wrong rune breaks the round and advances after three rounds', () => {
  const drill = new ComboDrill({ rng: () => 0 });

  reveal(drill);
  submitAll(drill, 'FIRE');
  assert.equal(drill.nextRound(), true);
  assert.equal(drill.round, 2);
  assert.equal(drill.sequence.length, 4);

  reveal(drill);
  const wrong = drill.submit('WATER');
  assert.equal(wrong.correct, false);
  assert.equal(wrong.complete, false);
  assert.equal(drill.cleared, 1, 'the failed round does not clear');
  assert.equal(drill.phase, 'result');

  assert.equal(drill.nextRound(), true);
  assert.equal(drill.round, 3);
  assert.equal(drill.sequence.length, 5);
  reveal(drill);
  const final = submitAll(drill, 'FIRE');
  assert.equal(final.done, true);
  assert.equal(drill.finished, true);
  assert.equal(drill.cleared, 2);
  assert.equal(drill.nextRound(), false);
  assert.deepEqual(drill.score, {
    round: 3,
    maxRounds: 3,
    cleared: 2,
    correct: 8,
    total: 9,
    finished: true
  });
});

test('reward tiers follow the cleared-round count', () => {
  assert.equal(comboDrillReward(3).spi, 3);
  assert.equal(comboDrillReward(3).spd, 1);
  assert.equal(comboDrillReward(2).spi, 2);
  assert.equal(comboDrillReward(1).spi, 1);
  assert.equal(comboDrillReward(0).bond, 5);
});
