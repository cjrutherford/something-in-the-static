import test from 'node:test';
import assert from 'node:assert/strict';

import { PRODUCT, WORLD, LABELS, DEFAULT_COMPANION_NAME, MUSIC_TRACKS } from '../src/brand.js';

test('brand module exposes the approved product copy', () => {
  assert.equal(PRODUCT.name, 'Something in the Static');
  assert.equal(PRODUCT.shortName, 'In the Static');
  assert.equal(PRODUCT.hudTitle, 'SOMETHING IN THE STATIC');
  assert.equal(PRODUCT.legacyName, 'Aetheria');
  assert.equal(DEFAULT_COMPANION_NAME, 'Nova');
  assert.equal(LABELS.codex, 'Signal Codex');
  assert.equal(LABELS.codexUpper, 'SIGNAL CODEX');
});

test('world vocabulary is the approved set', () => {
  assert.equal(WORLD.staticName, 'The Static');
  assert.equal(WORLD.drift, 'The Drift');
  assert.equal(WORLD.driftfall, 'Driftfall');
  assert.equal(WORLD.spectra, 'Signal Spectra');
  assert.equal(WORLD.resonance, 'Resonance');
  assert.equal(WORLD.warden, 'Warden');
  assert.equal(WORLD.sanctuary, 'Sanctuary');
});

test('music track labels no longer carry the legacy product name', () => {
  assert.equal(MUSIC_TRACKS.length, 3);
  for (const track of MUSIC_TRACKS) {
    assert.doesNotMatch(track, /AETHERIA/i);
  }
});

test('brand constants are frozen so call sites cannot mutate shared copy', () => {
  assert.equal(Object.isFrozen(PRODUCT), true);
  assert.equal(Object.isFrozen(WORLD), true);
  assert.equal(Object.isFrozen(LABELS), true);
});
