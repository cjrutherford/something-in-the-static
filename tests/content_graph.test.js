import test from 'node:test';
import assert from 'node:assert/strict';

import { ALL_SPECIES, EGGS, ELEMENTS } from '../src/creatures.js';

const species = Object.values(ALL_SPECIES);
const byId = new Map(species.map((s) => [s.id, s]));

test('every evolution target exists', () => {
  const dangling = [];
  for (const s of species) {
    for (const target of s.evolvesTo || []) {
      if (!byId.has(target)) dangling.push(`${s.id} -> ${target}`);
    }
  }
  assert.deepEqual(dangling, []);
});

test('every form is reachable from an egg', () => {
  const reachable = new Set();
  const queue = EGGS.map((e) => e.id);
  while (queue.length) {
    const id = queue.shift();
    if (reachable.has(id)) continue;
    reachable.add(id);
    for (const target of byId.get(id)?.evolvesTo || []) {
      if (byId.has(target)) queue.push(target);
    }
  }
  assert.equal(reachable.size, species.length);
});

test('the evolution graph has no cycles', () => {
  const state = new Map(species.map((s) => [s.id, 0]));
  let cycles = 0;
  function visit(id) {
    state.set(id, 1);
    for (const target of byId.get(id)?.evolvesTo || []) {
      if (!byId.has(target)) continue;
      if (state.get(target) === 1) cycles += 1;
      else if (state.get(target) === 0) visit(target);
    }
    state.set(id, 2);
  }
  for (const s of species) if (state.get(s.id) === 0) visit(s.id);
  assert.equal(cycles, 0);
});

test('only Ascendant forms are terminal', () => {
  const terminal = species.filter((s) => (s.evolvesTo || []).length === 0);
  for (const s of terminal) assert.match(s.stage, /Ascendant/);
});

test('DRAGON is a lineage label, never a combat element', () => {
  assert.equal(Object.keys(ELEMENTS).length, 7);
  assert.equal(ELEMENTS.DRAGON, undefined);
  const dragon = species.filter((s) => s.secondaryElement === 'DRAGON');
  assert.equal(dragon.length, 3);
  assert.equal(species.filter((s) => s.element === 'DRAGON').length, 0);
});

test('object keys match species ids', () => {
  for (const [key, value] of Object.entries(ALL_SPECIES)) {
    assert.equal(key, value.id);
  }
});

test('every species carries at least one lineage tag', async () => {
  const { LINEAGES } = await import('../src/creatures.js');
  const known = new Set(Object.keys(LINEAGES));
  assert.equal(known.size, 8);
  for (const s of species) {
    assert.ok(Array.isArray(s.lineages) && s.lineages.length > 0, `${s.id} has no lineage`);
    for (const tag of s.lineages) assert.ok(known.has(tag), `${s.id} has unknown lineage ${tag}`);
  }
});

test('DRAGON is a lineage on exactly the three legacy forms', async () => {
  const { CONTENT_VERSION } = await import('../src/creatures.js');
  assert.equal(typeof CONTENT_VERSION, 'string');
  const dragon = species.filter((s) => s.lineages.includes('DRAGON'));
  assert.deepEqual(dragon.map((s) => s.id).sort(), ['ignisrex', 'mechagora', 'tideleviathan']);
});
