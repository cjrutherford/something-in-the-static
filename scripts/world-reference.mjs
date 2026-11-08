// Generate the canonical world reference from the live game data.
//
//   node scripts/world-reference.mjs
//
// Writes docs/world-reference.md (human handoff) and docs/world-reference.json
// (machine-readable handoff) so branding/worldbuilding work does not drift from
// the shipped species and zone tables.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ALL_SPECIES, EGGS, ELEMENTS } from '../src/creatures.js';
import { STAGE_EPOCHS_HOURS, STAGE_NAMES } from '../src/evolution.js';
import { EXPEDITION_ZONES, NODE_TYPES } from '../src/adventure.js';
import { ROOM_TYPES } from '../src/dungeon_generator.js';
import { NPC_CHALLENGERS } from '../src/battle.js';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const species = Object.values(ALL_SPECIES);
const warnings = [];
const nameOf = (id) => ALL_SPECIES[id]?.name || id;
const cell = (value) => String(value ?? '—').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const typeLabel = (entry) => entry.secondaryElement
  ? `${entry.element} / ${entry.secondaryElement}`
  : entry.element;
const formatEpoch = (hours) => {
  if (!Number.isFinite(hours)) return 'Eternal';
  if (hours >= 24) return `${hours} h (${(hours / 24).toFixed(hours % 24 === 0 ? 0 : 1)} d)`;
  return `${hours} h`;
};
const sortedSpecies = [...species].sort((a, b) =>
  a.stageLevel - b.stageLevel || a.name.localeCompare(b.name)
);

// Validate references once so the handoff surfaces drift.
for (const entry of species) {
  for (const target of entry.evolvesTo || []) {
    if (!ALL_SPECIES[target]) warnings.push(`Species ${entry.id} evolves into missing ${target}`);
  }
}
for (const zone of EXPEDITION_ZONES) {
  for (const id of zone.wildEncounters || []) {
    if (!ALL_SPECIES[id]) warnings.push(`Zone ${zone.id} references missing wild species ${id}`);
  }
  if (!ALL_SPECIES[zone.bossId]) warnings.push(`Zone ${zone.id} references missing guardian ${zone.bossId}`);
}
for (const challenger of NPC_CHALLENGERS) {
  if (!ALL_SPECIES[challenger.speciesId]) warnings.push(`Arena challenger ${challenger.name} references missing ${challenger.speciesId}`);
}

const primaryCounts = {};
const secondaryCounts = {};
for (const entry of species) {
  primaryCounts[entry.element] = (primaryCounts[entry.element] || 0) + 1;
  if (entry.secondaryElement) {
    secondaryCounts[entry.secondaryElement] = (secondaryCounts[entry.secondaryElement] || 0) + 1;
  }
}
const stageCounts = {};
for (const entry of species) stageCounts[entry.stageLevel] = (stageCounts[entry.stageLevel] || 0) + 1;

const zoneData = EXPEDITION_ZONES.map((zone) => ({
  ...zone,
  wildEncounterNames: (zone.wildEncounters || []).map(nameOf),
  bossName: nameOf(zone.bossId)
}));

const roomData = Object.values(ROOM_TYPES).map((room) => ({
  type: room.id,
  name: room.name,
  icon: room.icon,
  color: room.color
}));

const systems = [
  ['Element', 'Seven elemental identities: FIRE, WATER, EARTH, CYBER, VOID, ASTRAL, POISON. Species may have one primary and one secondary element.'],
  ['Stage epoch', 'Real-world growth window per life stage. Egg 2h, Baby I 36h, In-Training 7d, Rookie 35d, Champion 90d, Ascendant eternal.'],
  ['Stage milestone', 'One-time 25/50/75/100% epoch rewards: supplies, shards, runes and Bond XP.'],
  ['Care streak', 'A persistent daily care habit with 3/7/14/30-day supply and shard milestones.'],
  ['Warden Sigil', 'The floor objective that unseals the guardian gate.'],
  ['Guardian', 'The floor boss. Defeat it to open descent or extraction.'],
  ['Extraction', 'End a dungeon run and keep the full haul. Retreat keeps half of the run shards and runes.'],
  ['Focus', 'Battle resource. Attack +1, Guard +2, Special costs 3.'],
  ['Guard', 'Defensive battle action: +2 Focus and 65% reduction on the next incoming hit.'],
  ['Hex / Burn', 'A rival intent that applies a two-turn burn unless guarded.'],
  ['Brace', 'A rival stance that halves the next damaging hit; it persists through a guard.'],
  ['Enrage', 'Below 35% HP, a rival gains +25% damage and an accelerated intent cycle.'],
  ['Lantern fuel', 'Per-floor dungeon movement resource; campfires and springs refill it.'],
  ['Prong link', 'P2P WebRTC link vocabulary for duels and trust allowlisting.'],
  ['Konfabulator desklet', 'A compact, draggable desktop widget skin for the companion.'],
  ['Companion bubble', 'A mobile-style floating orb / Android conversation bubble for the companion.']
];

