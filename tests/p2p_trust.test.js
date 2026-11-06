import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY_MS,
  createTrustStore,
  DEFAULT_TRUST_KEY,
  DEFAULT_TRUST_LIMIT,
  MAX_TRUST_LABEL_LENGTH
} from '../src/p2p_trust.js';
import { DeviceLink } from '../src/link.js';

const TRUSTED = 'DIGI-123456';

function makeStorage(initial = {}) {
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
    read(key) {
      return map.get(key);
    },
    dump() {
      return Object.fromEntries(map);
    }
  };
}

function makeFakeConn(peer = 'DIGI-654321') {
  const handlers = new Map();
  return {
    peer,
    open: true,
    sent: [],
    closed: false,
    on(event, handler) {
      handlers.set(event, handler);
      return this;
    },
    send(data) {
      this.sent.push(data);
    },
    close() {
      this.closed = true;
      this.open = false;
    },
    emit(event, data) {
      const handler = handlers.get(event);
      if (handler) handler(data);
    }
  };
}

function makeFakePeerClass() {
  return class FakePeer {
    constructor(id) {
      this.id = id;
      this.handlers = new Map();
      FakePeer.last = this;
    }

    on(event, handler) {
      this.handlers.set(event, handler);
      return this;
    }

    emit(event, payload) {
      const handler = this.handlers.get(event);
      if (handler) handler(payload);
      return this;
    }

    connect(id) {
      this.connectedTo = id;
      return makeFakeConn(id);
    }

    destroy() {
      this.handlers.clear();
    }
  };
}

// ---------------------------------------------------------------------------
// Trust store
// ---------------------------------------------------------------------------

test('trust store exposes the expected defaults and API', () => {
  const store = createTrustStore({ storage: null });

  assert.equal(DEFAULT_TRUST_KEY, 'AETHERIA_TRUSTED_PRONG_PEERS');
  assert.equal(DEFAULT_TRUST_LIMIT, 32);

  for (const method of ['isTrusted', 'trust', 'untrust', 'list', 'clear', 'prune', 'snapshot']) {
    assert.equal(typeof store[method], 'function', `${method} must exist`);
  }

  const snap = store.snapshot();
  assert.equal(snap.key, DEFAULT_TRUST_KEY);
  assert.equal(snap.limit, DEFAULT_TRUST_LIMIT);
  assert.equal(snap.maxAgeDays, null, 'expiry is opt-in');
  assert.equal(snap.count, 0);
  assert.deepEqual(snap.peers, []);
  assert.equal(snap.persistent, false, 'no storage adapter means memory-only');
});

test('trust accepts canonical ids, normalizes casing/whitespace, rejects invalid ids', () => {
  let clock = 1000;
  const store = createTrustStore({ storage: makeStorage(), now: () => clock });

  const record = store.trust('  digi-123456 ', { label: 'Buddy' });
  assert.deepEqual(record, {
    peerId: TRUSTED,
    label: 'Buddy',
    trustedAt: 1000,
    lastSeenAt: 1000
  });
  assert.equal(store.isTrusted(TRUSTED), true);
  assert.equal(store.isTrusted('digi-123456'), true);

  for (const invalid of [
    '',
    '   ',
    '123456',
    'DIGI123456',
    'DIGI-12345',
    'DIGI-1234567',
    'DIGI-ABCDEF',
    'DIGI-12 456',
    'PEER-123456',
    123456,
    null,
    undefined,
    {},
    []
  ]) {
    assert.equal(store.trust(invalid), null, `${String(invalid)} must be rejected`);
    assert.equal(store.isTrusted(invalid), false, `${String(invalid)} must not be trusted`);
    assert.equal(store.untrust(invalid), false);
  }

  assert.equal(store.list().length, 1);
});

test('trust caps the store at limit, newest first, and evicts the oldest', () => {
  let clock = 0;
  const store = createTrustStore({ storage: makeStorage(), limit: 3, now: () => clock });

  const ids = ['DIGI-000001', 'DIGI-000002', 'DIGI-000003', 'DIGI-000004'];
  for (const id of ids) {
    clock += 10;
    store.trust(id, { label: id.slice(-2) });
  }

  assert.deepEqual(store.list().map((entry) => entry.peerId), [
    'DIGI-000004',
    'DIGI-000003',
    'DIGI-000002'
  ]);
  assert.equal(store.isTrusted('DIGI-000001'), false, 'oldest entry was evicted');
  assert.equal(store.snapshot().count, 3);

  // Re-trusting refreshes recency, preserves the label, and moves it to front.
  clock += 10;
  const refreshed = store.trust('DIGI-000002');
  assert.equal(refreshed.label, '02', 'existing label is kept when none is supplied');
  assert.equal(refreshed.trustedAt, clock);
  assert.equal(store.list()[0].peerId, 'DIGI-000002');
});

