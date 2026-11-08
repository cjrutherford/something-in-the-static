#!/usr/bin/env node
// C06 — content validation gate for roster batches.
//
// Fails non-zero if the catalog breaks identity, stage, stat, lineage or
// evolution rules. Intended for CI and for reviewing a new batch before art.
//
// Usage: node scripts/validate-content.mjs

import { ALL_SPECIES, ELEMENTS, LINEAGES, CONTENT_VERSION, PRIMARY_LINEAGE_BY_ELEMENT } from '../src/creatures.js';

const STAGE_LEVEL = {
  Egg: 0,
  'Baby I': 1,
  'In-Training': 2,
  Rookie: 3,
  Champion: 4,
  'Ascendant (Mega)': 5
};

const species = Object.values(ALL_SPECIES);
const errors = [];
const warnings = [];

function fail(id, message) {
  errors.push(`${id || '<catalog>'}: ${message}`);
}

// Identity -----------------------------------------------------------------
const ids = new Set();
const names = new Map();
for (const s of species) {
  if (!s.id || typeof s.id !== 'string') fail(s.id, 'missing id');
  if (!/^[a-z0-9_]+$/.test(s.id || '')) fail(s.id, 'id must be lower_snake_case');
  if (ids.has(s.id)) fail(s.id, 'duplicate id');
  ids.add(s.id);
  if (!s.name || s.name.length > 40) fail(s.id, 'name missing or longer than 40 chars');
  if (names.has(s.name)) fail(s.id, `duplicate display name (${names.get(s.name)})`);
  names.set(s.name, s.id);
}

// Stage --------------------------------------------------------------------
for (const s of species) {
  if (!(s.stage in STAGE_LEVEL)) {
    fail(s.id, `unknown stage ${s.stage}`);
    continue;
  }
  if (s.stageLevel !== STAGE_LEVEL[s.stage]) {
    fail(s.id, `stageLevel ${s.stageLevel} does not match ${s.stage}`);
  }
  if (!Array.isArray(s.evolvesTo)) fail(s.id, 'evolvesTo must be an array');
  const terminal = (s.evolvesTo || []).length === 0;
  if (terminal && s.stage !== 'Ascendant (Mega)') {
    fail(s.id, `terminal form at non-Ascendant stage ${s.stage}`);
  }
  for (const targetId of s.evolvesTo || []) {
    const target = ALL_SPECIES[targetId];
    if (!target) {
      fail(s.id, `evolution target ${targetId} does not exist`);
      continue;
    }
    if (target.stageLevel <= s.stageLevel) {
      fail(s.id, `evolution target ${targetId} does not advance stage`);
    }
  }
}

// Spectra and lineages -----------------------------------------------------
for (const s of species) {
  if (!ELEMENTS[s.element]) fail(s.id, `unknown combat element ${s.element}`);
  if (s.secondaryElement && s.secondaryElement !== 'DRAGON' && !ELEMENTS[s.secondaryElement]) {
    fail(s.id, `unknown secondary element ${s.secondaryElement}`);
  }
  if (s.element === 'DRAGON') fail(s.id, 'DRAGON must never be a combat element');
  if (!Array.isArray(s.lineages) || s.lineages.length === 0) {
    fail(s.id, 'missing lineage tags');
  } else {
    for (const tag of s.lineages) {
      if (!LINEAGES[tag]) fail(s.id, `unknown lineage ${tag}`);
    }
    const expected = PRIMARY_LINEAGE_BY_ELEMENT[s.element];
    if (expected && !s.lineages.includes(expected)) {
      fail(s.id, `missing primary lineage ${expected} for ${s.element}`);
    }
  }
}

// Stats and identity copy --------------------------------------------------
for (const s of species) {
  for (const stat of ['maxHp', 'atk', 'def', 'spd']) {
    const value = s[stat];
    if (!Number.isFinite(value) || value <= 0 || value > 2000) {
      fail(s.id, `${stat} out of range: ${value}`);
    }
  }
  if (!s.ability) fail(s.id, 'missing ability');
  if (s.stage !== 'Egg' && !s.specialMove) fail(s.id, 'missing specialMove');
  if (s.stage === 'Egg' && s.specialMove) warnings.push(`${s.id}: egg has a combat specialMove`);
}

// Roster summary -----------------------------------------------------------
const byStage = {};
for (const s of species) byStage[s.stage] = (byStage[s.stage] || 0) + 1;

console.log(`content version ${CONTENT_VERSION}`);
console.log(`forms ${species.length}`);
console.log(JSON.stringify(byStage));
if (warnings.length) {
  console.log('\nwarnings:');
  for (const w of warnings) console.log(`  - ${w}`);
}
if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('\nPASS: catalog satisfies identity, stage, stat, lineage and evolution rules.');
