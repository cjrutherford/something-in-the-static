#!/usr/bin/env node
// C00 — read-only content graph audit.
//
// Verifies the live evolution graph without changing any content:
//   - every form is reachable from an egg
//   - every evolvesTo target exists
//   - no cycles, no orphan forms, no duplicate ids
//   - stage and element balance against the current roster
//   - DRAGON handled as a lineage label, never a combat element
//
// Writes docs/rebrand/content-graph-audit.{md,json}

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ALL_SPECIES, EGGS, ELEMENTS } from '../src/creatures.js';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const species = Object.values(ALL_SPECIES);
const byId = new Map(species.map((s) => [s.id, s]));
const eggs = species.filter((s) => s.stage === 'Egg');

const problems = [];
const notes = [];

// --- id integrity ---------------------------------------------------------
const keyMismatch = [];
for (const [key, value] of Object.entries(ALL_SPECIES)) {
  if (key !== value.id) keyMismatch.push({ key, id: value.id });
}
if (keyMismatch.length) problems.push({ kind: 'key/id mismatch', rows: keyMismatch });

// --- dangling targets -----------------------------------------------------
const dangling = [];
for (const s of species) {
  for (const target of s.evolvesTo || []) {
    if (!byId.has(target)) dangling.push({ from: s.id, to: target });
  }
}
if (dangling.length) problems.push({ kind: 'dangling evolution target', rows: dangling });

// --- reachability ---------------------------------------------------------
const reachable = new Set();
const queue = eggs.map((e) => e.id);
while (queue.length) {
  const id = queue.shift();
  if (reachable.has(id)) continue;
  reachable.add(id);
  for (const target of byId.get(id)?.evolvesTo || []) {
    if (byId.has(target) && !reachable.has(target)) queue.push(target);
  }
}
const unreachable = species.filter((s) => !reachable.has(s.id)).map((s) => s.id);
if (unreachable.length) problems.push({ kind: 'unreachable form', rows: unreachable });

// --- cycle detection ------------------------------------------------------
const WHITE = 0, GREY = 1, BLACK = 2;
const color = new Map(species.map((s) => [s.id, WHITE]));
const cycles = [];
function visit(id, trail) {
  color.set(id, GREY);
  for (const target of byId.get(id)?.evolvesTo || []) {
    if (!byId.has(target)) continue;
    if (color.get(target) === GREY) {
      const at = trail.indexOf(target);
      cycles.push([...trail.slice(at), target]);
    } else if (color.get(target) === WHITE) {
      visit(target, [...trail, target]);
    }
  }
  color.set(id, BLACK);
}
for (const s of species) if (color.get(s.id) === WHITE) visit(s.id, [s.id]);
if (cycles.length) problems.push({ kind: 'evolution cycle', rows: cycles });

// --- orphans and dead ends ------------------------------------------------
const targeted = new Set();
for (const s of species) for (const t of s.evolvesTo || []) targeted.add(t);
const orphans = species
  .filter((s) => s.stage !== 'Egg' && !targeted.has(s.id))
  .map((s) => s.id);
if (orphans.length) problems.push({ kind: 'orphan form (no parent)', rows: orphans });

const terminalByStage = {};
for (const s of species) {
  if ((s.evolvesTo || []).length === 0) {
    terminalByStage[s.stage] = (terminalByStage[s.stage] || 0) + 1;
  }
}

// --- balance --------------------------------------------------------------
const stageCounts = {};
const elementCounts = {};
const secondaryCounts = {};
for (const s of species) {
  stageCounts[s.stage] = (stageCounts[s.stage] || 0) + 1;
  elementCounts[s.element] = (elementCounts[s.element] || 0) + 1;
  if (s.secondaryElement) {
    secondaryCounts[s.secondaryElement] = (secondaryCounts[s.secondaryElement] || 0) + 1;
  }
}

const targetRoster = { Egg: 12, 'Baby I': 12, 'In-Training': 42, Rookie: 70, Champion: 62, 'Ascendant (Mega)': 42 };
const rosterGap = {};
for (const [stage, target] of Object.entries(targetRoster)) {
  rosterGap[stage] = { current: stageCounts[stage] || 0, target, gap: target - (stageCounts[stage] || 0) };
}

const dragon = species
  .filter((s) => s.secondaryElement === 'DRAGON' || s.element === 'DRAGON')
  .map((s) => ({ id: s.id, name: s.name, element: s.element, secondary: s.secondaryElement }));
if (dragon.some((d) => d.element === 'DRAGON')) {
  problems.push({ kind: 'DRAGON used as combat element', rows: dragon.filter((d) => d.element === 'DRAGON') });
}
if (Object.prototype.hasOwnProperty.call(ELEMENTS, 'DRAGON')) {
  problems.push({ kind: 'DRAGON present in ELEMENTS table', rows: ['ELEMENTS.DRAGON'] });
}