test('records persist across trust store instances sharing one storage shim', () => {
  const storage = makeStorage();
  let clock = 5000;

  const first = createTrustStore({ storage, key: 'CUSTOM_KEY', now: () => clock });
  first.trust(TRUSTED, { label: 'Keeper' });

  const second = createTrustStore({ storage, key: 'CUSTOM_KEY', now: () => clock });
  assert.equal(second.isTrusted(TRUSTED), true);
  assert.deepEqual(second.list(), [{
    peerId: TRUSTED,
    label: 'Keeper',
    trustedAt: 5000,
    lastSeenAt: 5000
  }]);

  const persisted = JSON.parse(storage.read('CUSTOM_KEY'));
  assert.equal(persisted.v, 1);
  assert.equal(persisted.peers.length, 1);
  assert.equal(persisted.peers[0].peerId, TRUSTED);

  // Distinct keys are isolated.
  const isolated = createTrustStore({ storage, key: 'OTHER_KEY' });
  assert.equal(isolated.isTrusted(TRUSTED), false);
});

test('corrupt or unexpected stored JSON degrades to an empty allowlist', () => {
  const key = DEFAULT_TRUST_KEY;
  const corruptValues = [
    '{not json',
    '',
    'null',
    '42',
    '"DIGI-123456"',
    JSON.stringify({ v: 1, peers: 'nope' }),
    JSON.stringify({ v: 1, peers: null })
  ];

  for (const raw of corruptValues) {
    const storage = makeStorage({ [key]: raw });
    const store = createTrustStore({ storage });
    assert.doesNotThrow(() => store.list());
    assert.deepEqual(store.list(), [], `corrupt payload ${raw} must load empty`);
    assert.equal(store.isTrusted(TRUSTED), false);
  }

  // A subsequent write replaces the corrupt payload with valid data.
  const storage = makeStorage({ [key]: '{not json' });
  const store = createTrustStore({ storage });
  store.trust(TRUSTED);
  assert.equal(createTrustStore({ storage }).isTrusted(TRUSTED), true);
});

test('stored entries are sanitized, deduplicated, sorted, and capped on load', () => {
  const key = DEFAULT_TRUST_KEY;
  const storage = makeStorage({
    [key]: JSON.stringify([
      { peerId: 'digi-000002', label: 'Two', trustedAt: 200, lastSeenAt: 250 },
      { peerId: 'DIGI-000002', label: 'Two newest', trustedAt: 300, lastSeenAt: 400 },
      { peerId: 'DIGI-000001', label: 'One', trustedAt: 100 },
      { peerId: 'DIGI-000003', label: 42, trustedAt: 'soon' },
      { peerId: 'DIGI-000004', label: 'Oldest', trustedAt: 25 },
      { peerId: 'not-a-peer', label: 'Bad', trustedAt: 900 },
      null,
      'DIGI-000005'
    ])
  });

  const store = createTrustStore({ storage, limit: 3, now: () => 1000 });

  const peers = store.list();
  assert.deepEqual(peers.map((entry) => entry.peerId), [
    'DIGI-000003',
    'DIGI-000002',
    'DIGI-000001'
  ]);
  assert.equal(peers[0].label, '', 'non-string labels are dropped');
  assert.equal(peers[0].trustedAt, 1000, 'invalid timestamps fall back to now');
  assert.equal(peers[1].label, 'Two newest', 'duplicate keeps the most recently seen record');
  assert.equal(peers[1].lastSeenAt, 400);
  assert.equal(peers[2].lastSeenAt, 100, 'lastSeenAt falls back to trustedAt');
  assert.equal(store.isTrusted('DIGI-000004'), false, 'limit drops the oldest record');

  // Older bare-array payloads are accepted too.
  const legacy = makeStorage({ [key]: JSON.stringify([{ peerId: TRUSTED, trustedAt: 1 }]) });
  assert.equal(createTrustStore({ storage: legacy }).isTrusted(TRUSTED), true);
});

