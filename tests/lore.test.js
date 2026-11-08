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
