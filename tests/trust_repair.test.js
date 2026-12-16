import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet, MS_PER_HOUR as hour } from '../src/pet.js';
import { serializePet, sanitizePetRecord } from '../src/storage.js';
import { evolutionTreeMarkup } from '../src/ui/evolution_view.js';

function companion() {
  const pet = new Pet();
  Object.assign(pet, { speciesId: 'puffil', careMistakes: 2, satiety: 50, poopCount: 1 });
  return pet;
}
function reload(pet) {
  return new Pet(sanitizePetRecord(serializePet(pet)));
}
function hours(pet, n) {
  for (let i = 0; i < n; i++) {
    pet.satiety = 100;
    pet.poopCount = 0;
    pet.advanceSimulation(hour);
  }
}

test('one repair needs care, play, affection and 24 hours, survives reload and cannot repeat unattended', () => {
  let pet = companion();
  pet.cleanPoop();
  pet.playNurseryGame();
  hours(pet, 23);
  pet = reload(pet);
  pet.advanceSimulation(hour, 0);
  assert.equal(pet.trustRepair.ms, 23 * hour);
  hours(pet, 1);
  assert.equal(pet.careMistakes, 2);
  pet.scoldOrPraise('praise');
  assert.equal(pet.careMistakes, 1);
  assert.equal(pet.trustRepairNotice, true);
  hours(pet, 24);
  assert.equal(pet.careMistakes, 1);
});

test('a new mistake restarts repair and a healthy offline interval can finish it', () => {
  const pet = companion();
  pet.cleanPoop();
  pet.scoldOrPraise('praise');
  pet.playNurseryGame();
  hours(pet, 22);
  pet.satiety = 0;
  pet.advanceSimulation(2 * hour);
  assert.equal(pet.careMistakes, 3);
  assert.deepEqual(pet.trustRepair, {ms: 0, care: false, play: false, bond: false});
  pet.feedMeat();
  pet.playNurseryGame();
  pet.scoldOrPraise('praise');
  hours(pet, 23);
  pet.simulateCatchUp(hour);
  assert.equal(pet.careMistakes, 2);
});

test('ordinary evolution clears stage mistakes and repair progress', () => {
  const pet = companion();
  pet.cleanPoop();
  Object.assign(pet, {stageStartedTimestamp: Date.now() - 36 * hour, careMistakes: 1,
    dietMeat: 3, dietSnack: 3, discipline: 65, lullabiesSung: 3, nurseryGamesPlayed: 3, crawlsCompleted: 2});
  assert.ok(pet.evolveNow());
  assert.equal(pet.hasFailedStage, false);
  assert.equal(pet.careMistakes, 0);
  assert.equal(pet.trustRepair.care, false);
});

test('checkpoint remains visible alongside ascension and rewinds a penalty with a clean habitat', () => {
  const pet = companion();
  Object.assign(pet, {speciesId: 'slimesludge', previousStageSpeciesId: 'puffil', poopCount: 4});
  const forecast = {...pet.getEvolutionForecast(), canEvolveNow: true};
  const html = evolutionTreeMarkup({pet, forecast, branches: []});
  assert.match(html, /btnDomRetryStage/);
  assert.match(html, /btnDomEvolveNow/);
  assert.ok(pet.rewindToLastStage());
  assert.equal(pet.careMistakes, 0);
  assert.equal(pet.poopCount, 0);
  assert.equal(pet.hasFailedStage, false);
});

test('finishing a drill counts as play even when the target is missed', () => {
  const pet = companion();
  pet.speciesId = 'emberpup';
  pet.playTargetToss(false);
  assert.equal(pet.trustRepair.play, true);
});

test('a real penalty evolution keeps the checkpoint after a save and reload', () => {
  const pet = companion();
  Object.assign(pet, {stageStartedTimestamp: Date.now() - 37 * hour, discipline: 20, careMistakes: 5});
  assert.equal(pet.evolveNow().isPenalty, true);
  const restored = reload(pet);
  assert.ok(restored.hasFailedStage);
  assert.equal(restored.careMistakes, 5);
  assert.ok(restored.rewindToLastStage());
  assert.equal(restored.speciesId, 'puffil');
});

test('illness and the grace window pause healthy time without resetting it', () => {
  const pet = companion();
  hours(pet, 1);
  pet.isSick = true;
  pet.advanceSimulation(hour);
  pet.heal();
  pet.satiety = 0;
  pet.advanceSimulation(hour);
  assert.equal(pet.trustRepair.ms, hour);
  assert.equal(pet.careMistakes, 2);
});