test('missing or throwing storage never throws and still works in memory', () => {
  const throwing = {
    getItem() {
      throw new Error('storage blocked');
    },
    setItem() {
      throw new Error('storage blocked');
    },
    removeItem() {
      throw new Error('storage blocked');
    }
  };

  let store;
  assert.doesNotThrow(() => {
    store = createTrustStore({ storage: throwing, now: () => 10 });
  });
  // `persistent` only reports that an adapter is configured; writes stay
  // best-effort and may still fail (blocked storage, quota, ...).
  assert.equal(store.snapshot().persistent, true);

  assert.doesNotThrow(() => {
    assert.equal(store.trust(TRUSTED, { label: 'Blocked' }).peerId, TRUSTED);
    assert.equal(store.isTrusted(TRUSTED), true, 'session-only trust still functions');
    assert.equal(store.touch(TRUSTED), true);
    assert.equal(store.list().length, 1);
    assert.equal(store.untrust(TRUSTED), true);
    assert.equal(store.trust(TRUSTED).peerId, TRUSTED);
    assert.equal(store.prune(), 0);
    assert.equal(store.clear(), 1);
    store.snapshot();
  });

  const partial = { getItem: () => null }; // read-only shim
  assert.doesNotThrow(() => createTrustStore({ storage: partial }).trust(TRUSTED));

  const memoryOnly = createTrustStore({ storage: null });
  assert.equal(memoryOnly.trust(TRUSTED).peerId, TRUSTED);
  assert.equal(memoryOnly.isTrusted(TRUSTED), true);
  assert.equal(createTrustStore({ storage: null }).isTrusted(TRUSTED), false);
});

test('untrust, clear and prune remove persisted records', () => {
  const storage = makeStorage();
  let clock = 0;
  const store = createTrustStore({ storage, now: () => clock });

  store.trust('DIGI-000001');
  store.trust('DIGI-000002');

  assert.equal(store.untrust('DIGI-000002'), true);
  assert.equal(store.untrust('DIGI-000002'), false, 'second removal is a no-op');
  assert.deepEqual(store.list().map((entry) => entry.peerId), ['DIGI-000001']);
  assert.equal(createTrustStore({ storage, now: () => clock }).list().length, 1);

  assert.equal(store.clear(), 1);
  assert.deepEqual(store.list(), []);
  assert.equal(createTrustStore({ storage, now: () => clock }).isTrusted('DIGI-000001'), false);

  assert.equal(store.clear(), 0);
  assert.equal(store.prune(), 0);
});

test('maxAgeDays expiry is enforced by isTrusted/list and applied by prune', () => {
  let clock = 0;
  const store = createTrustStore({
    storage: makeStorage(),
    maxAgeDays: 90,
    now: () => clock
  });

  store.trust(TRUSTED, { label: 'Veteran' });
  assert.equal(store.isTrusted(TRUSTED), true);

  clock = 90 * DAY_MS;
  assert.equal(store.isTrusted(TRUSTED), true, 'exactly at the boundary is still valid');

  clock = 90 * DAY_MS + 1;
  assert.equal(store.isTrusted(TRUSTED), false, 'expired entries are not trusted');
  assert.deepEqual(store.list(), []);
  assert.equal(store.snapshot().count, 1, 'prune has not physically removed it yet');

  assert.equal(store.prune(), 1);
  assert.equal(store.snapshot().count, 0);
  assert.equal(store.prune(), 0);
});

test('touch refreshes lastSeenAt and keeps a peer alive', () => {
  let clock = 0;
  const store = createTrustStore({ storage: makeStorage(), maxAgeDays: 90, now: () => clock });

  store.trust(TRUSTED);
  clock = 60 * DAY_MS;
  assert.equal(store.touch(TRUSTED), true);
  clock = 100 * DAY_MS;
  assert.equal(store.isTrusted(TRUSTED), true, 'activity 40 days ago is inside the window');

  clock = 150 * DAY_MS + 1;
  assert.equal(store.isTrusted(TRUSTED), false, 'activity 90 days ago is outside the window');
  assert.equal(store.touch('DIGI-999999'), false);
  assert.equal(store.touch('nope'), false);
});

