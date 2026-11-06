import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SPECIES } from '../src/creatures.js';
import {
  getSpeciesBranches,
  getEvolutionForecast
} from '../src/evolution.js';
import { Pet } from '../src/pet.js';
import { DungeonMap } from '../src/dungeon_generator.js';
import { ExpeditionEngine } from '../src/adventure.js';
import { sanitizePetRecord } from '../src/storage.js';
import { getContextualSpeech, CompanionTelemetry } from '../src/telemetry.js';

function completePuffil(overrides = {}) {
  return new Pet({
    speciesId: 'puffil',
    stageStartedTimestamp: Date.now() - 40 * 3600 * 1000,
    dietMeat: 6,
    dietSnack: 1,
    crawlsCompleted: 2,
    nurseryGamesPlayed: 3,
    weight: 14,
    careMistakes: 0,
    ...overrides
  });
}

test('evolution branch arrays are immutable across repeated forecasts', () => {
  for (const id of ['puffil', 'droplette']) {
    const first = getSpeciesBranches(id).length;
    for (let i = 0; i < 50; i++) getSpeciesBranches(id);
    const after = getSpeciesBranches(id);
    assert.equal(after.length, first, `${id} branch count must stay stable`);
    const penaltyCount = after.filter(b => b.targetId === 'slimesludge').length;
    assert.equal(penaltyCount, 1, `${id} must expose exactly one penalty branch`);
  }
});

test('time alone no longer bypasses branch requirements or forces a penalty mutation', () => {
  const pet = completePuffil({
    dietMeat: 0,
    dietSnack: 0,
    crawlsCompleted: 0,
    nurseryGamesPlayed: 0,
    weight: 5,
    careMistakes: 0
  });
  const forecast = pet.getEvolutionForecast();
  assert.equal(forecast.isEpochComplete, true);
  assert.equal(forecast.canEvolveNow, false);
  assert.equal(forecast.projectedBranch?.isPenalty, false);
  assert.equal(pet.evolutionReady, false);
});

test('met branch unlocks evolution at epoch completion', () => {
  const pet = completePuffil();
  const forecast = pet.getEvolutionForecast();
  assert.equal(forecast.isEpochComplete, true);
  assert.equal(forecast.projectedBranch?.targetId, 'emberpup');
  assert.equal(forecast.canEvolveNow, true);
  assert.equal(pet.evolutionReady, true);
});

test('contextual speech always exposes env metadata', () => {
  const egg = new Pet();
  const contexts = [
    getContextualSpeech(egg, { hourOfDay: 12 }),
    getContextualSpeech(new Pet({ speciesId: 'puffil', isSick: true }), { hourOfDay: 12 }),
    getContextualSpeech(new Pet({ speciesId: 'puffil', isSleeping: true }), { hourOfDay: 12 }),
    getContextualSpeech(new Pet({ speciesId: 'puffil', isDead: true, deathReason: 'Test' }), { hourOfDay: 12 })
  ];
  for (const speech of contexts) {
    assert.ok(speech.env, 'speech result must include env');
    assert.equal(typeof speech.env.circadianLabel, 'string');
    assert.equal(typeof speech.env.buffActive, 'boolean');
  }
});

test('CompanionTelemetry accepts an options object with onUpdate callback', async () => {
  let calls = 0;
  const telemetry = new CompanionTelemetry({ onUpdate: () => { calls++; } });
  await telemetry.init();
  assert.equal(typeof telemetry.onUpdate, 'function');
  assert.ok(calls >= 0);
});

test('dungeon west movement decrements X instead of moving east', () => {
  const map = new DungeonMap({ name: 'Test', wildEncounters: [] }, 0, 5);
  const room = (x, y, doors) => ({ x, y, doors, isExplored: false, isCleared: false });
  map.rooms = new Map([
    ['1,1', room(1, 1, { N: false, S: false, E: true, W: true })],
    ['0,1', room(0, 1, { N: false, S: false, E: true, W: false })],
    ['2,1', room(2, 1, { N: false, S: false, E: false, W: true })]
  ]);
  map.playerX = 1;
  map.playerY = 1;

  assert.equal(map.move('W'), true);
  assert.equal(map.playerX, 0);
  assert.equal(map.move('E'), true);
  assert.equal(map.playerX, 1);
});

