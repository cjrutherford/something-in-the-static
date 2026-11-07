// Cross-tab save coordination: a stale tab must not overwrite a newer save.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  get length() { return store.size; },
  key(index) { return [...store.keys()][index] ?? null; },
  getItem(key) { return store.has(String(key)) ? store.get(String(key)) : null; },
  setItem(key, value) { store.set(String(key), String(value)); },
  removeItem(key) { store.delete(String(key)); },
  clear() { store.clear(); }
};

const { Pet } = await import('../src/pet.js');
const {
  autoSave,
  loadSavedPet,
  getSaveRevision,
  getSaveCoordinatorState,
  SAVE_KEY,
  SAVE_REVISION_KEY
} = await import('../src/storage.js');

test('a stale tab refuses to overwrite a newer save and recovers after reload', () => {
  const pet = new Pet({ speciesId: 'puffil', name: 'Conflict Puff' });

  // Initial tab load establishes the baseline revision.
  loadSavedPet();
  assert.equal(getSaveRevision(), 0);

  assert.equal(autoSave(pet), true);
  assert.equal(getSaveRevision(), 1);
  assert.equal(getSaveCoordinatorState().conflict, false);

  pet.satiety = 23;
  assert.equal(autoSave(pet), true);
  assert.equal(getSaveRevision(), 2);

  // Simulate another tab committing a newer save behind this tab's back.
  localStorage.setItem(SAVE_REVISION_KEY, '7');
  const before = localStorage.getItem(SAVE_KEY);

  assert.equal(autoSave(pet), false, 'the stale tab must not write');
  assert.equal(getSaveRevision(), 7, 'the remote revision must be preserved');
  assert.equal(localStorage.getItem(SAVE_KEY), before, 'the newer save must not be clobbered');
  assert.equal(getSaveCoordinatorState().conflict, true);

  // Reloading adopts the newer revision and re-enables writes.
  loadSavedPet();
  assert.equal(getSaveCoordinatorState().conflict, false);
  assert.equal(autoSave(pet), true);
  assert.equal(getSaveRevision(), 8);
});
