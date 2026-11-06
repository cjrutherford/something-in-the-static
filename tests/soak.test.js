// Phase 3 long-save / performance soak tests.
//
// These are deliberately deterministic and dependency-free: they exercise the
// real Pet metabolism engine, the evolution forecast tree, and the storage
// serialization boundary without touching localStorage or the DOM. The goal is
// to catch the failure classes that only show up after weeks of simulated play
// or thousands of UI redraws: NaN/Infinity vitals, unbounded arrays, and
// save-record shape drift.
import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { Pet, MS_PER_HOUR, MS_PER_DAY } from '../src/pet.js';
import { serializePet, sanitizePetRecord } from '../src/storage.js';
import { getSpeciesBranches } from '../src/evolution.js';

const SOAK_DAYS = 30;
const SOAK_HOURS = SOAK_DAYS * 24;
const SUITE_BUDGET_MS = 3000;

const suiteStarted = performance.now();

// A finite number that is inside the documented stored range.
function assertVitalsSane(pet, label) {
  const fields = {
    satiety: [pet.satiety, 0, pet.maxSatiety],
    energy: [pet.energy, 0, pet.maxEnergy],
    happiness: [pet.happiness, 0, pet.maxHappiness],
    hp: [pet.hp, 0, pet.maxHp],
    discipline: [pet.discipline, 0, 100],
    weight: [pet.weight, 0, 10_000],
    careMistakes: [pet.careMistakes, 0, 1000],
    poopCount: [pet.poopCount, 0, 4],
    ageDays: [pet.ageDays, 0, 100_000],
    satietyAccumMs: [pet.satietyAccumMs, 0, Number.MAX_SAFE_INTEGER],
    energyAccumMs: [pet.energyAccumMs, 0, Number.MAX_SAFE_INTEGER],
    poopAccumMs: [pet.poopAccumMs, 0, Number.MAX_SAFE_INTEGER],
    neglectAccumMs: [pet.neglectAccumMs, 0, Number.MAX_SAFE_INTEGER],
    sicknessAccumMs: [pet.sicknessAccumMs, 0, Number.MAX_SAFE_INTEGER],
    starvationAccumMs: [pet.starvationAccumMs, 0, Number.MAX_SAFE_INTEGER]
  };

  for (const [field, [value, min, max]] of Object.entries(fields)) {
    assert.ok(
      Number.isFinite(value),
      `${label}: ${field} is not finite (${String(value)})`
    );
    assert.ok(
      value >= min && value <= max,
      `${label}: ${field} out of range (${value} not in [${min}, ${max}])`
    );
  }

  assert.equal(typeof pet.isDead, 'boolean', `${label}: isDead should be boolean`);
  assert.equal(typeof pet.isSick, 'boolean', `${label}: isSick should be boolean`);
}

function makeAdult(speciesId) {
  const pet = new Pet();
  pet.speciesId = speciesId;
  // Give the pet a plausible long-lived state so the forecast traverses the
  // same branch recipes a real save would.
  pet.stageStartedTimestamp = Date.now() - (20 * MS_PER_DAY);
  pet.careAccelerationMs = 0;
  pet.satiety = 70;
  pet.energy = 60;
  pet.happiness = 70;
  pet.discipline = 60;
  pet.weight = 30;
  pet.dietMeat = 6;
  pet.dietSnack = 2;
  pet.careMistakes = 0;
  pet.trainingsCount = 20;
  pet.battlesWon = 10;
  pet.stepsWalked = 300;
  pet.nurseryGamesPlayed = 4;
  pet.lullabiesSung = 3;
  pet.crawlsCompleted = 3;
  pet.targetDrillsHit = 8;
  pet.sparringMatchesWon = 5;
  pet.meditationCount = 2;
  pet.relicsForged = 1;
  return pet;
}

