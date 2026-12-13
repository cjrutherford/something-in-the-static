import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DRIFTFALL_EGG_IDS,
  arrivalWeights,
  pickArrival,
  createPendingArrival,
  acceptPendingArrival,
  summarizeArrivals,
  mulberry32
} from '../src/driftfall.js';
import { ALL_SPECIES } from '../src/creatures.js';

const elementOf = (eggId) => ALL_SPECIES[eggId].element;

test('every eligible egg keeps a nonzero weight', () => {
  const history = DRIFTFALL_EGG_IDS.map((eggId) => ({ eggId, element: elementOf(eggId) }));
  const weights = arrivalWeights(history);
  assert.equal(Object.keys(weights).length, DRIFTFALL_EGG_IDS.length);
  for (const value of Object.values(weights)) assert.ok(value > 0);
});

test('unseen eggs are boosted over recently seen eggs', () => {
  const history = [{ eggId: 'egg_solar', element: 'FIRE' }];
  const weights = arrivalWeights(history);
  assert.ok(weights.egg_abyssal > weights.egg_solar);
});

test('the same family is penalized within recent memory', () => {
  const cold = arrivalWeights([]);
  const warm = arrivalWeights([{ eggId: 'egg_solar', element: 'FIRE' }]);
  assert.ok(warm.egg_solar < cold.egg_solar);
});

test('picking is deterministic for a fixed seed', () => {
  const a = [];
  const b = [];
  const ra = mulberry32(42);
  const rb = mulberry32(42);
  for (let i = 0; i < 50; i += 1) {
    a.push(pickArrival({ rng: ra, history: [] }));
    b.push(pickArrival({ rng: rb, history: [] }));
  }
  assert.deepEqual(a, b);
});

test('long sequences stay diverse and bounded', () => {
  const rng = mulberry32(7);
  const history = [];
  const sequence = [];
  for (let i = 0; i < 400; i += 1) {
    const eggId = pickArrival({ rng, history });
    sequence.push(eggId);
    history.unshift({ eggId, element: elementOf(eggId) });
  }
  const summary = summarizeArrivals(sequence);
  assert.equal(summary.distinct, DRIFTFALL_EGG_IDS.length);
  assert.ok(summary.longestRepeat <= 5, `repeat streak ${summary.longestRepeat}`);
  for (const count of Object.values(summary.counts)) {
    assert.ok(count > 20, 'no egg should be starved');
  }
});

test('pending arrival lifecycle is safe', () => {
  const pending = createPendingArrival('egg_void', { now: 1000, id: 'arrival_test' });
  assert.equal(pending.status, 'pending');
  assert.equal(pending.element, 'VOID');

  const accepted = acceptPendingArrival(pending, { slots: 0, capacity: 4 });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.accepted.status, 'accepted');

  const full = acceptPendingArrival(pending, { slots: 4, capacity: 4 });
  assert.equal(full.ok, false);
  assert.equal(full.reason, 'sanctuary-full');

  const already = acceptPendingArrival(accepted.accepted);
  assert.equal(already.ok, false);
});

test('unknown eggs are rejected', () => {
  assert.throws(() => createPendingArrival('egg_not_real'));
});

test('the two Astral forms share one starting family weight', () => {
  const w = arrivalWeights();
  assert.equal(w.egg_astral + w.egg_prism, w.egg_solar);
});