test('sanitizePetRecord strips HTML and clamps unsafe imported values', () => {
  const cleaned = sanitizePetRecord({
    speciesId: '<script>bad</script>',
    name: '<img src=x onerror=alert(1)>',
    satiety: 99999,
    energy: 'not-a-number',
    dailyQuests: [{ id: '<b>q</b>', text: '<i>Bounty</i>', target: 1, current: 0 }],
    discoveredSpecies: { puffil: true, not_a_species: true }
  });

  assert.equal(cleaned.speciesId, 'egg_solar');
  assert.ok(!cleaned.name.includes('<') && !cleaned.name.includes('>'));
  assert.ok(cleaned.name.length <= 24);
  assert.equal(cleaned.satiety, 100);
  assert.equal(cleaned.energy, 100);
  assert.ok(!cleaned.dailyQuests[0].id.includes('<'));
  assert.ok(!cleaned.dailyQuests[0].text.includes('<'));
  assert.equal(cleaned.discoveredSpecies.not_a_species, undefined);
  assert.equal(cleaned.discoveredSpecies.puffil, true);
});

test('chest rooms expose an answerable tumbler puzzle and resolve rewards', () => {
  const pet = {
    species: { stageLevel: 2 },
    currentZoneIndex: 0,
    inventory: { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 },
    happiness: 100,
    discipline: 50,
    addBondXp() {},
    recordExpeditionSteps() {},
    recalculate() {}
  };
  const engine = new ExpeditionEngine(pet);
  engine.startInteractivePuzzle('chest');
  assert.equal(engine.activePuzzle.type, 'chest');
  assert.equal(engine.activePuzzle.options.length, 3);
  assert.ok(engine.activePuzzle.target);

  const correctIdx = engine.activePuzzle.options.indexOf(engine.activePuzzle.target);
  engine.solvePuzzleChoice(correctIdx);
  assert.equal(engine.activePuzzle, null);
  assert.equal(engine.floorIndex, 0, 'resolving a room must not silently advance the floor');
  assert.equal(pet.inventory.elementalShards, 4);
  assert.equal(pet.inventory.ancientRunes, 1);
});

test('expedition steps advance the wild-scout bounty', () => {
  const pet = new Pet({ speciesId: 'emberpup' }); // Stage 2, wild-scout bounty
  const quest = pet.dailyQuests.find(q => q.id === 'wild_scout');
  assert.ok(quest, 'Stage 2 should have a wild-scout bounty');
  pet.recordExpeditionSteps(quest.target);
  assert.equal(quest.completed, true);
  assert.ok(pet.stepsWalked >= quest.target);
});

test('care action numbers match the HUD promises', () => {
  const pet = new Pet({
    speciesId: 'puffil',
    satiety: 50,
    energy: 50,
    happiness: 50,
    weight: 5
  });

  assert.equal(pet.feedMeat(), true);
  assert.equal(pet.satiety, 80);       // +30% Satiety
  assert.equal(pet.weight, 7);         // +2g Weight
  assert.equal(pet.careAccelerationMs, 10 * 60 * 1000); // -10m Epoch

  assert.equal(pet.feedSnack(), true);
  assert.equal(pet.satiety, 95);       // +15% Satiety
  assert.equal(pet.energy, 70);        // +20% Energy
  assert.equal(pet.happiness, 80);     // +25% Happiness (after meat's +5)

  pet.poopCount = 1;
  pet.happiness = 50;
  assert.equal(pet.cleanPoop(), true);
  assert.equal(pet.happiness, 65);     // +15% Happiness

  const atkBefore = pet.atk;
  pet.energy = 100;
  pet.train(false);
  assert.equal(pet.atk, atkBefore + 1); // "Good Effort! +1 Stat"
});

test('egg hatching needs steps or shell warmth even after the epoch completes', () => {
  const coldEgg = new Pet({
    speciesId: 'egg_solar',
    stageStartedTimestamp: Date.now() - 3 * 3600 * 1000,
    stepsWalked: 0,
    eggWarmthTaps: 0
  });
  assert.equal(coldEgg.getEvolutionForecast().isEpochComplete, true);
  assert.equal(coldEgg.evolutionReady, false);

  const walkedEgg = new Pet({
    speciesId: 'egg_solar',
    stageStartedTimestamp: Date.now() - 3 * 3600 * 1000,
    stepsWalked: 25
  });
  assert.equal(walkedEgg.evolutionReady, true);

  const warmedEgg = new Pet({
    speciesId: 'egg_solar',
    stageStartedTimestamp: Date.now() - 3 * 3600 * 1000,
    stepsWalked: 0,
    eggWarmthTaps: 8
  });
  assert.equal(warmedEgg.evolutionReady, true);
});

