import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { computeSaveSignature, sanitizePetRecord } from '../src/storage.js';

const fixtureUrl = new URL('./fixtures/legacy-save-v2.0.0.aether', import.meta.url);
const raw = readFileSync(fixtureUrl, 'utf8');
const backup = JSON.parse(raw);

test('legacy backup has the .aether structure', () => {
  assert.equal(typeof backup.aetherData, 'string');
  assert.match(backup.signature, /^SIG_[0-9a-f]{8}$/);
});

test('legacy backup signature verifies with the live salt', () => {
  assert.equal(computeSaveSignature(backup.aetherData), backup.signature);
});

test('legacy payload keeps schema version 2.0.0 and the companion name', () => {
  const payload = JSON.parse(backup.aetherData);
  assert.equal(payload.version, '2.0.0');
  assert.equal(payload.activeSlot, 0);
  assert.equal(payload.sanctuary.length, 1);
  assert.equal(payload.sanctuary[0].name, 'Aetheria');
  assert.equal(payload.sanctuary[0].speciesId, 'ignisrex');
});

test('legacy companion survives sanitization without being renamed', () => {
  const payload = JSON.parse(backup.aetherData);
  const sanitized = sanitizePetRecord(payload.sanctuary[0]);
  assert.equal(sanitized.name, 'Aetheria');
  assert.equal(sanitized.speciesId, 'ignisrex');
  assert.equal(sanitized.tamerBondLevel, 7);
  assert.equal(sanitized.previousStageSpeciesId, 'pyrodrake');
});

test('legacy codex entries are preserved', () => {
  const payload = JSON.parse(backup.aetherData);
  assert.equal(payload.codex.ignisrex, true);
  assert.equal(payload.codex.droplet, true);
});
