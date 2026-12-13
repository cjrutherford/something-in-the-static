import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet } from '../src/pet.js';
import { ExpeditionEngine, EXPEDITION_ZONES } from '../src/adventure.js';
import { emptySeasonRecords, normalizeSeasonRecords } from '../src/season_records.js';
import { sanitizePetRecord } from '../src/storage.js';
import { SEASON_CHALLENGES } from '../src/seasons.js';

function prismPet() {
  const pet = new Pet();
  pet.speciesId = 'prismarch';
  pet.currentZoneIndex = EXPEDITION_ZONES.findIndex((zone) => zone.id === 'prism_reach');
  pet.inventory = { meat: 0, energyBerries: 0, ancientRunes: 0, elementalShards: 0 };
  return pet;
}

test('season record buckets start empty and reject non-true values', () => {
  assert.deepEqual(emptySeasonRecords(), { wardens: {}, lore: {}, challenges: {} });
  const normalized = normalizeSeasonRecords({
    wardens: { prism_reach: true, bogus: 'true' },
    lore: { ['<script>']: true, 'far-harmonics': true },
    challenges: []
  });
  assert.deepEqual(normalized.wardens, { prism_reach: true });
  assert.deepEqual(normalized.lore, { 'far-harmonics': true });
  assert.deepEqual(normalized.challenges, {});
});

test('warden and lore records persist through save sanitisation', () => {
  const cleaned = sanitizePetRecord({
    speciesId: 'prismarch',
    seasonRecords: {
      wardens: { prism_reach: true },
      lore: { 'far-harmonics': true },
      challenges: { 'harmonic-resonance': true }
    }
  });
  assert.equal(cleaned.seasonRecords.wardens.prism_reach, true);
  assert.equal(cleaned.seasonRecords.lore['far-harmonics'], true);
  assert.equal(cleaned.seasonRecords.challenges['harmonic-resonance'], true);
});

test('completing a season challenge records it and applies its reward once', () => {
  const pet = prismPet();
  const before = { ...pet.inventory };
  assert.equal(pet.completeChallenge('harmonic-resonance'), true);
  assert.equal(pet.hasSeasonRecord('challenges', 'harmonic-resonance'), true);
  assert.equal(pet.inventory.elementalShards, before.elementalShards + SEASON_CHALLENGES['harmonic-resonance'].reward.shards);
  assert.equal(pet.inventory.ancientRunes, before.ancientRunes + SEASON_CHALLENGES['harmonic-resonance'].reward.runes);
  assert.equal(pet.completeChallenge('harmonic-resonance'), false, 'a challenge cannot pay out twice');
  assert.equal(pet.completeChallenge('missing-challenge'), false);
});

test('defeating the Prism Reach guardian records the warden and lore dossier', () => {
  const pet = prismPet();
  const engine = new ExpeditionEngine(pet, () => {});
  engine.dungeonMap = {
    bossDefeated: false,
    getCurrentRoom: () => ({ isBoss: true, isCleared: false }),
    defeatBoss() { this.bossDefeated = true; }
  };
  engine.torch = 6;

  const result = engine.completeBattle('p1');
  assert.equal(result.type, 'boss_defeated');
  assert.equal(pet.hasSeasonRecord('wardens', 'prism_reach'), true);
  assert.equal(pet.hasSeasonRecord('lore', 'far-harmonics'), true);
});

test('extracting with the lantern still burning clears Harmonic Resonance', () => {
  const pet = prismPet();
  const engine = new ExpeditionEngine(pet, () => {});
  engine.dungeonMap = { bossDefeated: true };
  engine.lanternBurnedOut = false;
  engine.lootCollected = { meat: 0, berries: 0, shards: 5, runes: 1, relics: 0 };
  engine.inDungeonRun = true;

  const result = engine.extractRun('test clear');
  assert.equal(result.challengeCleared, true);
  assert.equal(engine.nodeResult.items.find(item => item.name === 'Tamer Bond XP').count, '+140 XP');
  assert.equal(pet.hasSeasonRecord('challenges', 'harmonic-resonance'), true);
});

test('a burned-out lantern forfeits Harmonic Resonance for that run', () => {
  const pet = prismPet();
  const engine = new ExpeditionEngine(pet, () => {});
  engine.dungeonMap = { bossDefeated: true };
  engine.lanternBurnedOut = true;
  engine.lootCollected = { meat: 0, berries: 0, shards: 2, runes: 0, relics: 0 };
  engine.inDungeonRun = true;

  const result = engine.extractRun('dim extraction');
  assert.equal(result.challengeCleared, false);
  assert.equal(pet.hasSeasonRecord('challenges', 'harmonic-resonance'), false);
});

import { seasonArchive } from '../src/ui/season_archive.js';
import manifest from '../content/seasons/s1-far-harmonics.json' with { type: 'json' };
import { serializePet } from '../src/storage.js';

test('season rollback hides new offers but leaves discoveries and permanent routes intact', () => {
  const pet = prismPet();
  const active = { ...manifest, status: 'active' };
  const rollback = { ...manifest, status: 'draft' };
  assert.match(seasonArchive(pet, active), /Sealed dossier/);
  assert.equal(seasonArchive(pet, rollback, false), '');
  pet.unlockLore('far-harmonics');
  pet.completeChallenge('harmonic-resonance');
  const restored = new Pet(sanitizePetRecord(serializePet(pet)));
  const archive = seasonArchive(restored, rollback, false);
  assert.match(archive, /The Far Harmonics/);
  assert.match(archive, /Challenge cleared/);
  assert.equal(restored.completeChallenge('harmonic-resonance'), false);
  assert.equal(new ExpeditionEngine(restored).currentZone.id, 'prism_reach');
  assert.equal(restored.species.id, 'prismarch');
  assert.ok(restored.species.evolvesTo.includes('apex_harmonic'));
});

test('a trap extinguishing the lantern is remembered even after refilling', () => {
  const engine = new ExpeditionEngine(prismPet());
  engine.startDungeonRun();
  engine.torch = 1;
  engine.startInteractivePuzzle('trap');
  const { options, target } = engine.activePuzzle;
  engine.solvePuzzleChoice(options.findIndex(o => o !== target));
  assert.equal(engine.torch, 0);
  engine.torch = engine.maxTorch;
  engine.dungeonMap.bossDefeated = true;
  assert.equal(engine.extractRun().challengeCleared, false);
});
