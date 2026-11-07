// Daily care streak math, milestone rewards, persistence and sanitisation.
import test from 'node:test';
import assert from 'node:assert/strict';

import { Pet, MS_PER_DAY, CARE_STREAK_REWARDS } from '../src/pet.js';
import { serializePet, sanitizePetRecord } from '../src/storage.js';

const day = (n) => new Date(2026, 0, n, 12, 0, 0).getTime();

function makePet() {
  return new Pet({
    speciesId: 'puffil',
    satiety: 20,
    energy: 20,
    happiness: 20,
    inventory: { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 }
  });
}

test('the same day is idempotent and consecutive days advance the streak', () => {
  const pet = makePet();

  const first = pet.recordCareDay(day(1));
  assert.equal(first.days, 1);
  assert.equal(pet.recordCareDay(day(1)), null, 'a second care action on the same day must not advance');
  assert.equal(pet.careStreak.days, 1);

  assert.equal(pet.recordCareDay(day(2)).days, 2);
  assert.equal(pet.recordCareDay(day(3)).days, 3);
  assert.equal(pet.careStreak.best, 3);
});

test('a missed day resets the streak but keeps the best record', () => {
  const pet = makePet();
  pet.recordCareDay(day(1));
  pet.recordCareDay(day(2));
  pet.recordCareDay(day(3));
  assert.equal(pet.careStreak.best, 3);

  const afterGap = pet.recordCareDay(day(5));
  assert.equal(afterGap.days, 1);
  assert.equal(pet.careStreak.days, 1);
  assert.equal(pet.careStreak.best, 3);
});

test('the three-day milestone grants supplies once', () => {
  const pet = makePet();
  pet.recordCareDay(day(1));
  pet.recordCareDay(day(2));
  const third = pet.recordCareDay(day(3));

  assert.deepEqual(third.reward, CARE_STREAK_REWARDS[3]);
  assert.equal(pet.inventory.meat, 8);
  assert.equal(pet.inventory.energyBerries, 8);

  pet.recordCareDay(day(3));
  assert.equal(pet.inventory.meat, 8, 'the milestone must not double-pay');
  assert.equal(pet.inventory.energyBerries, 8);
});

test('the seven-day milestone grants shards and runes', () => {
  const pet = makePet();
  for (let n = 1; n <= 7; n++) pet.recordCareDay(day(n));
  assert.equal(pet.careStreak.days, 7);
  assert.equal(pet.inventory.elementalShards, CARE_STREAK_REWARDS[7].shards);
  assert.equal(pet.inventory.ancientRunes, CARE_STREAK_REWARDS[7].runes);
});

test('a real care action records the day', () => {
  const pet = makePet();
  pet.careStreak = { days: 0, lastDay: null, best: 0 };
  const before = pet.inventory.meat;

  assert.equal(pet.feedMeat(), true);
  assert.equal(pet.careStreak.days, 1);
  assert.equal(pet.inventory.meat, before - 1);
  assert.ok(pet.pendingStreakNotice, 'the first care action should queue a streak notice');
  assert.equal(pet.consumeStreakNotice().days, 1);
  assert.equal(pet.consumeStreakNotice(), null);
});

test('the streak survives serialization and hostile values are clamped', () => {
  const pet = makePet();
  for (let n = 1; n <= 4; n++) pet.recordCareDay(day(n));

  const serialized = serializePet(pet);
  assert.deepEqual(serialized.careStreak, { days: 4, lastDay: serialized.careStreak.lastDay, best: 4 });

  const restored = sanitizePetRecord(serialized);
  assert.deepEqual(restored.careStreak, serialized.careStreak);

  const hostile = sanitizePetRecord({
    ...serialized,
    careStreak: { days: 1e999, best: -20, lastDay: '<script>' }
  });
  assert.ok(Number.isFinite(hostile.careStreak.days));
  assert.ok(hostile.careStreak.days <= 1_000_000);
  assert.equal(hostile.careStreak.best, 0);
  assert.equal(hostile.careStreak.lastDay, 'script');
});

test('streak reward constants are present for the documented milestones', () => {
  for (const milestone of [3, 7, 14, 30]) {
    assert.ok(CARE_STREAK_REWARDS[milestone], `missing reward for day ${milestone}`);
  }
  assert.ok(MS_PER_DAY > 0);
});
