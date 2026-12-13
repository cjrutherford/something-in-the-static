import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet } from '../src/pet.js';
import { sanitizePetRecord, serializePet } from '../src/storage.js';
import { invitation, finds, readSill, bringHome, shareFind, signalFor, signalReply, FIND_DELAY } from '../src/finds.js';
import { recognizeFind, fieldEntries } from '../src/field_notes.js';
import { getContextualSpeech } from '../src/telemetry.js';
import { journalEntries } from '../src/journal.js';

function baby() {
  const pet = new Pet(null, 'egg_terra');
  pet.speciesId = 'sproutlet';
  return pet;
}

test('closing or suspending preserves a single safe, untimed invitation for this pet only', () => {
  const pet = baby();
  const before = structuredClone(pet.inventory);
  assert.equal(bringHome(pet, FIND_DELAY - 1), false);
  const record = serializePet(pet);
  record.lastSimTimestamp = Date.now() - FIND_DELAY - 1;
  const loaded = new Pet(sanitizePetRecord(record));
  const id = loaded.sill.pending;
  assert.ok(id);
  assert.equal(bringHome(loaded, 10 * FIND_DELAY), false);
  assert.deepEqual(loaded.inventory, before);
  assert.equal(loaded.sill.pending, id);
  assert.equal(baby().sill.pending, null);
  assert.equal(getContextualSpeech(loaded).text, invitation(loaded));
  loaded.isSleeping = true;
  assert.equal(shareFind(loaded), null);
  loaded.isSleeping = false;
  loaded.isSick = true;
  assert.equal(getContextualSpeech(loaded).priority, 'urgent');
  loaded.reset();
  assert.deepEqual(loaded.sill, readSill());
  assert.equal(bringHome(loaded, FIND_DELAY), false);
});

test('each find appears before repeats, survives restore, and is remembered on the right expedition', () => {
  let pet = baby();
  for (let i = 0; i < finds.length; i++) {
    bringHome(pet, FIND_DELAY);
    const find = shareFind(pet);
    assert.equal(shareFind(pet), null);
    assert.equal(pet.sill.shared.length, i + 1);
    assert.ok(recognizeFind(pet, find.zone));
    assert.equal(recognizeFind(pet, find.zone), undefined);
    pet = new Pet(sanitizePetRecord(serializePet(pet)));
    assert.ok(journalEntries(pet).some(row => row[1] === find.note));
  }
  assert.equal(fieldEntries(pet).length, finds.length);
  assert.deepEqual(readSill({ pending: '<script>', shared: ['bell', 'bell', 'x'], rounds: -1 }),
    { pending: null, shared: ['bell'], rounds: 0 });
});

test('signals grow with the companion and support retries without loss', () => {
  const pet = baby();
  bringHome(pet, FIND_DELAY);
  const signal = signalFor(pet);
  assert.equal(signal.length, 2);
  assert.equal(signalReply(signal, [(signal[0] + 1) % 3]), 'retry');
  assert.equal(signalReply(signal, signal.slice(0,1)), 'listening');
  assert.equal(signalReply(signal, signal), 'matched');
  pet.speciesId = 'apex_harmonic';
  assert.equal(signalFor(pet).length, 5);
  assert.ok(pet.sill.pending);
});

test('repeated returns through 133.5 days keep the shelf bounded and preserve early discoveries', () => {
  let pet = baby();
  pet.lullabiesSung = 2;
  // Use representative stage fixtures. Evolution recipes are tested separately.
  let first;
  for (const [form, hours] of [['sproutlet', 36], ['emberpup', 168], ['pyrodrake', 840], ['ignisrex', 2160]]) {
    pet.speciesId = form;
    for (let hour = 0; hour < hours; hour += 6) {
      pet.advanceSimulation(6 * 3600000);
      assert.equal(pet.isDead, false);
      const find = shareFind(pet);
      first ||= find;
      assert.ok(find);
      pet.satiety = 100;
      pet.energy = 100;
      pet.cleanPoop();
      pet = new Pet(sanitizePetRecord(serializePet(pet)));
    }
  }
  pet.speciesId = 'apex_harmonic';
  assert.ok(pet.ageDays >= 133.5);
  assert.equal(pet.sill.rounds, 534);
  assert.equal(pet.sill.shared.length, 6);
  const entries = journalEntries(pet);
  assert.ok(entries.some(([, note]) => note === first.note));
  assert.ok(entries.some(([title]) => title === 'An old tune'));
  assert.equal(entries.filter(([title]) => title === 'The little map').length, 1);
});
