#!/usr/bin/env node
// Build a checked-in, pre-rebrand save fixture in the exact .aether format.
//
// The payload is signed with the live computeSaveSignature implementation, so
// this file is a real backup, not a hand-written approximation. It is used by
// tests/legacy_save.test.js and the browser restore proof in scripts/save-cycle.mjs.

import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { sanitizePetRecord, computeSaveSignature } from '../src/storage.js';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = path.join(root, 'tests/fixtures/legacy-save-v2.0.0.aether');

const FIXED_NOW = Date.parse('2026-11-01T12:00:00.000Z');
const DAY = 86400000;

// A Champion-era companion named with the legacy default, plus enough history
// to exercise codices, bonds, inventory and stage timestamps after restore.
const pet = sanitizePetRecord({
  speciesId: 'ignisrex',
  previousStageSpeciesId: 'pyrodrake',
  name: 'Aetheria',
  personality: 'Brave',
  birthTimestamp: FIXED_NOW - 120 * DAY,
  lastSimTimestamp: FIXED_NOW,
  stageStartedTimestamp: FIXED_NOW - 40 * DAY,
  ageDays: 120,
  hp: 210,
  maxHp: 240,
  energy: 78,
  maxEnergy: 100,
  satiety: 66,
  maxSatiety: 100,
  happiness: 81,
  maxHappiness: 100,
  discipline: 72,
  weight: 38,
  atk: 62,
  def: 42,
  spd: 32,
  spi: 48,
  tamerBondLevel: 7,
  tamerBondXp: 1840,
  battlesWon: 19,
  battlesLost: 3,
  trainingsCount: 44,
  careMistakes: 2,
  relicsForged: 3,
  crawlsCompleted: 6,
  currentZoneIndex: 2,
  meditationCount: 4,
  lineageHistory: ['egg_solar', 'puffil', 'emberpup', 'pyrodrake', 'ignisrex'],
  discoveredSpecies: { egg_solar: true, puffil: true, emberpup: true, pyrodrake: true, ignisrex: true }
});

const payload = {
  version: '2.0.0',
  timestamp: FIXED_NOW,
  activeSlot: 0,
  sanctuary: [pet],
  codex: {
    egg_solar: true,
    puffil: true,
    emberpup: true,
    pyrodrake: true,
    ignisrex: true,
    droplet: true
  }
};

const jsonStr = JSON.stringify(payload);
const signature = computeSaveSignature(jsonStr);
const backup = { aetherData: jsonStr, signature };

mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(backup, null, 2) + '\n');
console.log(`wrote ${path.relative(root, out)} (${signature}, pet=${pet.name}/${pet.speciesId})`);