test('labels are trimmed, control characters stripped, and length-capped', () => {
  const store = createTrustStore({ storage: null });
  const record = store.trust(TRUSTED, { label: `  ${'x'.repeat(200)}\n\tbad  ` });

  assert.equal(record.label.length, MAX_TRUST_LABEL_LENGTH);
  assert.equal(record.label, 'x'.repeat(MAX_TRUST_LABEL_LENGTH));

  assert.equal(store.trust('DIGI-000001', { label: '  spaced   out  ' }).label, 'spaced out');
  assert.equal(store.trust('DIGI-000002', { label: null }).label, '');
  assert.equal(store.trust('DIGI-000003').label, '');
});

test('snapshot is a defensive copy of the raw state', () => {
  const store = createTrustStore({ storage: makeStorage(), key: 'SNAP_KEY', limit: 5 });
  store.trust(TRUSTED, { label: 'Original' });

  const snap = store.snapshot();
  assert.equal(snap.key, 'SNAP_KEY');
  assert.equal(snap.limit, 5);
  assert.equal(snap.count, 1);
  assert.equal(snap.peers[0].label, 'Original');

  snap.peers[0].label = 'Tampered';
  snap.peers.push({ peerId: 'DIGI-999999', label: 'Ghost', trustedAt: 0, lastSeenAt: 0 });

  assert.equal(store.list()[0].label, 'Original');
  assert.equal(store.list().length, 1);
  assert.equal(store.isTrusted('DIGI-999999'), false);

  const firstList = store.list();
  firstList[0].peerId = 'DIGI-000000';
  assert.equal(store.isTrusted(TRUSTED), true);
});

// ---------------------------------------------------------------------------
// DeviceLink integration
// ---------------------------------------------------------------------------

test('trusted peers are auto-accepted through the Peer connection event', () => {
  const FakePeer = makeFakePeerClass();
  const statuses = [];
  let clock = 1000;
  const store = createTrustStore({ storage: makeStorage(), now: () => clock });
  store.trust('DIGI-777777', { label: 'Buddy' });

  let approvalCalls = 0;
  const link = new DeviceLink((status) => statuses.push(status), null, {
    Peer: FakePeer,
    trustStore: store,
    onIncomingConnection: () => {
      approvalCalls += 1;
    }
  });

  const peer = link.init('DIGI-000001');
  peer.emit('open', 'DIGI-000001');

  clock = 2000;
  const conn = makeFakeConn('DIGI-777777');
  peer.emit('connection', conn);

  assert.equal(link.conn, conn, 'trusted connection is wired up immediately');
  assert.equal(approvalCalls, 0, 'approval handler must not run for trusted peers');

  const trustedIndex = statuses.findIndex(
    (status) => status.state === 'trusted' && status.peerId === 'DIGI-777777'
  );
  const connectedIndex = statuses.findIndex(
    (status) => status.state === 'connected' && status.peerId === 'DIGI-777777'
  );
  assert.ok(trustedIndex >= 0, 'a trusted status is emitted');
  assert.ok(connectedIndex > trustedIndex, 'trusted is emitted before connected');
  assert.equal(statuses[connectedIndex].trusted, true);

  assert.equal(store.list()[0].lastSeenAt, 2000, 'lastSeenAt is refreshed on reconnect');
});

test('untrusted peers go through the approval handler and can be trusted on accept', () => {
  const FakePeer = makeFakePeerClass();
  const statuses = [];
  let request = null;
  const store = createTrustStore({ storage: makeStorage() });

  const link = new DeviceLink((status) => statuses.push(status), null, {
    Peer: FakePeer,
    trustStore: store,
    onIncomingConnection: (incoming) => {
      request = incoming;
    }
  });

  const peer = link.init('DIGI-000001');
  peer.emit('open', 'DIGI-000001');

  const first = makeFakeConn('DIGI-888888');
  peer.emit('connection', first);

  assert.equal(link.conn, null, 'nothing is accepted before approval');
  assert.equal(request.peerId, 'DIGI-888888');
  assert.equal(request.trusted, false);
  assert.equal(store.isTrusted('DIGI-888888'), false);

  request.accept({ trust: true, label: 'Rival' });
  assert.equal(link.conn, first);
  assert.equal(store.isTrusted('DIGI-888888'), true);
  assert.equal(store.list()[0].label, 'Rival');

  const connected = statuses.find(
    (status) => status.state === 'connected' && status.peerId === 'DIGI-888888'
  );
  assert.equal(connected.trusted, true, 'connected status reflects the new trust');

  // The next connection from that peer skips the handler entirely.
  request = null;
  const second = makeFakeConn('DIGI-888888');
  peer.emit('connection', second);

  assert.equal(request, null, 'no approval prompt on the trusted reconnect');
  assert.equal(link.conn, second);
  assert.ok(statuses.some((status) => status.state === 'trusted' && status.peerId === 'DIGI-888888'));
});

