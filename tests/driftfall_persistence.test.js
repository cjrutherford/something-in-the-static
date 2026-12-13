import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = 10_000_000_000;
const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear()
};

const {
  scanDrift,
  acceptArrival,
  discardArrival,
  driftfallCooldown,
  DRIFTFALL_COOLDOWN_MS,
  DRIFTFALL_MAX_PENDING
} = await import('../src/driftfall.js');
const { getDriftfallState, getSanctuaryPets, saveSanctuaryPets, sanitizePetRecord } = await import('../src/storage.js');

function reset() {
  store.clear();
}

function seedSanctuary(count) {
  const pets = Array.from({ length: count }, (_, index) => sanitizePetRecord({
    speciesId: 'puffil',
    name: `Test ${index + 1}`
  }));
  saveSanctuaryPets(pets);
}

test('scan queues a pending arrival and enforces cooldown', () => {
  reset();
  const first = scanDrift({ now: BASE, rng: () => 0.1 });
  assert.equal(first.ok, true);
  assert.equal(getDriftfallState().pending.length, 1);
  assert.ok(driftfallCooldown(1_000_000) > 0);

  const blocked = scanDrift({ now: BASE + 1000, rng: () => 0.1 });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'cooldown');

  const later = scanDrift({ now: BASE + DRIFTFALL_COOLDOWN_MS, rng: () => 0.9 });
  assert.equal(later.ok, true);
  assert.equal(getDriftfallState().pending.length, 2);
});

test('accepting an arrival adds an egg to the sanctuary', () => {
  reset();
  scanDrift({ now: BASE + 1_000, rng: () => 0.3 });
  const [arrival] = getDriftfallState().pending;
  const result = acceptArrival(arrival.id);
  assert.equal(result.ok, true);
  assert.equal(getDriftfallState().pending.length, 0);
  const sanctuary = getSanctuaryPets();
  assert.equal(sanctuary.length, 1);
  assert.equal(sanctuary[0].speciesId, arrival.eggId);
  assert.equal(sanctuary[0].name, 'Nova');
});

test('discarding removes a pending arrival without touching the sanctuary', () => {
  reset();
  scanDrift({ now: BASE + 2_000, rng: () => 0.4 });
  const [arrival] = getDriftfallState().pending;
  assert.equal(discardArrival(arrival.id).ok, true);
  assert.equal(getDriftfallState().pending.length, 0);
  assert.equal((getSanctuaryPets() || []).length, 0);
});

test('the inbox caps at three pending arrivals', () => {
  reset();
  let now = BASE + 3_000;
  for (let i = 0; i < DRIFTFALL_MAX_PENDING; i += 1) {
    assert.equal(scanDrift({ now, rng: () => 0.2 }).ok, true);
    now += DRIFTFALL_COOLDOWN_MS;
  }
  assert.equal(getDriftfallState().pending.length, DRIFTFALL_MAX_PENDING);
  const full = scanDrift({ now, rng: () => 0.2 });
  assert.equal(full.ok, false);
  assert.equal(full.reason, 'inbox-full');
});

test('a full sanctuary refuses the arrival', () => {
  reset();
  seedSanctuary(4);
  scanDrift({ now: BASE + 4_000, rng: () => 0.5 });
  const [arrival] = getDriftfallState().pending;
  const result = acceptArrival(arrival.id);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'sanctuary-full');
  assert.equal(getDriftfallState().pending.length, 1);
});

test('claimed shells stay in history after evolution and release, pending shells do not', () => {
  reset();
  const { arrival } = scanDrift({ now: BASE, rng: () => 0.99 });
  assert.deepEqual(getDriftfallState().history, []);
  assert.ok(acceptArrival(arrival.id).ok);
  seedSanctuary(1);
  saveSanctuaryPets([]);
  assert.deepEqual(getDriftfallState().history, [arrival.eggId]);
});
