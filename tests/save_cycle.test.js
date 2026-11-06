// Phase 4 — save / reload / backup integrity tests.
//
// These exercise the real persistence boundary (`src/storage.js`) without a
// DOM: a tiny in-memory localStorage shim is installed globally, plus a
// minimal `document`/object-URL shim so `exportSaveBackup()` can be driven
// through its real code path. No jsdom, no app-source changes.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { Pet, MS_PER_HOUR, MS_PER_DAY } from '../src/pet.js';
import {
  SAVE_KEY,
  SANCTUARY_KEY,
  ACTIVE_SLOT_KEY,
  sanitizePetRecord,
  autoSave,
  loadSavedPet,
  exportSaveBackup,
  importSaveBackup,
  getSanctuaryPets,
  getActiveSlotIndex,
  setActiveSlotIndex,
  getStoredCodex
} from '../src/storage.js';

// ---------------------------------------------------------------------------
// In-memory localStorage shim (Node has no localStorage in the default test
// runner; this keeps the storage module on its real `localStorage` branch).
// ---------------------------------------------------------------------------
const store = new Map();
const localStorageShim = {
  get length() { return store.size; },
  key(index) { return [...store.keys()][index] ?? null; },
  getItem(key) { return store.has(String(key)) ? store.get(String(key)) : null; },
  setItem(key, value) { store.set(String(key), String(value)); },
  removeItem(key) { store.delete(String(key)); },
  clear() { store.clear(); }
};
globalThis.localStorage = localStorageShim;

function resetStorage() {
  store.clear();
}