test('rejecting an untrusted peer closes the connection and leaves trust untouched', () => {
  const FakePeer = makeFakePeerClass();
  const statuses = [];
  let request = null;
  const store = createTrustStore({ storage: makeStorage() });

  const link = new DeviceLink((status) => statuses.push(status), null, {
    Peer: FakePeer,
    trustStore: store,
    onIncomingConnection: (incoming) => {
      request = incoming;
    }
  });
  const peer = link.init('DIGI-000001');
  peer.emit('open', 'DIGI-000001');

  const conn = makeFakeConn('DIGI-333333');
  peer.emit('connection', conn);
  request.reject();

  assert.equal(link.conn, null);
  assert.equal(conn.closed, true);
  assert.equal(store.isTrusted('DIGI-333333'), false);
  assert.ok(statuses.some((status) => status.state === 'rejected' && status.peerId === 'DIGI-333333'));
});

test('plain accept() (no options) stays backward-compatible and remembers nothing', () => {
  const FakePeer = makeFakePeerClass();
  let request = null;
  const store = createTrustStore({ storage: makeStorage() });

  const link = new DeviceLink(null, null, {
    Peer: FakePeer,
    trustStore: store,
    onIncomingConnection: (incoming) => {
      request = incoming;
    }
  });
  const peer = link.init('DIGI-000001');
  peer.emit('open', 'DIGI-000001');

  const conn = makeFakeConn('DIGI-444444');
  peer.emit('connection', conn);

  assert.doesNotThrow(() => request.accept());
  assert.equal(link.conn, conn);
  assert.equal(store.isTrusted('DIGI-444444'), false, 'accept() alone does not trust');
});

test('trustPeer / untrustPeer / isPeerTrusted delegate to the store', () => {
  const store = createTrustStore({ storage: makeStorage() });
  const link = new DeviceLink(null, null, { trustStore: store });

  assert.equal(link.isPeerTrusted('DIGI-555555'), false);

  const record = link.trustPeer('DIGI-555555', 'Pal');
  assert.equal(record.peerId, 'DIGI-555555');
  assert.equal(record.label, 'Pal');
  assert.equal(link.isPeerTrusted('DIGI-555555'), true);
  assert.equal(store.isTrusted('DIGI-555555'), true);

  assert.equal(link.trustPeer('nope'), null, 'invalid ids are rejected');
  assert.equal(link.isPeerTrusted('nope'), false);

  assert.equal(link.untrustPeer('DIGI-555555'), true);
  assert.equal(link.isPeerTrusted('DIGI-555555'), false);
  assert.equal(link.untrustPeer('DIGI-555555'), false);
});

test('setTrustStore installs and clears the store, and a broken store fails closed', () => {
  const store = createTrustStore({ storage: makeStorage() });
  store.trust('DIGI-666666');

  const link = new DeviceLink();
  assert.equal(link.trustPeer('DIGI-666666'), null, 'no store means no writes');

  link.setTrustStore(store);
  assert.equal(link.isPeerTrusted('DIGI-666666'), true);

  const broken = new DeviceLink(null, null, {
    trustStore: {
      isTrusted() {
        throw new Error('boom');
      }
    },
    Peer: makeFakePeerClass(),
    onIncomingConnection: () => {}
  });
  let threw = false;
  try {
    assert.equal(broken.isPeerTrusted('DIGI-666666'), false, 'errors fail closed');
  } catch {
    threw = true;
  }
  assert.equal(threw, false);

  link.setTrustStore(null);
  assert.equal(link.isPeerTrusted('DIGI-666666'), false);
  assert.equal(link.trustStore, null);
});

test('a link without a trust store keeps the original auto-accept behaviour', () => {
  const FakePeer = makeFakePeerClass();
  const statuses = [];
  const link = new DeviceLink((status) => statuses.push(status), null, { Peer: FakePeer });

  const peer = link.init('DIGI-000001');
  peer.emit('open', 'DIGI-000001');

  const conn = makeFakeConn('DIGI-111111');
  peer.emit('connection', conn);

  assert.equal(link.conn, conn);
  assert.equal(statuses.some((status) => status.state === 'trusted'), false);
  assert.ok(statuses.some((status) => status.state === 'connected' && status.peerId === 'DIGI-111111'));
});
