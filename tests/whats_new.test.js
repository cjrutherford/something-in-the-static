import test from 'node:test';
import assert from 'node:assert/strict';

import { RELEASE_NOTES } from '../src/release_notes.js';
import {
  LAST_SEEN_VERSION_KEY,
  HAD_PREEXISTING_SAVE,
  detectPreexistingSave,
  evaluateWhatsNew,
  markVersionSeen,
  loadReleaseNotes
} from '../src/whats_new.js';

const FORBIDDEN_ORIGIN_RE = /confirmed|proven|canon/i;
const ANGLE_BRACKET_RE = /[<>]/;

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map);
    }
  };
}

function collectStrings(value, out = []) {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectStrings(item, out);
  }
  return out;
}

test('RELEASE_NOTES is frozen, structured, free of angle brackets, and honors world invariants', async () => {
  assert.equal(Object.isFrozen(RELEASE_NOTES), true);
  assert.equal(Object.isFrozen(RELEASE_NOTES.highlights), true);
  assert.equal(Object.isFrozen(RELEASE_NOTES.upgradeNotes), true);

  assert.equal(typeof RELEASE_NOTES.headline, 'string');
  assert.ok(RELEASE_NOTES.headline.trim().length > 0);

  assert.equal(typeof RELEASE_NOTES.summary, 'string');
  assert.ok(RELEASE_NOTES.summary.trim().length > 0);

  assert.equal(Array.isArray(RELEASE_NOTES.highlights), true);
  assert.equal(RELEASE_NOTES.highlights.length, 5);
  for (const item of RELEASE_NOTES.highlights) {
    assert.equal(typeof item, 'string');
    assert.ok(item.trim().length > 0);
  }

  const requiredNoteKeys = ['web', 'android', 'androidDebug', 'linux', 'crossDevice'];
  for (const key of requiredNoteKeys) {
    assert.equal(typeof RELEASE_NOTES.upgradeNotes[key], 'string', `missing upgradeNotes.${key}`);
    assert.ok(RELEASE_NOTES.upgradeNotes[key].trim().length > 0, `empty upgradeNotes.${key}`);
  }

  const allStrings = collectStrings(RELEASE_NOTES);
  assert.ok(allStrings.length >= 12);
  for (const text of allStrings) {
    assert.equal(ANGLE_BRACKET_RE.test(text), false, `angle bracket found in: ${text}`);
    assert.equal(FORBIDDEN_ORIGIN_RE.test(text), false, `forbidden origin word found in: ${text}`);
  }

  const loaded = await loadReleaseNotes();
  assert.strictEqual(loaded.RELEASE_NOTES, RELEASE_NOTES);
});

test('exports key constant and safely detects preexisting saves in Node and storage mocks', () => {
  assert.equal(LAST_SEEN_VERSION_KEY, 'aetheria_last_seen_version_v1');
  assert.equal(HAD_PREEXISTING_SAVE, false);

  assert.equal(detectPreexistingSave(null), false);
  assert.equal(detectPreexistingSave(undefined), false);
  assert.equal(detectPreexistingSave(createMemoryStorage()), false);
  assert.equal(detectPreexistingSave(createMemoryStorage({ OTHER_KEY: 'value' })), false);
  assert.equal(detectPreexistingSave(createMemoryStorage({ AETHERIA_SANCTUARY_V2: '' })), false);
  assert.equal(detectPreexistingSave(createMemoryStorage({ AETHERIA_SANCTUARY_PETS: '   ' })), false);

  for (const key of [
    'AETHERIA_SANCTUARY_V2',
    'AETHERIA_SANCTUARY_PETS',
    'AETHERIA_TUTORIAL_SEEN',
    'AETHERIA_ONBOARDING'
  ]) {
    const storage = createMemoryStorage({ [key]: '{"ok":true}' });
    assert.equal(detectPreexistingSave(storage), true, `expected preexisting save for ${key}`);
  }

  const throwingStorage = {
    getItem() {
      throw new Error('SecurityError');
    }
  };
  assert.equal(detectPreexistingSave(throwingStorage), false);
});

test('brand-new player silently stamps version and does NOT show banner', () => {
  const storage = createMemoryStorage();
  const result = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage,
    hadPreexistingSave: false,
    hostname: 'cjrutherford.github.io'
  });

  assert.deepEqual(result, {
    show: false,
    reason: 'fresh-install',
    currentVersion: '1.3.0',
    lastSeen: '1.3.0'
  });
  assert.equal(storage.getItem(LAST_SEEN_VERSION_KEY), '1.3.0');

  const second = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage,
    hadPreexistingSave: false,
    hostname: 'cjrutherford.github.io'
  });
  assert.deepEqual(second, {
    show: false,
    reason: 'current',
    currentVersion: '1.3.0',
    lastSeen: '1.3.0'
  });
});

test('returning v1.0.0-v1.2.1 user with preexisting save and no lastSeen shows legacy-upgrade', () => {
  const storage = createMemoryStorage({
    AETHERIA_SANCTUARY_PETS: '[{"name":"Pip"}]'
  });
  const result = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage,
    hadPreexistingSave: true,
    hostname: 'cjrutherford.github.io'
  });

  assert.deepEqual(result, {
    show: true,
    reason: 'legacy-upgrade',
    currentVersion: '1.3.0',
    lastSeen: null,
    upgradedFromLegacy: true
  });
  assert.equal(storage.getItem(LAST_SEEN_VERSION_KEY), null);
});