beforeEach(() => {
  resetStorage();
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function finiteInRange(value, min, max, label) {
  assert.ok(Number.isFinite(value), `${label} should be finite, got ${String(value)}`);
  assert.ok(value >= min && value <= max, `${label} should be in [${min}, ${max}], got ${value}`);
}

function makeBaby({ speciesId = 'puffil', name = 'Unit Puff', now = Date.now() } = {}) {
  const pet = new Pet({
    speciesId,
    name,
    personality: 'Brave',
    birthTimestamp: now - (2 * MS_PER_DAY),
    lastSimTimestamp: now,
    stageStartedTimestamp: now - (1 * MS_PER_DAY),
    ageDays: 2,
    satiety: 42,
    energy: 37,
    happiness: 64,
    weight: 23,
    hp: 22,
    maxHp: 22,
    atk: 7,
    def: 4,
    spd: 5,
    spi: 10,
    careMistakes: 2,
    inventory: { meat: 7, energyBerries: 3, ancientRunes: 2, elementalShards: 4 },
    eggWarmthTaps: 17,
    nurseryGamesPlayed: 4,
    lullabiesSung: 3,
    crawlsCompleted: 2,
    targetDrillsHit: 1,
    stepsWalked: 33,
    eggCarrierSteps: 21,
    discoveredSpecies: { egg_solar: true, puffil: true }
  });
  pet.dailyQuests = [
    { id: 'baby_feed', text: 'Nourish baby with warm meals', target: 4, current: 2, completed: false, reward: '💎 2x Elemental Shards' },
    { id: 'nursery_peek', text: 'Play Nursery Peek-A-Boo', target: 3, current: 1, completed: false, reward: '🍖 Protein Meat x3' }
  ];
  return pet;
}

// A repeatable "reload": storage has no module-level cache, but stringifying and
// re-parsing the record proves the value really came back from localStorage
// rather than from a live object reference.
function reloadFromStorage() {
  const raw = localStorage.getItem(SANCTUARY_KEY);
  assert.ok(raw, 'expected a sanctuary record in localStorage');
  return loadSavedPet();
}

function installExportShims() {
  const captured = [];
  const originalDocument = globalThis.document;
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;

  globalThis.document = {
    createElement() {
      return {
        href: '',
        download: '',
        click() {},
        setAttribute() {}
      };
    },
    body: {
      appendChild() {},
      removeChild() {}
    }
  };
  URL.createObjectURL = (blob) => {
    captured.push(blob);
    return `blob:save-cycle-test/${captured.length}`;
  };
  URL.revokeObjectURL = () => {};

  return {
    captured,
    async restore() {
      globalThis.document = originalDocument;
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }
  };
}

// ---------------------------------------------------------------------------
// 1. Single-pet round trip
// ---------------------------------------------------------------------------
test('autoSave -> loadSavedPet preserves core companion fields', () => {
  const stageStart = Date.now() - (36 * MS_PER_HOUR);
  const pet = makeBaby();
  pet.stageStartedTimestamp = stageStart;
  pet.satiety = 42;
  pet.energy = 37;
  pet.happiness = 64;
  pet.weight = 23;
  pet.careMistakes = 2;
  pet.eggWarmthTaps = 17;
  pet.inventory = { meat: 7, energyBerries: 3, ancientRunes: 2, elementalShards: 4 };

  assert.equal(autoSave(pet), true, 'autoSave should succeed with storage available');
  assert.ok(localStorage.getItem(SAVE_KEY), 'autoSave should write the legacy SAVE_KEY record');
  assert.ok(localStorage.getItem(SAVE_KEY + '_SIG'), 'autoSave should write a checksum signature');

  const loaded = reloadFromStorage();
  assert.ok(loaded, 'loadSavedPet should return a record');

  assert.equal(loaded.speciesId, 'puffil');
  assert.equal(loaded.name, 'Unit Puff');
  assert.equal(loaded.satiety, 42);
  assert.equal(loaded.energy, 37);
  assert.equal(loaded.happiness, 64);
  assert.equal(loaded.weight, 23);
  assert.equal(loaded.careMistakes, 2);
  assert.equal(loaded.eggWarmthTaps, 17);
  assert.equal(loaded.stageStartedTimestamp, stageStart, 'stage epoch timestamp must be byte-stable');
  assert.equal(loaded.birthTimestamp, pet.birthTimestamp, 'birth timestamp must survive a reload');
  assert.equal(loaded.lastSimTimestamp, pet.lastSimTimestamp, 'last simulation timestamp must survive a reload');
  assert.equal(loaded.careAccelerationMs, pet.careAccelerationMs);
  assert.deepEqual(loaded.inventory, { meat: 7, energyBerries: 3, ancientRunes: 2, elementalShards: 4 });
  assert.deepEqual(loaded.dailyQuests, pet.dailyQuests);

  // Reconstructing the live Pet must not throw and must keep the same vitals.
  const revived = new Pet(loaded);
  assert.equal(revived.species.name, 'Puffil');
  assert.equal(revived.name, 'Unit Puff');
  assert.equal(revived.satiety, 42);
  assert.equal(revived.energy, 37);
  assert.equal(revived.happiness, 64);
  assert.equal(revived.weight, 23);
  assert.equal(revived.stageStartedTimestamp, stageStart);
  assert.equal(revived.eggWarmthTaps, 17);
  assert.deepEqual(revived.inventory, loaded.inventory);
  assert.equal(revived.dailyQuests.length, 2);
});

// ---------------------------------------------------------------------------
// 2. Multi-slot sanctuary
// ---------------------------------------------------------------------------
test('multi-slot sanctuary survives slot switches and a save/load cycle', () => {
  setActiveSlotIndex(0);
  const alpha = makeBaby({ speciesId: 'puffil', name: 'Alpha', now: Date.now() - 5000 });
  alpha.satiety = 30;
  alpha.inventory = { meat: 9, energyBerries: 1, ancientRunes: 0, elementalShards: 0 };
  assert.equal(autoSave(alpha), true);

  setActiveSlotIndex(1);
  const beta = makeBaby({ speciesId: 'droplette', name: 'Beta', now: Date.now() - 4000 });
  beta.satiety = 61;
  beta.eggWarmthTaps = 44;
  beta.inventory = { meat: 2, energyBerries: 8, ancientRunes: 3, elementalShards: 5 };
  assert.equal(autoSave(beta), true);

  setActiveSlotIndex(2);
  const gamma = makeBaby({ speciesId: 'sproutlet', name: 'Gamma', now: Date.now() - 3000 });
  gamma.satiety = 88;
  gamma.careMistakes = 7;
  gamma.inventory = { meat: 1, energyBerries: 1, ancientRunes: 9, elementalShards: 9 };
  assert.equal(autoSave(gamma), true);

  const sanctuary = getSanctuaryPets();
  assert.equal(sanctuary.length, 3);
  assert.deepEqual(sanctuary.map((p) => p.name), ['Alpha', 'Beta', 'Gamma']);
  assert.equal(getActiveSlotIndex(), 2);

  // Switch back exactly like main.js switchPetSlot(): persist the current pet,
  // change the active slot, then load that slot's record.
  setActiveSlotIndex(1);
  const loadedBeta = reloadFromStorage();
  assert.equal(loadedBeta.name, 'Beta');
  assert.equal(loadedBeta.speciesId, 'droplette');
  assert.equal(loadedBeta.satiety, 61);
  assert.equal(loadedBeta.eggWarmthTaps, 44);
  assert.deepEqual(loadedBeta.inventory, { meat: 2, energyBerries: 8, ancientRunes: 3, elementalShards: 5 });

  // Mutate slot 1 and save; slot 0/2 must be untouched.
  const revivedBeta = new Pet(loadedBeta);
  revivedBeta.name = 'Beta Prime';
  revivedBeta.satiety = 12;
  assert.equal(autoSave(revivedBeta), true);

  setActiveSlotIndex(0);
  const loadedAlpha = reloadFromStorage();
  assert.equal(loadedAlpha.name, 'Alpha');
  assert.equal(loadedAlpha.satiety, 30);

  setActiveSlotIndex(2);
  const loadedGamma = reloadFromStorage();
  assert.equal(loadedGamma.name, 'Gamma');
  assert.equal(loadedGamma.careMistakes, 7);

  setActiveSlotIndex(1);
  const mutated = reloadFromStorage();
  assert.equal(mutated.name, 'Beta Prime');
  assert.equal(mutated.satiety, 12);

  const finalSanctuary = getSanctuaryPets();
  assert.equal(finalSanctuary.length, 3, 'switching slots must not duplicate or drop records');
  assert.deepEqual(finalSanctuary.map((p) => p.name), ['Alpha', 'Beta Prime', 'Gamma']);
});

// ---------------------------------------------------------------------------
// 3. Hostile / corrupt records
// ---------------------------------------------------------------------------
test('corrupt, tampered and hostile records are sanitized before use', () => {
  const raw = {
    speciesId: 'definitely_not_a_species',
    previousStageSpeciesId: 'also_fake',
    name: '<img src=x onerror=alert(1)>Bobby',
    personality: '<b>Brave</b>',
    // Placeholders become raw `1e999` JSON literals (JSON.parse -> Infinity);
    // a plain JS Infinity would stringify to null and lose the attack shape.
    satiety: '__INF__',
    maxSatiety: -10,
    energy: 'NaN',
    happiness: 9999,
    weight: '__INF__',
    careMistakes: -5,
    hp: '__INF__',
    maxHp: -1,
    poopCount: 99,
    ageDays: -3,
    inventory: {
      meat: '__INF__',
      energyBerries: -50,
      ancientRunes: 'NaN',
      elementalShards: 999999,
      mysteryItem: 42
    },
    discoveredSpecies: { puffil: true, definitely_not_a_species: true },
    dailyQuests: [
      null,
      'not-a-quest',
      {
        id: '<script>',
        text: '<b>boom</b>',
        target: -5,
        current: '__INF__',
        completed: 'yes',
        reward: '<i>loot</i>',
        extra: 'dropped'
      }
    ],
    lastSimTimestamp: Date.now()
  };

  const hostileJson = JSON.stringify([raw]).replace(/"__INF__"/g, '1e999');
  localStorage.setItem(SANCTUARY_KEY, hostileJson);
  localStorage.setItem(ACTIVE_SLOT_KEY, '0');
  localStorage.removeItem(SAVE_KEY);

  const loaded = loadSavedPet();
  assert.ok(loaded, 'hostile-but-JSON records should still load a sanitized pet');
  assert.equal(loaded.speciesId, 'egg_solar', 'unknown species must fall back to a real species');
  assert.equal(loaded.previousStageSpeciesId, null);
  assert.ok(!/[<>"'`]/.test(loaded.name), `HTML/quote characters leaked into name: ${loaded.name}`);
  assert.ok(loaded.name.length > 0 && loaded.name.length <= 24, `name should be a bounded non-empty label, got ${loaded.name}`);
  assert.ok(!/[<>]/.test(loaded.personality), 'personality HTML must be stripped');

  finiteInRange(loaded.satiety, 0, 100, 'satiety');
  finiteInRange(loaded.energy, 0, 100, 'energy');
  finiteInRange(loaded.happiness, 0, 100, 'happiness');
  finiteInRange(loaded.weight, 0, 10000, 'weight');
  finiteInRange(loaded.careMistakes, 0, 1000, 'careMistakes');
  finiteInRange(loaded.poopCount, 0, 4, 'poopCount');
  finiteInRange(loaded.hp, 0, 1_000_000, 'hp');
  finiteInRange(loaded.maxHp, 1, 1_000_000, 'maxHp');
  finiteInRange(loaded.ageDays, 0, 100000, 'ageDays');

  // Infinity / string / negative stat inputs fall back to documented defaults.
  assert.equal(loaded.satiety, 80);
  assert.equal(loaded.energy, 100);
  assert.equal(loaded.happiness, 100);
  assert.equal(loaded.weight, 5);
  assert.equal(loaded.careMistakes, 0);
  assert.equal(loaded.maxSatiety, 1);
  assert.equal(loaded.maxHp, 1);

  assert.deepEqual(loaded.inventory, {
    meat: 6,
    energyBerries: 0,
    ancientRunes: 0,
    elementalShards: 9999
  });

  assert.ok(Array.isArray(loaded.dailyQuests));
  assert.equal(loaded.dailyQuests.length, 1, 'non-object quests must be filtered out');
  const quest = loaded.dailyQuests[0];
  assert.ok(!/[<>]/.test(quest.id) && !/[<>]/.test(quest.text) && !/[<>]/.test(quest.reward));
  finiteInRange(quest.target, 1, 1_000_000, 'quest.target');
  finiteInRange(quest.current, 0, 1_000_000, 'quest.current');
  assert.equal(quest.target, 1);
  assert.equal(quest.current, 0);

  assert.equal(loaded.discoveredSpecies.fake, undefined);
  assert.equal(loaded.discoveredSpecies.definitely_not_a_species, undefined);
  assert.equal(loaded.discoveredSpecies.puffil, true);

  // The hostile record must not make the live Pet constructor throw or produce
  // a non-finite primary stat.
  const revived = new Pet(loaded);
  for (const key of ['satiety', 'energy', 'happiness', 'weight', 'hp', 'maxHp', 'careMistakes', 'poopCount']) {
    assert.ok(Number.isFinite(revived[key]), `revived.${key} should be finite, got ${String(revived[key])}`);
  }
  assert.equal(revived.species.stageLevel, 0);
});

test('sanitizePetRecord rejects null/non-object records', () => {
  assert.equal(sanitizePetRecord(null), null);
  assert.equal(sanitizePetRecord(undefined), null);
  assert.equal(sanitizePetRecord('nope'), null);
  assert.equal(sanitizePetRecord(42), null);
});

test('a completely broken JSON sanctuary falls back without throwing', () => {
  localStorage.setItem(SANCTUARY_KEY, '{"not":"an array"');
  localStorage.setItem(ACTIVE_SLOT_KEY, '0');
  assert.equal(loadSavedPet(), null);
  assert.equal(getSanctuaryPets(), null);
});

// ---------------------------------------------------------------------------
// 4. Backup export / import + checksum
// ---------------------------------------------------------------------------
test('export -> import round-trip preserves sanctuary and codex; tampering fails checksum', async () => {
  const shims = installExportShims();
  try {
    setActiveSlotIndex(0);
    const one = makeBaby({ speciesId: 'puffil', name: 'Backup One' });
    assert.equal(autoSave(one), true);

    setActiveSlotIndex(1);
    const two = makeBaby({ speciesId: 'starlet', name: 'Backup Two' });
    two.discoveredSpecies.starlet = true;
    two.eggWarmthTaps = 99;
    assert.equal(autoSave(two), true);
    setActiveSlotIndex(1);

    assert.equal(exportSaveBackup(), true, 'exportSaveBackup should report success');
    assert.equal(shims.captured.length, 1, 'export should create exactly one Blob');

    const fileText = await shims.captured[0].text();
    const backupObj = JSON.parse(fileText);
    assert.equal(typeof backupObj.aetherData, 'string');
    assert.match(backupObj.signature, /^SIG_[0-9a-f]{8}$/);

    const payload = JSON.parse(backupObj.aetherData);
    assert.equal(payload.version, '2.0.0');
    assert.equal(payload.activeSlot, 1);
    assert.equal(payload.sanctuary.length, 2);
    assert.deepEqual(payload.sanctuary.map((p) => p.name), ['Backup One', 'Backup Two']);
    assert.equal(payload.codex.puffil, true);
    assert.equal(payload.codex.starlet, true);

    // Wipe all persistence, then restore from the captured file.
    localStorage.clear();
    assert.equal(getSanctuaryPets(), null);

    const result = importSaveBackup(fileText);
    assert.deepEqual(result, { success: true, count: 2 });

    const restored = getSanctuaryPets();
    assert.equal(restored.length, 2);
    assert.deepEqual(restored.map((p) => p.name), ['Backup One', 'Backup Two']);
    assert.equal(restored[1].eggWarmthTaps, 99);
    assert.equal(getActiveSlotIndex(), 1);
    assert.equal(getStoredCodex().puffil, true);
    assert.equal(getStoredCodex().starlet, true);

    // Same payload with a mutated name but the original signature must fail.
    const tamperedPayload = JSON.parse(backupObj.aetherData);
    tamperedPayload.sanctuary[0].name = 'HACKED';
    const tampered = {
      aetherData: JSON.stringify(tamperedPayload),
      signature: backupObj.signature
    };
    const tamperResult = importSaveBackup(tampered);
    assert.equal(tamperResult.success, false);
    assert.match(tamperResult.reason, /signature verification failed/i);

    // A failed import must not have replaced the good sanctuary.
    assert.deepEqual(getSanctuaryPets().map((p) => p.name), ['Backup One', 'Backup Two']);

    const malformed = importSaveBackup('{ this is not json');
    assert.equal(malformed.success, false);
    assert.match(malformed.reason, /JSON|Unexpected|token/i);

    const noStructure = importSaveBackup(JSON.stringify({ hello: 'world' }));
    assert.equal(noStructure.success, false);
    assert.match(noStructure.reason, /Invalid \.aether backup structure/);
  } finally {
    await shims.restore();
  }
});

// ---------------------------------------------------------------------------
// 5. Seven simulated days: save, reload, keep simulating
// ---------------------------------------------------------------------------
test('7 simulated days survive save/reload and the next day stays finite', () => {
  const now = Date.now();
  const pet = makeBaby({ now });
  pet.stageStartedTimestamp = now - (3 * MS_PER_DAY);
  pet.ageDays = 3;
  pet.satiety = 75;
  pet.energy = 80;
  pet.happiness = 80;
  pet.weight = 20;
  pet.inventory.meat = 999; // isolate the lifecycle test from the food economy

  // Seven days of hourly simulation with basic care, mirroring the soak test's
  // open-tab path. Keep it deterministic: never let satiety reach zero, and
  // clean before four poops can trigger sickness.
  for (let hour = 0; hour < 7 * 24; hour++) {
    pet.advanceSimulation(MS_PER_HOUR);
    if (!pet.isDead) {
      if (pet.satiety < 55) pet.feedMeat();
      if (pet.poopCount >= 2) pet.cleanPoop();
    }
    finiteInRange(pet.satiety, 0, pet.maxSatiety, `day-loop satiety hour ${hour}`);
    finiteInRange(pet.energy, 0, pet.maxEnergy, `day-loop energy hour ${hour}`);
    finiteInRange(pet.careMistakes, 0, 1000, `day-loop careMistakes hour ${hour}`);
  }

  assert.equal(pet.isDead, false, 'a cared-for pet should survive seven simulated days');
  assert.ok(pet.ageDays >= 9.99, `ageDays should have advanced by ~7, got ${pet.ageDays}`);

  const saved = {
    birthTimestamp: pet.birthTimestamp,
    stageStartedTimestamp: pet.stageStartedTimestamp,
    satietyAccumMs: pet.satietyAccumMs,
    energyAccumMs: pet.energyAccumMs,
    poopAccumMs: pet.poopAccumMs,
    ageDays: pet.ageDays,
    careMistakes: pet.careMistakes,
    dailyQuestCount: pet.dailyQuests.length
  };

  assert.equal(autoSave(pet), true);

  // Construct immediately after loading so the offline catch-up window is far
  // below the 1000ms simulateCatchUp threshold; accumulators must be exact.
  const loaded = reloadFromStorage();
  assert.ok(loaded);
  assert.equal(loaded.stageStartedTimestamp, saved.stageStartedTimestamp);
  assert.equal(loaded.birthTimestamp, saved.birthTimestamp);
  assert.equal(loaded.satietyAccumMs, saved.satietyAccumMs);
  assert.equal(loaded.energyAccumMs, saved.energyAccumMs);
  assert.equal(loaded.poopAccumMs, saved.poopAccumMs);
  assert.equal(loaded.ageDays, saved.ageDays);
  assert.equal(loaded.careMistakes, saved.careMistakes);
  assert.ok(Array.isArray(loaded.dailyQuests));
  assert.equal(loaded.dailyQuests.length, saved.dailyQuestCount);

  const revived = new Pet(loaded);
  assert.equal(revived.stageStartedTimestamp, saved.stageStartedTimestamp);
  assert.equal(revived.satietyAccumMs, saved.satietyAccumMs);
  assert.equal(revived.energyAccumMs, saved.energyAccumMs);
  assert.equal(revived.poopAccumMs, saved.poopAccumMs);

  // Continue for another simulated day after the reload.
  for (let hour = 0; hour < 24; hour++) {
    revived.advanceSimulation(MS_PER_HOUR);
    if (!revived.isDead) {
      if (revived.satiety < 55) revived.feedMeat();
      if (revived.poopCount >= 2) revived.cleanPoop();
    }
    for (const key of ['satiety', 'energy', 'happiness', 'weight', 'careMistakes', 'hp', 'ageDays']) {
      assert.ok(Number.isFinite(revived[key]), `${key} became non-finite after reload at hour ${hour}: ${String(revived[key])}`);
    }
    assert.ok(revived.careMistakes <= 1000, `careMistakes escaped cap: ${revived.careMistakes}`);
    assert.equal(revived.stageStartedTimestamp, saved.stageStartedTimestamp, 'advancing time must not rewrite the stage epoch');
    assert.ok(revived.satietyAccumMs >= 0 && revived.satietyAccumMs < MS_PER_HOUR);
    assert.ok(revived.energyAccumMs >= 0 && revived.energyAccumMs < MS_PER_HOUR);
    assert.ok(revived.poopAccumMs >= 0 && revived.poopAccumMs < 8 * MS_PER_HOUR);
  }

  // And the next save/reload still round-trips.
  assert.equal(autoSave(revived), true);
  const secondLoad = loadSavedPet();
  assert.ok(secondLoad);
  assert.equal(secondLoad.stageStartedTimestamp, saved.stageStartedTimestamp);
  assert.equal(secondLoad.dailyQuests.length, revived.dailyQuests.length);
  assert.ok(secondLoad.ageDays > saved.ageDays);
});
