import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet } from '../src/pet.js';
import { favorite, moveBed, readHabits } from '../src/habits.js';
import { serializePet, sanitizePetRecord } from '../src/storage.js';
import { journalEntries } from '../src/journal.js';

test('two Sproutlets learn independently, retain habits and can change their minds', () => {
  const one = new Pet(), two = new Pet();
  one.speciesId = two.speciesId = 'sproutlet';
  for (let i = 0; i < 3; i++) {
    one.satiety = two.satiety = 55;
    one.feedMeat();
    two.feedSnack();
    one.playNurseryGame();
    two.singLullaby();
    one.toggleSleep();
    if (!i) moveBed(one);
    one.toggleSleep();
  }
  assert.equal(favorite(one, 'food'), 'meat');
  assert.equal(favorite(two, 'food'), 'berry');
  assert.equal(favorite(one, 'play'), 'peek');
  assert.equal(favorite(two, 'play'), 'song');
  const restored = new Pet(sanitizePetRecord(serializePet(one)));
  restored.toggleSleep();
  assert.equal(restored.habits.spot, 'lamp');
  assert.equal(restored.feedSnack(), false);
  assert.equal(restored.habits.food.length, 3);
  restored.toggleSleep();
  for (let i = 0; i < 3; i++) {
    restored.satiety = 40;
    restored.feedSnack();
  }
  assert.equal(favorite(restored, 'food'), 'berry');
  assert.equal(restored.habits.food.length, 5);
  assert.ok(journalEntries(restored).some(([, line]) => line.includes('agility berries')));
  restored.reset();
  assert.deepEqual(restored.habits, readHabits());
  assert.deepEqual(readHabits({food: ['__proto__'], spot: 'unknown'}), readHabits());
});