const md = [];
md.push('# Aetheria — World Reference');
md.push('');
md.push(`Generated from the live game data on ${new Date().toISOString()}.`);
md.push('Run `npm run docs:world` after changing species, zones, rooms or arena data.');
md.push('');
md.push('> This is the current canonical inventory for worldbuilding and branding. The app is still named **Aetheria** in this document; the next branding pass will rename the product and, if desired, the world terms below.');
md.push('');
md.push('## Quick inventory');
md.push('');
md.push('| Category | Count |');
md.push('| --- | ---: |');
md.push(`| Elemental types | ${Object.keys(ELEMENTS).length} |`);
md.push(`| Starter eggs | ${EGGS.length} |`);
md.push(`| Species | ${species.length} |`);
md.push(`| Evolution stages | 6 |`);
md.push(`| Expedition zones | ${EXPEDITION_ZONES.length} |`);
md.push(`| Dungeon room types | ${roomData.length} |`);
md.push(`| Arena challengers | ${NPC_CHALLENGERS.length} |`);
md.push('');
md.push('## Elemental types');
md.push('');
md.push('| Type | Display name | Icon | Primary species | Secondary species |');
md.push('| --- | --- | --- | ---: | ---: |');
for (const [key, value] of Object.entries(ELEMENTS)) {
  md.push(`| ${key} | ${cell(value.name)} | ${cell(value.icon)} | ${primaryCounts[key] || 0} | ${secondaryCounts[key] || 0} |`);
}
md.push('');
md.push('## Stages and epochs');
md.push('');
md.push('| Level | Stage | Epoch | Species |');
md.push('| ---: | --- | --- | ---: |');
for (let level = 0; level <= 5; level++) {
  md.push(`| ${level} | ${cell(STAGE_NAMES[level])} | ${formatEpoch(STAGE_EPOCHS_HOURS[level])} | ${stageCounts[level] || 0} |`);
}
md.push('');
md.push('## Starter eggs');
md.push('');
md.push('| ID | Name | Element | Evolves into | Description |');
md.push('| --- | --- | --- | --- | --- |');
for (const egg of EGGS) {
  const targets = (ALL_SPECIES[egg.id]?.evolvesTo || []).map(nameOf).join(', ') || '—';
  md.push(`| ${cell(egg.id)} | ${cell(egg.name)} | ${cell(egg.element)} | ${cell(targets)} | ${cell(egg.description)} |`);
}
md.push('');
md.push('## Creatures by stage');
md.push('');
for (let level = 0; level <= 5; level++) {
  const entries = sortedSpecies.filter((entry) => entry.stageLevel === level);
  if (!entries.length) continue;
  md.push(`### ${STAGE_NAMES[level]} (${entries.length})`);
  md.push('');
  md.push('| ID | Name | Type | HP | ATK | DEF | SPD | Ability | Special | Evolves into |');
  md.push('| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- |');
  for (const entry of entries) {
    const targets = (entry.evolvesTo || []).map(nameOf).join(', ') || '—';
    md.push(`| ${cell(entry.id)} | ${cell(entry.name)} | ${cell(typeLabel(entry))} | ${entry.maxHp} | ${entry.atk} | ${entry.def} | ${entry.spd} | ${cell(entry.ability)} | ${cell(entry.specialMove)} | ${cell(targets)} |`);
  }
  md.push('');
  const convergence = entries.filter((entry) => entry.convergenceDesc);
  if (convergence.length) {
    md.push('**Convergence notes**');
    md.push('');
    for (const entry of convergence) {
      md.push(`- **${entry.name}** — ${entry.convergenceDesc}`);
    }
    md.push('');
  }
}
md.push('## Expedition zones');
md.push('');
md.push('| Zone | Element | Difficulty | Floors | Wild encounters | Guardian | Description |');
md.push('| --- | --- | ---: | ---: | --- | --- | --- |');
for (const zone of zoneData) {
  md.push(`| ${cell(zone.name)} | ${cell(zone.element)} | D${zone.difficulty} | ${zone.floorCount} | ${cell(zone.wildEncounterNames.join(', '))} | ${cell(zone.bossName)} | ${cell(zone.description)} |`);
}
md.push('');
md.push('## Dungeon room types');
md.push('');
md.push('| Type | Name | Icon |');
md.push('| --- | --- | --- |');
for (const room of roomData) {
  md.push(`| ${cell(room.type)} | ${cell(room.name)} | ${cell(room.icon)} |`);
}
md.push('');
md.push('## Arena challengers');
md.push('');
md.push('| Challenger | Species | Element | HP | ATK | DEF | SPD | Special |');
md.push('| --- | --- | --- | ---: | ---: | ---: | ---: | --- |');
for (const challenger of NPC_CHALLENGERS) {
  md.push(`| ${cell(challenger.name)} | ${cell(challenger.speciesName)} | ${cell(challenger.element)} | ${challenger.hp} | ${challenger.atk} | ${challenger.def} | ${challenger.spd} | ${cell(challenger.specialMove)} |`);
}
md.push('');
md.push('## Systems vocabulary');
md.push('');
md.push('| Term | Meaning |');
md.push('| --- | --- |');
for (const [term, meaning] of systems) {
  md.push(`| ${cell(term)} | ${cell(meaning)} |`);
}
md.push('');
md.push('## Legacy path-node names');
md.push('');
md.push('These names remain in `NODE_TYPES` for the legacy path-fork flow; the active dungeon uses the room table above.');
md.push('');
md.push('| Node | Name | Description |');
md.push('| --- | --- | --- |');
for (const node of Object.values(NODE_TYPES)) {
  md.push(`| ${cell(node.id)} | ${cell(node.name)} | ${cell(node.desc)} |`);
}
md.push('');
if (warnings.length) {
  md.push('## Data warnings');
  md.push('');
  for (const warning of warnings) md.push(`- ${warning}`);
  md.push('');
}
md.push('## Data provenance');
md.push('');
md.push('- `src/creatures.js` — elements, eggs, species, abilities, evolution targets.');
md.push('- `src/evolution.js` — stage names and epoch durations.');
md.push('- `src/adventure.js` — zones, wild encounters, guardians, drop weights.');
md.push('- `src/dungeon_generator.js` — room types.');
md.push('- `src/battle.js` — arena challengers.');