test('30 simulated days of hourly care plus catch-up jumps stays finite and in range', () => {
  const pet = makeAdult('puffil');
  pet.stageStartedTimestamp = Date.now();
  pet.weight = 5;
  pet.dietMeat = 0;
  pet.dietSnack = 0;
  pet.trainingsCount = 0;
  pet.battlesWon = 0;
  pet.stepsWalked = 0;
  pet.inventory.meat = 999; // isolate the lifecycle soak from supply economics

  let sawDeathEvent = false;
  let catchUpJumps = 0;
  let lastDay = 0;

  for (let hour = 0; hour < SOAK_HOURS; hour++) {
    const hourOfDay = hour % 24;
    const shouldSleep = hourOfDay >= 22 || hourOfDay < 6;
    if (pet.isSleeping !== shouldSleep) pet.toggleSleep();

    let event = null;
    if (hour === 120 || hour === 300 || hour === 500) {
      // Simulate a client that was closed for two hours: the offline catch-up
      // path must agree with the open-tab tick path closely enough to stay sane.
      pet.satiety = Math.max(pet.satiety, 90);
      pet.simulateCatchUp(2 * MS_PER_HOUR);
      catchUpJumps++;
    } else {
      event = pet.advanceSimulation(MS_PER_HOUR);
    }

    if (!pet.isSleeping && !pet.isDead) {
      if (pet.satiety < 60) pet.feedMeat();
      if (pet.poopCount >= 2) pet.cleanPoop();
      if (pet.isSick) pet.heal();
    }

    if (event?.event === 'dead') sawDeathEvent = true;

    assertVitalsSane(pet, `hour ${hour}`);

    const day = Math.floor(pet.ageDays);
    if (day !== lastDay) {
      lastDay = day;
      assert.ok(day <= SOAK_DAYS + 1, `age outran the simulated window at hour ${hour}: ${pet.ageDays}`);
    }
  }

  assert.equal(catchUpJumps, 3, 'the soak should exercise three offline catch-up jumps');
  assert.equal(pet.isDead, false, `a cared-for pet should survive 30 days, died: ${pet.deathReason}`);
  assert.equal(pet.deathReason, '', 'a living pet should have an empty death reason');
  assert.equal(sawDeathEvent, false, 'a cared-for pet should not emit a death event');
  assert.ok(pet.ageDays >= SOAK_DAYS, `age should cover at least ${SOAK_DAYS} days, saw ${pet.ageDays}`);
  assert.ok(pet.ageDays <= SOAK_DAYS + 1, `age should not overshoot the simulated window, saw ${pet.ageDays}`);

  // Sleep cycle should have restored energy at least sometimes; this guards
  // against a regression where sleep recovery silently stops.
  assert.ok(pet.energy > 0, 'energy should not be permanently pinned at zero with a sleep cycle');
});

test('30 simulated days of total neglect reaches death without throwing or producing NaN', () => {
  const pet = makeAdult('puffil');
  pet.stageStartedTimestamp = Date.now();
  pet.weight = 5;
  pet.satiety = 80;
  pet.energy = 100;
  pet.happiness = 80;

  let deathHour = null;
  for (let hour = 0; hour < SOAK_HOURS; hour++) {
    assert.doesNotThrow(() => pet.advanceSimulation(MS_PER_HOUR), `hour ${hour} must not throw`);
    if (pet.isDead && deathHour === null) deathHour = hour;
    assertVitalsSane(pet, `neglect hour ${hour}`);
  }

  assert.equal(pet.isDead, true, 'a completely neglected pet should eventually die');
  assert.ok(pet.deathReason.length > 0, 'death should record a reason');
  assert.ok(deathHour !== null && deathHour < SOAK_HOURS, 'death should occur inside the 30-day window');
  assert.equal(pet.hp, 0, 'dead pets have zero HP');

  // Post-death catch-up calls are the dangerous path: a 30-day offline gap on
  // an already-dead save must be a no-op, not a re-entrant death loop.
  assert.doesNotThrow(() => pet.simulateCatchUp(30 * MS_PER_DAY));
  assert.doesNotThrow(() => pet.advanceSimulation(30 * MS_PER_DAY));
  assertVitalsSane(pet, 'post-death catch-up');
  assert.equal(pet.isDead, true, 'post-death catch-up must not resurrect the pet');
  assert.equal(pet.hp, 0, 'post-death catch-up must not change HP');
});

test('Evolution forecast branch arrays stay exactly stable across thousands of calls', () => {
  const cases = ['puffil', 'droplette', 'ignisrex'];
  const baseline = new Map();

  for (const speciesId of cases) {
    const pet = makeAdult(speciesId);
    const expected = getSpeciesBranches(speciesId);
    baseline.set(speciesId, expected.length);

    const first = pet.getEvolutionForecast();
    assert.equal(first.branches.length, expected.length, `${speciesId}: forecast should mirror the species tree`);
    assert.ok(first.branches.length > 0, `${speciesId}: stage should have forecast branches`);
    assert.ok(first.branches.length <= 7, `${speciesId}: forecast branch count should stay small (≤7), saw ${first.branches.length}`);

    const firstCriteria = first.branches.map((b) => b.criteria.length);
    const firstTargets = first.branches.map((b) => b.targetId);

    for (let i = 0; i < 5000; i++) {
      const forecast = pet.getEvolutionForecast();
      assert.equal(
        forecast.branches.length,
        first.branches.length,
        `${speciesId}: branch count changed on iteration ${i}`
      );
    }

    // Mutating a returned forecast must not poison future forecasts. This is
    // the exact regression an old module-level branch cache produced.
    const mutable = pet.getEvolutionForecast();
    mutable.branches.push({ targetId: 'injected' });
    mutable.branches[0].criteria.push({ id: 'injected' });

    const afterMutation = pet.getEvolutionForecast();
    assert.equal(afterMutation.branches.length, first.branches.length, `${speciesId}: returned array aliases internal state`);
    assert.deepEqual(
      afterMutation.branches.map((b) => b.criteria.length),
      firstCriteria,
      `${speciesId}: returned criteria arrays alias internal state`
    );
    assert.deepEqual(
      afterMutation.branches.map((b) => b.targetId),
      firstTargets,
      `${speciesId}: branch target order changed after repeated forecasts`
    );
    assert.deepEqual(
      [...new Set(afterMutation.branches.map((b) => b.targetId))],
      firstTargets,
      `${speciesId}: duplicate branch targets detected`
    );
  }

  // The species tree itself must not grow either: stage 4 has 6 branches
  // (3 noble + 3 penalty) and stage 1 has 4 (3 noble + the slime penalty).
  assert.equal(baseline.get('puffil'), 4);
  assert.equal(baseline.get('droplette'), 4);
  assert.equal(baseline.get('ignisrex'), 6);
  assert.equal(getSpeciesBranches('puffil').length, 4, 'species branch recipe leaked into module state');
  assert.equal(getSpeciesBranches('droplette').length, 4, 'species branch recipe leaked into module state');
  assert.equal(getSpeciesBranches('ignisrex').length, 6, 'species branch recipe leaked into module state');
});

