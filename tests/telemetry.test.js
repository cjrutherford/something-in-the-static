import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet } from '../src/pet.js';
import { evaluateEnvironment, getContextualSpeech, CompanionTelemetry } from '../src/telemetry.js';

test('evaluateEnvironment supercharges CYBER and ASTRAL pets when host device is AC charging', () => {
  const pet = new Pet({ speciesId: 'bitling' }); // CYBER Baby I
  const env = evaluateEnvironment(pet, {
    batteryLevel: 0.72,
    isCharging: true,
    isOnline: true,
    hourOfDay: 14
  });

  assert.equal(env.isSupercharged, true);
  assert.equal(env.circadianPhase, 'DAY');
  assert.ok(env.speechText.includes('AC') || env.speechText.includes('charging') || env.speechText.includes('Energy'), 'Expected charging speech text');
  assert.ok(env.energyBonusPerTick > 0, 'Expected positive energy bonus while charging');
});

test('evaluateEnvironment detects low host battery and night circadian phase', () => {
  const pet = new Pet({ speciesId: 'puffil' }); // FIRE Baby I
  const env = evaluateEnvironment(pet, {
    batteryLevel: 0.12,
    isCharging: false,
    isOnline: false,
    hourOfDay: 23
  });

  assert.equal(env.lowBatteryAlert, true);
  assert.equal(env.circadianPhase, 'NIGHT');
  assert.ok(env.speechText.toLowerCase().includes('battery') || env.speechText.toLowerCase().includes('power'));
});

test('getContextualSpeech prioritizes evolution readiness, critical vitals, and ambient telemetry', () => {
  const pet = new Pet({
    speciesId: 'puffil',
    stageStartedTimestamp: Date.now() - 40 * 3600 * 1000, // > 36h Baby I epoch
    dietMeat: 6,
    dietSnack: 1,
    crawlsCompleted: 2,
    nurseryGamesPlayed: 3,
    weight: 14,
    careMistakes: 0
  });

  const evoSpeech = getContextualSpeech(pet, { batteryLevel: 0.9, isCharging: false, isOnline: true, hourOfDay: 12 });
  assert.equal(evoSpeech.priority, 'evolution');
  assert.ok(evoSpeech.text.includes('EVOLVE') || evoSpeech.text.includes('Ascend') || evoSpeech.text.includes('Ready'));

  const hungryPet = new Pet({
    speciesId: 'puffil',
    satiety: 10,
    stageStartedTimestamp: Date.now()
  });
  const hungrySpeech = getContextualSpeech(hungryPet, { batteryLevel: 0.9, isCharging: false, isOnline: true, hourOfDay: 12 });
  assert.equal(hungrySpeech.priority, 'urgent');
  assert.ok(hungrySpeech.text.toLowerCase().includes('hungry') || hungrySpeech.text.toLowerCase().includes('meat') || hungrySpeech.text.toLowerCase().includes('starving'));
});

test('CompanionTelemetry applies charging symbiosis buff to pet without throwing in headless mode', async () => {
  const telemetry = new CompanionTelemetry();
  await telemetry.init();
  const pet = new Pet({ speciesId: 'bitling', energy: 50 });
  telemetry.snapshot.isCharging = true;
  telemetry.snapshot.batteryLevel = 0.85;

  const res = telemetry.applySymbiosisBuff(pet);
  assert.equal(res.buffApplied, true);
  assert.ok(pet.energy > 50);
});