test('upgrading from 1.2.1 to 1.3.0 shows version-upgrade while same or older version does not', () => {
  const upgradedStorage = createMemoryStorage({
    [LAST_SEEN_VERSION_KEY]: '1.2.1'
  });
  const upgraded = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage: upgradedStorage,
    hadPreexistingSave: true,
    hostname: 'cjrutherford.github.io'
  });
  assert.deepEqual(upgraded, {
    show: true,
    reason: 'version-upgrade',
    currentVersion: '1.3.0',
    lastSeen: '1.2.1',
    upgradedFromLegacy: false
  });

  const sameStorage = createMemoryStorage({
    [LAST_SEEN_VERSION_KEY]: '1.3.0'
  });
  const same = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage: sameStorage,
    hadPreexistingSave: true,
    hostname: 'cjrutherford.github.io'
  });
  assert.deepEqual(same, {
    show: false,
    reason: 'current',
    currentVersion: '1.3.0',
    lastSeen: '1.3.0'
  });

  const older = evaluateWhatsNew({
    currentVersion: '1.2.1',
    storage: sameStorage,
    hadPreexistingSave: true,
    hostname: 'cjrutherford.github.io'
  });
  assert.deepEqual(older, {
    show: false,
    reason: 'current',
    currentVersion: '1.2.1',
    lastSeen: '1.3.0'
  });
});

test('loopback hostname suppresses automatic display while force: true still returns show: true', () => {
  const legacyStorage = createMemoryStorage({ AETHERIA_TUTORIAL_SEEN: '1' });
  for (const hostname of ['localhost', '127.0.0.1', '::1', '[::1]', 'preview.localhost']) {
    const suppressed = evaluateWhatsNew({
      currentVersion: '1.3.0',
      storage: legacyStorage,
      hadPreexistingSave: true,
      hostname
    });
    assert.deepEqual(suppressed, {
      show: false,
      reason: 'loopback',
      currentVersion: '1.3.0',
      lastSeen: null
    });
  }

  const freshStorage = createMemoryStorage();
  const freshLoopback = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage: freshStorage,
    hadPreexistingSave: false,
    hostname: 'localhost'
  });
  assert.deepEqual(freshLoopback, {
    show: false,
    reason: 'loopback',
    currentVersion: '1.3.0',
    lastSeen: null
  });
  assert.equal(freshStorage.getItem(LAST_SEEN_VERSION_KEY), null);

  const forcedLegacy = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage: legacyStorage,
    hadPreexistingSave: true,
    hostname: 'localhost',
    force: true
  });
  assert.deepEqual(forcedLegacy, {
    show: true,
    reason: 'manual',
    currentVersion: '1.3.0',
    lastSeen: null,
    upgradedFromLegacy: true
  });

  const seenStorage = createMemoryStorage({ [LAST_SEEN_VERSION_KEY]: '1.3.0' });
  const forcedSeen = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage: seenStorage,
    hadPreexistingSave: true,
    hostname: 'localhost',
    force: true
  });
  assert.deepEqual(forcedSeen, {
    show: true,
    reason: 'manual',
    currentVersion: '1.3.0',
    lastSeen: '1.3.0',
    upgradedFromLegacy: false
  });
});

test('markVersionSeen silences subsequent evaluations and handles unsafe storage cleanly', () => {
  const storage = createMemoryStorage({ AETHERIA_SANCTUARY_V2: '{"v":2}' });

  const before = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage,
    hadPreexistingSave: true,
    hostname: 'cjrutherford.github.io'
  });
  assert.equal(before.show, true);
  assert.equal(before.reason, 'legacy-upgrade');

  assert.equal(markVersionSeen('1.3.0', storage), true);
  assert.equal(storage.getItem(LAST_SEEN_VERSION_KEY), '1.3.0');

  const after = evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage,
    hadPreexistingSave: true,
    hostname: 'cjrutherford.github.io'
  });
  assert.deepEqual(after, {
    show: false,
    reason: 'current',
    currentVersion: '1.3.0',
    lastSeen: '1.3.0'
  });

  const upgradeStorage = createMemoryStorage({ [LAST_SEEN_VERSION_KEY]: '1.2.1' });
  assert.equal(evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage: upgradeStorage,
    hadPreexistingSave: true,
    hostname: 'cjrutherford.github.io'
  }).show, true);

  assert.equal(markVersionSeen('1.3.0', upgradeStorage), true);
  assert.equal(evaluateWhatsNew({
    currentVersion: '1.3.0',
    storage: upgradeStorage,
    hadPreexistingSave: true,
    hostname: 'cjrutherford.github.io'
  }).show, false);

  const throwingStorage = {
    setItem() {
      throw new Error('QuotaExceededError');
    }
  };
  assert.equal(markVersionSeen('1.3.0', throwingStorage), false);
  assert.equal(markVersionSeen('1.3.0', null), false);
  assert.equal(markVersionSeen('', storage), false);
});