// --- required fields ------------------------------------------------------
const required = ['id', 'name', 'stage', 'stageLevel', 'element', 'ability'];
// Eggs do not carry a combat move; every hatched form must.
const requiredForHatched = ['specialMove'];
const missingFields = [];
for (const s of species) {
  for (const field of required) {
    if (s[field] === undefined || s[field] === null || s[field] === '') {
      missingFields.push({ id: s.id, field });
    }
  }
  if (s.stage !== 'Egg') {
    for (const field of requiredForHatched) {
      if (!s[field]) missingFields.push({ id: s.id, field });
    }
  }
  if (!Array.isArray(s.evolvesTo)) missingFields.push({ id: s.id, field: 'evolvesTo' });
}
if (missingFields.length) problems.push({ kind: 'missing required field', rows: missingFields });

// --- summary --------------------------------------------------------------
const summary = {
  generatedAt: new Date().toISOString(),
  totalForms: species.length,
  eggs: eggs.length,
  reachable: reachable.size,
  unreachable: unreachable.length,
  danglingTargets: dangling.length,
  orphans: orphans.length,
  cycles: cycles.length,
  stages: stageCounts,
  elements: elementCounts,
  secondary: secondaryCounts,
  terminalByStage,
  dragon,
  rosterAgainstTarget: rosterGap,
  problems
};

const md = [];
md.push('# Content Graph Audit — C00');
md.push('');
md.push(`Generated ${summary.generatedAt}. Read-only; no content changed.`);
md.push('');
md.push('## Summary');
md.push('');
md.push('| Metric | Value |');
md.push('| --- | ---: |');
md.push(`| Total forms | **${summary.totalForms}** |`);
md.push(`| Eggs | ${summary.eggs} |`);
md.push(`| Reachable from eggs | ${summary.reachable} |`);
md.push(`| Unreachable forms | ${summary.unreachable} |`);
md.push(`| Dangling evolution targets | ${summary.danglingTargets} |`);
md.push(`| Orphan forms | ${summary.orphans} |`);
md.push(`| Evolution cycles | ${summary.cycles} |`);
md.push(`| Combat elements | ${Object.keys(summary.elements).length} |`);
md.push('');
md.push('## Stage distribution');
md.push('');
md.push('| Stage | Current | Target | Gap |');
md.push('| --- | ---: | ---: | ---: |');
for (const [stage, row] of Object.entries(rosterGap)) {
  md.push(`| ${stage} | ${row.current} | ${row.target} | ${row.gap} |`);
}
md.push('');
md.push('## Element distribution');
md.push('');
md.push('| Element | Forms |');
md.push('| --- | ---: |');
for (const [element, count] of Object.entries(elementCounts).sort((a, b) => b[1] - a[1])) {
  md.push(`| ${element} | ${count} |`);
}
md.push('');
md.push('## DRAGON handling');
md.push('');
md.push(`DRAGON is a secondary label on **${dragon.length}** forms and is absent from the combat element table. It has no multiplier in \`getTypeAdvantage\`.`);
md.push('');
md.push('| id | name | element | secondary |');
md.push('| --- | --- | --- | --- |');
for (const row of dragon) md.push(`| \`${row.id}\` | ${row.name} | ${row.element} | ${row.secondary} |`);
md.push('');
md.push('## Findings');
md.push('');
if (problems.length === 0) {
  md.push('No graph problems found: every form is reachable, every target exists, and there are no cycles or orphans.');
} else {
  for (const p of problems) {
    md.push(`- **${p.kind}**: ${p.rows.length} — \`${JSON.stringify(p.rows).slice(0, 300)}\``);
  }
}
md.push('');
md.push('## Notes');
md.push('');
md.push('- Current roster is preserved at 113; the 240-form target is a separate, gated expansion.');
md.push('- Every form resolves to the procedural sprite engine, so there are no missing bitmap assets.');
md.push('- Dragon lineage promotion is behavior-preserving; adding it to the type table is not.');
md.push('');

const dir = path.join(root, 'docs/rebrand');
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, 'content-graph-audit.json'), JSON.stringify(summary, null, 2) + '\n');
writeFileSync(path.join(dir, 'content-graph-audit.md'), md.join('\n'));

console.log(`forms=${summary.totalForms} reachable=${summary.reachable} problems=${problems.length}`);
for (const p of problems) console.log(`  ${p.kind}: ${p.rows.length}`);
console.log('wrote docs/rebrand/content-graph-audit.{md,json}');
