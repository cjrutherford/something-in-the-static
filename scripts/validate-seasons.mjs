#!/usr/bin/env node
// Validate every season manifest against the live catalog and zone registry.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ALL_SPECIES } from '../src/creatures.js';
import { EXPEDITION_ZONES } from '../src/adventure.js';
import { validateSeasonSet, SEASON_CHALLENGES } from '../src/seasons.js';
import { WARDEN_DOSSIERS } from '../src/lore.js';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const dir = path.join(root, 'content/seasons');
const files = readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
const manifests = files.map((name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8')));

const result = validateSeasonSet(manifests, {
  knownSpecies: new Set(Object.keys(ALL_SPECIES)),
  knownSeasonIds: new Set(manifests.map((m) => m.id)),
  knownChallengeIds: new Set(Object.keys(SEASON_CHALLENGES)),
  knownLoreIds: new Set(WARDEN_DOSSIERS.map((entry) => entry.id))
});

// Instances and Wardens are checked here because the registry is live data.
const instanceIds = new Set(EXPEDITION_ZONES.map((zone) => zone.id));
const speciesIds = new Set(Object.keys(ALL_SPECIES));
const art = JSON.parse(readFileSync(path.join(root, 'art-source/illustrations.json'), 'utf8'));
for (const manifest of manifests) {
  if (manifest.status === 'active' && manifest.id === 's1-far-harmonics') {
    for (const id of manifest.introducedSpeciesIds) {
      const portrait = art.illustrations[id];
      if (portrait?.status !== 'approved' || !portrait.approvedAt) {
        result.errors.push(`${manifest.id}: ${id} needs portrait approval before activation`);
      }
    }
  }
  for (const id of manifest.dungeonInstanceIds || []) {
    if (!instanceIds.has(id)) result.errors.push(`${manifest.id}: unknown dungeon instance ${id}`);
  }
  for (const id of manifest.wardenIds || []) {
    if (!speciesIds.has(id)) result.errors.push(`${manifest.id}: unknown warden ${id}`);
  }
}
for (const zone of EXPEDITION_ZONES) {
  if (zone.seasonChallengeId && !SEASON_CHALLENGES[zone.seasonChallengeId]) {
    result.errors.push(`${zone.id}: unknown season challenge ${zone.seasonChallengeId}`);
  }
}
result.ok = result.errors.length === 0;

console.log(`validated ${manifests.length} season manifest(s)`);
if (!result.ok) {
  for (const error of result.errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log('PASS: season manifests reference live content and keep access permanent or equivalent.');