test('long-term feeding respects a stage-appropriate weight ceiling', () => {
  const pet = new Pet({ speciesId: 'puffil', weight: 49 });
  for (let i = 0; i < 40; i++) {
    pet.satiety = 0;
    pet.feedMeat();
  }
  assert.ok(pet.weight <= pet.weightCap, `weight ${pet.weight} exceeded cap ${pet.weightCap}`);
  assert.equal(pet.weightCap, 50);
});

test('sanitizePetRecord hardens accumulators, timestamps and booleans', () => {
  const cleaned = sanitizePetRecord({
    speciesId: 'puffil',
    satietyAccumMs: 1e999,
    energyAccumMs: -500,
    poopAccumMs: 'NaN',
    neglectAccumMs: 1e999,
    sicknessAccumMs: Infinity,
    starvationAccumMs: Number.MAX_SAFE_INTEGER,
    careAccelerationMs: 1e999,
    birthTimestamp: -1e999,
    lastSimTimestamp: 1e999,
    stageStartedTimestamp: 0,
    lastDailyReset: 'not-a-date',
    isDead: 'false',
    isSick: 'false',
    isSleeping: 'false',
    dailyQuests: [{ id: 'q', text: 't', target: 1, current: 0, completed: 'false' }]
  });

  assert.ok(cleaned.satietyAccumMs <= 7 * 24 * 3600 * 1000);
  assert.ok(cleaned.energyAccumMs >= 0);
  assert.ok(cleaned.poopAccumMs >= 0);
  assert.ok(cleaned.neglectAccumMs <= 7 * 24 * 3600 * 1000);
  assert.ok(cleaned.sicknessAccumMs <= 7 * 24 * 3600 * 1000);
  assert.ok(cleaned.starvationAccumMs <= 7 * 24 * 3600 * 1000);
  assert.ok(cleaned.careAccelerationMs <= 10 * 365 * 24 * 3600 * 1000);
  assert.equal(cleaned.isDead, false);
  assert.equal(cleaned.isSick, false);
  assert.equal(cleaned.isSleeping, false);
  assert.equal(cleaned.dailyQuests[0].completed, false);
  for (const key of ['birthTimestamp', 'lastSimTimestamp', 'stageStartedTimestamp', 'lastDailyReset']) {
    assert.ok(Number.isFinite(cleaned[key]));
    assert.ok(cleaned[key] > 0);
  }
});

test('feeding consumes inventory and stops at zero', () => {
  const pet = new Pet({ speciesId: 'puffil', satiety: 20, energy: 20, happiness: 20 });
  pet.inventory.meat = 2;
  pet.inventory.energyBerries = 1;

  assert.equal(pet.feedMeat(), true);
  assert.equal(pet.inventory.meat, 1);
  assert.equal(pet.feedMeat(), true);
  assert.equal(pet.inventory.meat, 0);
  pet.satiety = 0;
  assert.equal(pet.feedMeat(), false);
  assert.equal(pet.inventory.meat, 0);

  assert.equal(pet.feedSnack(), true);
  assert.equal(pet.inventory.energyBerries, 0);
  pet.energy = 0;
  pet.happiness = 0;
  pet.satiety = 0;
  assert.equal(pet.feedSnack(), false);
});

test('daily reset grants a supply drop and marks it pending', () => {
  const pet = new Pet({ speciesId: 'puffil' });
  pet.inventory.meat = 0;
  pet.inventory.energyBerries = 0;
  pet.lastDailyReset = Date.now() - (2 * 24 * 60 * 60 * 1000);
  pet.advanceSimulation(1000);
  assert.equal(pet.inventory.meat, 4);
  assert.equal(pet.inventory.energyBerries, 4);
  assert.equal(pet.supplyDropPending, true);
  pet.supplyDropPending = false;
  pet.advanceSimulation(1000);
  assert.equal(pet.inventory.meat, 4, 'the drop must not repeat on every tick');
});
