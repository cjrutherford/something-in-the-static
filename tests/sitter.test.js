import assert from 'node:assert/strict';
import test from 'node:test';
import { Pet, MS_PER_HOUR as hour } from '../src/pet.js';
import { setSitter, sitterActive, careElapsed, normalizeVisits, saveVisits } from '../src/sitter.js';
import { reminderTime, alertsEnabled, setAlerts } from '../src/quiet_alerts.js';
import { duet, bringHome, FIND_DELAY } from '../src/finds.js';

const data = new Map();
globalThis.localStorage = {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
  removeItem: key => data.delete(key)
};

test('a week with a sitter preserves a living baby and keeps a discovery for homecoming', () => {
  const now = Date.now();
  const start = now - 168 * hour;
  setSitter(true, start, start);
  assert.ok(sitterActive());
  const pet = new Pet({ speciesId: 'sproutlet', lastSimTimestamp: start, birthTimestamp: start, ageDays: 0, satiety: 81, energy: 65, poopCount: 2 });
  assert.equal(pet.isDead, false);
  assert.equal(pet.satiety, 81);
  assert.equal(pet.energy, 65);
  assert.equal(pet.poopCount, 2);
  assert.ok(pet.ageDays >= 7);
  assert.ok(pet.sill.pending);
  setSitter(false, start - hour, now);
  assert.equal(sitterActive(), false);
  assert.equal(careElapsed(start - hour, now + hour), 2 * hour);
  const other = new Pet({ speciesId: 'sproutlet', lastSimTimestamp: start - hour, satiety: 80 });
  assert.equal(other.satiety, 74);
  saveVisits([]);
});

test('only protected time is removed, even across separate visits', () => {
  const rows = normalizeVisits([[10,20],[15,25],['30',40],[30,40],[50,null]], 100);
  assert.deepEqual(rows, [[10,20],[30,40],[50,null]]);
  assert.equal(careElapsed(12,60,rows),20);
  assert.equal(careElapsed(21,29,rows),8);
});

test('discovery reminders are opt-in, daytime only and at least 24 hours apart', () => {
  assert.equal(alertsEnabled(), false);
  setAlerts(true);
  assert.ok(alertsEnabled());
  const noon = new Date(2026, 11, 13, 12).getTime();
  assert.equal(reminderTime(noon,0).getTime(), noon + FIND_DELAY);
  assert.equal(reminderTime(noon,noon - 21 * hour), null);
  assert.equal(reminderTime(noon + 7.5 * hour,0), null);
  assert.equal(reminderTime(noon - 4 * hour,0), null);
});

test('older companions can invite a partial reply or a reversal', () => {
  const pet = new Pet();
  pet.speciesId = 'emberpup';
  bringHome(pet, FIND_DELAY);
  pet.sill.rounds = 1;
  const partial = duet(pet);
  assert.equal(partial.call.length, 3);
  assert.deepEqual(partial.answer, partial.call.slice(-2));
  pet.speciesId = 'pyrodrake';
  pet.sill.rounds = 2;
  const reverse = duet(pet);
  assert.deepEqual(reverse.answer, [...reverse.call].reverse());
  assert.notDeepEqual(reverse.call, reverse.answer);
});
