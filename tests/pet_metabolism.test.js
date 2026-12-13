import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet, MS_PER_HOUR } from '../src/pet.js';

test('Open-tab ticks and single offline catch-up produce identical metabolic decay over 8 hours', () => {
  const petTick = new Pet();
  petTick.speciesId = 'puffil';
  petTick.satiety = 100;
  petTick.energy = 100;
  petTick.poopCount = 0;

  const petOffline = new Pet();
  petOffline.speciesId = 'puffil';
  petOffline.satiety = 100;
  petOffline.energy = 100;
  petOffline.poopCount = 0;

  // Simulate 8 hours via 1920 15-second ticks
  const stepMs = 15 * 1000;
  const steps = (8 * MS_PER_HOUR) / stepMs;
  for (let i = 0; i < steps; i++) {
    petTick.advanceSimulation(stepMs);
  }

  // Simulate 8 hours in one offline jump
  petOffline.advanceSimulation(8 * MS_PER_HOUR);

  assert.equal(petTick.satiety, petOffline.satiety);
  assert.equal(petTick.energy, petOffline.energy);
  assert.equal(petTick.poopCount, petOffline.poopCount);
});

test('Sleeping reduces satiety decay by 70%, pauses poop generation, and restores energy', () => {
  const awakePet = new Pet();
  awakePet.speciesId = 'puffil';
  awakePet.satiety = 100;
  awakePet.energy = 40;
  awakePet.poopCount = 0;
  awakePet.isSleeping = false;

  const sleepingPet = new Pet();
  sleepingPet.speciesId = 'puffil';
  sleepingPet.satiety = 100;
  sleepingPet.energy = 40;
  sleepingPet.poopCount = 0;
  sleepingPet.isSleeping = true;

  awakePet.advanceSimulation(6 * MS_PER_HOUR);
  sleepingPet.advanceSimulation(6 * MS_PER_HOUR);

  assert.ok(sleepingPet.satiety > awakePet.satiety, 'Sleeping pet should lose much less satiety than awake pet');
  assert.equal(sleepingPet.poopCount, 0, 'Sleeping pet should not generate poop while asleep');
  assert.ok(awakePet.poopCount >= 1, 'Awake pet should generate poop over 6 hours');
  assert.equal(sleepingPet.energy, 100, 'Sleeping pet should regenerate energy to 100');
});

test('Care mistake only triggers after 2-hour grace window at 0 satiety or 4 poops', () => {
  const pet = new Pet();
  pet.speciesId = 'puffil';
  pet.satiety = 0;
  pet.careMistakes = 0;

  assert.equal(pet.needsAttention, true);

  pet.advanceSimulation(1 * MS_PER_HOUR);
  assert.equal(pet.careMistakes, 0, 'Should not accrue mistake within 1h grace window');

  pet.advanceSimulation(1.2 * MS_PER_HOUR);
  assert.equal(pet.careMistakes, 1, 'Should accrue 1 mistake after 2h neglect');
});

test('Active care acceleration shaves time off the current stage epoch and updates evolution readiness', () => {
  const pet = new Pet();
  pet.speciesId = 'puffil';
  // Start 35h into 36h Baby I stage
  pet.stageStartedTimestamp = Date.now() - (35 * MS_PER_HOUR);
  pet.nurseryGamesPlayed = 3;
  pet.lullabiesSung = 2;
  pet.crawlsCompleted = 2;
  pet.discipline = 60;
  pet.dietMeat = 5;
  pet.dietSnack = 1;

  assert.equal(pet.evolutionReady, false, 'Not ready at 35h/36h');

  // Apply 60m of active care acceleration
  pet.applyCareAcceleration(60);
  assert.ok(pet.getHoursInCurrentStage() >= 36.0, 'Effective stage hours should now be >= 36h');
  assert.equal(pet.evolutionReady, true, 'Should now be ready to evolve');

  const ceremony = pet.evolveNow();
  assert.ok(ceremony, 'evolveNow() should return a ceremony payload');
  assert.equal(ceremony.fromSpecies.id, 'puffil');
  assert.equal(ceremony.toSpecies.id, 'emberpup');
  assert.equal(pet.speciesId, 'emberpup');
  assert.equal(pet.previousStageSpeciesId, 'puffil');
  assert.equal(pet.careAccelerationMs, 0, 'Stage acceleration resets for new stage');
});

test('a long absence counts only time after the bowl empties or the fourth mess appears', () => {
  const pet = new Pet(null, 'egg_terra');
  pet.speciesId = 'sproutlet';
  pet.advanceSimulation(42 * MS_PER_HOUR);
  assert.equal(pet.isDead, false);
  assert.equal(pet.isSick, true);
  assert.equal(pet.starvationAccumMs, (42 * 60 - 800) * 60000);
  assert.equal(pet.sicknessAccumMs, 26 * MS_PER_HOUR);
  assert.equal(pet.careMistakes, 4);
});

test('partial intervals and sleep never backdate neglect', () => {
  const pet = new Pet();
  pet.speciesId = 'sproutlet';
  pet.satiety = 1;
  pet.satietyAccumMs = 5 * 60000;
  pet.poopCount = 3;
  pet.poopAccumMs = 3 * MS_PER_HOUR;
  pet.advanceSimulation(65 * 60000);
  assert.equal(pet.starvationAccumMs, MS_PER_HOUR);
  assert.equal(pet.sicknessAccumMs, 5 * 60000);
  assert.equal(pet.neglectAccumMs, MS_PER_HOUR);
  pet.isSleeping = true;
  pet.advanceSimulation(MS_PER_HOUR);
  assert.equal(pet.careMistakes, 1);
  assert.equal(pet.sicknessAccumMs, 65 * 60000);
});
