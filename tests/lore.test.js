import test from 'node:test';
import assert from 'node:assert/strict';

import { EGG_ORIGIN_THEORIES, EGG_ORIGIN_NOTE, WORLD_GLOSSARY } from '../src/lore.js';

test('three egg-origin accounts are present and equal in shape', () => {
  assert.equal(EGG_ORIGIN_THEORIES.length, 3);
  for (const theory of EGG_ORIGIN_THEORIES) {
    assert.ok(theory.id && theory.title && theory.summary);
  }
  assert.equal(new Set(EGG_ORIGIN_THEORIES.map((t) => t.id)).size, 3);
});

test('no account is declared canon', () => {
  assert.match(EGG_ORIGIN_NOTE, /none/i);
  for (const theory of EGG_ORIGIN_THEORIES) {
    assert.doesNotMatch(theory.summary, /confirmed|proven|canon/i);
  }
});

test('world glossary covers the approved vocabulary', () => {
  const terms = WORLD_GLOSSARY.map((entry) => entry.term);
  for (const expected of ['The Static', 'The Drift', 'Driftfall', 'Signal Spectra', 'Resonance', 'Warden', 'Sanctuary']) {
    assert.ok(terms.includes(expected), `missing ${expected}`);
  }
});

import { ALL_SPECIES } from '../src/creatures.js';
import { observation, homecoming } from '../src/observations.js';
import { codexDetailMarkup } from '../src/ui/codex_view.js';

test('every discovered Codex card tells a distinct story while sealed cards keep it hidden', () => {
  const lines = new Set();
  for (const sp of Object.values(ALL_SPECIES)) {
    const line = observation(sp);
    assert.ok(line && !lines.has(line), sp.id);
    lines.add(line);
    assert.ok(codexDetailMarkup({ sp, isDisc: true }).includes(line));
    assert.ok(!codexDetailMarkup({ sp, isDisc: false }).includes(line));
  }
});

test('homecoming follows personality and sleeping state', () => {
  const pet = { species: ALL_SPECIES.puffil, personality: 'Agile' };
  assert.notEqual(homecoming(pet), homecoming({ ...pet, personality: 'Stoic' }));
  assert.match(homecoming({ ...pet, isSleeping: true }), /sleepy/);
});
