import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SPECIES, EGGS } from '../src/creatures.js';
import {
  STAGE_EPOCHS_HOURS,
  getSpeciesBranches,
  evaluateBranch,
  getEvolutionForecast,
  resolveEvolutionTarget
} from '../src/evolution.js';

function makeMockPet(overrides = {}) {
  const speciesId = overrides.speciesId || 'puffil';
  const sp = ALL_SPECIES[speciesId] || ALL_SPECIES.puffil;
  return {
    speciesId,
    species: sp,
    isDead: false,
    hasFailedStage: false,
    stageStartedTimestamp: Date.now() - (18 * 3600 * 1000),
    careAccelerationMs: 0,
    satiety: 85,
    maxSatiety: 100,
    energy: 80,
    maxEnergy: 100,
    happiness: 80,
    maxHappiness: 100,
    discipline: 60,
    careMistakes: 0,
    weight: 14,
    dietMeat: 6,
    dietSnack: 1,
    stepsWalked: 30,
    nurseryGamesPlayed: 3,
    lullabiesSung: 2,
    crawlsCompleted: 2,
    trainingsCount: 0,
    targetDrillsHit: 0,
    sparringMatchesWon: 0,
    battlesWon: 0,
    battlesLost: 0,
    pvpWins: 0,
    tamerBondLevel: 1,
    tamerBondXp: 50,
    relicsForged: 0,
    meditationCount: 0,
    inventory: { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 },
    getHoursInCurrentStage() {
      if (overrides.hoursInStage !== undefined) return overrides.hoursInStage;
      return 18;
    },
    getDaysInCurrentStage() {
      return this.getHoursInCurrentStage() / 24;
    },
    ...overrides
  };
}

test('Stage epochs match the long-term multi-month specification', () => {
  assert.equal(STAGE_EPOCHS_HOURS[0], 2);
  assert.equal(STAGE_EPOCHS_HOURS[1], 36);
  assert.equal(STAGE_EPOCHS_HOURS[2], 168);
  assert.equal(STAGE_EPOCHS_HOURS[3], 840);
  assert.equal(STAGE_EPOCHS_HOURS[4], 2160);
});

test('Every species in ALL_SPECIES is reachable from the 6 starter eggs and has valid evolution branches', () => {
  const visited = new Set(EGGS.map(e => e.id));
  const queue = [...visited];

  while (queue.length > 0) {
    const currId = queue.shift();
    const sp = ALL_SPECIES[currId];
    assert.ok(sp, `Species ${currId} must exist in ALL_SPECIES`);

    if (sp.stageLevel < 5) {
      const branches = getSpeciesBranches(currId);
      assert.ok(branches.length > 0, `${currId} (Stage ${sp.stageLevel}) must have at least 1 evolution branch`);

      for (const b of branches) {
        assert.ok(ALL_SPECIES[b.targetId], `Target ${b.targetId} from ${currId} must exist in ALL_SPECIES`);
        assert.ok(Array.isArray(b.requirements) && b.requirements.length > 0, `Branch ${currId} -> ${b.targetId} must define requirements`);
        if (!visited.has(b.targetId)) {
          visited.add(b.targetId);
          queue.push(b.targetId);
        }
      }
    }
  }

  const allIds = Object.keys(ALL_SPECIES);
  const unreachable = allIds.filter(id => !visited.has(id));
  assert.deepEqual(unreachable, [], `Unreachable orphaned species found: ${unreachable.join(', ')}`);
});

test('Forecast distinguishes epoch time progress from branch qualification and steers trajectory by stats/diet', () => {
  // Meat-fed Puffil -> Emberpup
  const meatPet = makeMockPet({
    speciesId: 'puffil',
    hoursInStage: 18, // 50% of 36h
    dietMeat: 6,
    dietSnack: 1,
    weight: 12,
    crawlsCompleted: 2,
    nurseryGamesPlayed: 3,
    lullabiesSung: 1,
    discipline: 50
  });

  const forecastMeat = getEvolutionForecast(meatPet);
  assert.equal(forecastMeat.epochProgressPct, 50);
  assert.equal(forecastMeat.isEpochComplete, false);
  assert.equal(forecastMeat.canEvolveNow, false);
  assert.equal(forecastMeat.projectedBranch.targetId, 'emberpup');

  // Snack-fed Puffil -> Scaleling
  const snackPet = makeMockPet({
    speciesId: 'puffil',
    hoursInStage: 36, // 100% of 36h
    dietMeat: 1,
    dietSnack: 6,
    weight: 12,
    nurseryGamesPlayed: 3,
    lullabiesSung: 2,
    discipline: 50
  });

  const forecastSnack = getEvolutionForecast(snackPet);
  assert.equal(forecastSnack.epochProgressPct, 100);
  assert.equal(forecastSnack.isEpochComplete, true);
  assert.equal(forecastSnack.canEvolveNow, true);
  assert.equal(forecastSnack.projectedBranch.targetId, 'scaleling');
  assert.equal(resolveEvolutionTarget(snackPet), 'scaleling');

  // Mystic/Disciplined balanced Puffil -> Sparkit
  const mysticPet = makeMockPet({
    speciesId: 'puffil',
    hoursInStage: 36,
    dietMeat: 3,
    dietSnack: 3,
    discipline: 65,
    lullabiesSung: 3,
    nurseryGamesPlayed: 3,
    crawlsCompleted: 2,
    careMistakes: 0
  });
  assert.equal(resolveEvolutionTarget(mysticPet), 'sparkit');
});

test('High care mistakes steer forecast and evolution to penalty mutation forms', () => {
  const neglectedBaby = makeMockPet({
    speciesId: 'puffil',
    hoursInStage: 36,
    careMistakes: 5,
    discipline: 20
  });

  const forecast = getEvolutionForecast(neglectedBaby);
  assert.equal(forecast.projectedBranch.targetId, 'slimesludge');
  assert.equal(forecast.projectedBranch.isPenalty, true);
  assert.equal(resolveEvolutionTarget(neglectedBaby), 'slimesludge');
});

test('Champion to Ascendant Mega branches are 100% single-player reachable without PvP lock', () => {
  const champPet = makeMockPet({
    speciesId: 'ignisrex',
    hoursInStage: 2160, // 90 days
    atk: 95,
    def: 65,
    spd: 60,
    spi: 60,
    discipline: 90,
    tamerBondLevel: 6,
    battlesWon: 32,
    battlesLost: 4,
    pvpWins: 0, // Zero PvP wins!
    trainingsCount: 45,
    stepsWalked: 550,
    relicsForged: 2,
    careMistakes: 1,
    inventory: { meat: 10, energyBerries: 10, ancientRunes: 4, elementalShards: 12 }
  });

  const branches = getSpeciesBranches('ignisrex').filter(b => !b.isPenalty);
  assert.equal(branches.length, 3);
  for (const b of branches) {
    const evaluated = evaluateBranch(champPet, b);
    assert.equal(evaluated.met, true, `Branch ${b.targetId} should be unlockable in single-player with zero PvP wins`);
  }
});