test('serializePet / sanitizePetRecord loop keeps a stable save shape and size', () => {
  const pet = makeAdult('puffil');
  pet.advanceSimulation(6 * MS_PER_HOUR);
  pet.feedMeat();
  pet.cleanPoop();

  const firstRaw = serializePet(pet);
  const firstClean = sanitizePetRecord(firstRaw);
  assert.ok(firstClean, 'a valid pet should sanitize to a record');

  const firstKeys = Object.keys(firstRaw).sort();
  const firstCleanKeys = Object.keys(firstClean).sort();
  const firstSize = JSON.stringify(firstClean).length;
  const firstDailyQuestKeys = firstClean.dailyQuests.map((q) => Object.keys(q).sort());

  assert.equal(
    firstKeys.join(','),
    firstCleanKeys.join(','),
    'sanitizePetRecord must not add or drop top-level save fields'
  );
  assert.ok(firstSize < 4096, `a single save record should stay small, saw ${firstSize} bytes`);

  for (let i = 0; i < 2000; i++) {
    const raw = serializePet(pet);
    const clean = sanitizePetRecord(raw);
    assert.ok(clean, `iteration ${i}: sanitize returned null`);
    assert.deepEqual(Object.keys(raw).sort(), firstKeys, `iteration ${i}: serialize shape drifted`);
    assert.deepEqual(Object.keys(clean).sort(), firstCleanKeys, `iteration ${i}: sanitize shape drifted`);
    assert.equal(JSON.stringify(clean).length, firstSize, `iteration ${i}: save size drifted`);
    assert.deepEqual(
      clean.dailyQuests.map((q) => Object.keys(q).sort()),
      firstDailyQuestKeys,
      `iteration ${i}: daily quest shape drifted`
    );

    for (const field of ['satiety', 'energy', 'happiness', 'hp', 'weight', 'ageDays']) {
      assert.ok(Number.isFinite(clean[field]), `iteration ${i}: ${field} became non-finite`);
    }
  }

  // A save loaded from disk goes through sanitize again on the next autosave.
  // It must be idempotent or every reload would churn the record.
  const secondPass = sanitizePetRecord(sanitizePetRecord(firstRaw));
  assert.equal(JSON.stringify(secondPass), JSON.stringify(firstClean), 'sanitizePetRecord should be idempotent');

  // Oversized / hostile input must be clamped rather than throwing.
  const polluted = sanitizePetRecord({
    ...firstRaw,
    satiety: Number.NaN,
    happiness: Infinity,
    weight: -50,
    poopCount: 999,
    name: '<script>alert(1)</script>',
    ageDays: 1e12
  });
  assert.ok(polluted, 'polluted save should still sanitize');
  assert.equal(polluted.satiety, 80, 'NaN satiety should fall back to the default');
  assert.equal(polluted.happiness, 80, 'non-finite happiness should fall back to the default');
  assert.equal(polluted.weight, 0, 'negative weight should clamp to zero');
  assert.equal(polluted.poopCount, 4, 'poop count should clamp to the UI maximum');
  assert.ok(!polluted.name.includes('<') && !polluted.name.includes('>'), 'name should be scrubbed');
  assert.ok(Number.isFinite(polluted.ageDays) && polluted.ageDays <= 100_000, 'age should clamp to the storage ceiling');
});

test('soak suite stays inside the 3 second performance budget', () => {
  const elapsed = performance.now() - suiteStarted;
  assert.ok(
    elapsed < SUITE_BUDGET_MS,
    `soak suite took ${elapsed.toFixed(0)}ms, budget is ${SUITE_BUDGET_MS}ms`
  );
});
