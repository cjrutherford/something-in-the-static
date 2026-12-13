import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet } from '../src/pet.js';
import { ExpeditionEngine, EXPEDITION_ZONES } from '../src/adventure.js';
import { arrivals, journalEntries, thresholds } from '../src/journal.js';
import { journalMarkup } from '../src/ui/journal.js';
import { dailyProgress } from '../src/ui/nursery_progress.js';
import { getHubConfig } from '../src/ui/hub_config.js';
import { sanitizePetRecord, serializePet } from '../src/storage.js';

test('arrival belongs to this pet even with a shared species collection', () => {
  const pet = new Pet(null, 'egg_terra');
  pet.discoveredSpecies.egg_solar = true;
  pet.speciesId = 'barkub';
  pet.previousStageSpeciesId = 'sproutlet';
  const saved = sanitizePetRecord(serializePet(pet));
  assert.deepEqual(journalEntries(new Pet(saved)), [['Driftfall', arrivals.egg_terra]]);
  delete saved.originEggId;
  assert.deepEqual(journalEntries(new Pet(saved)), []);
  pet.reset('egg_solar');
  assert.deepEqual(journalEntries(pet), [['Driftfall', arrivals.egg_solar]]);
});

test('care changes the return from Prism Reach and the old tune waits for day 35', () => {
  const pet = new Pet();
  Object.assign(pet, { name: '<Fern>', speciesId: 'sproutlet', firstLightUsed: true, nurseryGamesPlayed: 3 });
  const quiet = new Pet();
  quiet.completeChallenge('harmonic-resonance');
  quiet.lullabiesSung = 2;
  assert.match(journalEntries(quiet).at(-1)[1], /lantern/);
  pet.lullabiesSung = 2;
  pet.completeChallenge('harmonic-resonance');
  assert.match(journalMarkup(pet), /Life with &lt;Fern&gt;/);
  assert.match(journalMarkup(pet), /First Light/);
  assert.match(journalMarkup(pet), /The third game/);
  assert.match(journalEntries(pet).at(-1)[1], /lullaby/);
  assert.doesNotMatch(journalMarkup(pet), /An old tune/);
  pet.ageDays = 35;
  assert.match(journalMarkup(pet), /An old tune/);
});

test('each successful sigil records a clue once, independently of the Warden', () => {
  const pet = new Pet();
  const engine = new ExpeditionEngine(pet, () => {});
  for (const [i, zone] of EXPEDITION_ZONES.entries()) {
    pet.currentZoneIndex = i;
    const room = { isSigil: true };
    engine.dungeonMap = { getCurrentRoom: () => room, claimSigil() {} };
    assert.equal(engine.finishRoom('').type, 'sigil_failed');
    assert.equal(pet.seasonRecords.lore['sigil-' + zone.id], undefined);
    assert.equal(engine.finishRoom('', { claimSigil: true }).discovery, thresholds[zone.id][1]);
    assert.equal(engine.finishRoom('', { claimSigil: true }).discovery, undefined);
    assert.equal(pet.recordWardenVictory(zone.id), true);
    assert.equal(pet.recordWardenVictory(zone.id), false);
  }
  const loaded = new Pet(sanitizePetRecord(serializePet(pet)));
  assert.deepEqual(journalEntries(loaded), journalEntries(pet));
  assert.equal(journalEntries(loaded).length, 1 + 2 * EXPEDITION_ZONES.length + 5 + 3);
});

test('nursery shows daily progress and care describes the actual weight gain', () => {
  const pet = new Pet();
  pet.speciesId = 'sproutlet';
  pet.nurseryGamesPlayed = 10;
  pet.dailyQuests = pet.generateDailyQuests();
  assert.equal(dailyProgress(pet, 'nursery_peek'), '0/3');
  for (let i = 0; i < 4; i++) pet.playNurseryGame();
  assert.equal(dailyProgress(pet, 'nursery_peek'), '✓');
  pet.personality = 'Glutton';
  const label = getHubConfig('hub_care', { pet }).cards[0].subtitle;
  const before = pet.weight;
  assert.ok(pet.feedMeat());
  assert.ok(label.includes('+' + (pet.weight - before) + 'g'));
});