const json = {
  generatedAt: new Date().toISOString(),
  counts: {
    elements: Object.keys(ELEMENTS).length,
    eggs: EGGS.length,
    species: species.length,
    stages: 6,
    zones: EXPEDITION_ZONES.length,
    roomTypes: roomData.length,
    arenaChallengers: NPC_CHALLENGERS.length
  },
  elements: ELEMENTS,
  primaryCounts,
  secondaryCounts,
  stages: Object.fromEntries(
    Array.from({ length: 6 }, (_, level) => [level, {
      name: STAGE_NAMES[level],
      epochHours: STAGE_EPOCHS_HOURS[level],
      speciesCount: stageCounts[level] || 0
    }])
  ),
  eggs: EGGS.map((egg) => ({
    ...egg,
    evolvesTo: ALL_SPECIES[egg.id]?.evolvesTo || []
  })),
  species: sortedSpecies,
  zones: zoneData,
  rooms: roomData,
  arena: NPC_CHALLENGERS,
  legacyNodes: Object.values(NODE_TYPES),
  systems: systems.map(([term, meaning]) => ({ term, meaning })),
  warnings
};

await writeFile(path.join(root, 'docs/world-reference.md'), md.join('\n') + '\n');
await writeFile(path.join(root, 'docs/world-reference.json'), JSON.stringify(json, null, 2) + '\n');
console.log(JSON.stringify({
  ok: true,
  counts: json.counts,
  warnings,
  files: ['docs/world-reference.md', 'docs/world-reference.json']
}, null, 2));
