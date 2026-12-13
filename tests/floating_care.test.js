import assert from 'node:assert/strict';
import test from 'node:test';
import { Pet } from '../src/pet.js';
import { loadSavedPet } from '../src/storage.js';
import { applyFloatingCare } from '../src/floating_care.js';

const data = new Map();
globalThis.localStorage = {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
  removeItem: key => data.delete(key)
};
const request = (pet, action, id) => ({ petId: pet.social.id, action, id, time: Date.now() });

test('warm applies normal care once, survives reload and cannot spend food after hatch', () => {
  const pet = new Pet();
  const warm = request(pet, 'warm', 'one');
  const before = pet.careAccelerationMs || 0;
  assert.match(applyFloatingCare(pet, warm), /Warmed/);
  const restored = new Pet(loadSavedPet());
  assert.equal(restored.eggWarmthTaps, 1);
  assert.equal(restored.careAccelerationMs, before + 30000);
  applyFloatingCare(restored, warm);
  assert.equal(restored.eggWarmthTaps, 1);
  const baby = new Pet({speciesId: 'puffil', satiety: 40});
  const food = baby.inventory.meat;
  applyFloatingCare(baby, request(baby, 'warm', 'two'));
  assert.equal(baby.inventory.meat, food);
});

test('care targets the displayed pet and checks inventory and cleanliness', () => {
  const pet = new Pet({speciesId: 'puffil', satiety: 40, poopCount: 1});
  const food = pet.inventory.meat;
  const feed = request(pet, 'feed', 'three');
  applyFloatingCare(pet, {...feed, petId: 'other'});
  assert.match(applyFloatingCare(pet, {...feed, time: Date.now() - 61000}), /expired/);
  assert.equal(pet.inventory.meat, food);
  assert.match(applyFloatingCare(pet, feed), /Fed/);
  applyFloatingCare(pet, feed);
  assert.equal(loadSavedPet().inventory.meat, food - 1);
  assert.match(applyFloatingCare(pet, request(pet, 'clean', 'four')), /Cleaned/);
  assert.equal(loadSavedPet().poopCount, 0);
  assert.match(applyFloatingCare(pet, request(pet, 'clean', 'five')), /Already/);
  pet.inventory.meat = 0;
  assert.match(applyFloatingCare(pet, request(pet, 'feed', 'six')), /No meat/);
});
