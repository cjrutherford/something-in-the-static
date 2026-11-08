import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  SAVE_KEY,
  SANCTUARY_KEY,
  ACTIVE_SLOT_KEY,
  CODEX_KEY,
  TAMER_KEY,
  KEYMAP_KEY,
  TUTORIAL_KEY,
  SAVE_REVISION_KEY,
  sanitizePetRecord
} from '../src/storage.js';
import { BOUTIQUE_KEY } from '../src/boutique.js';
import { DEFAULT_TRUST_KEY } from '../src/p2p_trust.js';
import { ALL_SPECIES, ELEMENTS } from '../src/creatures.js';
import { PRODUCT } from '../src/brand.js';

const root = new URL('..', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const json = (file) => JSON.parse(read(file));

test('persistence keys are frozen across the rebrand', () => {
  assert.equal(SAVE_KEY, 'AETHERIA_VPET_SAVE');
  assert.equal(SANCTUARY_KEY, 'AETHERIA_SANCTUARY_PETS');
  assert.equal(ACTIVE_SLOT_KEY, 'AETHERIA_ACTIVE_SLOT');
  assert.equal(CODEX_KEY, 'AETHERIA_CODEX_UNLOCKED');
  assert.equal(TAMER_KEY, 'AETHERIA_TAMER_PROFILE');
  assert.equal(KEYMAP_KEY, 'AETHERIA_KEYMAP');
  assert.equal(TUTORIAL_KEY, 'AETHERIA_TUTORIAL_SEEN');
  assert.equal(SAVE_REVISION_KEY, 'AETHERIA_SAVE_REVISION');
  assert.equal(BOUTIQUE_KEY, 'AETHERIA_BOUTIQUE_DATA');
  assert.equal(DEFAULT_TRUST_KEY, 'AETHERIA_TRUSTED_PRONG_PEERS');
});

test('save salt and schema fields are frozen', () => {
  const storage = read('src/storage.js');
  assert.match(storage, /AETHERIA_SECRET_SALT_2026_NEO/);
  assert.match(storage, /aetherData/);
  // Backup export keeps the .aether extension so old files still import.
  assert.match(storage, /\.aether/);
});

test('existing companion names are preserved; only missing names get the new default', () => {
  assert.equal(sanitizePetRecord({ name: 'Aetheria' }).name, 'Aetheria');
  assert.equal(sanitizePetRecord({}).name, 'Nova');
  assert.notEqual(PRODUCT.legacyName, 'Nova');
});

test('web manifest keeps install identity while showing the new name', () => {
  const manifest = json('public/manifest.json');
  assert.equal(manifest.id, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.name, 'Something in the Static');
  assert.equal(manifest.short_name, 'In the Static');
});

test('android and capacitor identifiers are frozen', () => {
  const capacitor = json('capacitor.config.json');
  assert.equal(capacitor.appId, 'com.aetheria.vpet');
  assert.equal(capacitor.appName, 'Something in the Static');
  assert.equal(capacitor.plugins.AetheriaBubble.enabled, true);
  assert.equal(capacitor.plugins.AetheriaBubble.channelId, 'aetheria_companion_bubble');

  const strings = read('android/app/src/main/res/values/strings.xml');
  assert.match(strings, /<string name="package_name">com\.aetheria\.vpet<\/string>/);
  assert.match(strings, /<string name="custom_url_scheme">com\.aetheria\.vpet<\/string>/);
  assert.match(strings, /<string name="app_name">Something in the Static<\/string>/);
});

test('desktop identity is frozen and userData is pinned before renaming', () => {
  const main = read('electron/main.cjs');
  assert.match(main, /APP_SCHEME = 'aetheria'/);
  assert.match(main, /com\.aetheria\.vpet\.desktop/);
  // The rename must not move the Electron profile directory.
  assert.match(main, /app\.setPath\('userData', path\.join\(app\.getPath\('appData'\), LEGACY_USER_DATA_DIR\)\)/);
  assert.match(main, /LEGACY_USER_DATA_DIR = 'Aetheria V-Pet Neo'/);
});

test('seven combat elements stay seven; Dragon remains a lineage label', () => {
  assert.equal(Object.keys(ELEMENTS).length, 7);
  assert.equal(ELEMENTS.DRAGON, undefined);
  const dragonRows = Object.values(ALL_SPECIES).filter((s) => s.secondaryElement === 'DRAGON');
  assert.equal(dragonRows.length, 3);
  assert.deepEqual(
    dragonRows.map((s) => s.id).sort(),
    ['ignisrex', 'mechagora', 'tideleviathan']
  );
});

test('established species ids and display names survive the rebrand', () => {
  assert.ok(ALL_SPECIES.apex_aetherwyrm);
  assert.equal(ALL_SPECIES.apex_aetherwyrm.id, 'apex_aetherwyrm');
  assert.equal(ALL_SPECIES.apex_aetherwyrm.name, 'Eternity Aether-Wyrm');
});

test('service worker cache identity is unchanged', () => {
  const sw = read('public/sw.js');
  assert.match(sw, /CACHE_PREFIX = 'aetheria-vpet-'/);
  assert.match(sw, /data-aetheria-offline/);
  assert.match(sw, /AETHERIA_NOTIFICATION_ACTION/);
});

test('backup export filename uses the new slug but keeps the .aether extension', () => {
  assert.match(read('src/storage.js'), /PRODUCT\.artifactName\}_Backup_/);
  assert.match(read('scripts/save-cycle.mjs'), /SomethingInTheStatic_Backup_/);
});
