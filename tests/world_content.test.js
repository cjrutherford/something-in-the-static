import test from 'node:test';
import assert from 'node:assert/strict';

import { EXPEDITION_ZONES } from '../src/adventure.js';
import {
  DUNGEON_FAMILIES,
  ZONE_FAMILY,
  ANOMALY_OVERLAYS,
  familyForZone,
  familiesWithoutInstances
} from '../src/dungeon_families.js';
import {
  SEASON_SCHEMA_VERSION,
  emptySeasonManifest,
  validateSeasonManifest,
  validateSeasonSet
} from '../src/seasons.js';
import { ELEMENTS, ALL_SPECIES } from '../src/creatures.js';

test('six dungeon families are registered with valid spectra', () => {
  assert.equal(Object.keys(DUNGEON_FAMILIES).length, 6);
  for (const family of Object.values(DUNGEON_FAMILIES)) {
    assert.ok(ELEMENTS[family.spectrum], `${family.id} has unknown spectrum`);
  }
});

test('the existing five zones map to five distinct families', () => {
  assert.equal(EXPEDITION_ZONES.length, 5);
  const mapped = EXPEDITION_ZONES.map((zone) => familyForZone(zone));
  assert.ok(mapped.every(Boolean));
  assert.equal(new Set(mapped.map((f) => f.id)).size, 5);
  assert.deepEqual(familiesWithoutInstances(EXPEDITION_ZONES), ['ASTRAL']);
});

test('Bio-Hazard is a cross-family anomaly, not a family', () => {
  assert.equal(DUNGEON_FAMILIES.BIOHAZARD, undefined);
  assert.ok(ANOMALY_OVERLAYS.BIOHAZARD);
  assert.equal(ANOMALY_OVERLAYS.BIOHAZARD.families.length, 6);
});

test('a valid draft season passes validation', () => {
  const manifest = emptySeasonManifest('s1-far-harmonics', 'The Far Harmonics');
  const result = validateSeasonManifest(manifest, { knownSpecies: new Set(Object.keys(ALL_SPECIES)) });
  assert.equal(SEASON_SCHEMA_VERSION, 1);
  assert.deepEqual(result.errors, []);
  assert.equal(result.ok, true);
});

test('expiring post-season access is rejected', () => {
  const manifest = { ...emptySeasonManifest('s1-test', 'Test'), postSeasonAccess: 'expiring' };
  const result = validateSeasonManifest(manifest);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /postSeasonAccess/);
});

test('unknown species and duplicate introductions are rejected across a set', () => {
  const knownSpecies = new Set(['puffil']);
  const first = { ...emptySeasonManifest('s1-a', 'A'), status: 'active', introducedSpeciesIds: ['puffil'] };
  const second = { ...emptySeasonManifest('s1-b', 'B'), status: 'active', introducedSpeciesIds: ['puffil', 'nope'] };
  const result = validateSeasonSet([first, second], { knownSpecies });
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /already introduced/);
  assert.match(result.errors.join(' '), /unknown species/);
});

test('a season cannot depend on itself', () => {
  const manifest = { ...emptySeasonManifest('s1-loop', 'Loop'), dependencies: ['s1-loop'] };
  const result = validateSeasonManifest(manifest);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /depend on itself/);
});
