import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_MESSAGE_TYPES,
  MAX_PAYLOAD_BYTES,
  PROTOCOL_VERSION,
  createRateLimiter,
  isValidShortCode,
  payloadByteLength,
  sanitizeShortCode,
  unwrapMessage,
  validatePayload,
  wrapMessage
} from '../src/p2p_protocol.js';
import { DeviceLink, resolvePeerConstructor } from '../src/link.js';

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

test('exports the expected protocol constants', () => {
  assert.equal(PROTOCOL_VERSION, 1);
  assert.equal(MAX_PAYLOAD_BYTES, 4096);
  for (const type of ['battle_challenge', 'battle_accept', 'battle_decline', 'ping', 'pong']) {
    assert.ok(ALLOWED_MESSAGE_TYPES.has(type), `${type} must be allowed`);
  }
  assert.equal(ALLOWED_MESSAGE_TYPES.has('battle_exploit'), false);
});

test('wrapMessage / unwrapMessage round-trip the inner payload', () => {
  const payload = {
    type: 'battle_challenge',
    challenger: { name: 'Rival', speciesKey: 'voltstrike', hp: 120 }
  };
  const envelope = wrapMessage(payload);

  assert.equal(envelope.v, 1);
  assert.equal(typeof envelope.id, 'string');
  assert.ok(envelope.id.length > 0);
  assert.equal(typeof envelope.ts, 'number');
  assert.equal(envelope.payload, payload);

  const result = unwrapMessage(envelope);
  assert.equal(result.ok, true);
  assert.equal(result.reason, null);
  assert.deepEqual(result.payload, payload);
  assert.equal(result.payload, payload, 'inner payload should be passed through unchanged');
});

test('wrapMessage generates distinct ids and refuses disallowed payloads', () => {
  const first = wrapMessage({ type: 'ping' });
  const second = wrapMessage({ type: 'ping' });
  assert.notEqual(first.id, second.id);

  assert.throws(() => wrapMessage({ type: 'battle_exploit' }), /unsupported_type/);
  assert.throws(() => wrapMessage(null), /invalid_payload/);
  assert.throws(
    () => wrapMessage({ type: 'ping', blob: 'x'.repeat(MAX_PAYLOAD_BYTES) }),
    /payload_too_large/
  );
});

test('legacy raw payloads from older peers are still accepted', () => {
  const legacyChallenge = {
    type: 'battle_challenge',
    challenger: { name: 'Old Peer', speciesName: 'Voltstrike', hp: 90 }
  };
  const challengeResult = unwrapMessage(legacyChallenge);
  assert.equal(challengeResult.ok, true);
  assert.equal(challengeResult.payload, legacyChallenge);

  const legacyPing = unwrapMessage({ type: 'ping' });
  assert.equal(legacyPing.ok, true);
  assert.equal(legacyPing.payload.type, 'ping');

  // A legacy payload that happens to carry a `payload` field is still legacy
  // because it has a top-level `type`.
  const nested = { type: 'battle_accept', payload: 'data', fighter: { name: 'Old' } };
  assert.equal(unwrapMessage(nested).ok, true);
});

test('invalid envelopes, versions, payload shapes and types are rejected', () => {
  assert.deepEqual(unwrapMessage(null), {
    ok: false,
    payload: null,
    reason: 'invalid_envelope'
  });
  assert.equal(unwrapMessage('DIGI-123456').reason, 'invalid_envelope');
  assert.equal(unwrapMessage([]).reason, 'invalid_envelope');

  const valid = wrapMessage({ type: 'ping' });
  assert.equal(unwrapMessage({ ...valid, v: 2 }).reason, 'unsupported_version');
  assert.equal(unwrapMessage({ ...valid, v: '1' }).reason, 'unsupported_version');
  assert.equal(
    unwrapMessage({ id: 'abc', ts: Date.now(), payload: { type: 'ping' } }).reason,
    'unsupported_version'
  );

  assert.equal(unwrapMessage({ v: 1, payload: null }).reason, 'invalid_payload');
  assert.equal(unwrapMessage({ v: 1, payload: [] }).reason, 'invalid_payload');
  assert.equal(unwrapMessage({ v: 1, payload: {} }).reason, 'missing_type');
  assert.equal(unwrapMessage({ v: 1, payload: { type: 42 } }).reason, 'missing_type');

  assert.equal(unwrapMessage({ type: 'battle_exploit' }).reason, 'unsupported_type');
  assert.equal(
    unwrapMessage({ v: 1, payload: { type: 'battle_exploit' } }).reason,
    'unsupported_type'
  );
});

test('payload size limit is enforced for envelopes and legacy messages', () => {
  const base = { type: 'ping', pad: '' };
  const baseBytes = payloadByteLength(base);

  const exact = { type: 'ping', pad: 'x'.repeat(MAX_PAYLOAD_BYTES - baseBytes) };
  assert.equal(payloadByteLength(exact), MAX_PAYLOAD_BYTES);
  assert.equal(validatePayload(exact).ok, true);
  assert.equal(unwrapMessage(wrapMessage(exact)).ok, true);

  const over = { type: 'ping', pad: 'x'.repeat(MAX_PAYLOAD_BYTES - baseBytes + 1) };
  assert.equal(validatePayload(over).reason, 'payload_too_large');
  assert.equal(unwrapMessage({ v: 1, payload: over }).reason, 'payload_too_large');
  assert.equal(unwrapMessage(over).reason, 'payload_too_large');

  // Multi-byte characters count as their UTF-8 byte length, not string length.
  assert.equal(unwrapMessage({ type: 'ping', pad: '😀'.repeat(1100) }).reason, 'payload_too_large');
});

test('rate limiter is deterministic with an injected clock', () => {
  let clock = 0;
  const limiter = createRateLimiter({ maxPerSecond: 3, now: () => clock });

  assert.equal(limiter.allow(), true);
  assert.equal(limiter.allow(), true);
  assert.equal(limiter.allow(), true);
  assert.equal(limiter.allow(), false, 'fourth hit in the same second is blocked');

  clock = 999;
  assert.equal(limiter.allow(), false, 'still inside the one second window');

  clock = 1000;
  assert.equal(limiter.allow(), true, 'window slides open after one second');

  clock = 1000;
  assert.equal(limiter.allow(), true);
  clock = 1000;
  assert.equal(limiter.allow(), true);
  clock = 1000;
  assert.equal(limiter.allow(), false);
});

test('rate limiter instances are independent and default to 12/s', () => {
  let clock = 0;
  const first = createRateLimiter({ now: () => clock });
  const second = createRateLimiter({ now: () => clock });

  for (let i = 0; i < 12; i++) assert.equal(first.allow(), true);
  assert.equal(first.allow(), false);
  assert.equal(second.allow(), true, 'a fresh limiter is not affected by another');

  const invalidClock = createRateLimiter({ now: () => NaN });
  assert.equal(invalidClock.allow(), false);
});

test('short-code helpers normalize and validate DIGI-XXXXXX', () => {
  assert.equal(sanitizeShortCode('DIGI-123456'), 'DIGI-123456');
  assert.equal(sanitizeShortCode('  digi-123456  '), 'DIGI-123456');
  assert.equal(sanitizeShortCode('DIGI123456'), 'DIGI-123456');
  assert.equal(sanitizeShortCode('123456'), 'DIGI-123456');
  assert.equal(sanitizeShortCode('DIGI 123 456'), 'DIGI-123456');
  assert.equal(sanitizeShortCode('DIGI-12345'), '');
  assert.equal(sanitizeShortCode('DIGI-1234567'), '');
  assert.equal(sanitizeShortCode('DIGI-12345X'), '');
  assert.equal(sanitizeShortCode(''), '');
  assert.equal(sanitizeShortCode(null), '');

  assert.equal(isValidShortCode('DIGI-123456'), true);
  assert.equal(isValidShortCode('digi-123456'), true);
  assert.equal(isValidShortCode(' DIGI-123456 '), true);
  assert.equal(isValidShortCode('123456'), false, 'strict check requires the DIGI- prefix');
  assert.equal(isValidShortCode('DIGI-12345'), false);
  assert.equal(isValidShortCode('DIGI-1234567'), false);
  assert.equal(isValidShortCode('DIGI-ABCDEF'), false);
  assert.equal(isValidShortCode(123456), false);
});

test('DeviceLink and its pure helpers import and run without a browser', () => {
  assert.equal(typeof DeviceLink, 'function');
  assert.equal(typeof resolvePeerConstructor, 'function');

  assert.equal(resolvePeerConstructor({ Peer: function Peer() {} }).name, 'Peer');
  assert.equal(resolvePeerConstructor({ default: function Peer() {} }).name, 'Peer');
  assert.equal(
    resolvePeerConstructor({ default: { Peer: function Peer() {} } }).name,
    'Peer',
    'Node CJS interop shape is supported'
  );
  assert.equal(resolvePeerConstructor({}), null);
  assert.equal(resolvePeerConstructor(null), null);

  const statuses = [];
  const link = new DeviceLink((status) => statuses.push(status));
  assert.match(link.generateShortCode(), /^DIGI-\d{6}$/);
  assert.equal(link.send({ type: 'ping' }), false, 'no connection means no send');
  assert.deepEqual(statuses, [], 'constructing a link emits no status changes');
});

test('init reports unavailable instead of throwing when PeerJS is missing', () => {
  const statuses = [];
  const link = new DeviceLink((status) => statuses.push(status), null, { Peer: null });

  assert.equal(link.init(), null);
  assert.equal(statuses.length, 1);
  assert.equal(statuses[0].state, 'unavailable');
});

test('send wraps valid payloads and refuses invalid or oversized ones', () => {
  const statuses = [];
  const link = new DeviceLink((status) => statuses.push(status));
  const conn = makeFakeConn();
  link.setupConnection(conn);
  conn.emit('open');

  assert.equal(link.send({ type: 'battle_decline' }), true);
  assert.equal(conn.sent.length, 1);
  assert.equal(conn.sent[0].v, PROTOCOL_VERSION);
  assert.deepEqual(conn.sent[0].payload, { type: 'battle_decline' });

  assert.equal(link.send({ type: 'battle_exploit' }), false);
  assert.equal(link.send({ type: 'ping', blob: 'x'.repeat(MAX_PAYLOAD_BYTES) }), false);
  assert.equal(link.send(null), false);
  assert.equal(conn.sent.length, 1, 'refused payloads never reach the wire');

  assert.ok(statuses.some((status) => status.state === 'connected'));
});

test('incoming data is unwrapped and only allowed, well-formed payloads are delivered', () => {
  const received = [];
  const link = new DeviceLink(null, (payload) => received.push(payload), {
    rateLimit: { maxPerSecond: 50, now: () => 0 }
  });
  const conn = makeFakeConn();
  link.setupConnection(conn);

  conn.emit('data', { type: 'ping' });
  conn.emit('data', wrapMessage({ type: 'battle_decline' }));
  conn.emit('data', { type: 'battle_exploit' });
  conn.emit('data', { ...wrapMessage({ type: 'pong' }), v: 99 });
  conn.emit('data', null);
  conn.emit('data', 'garbage');

  assert.deepEqual(received.map((payload) => payload.type), ['ping', 'battle_decline']);
  for (const payload of received) {
    assert.equal(typeof payload.type, 'string');
    assert.equal('v' in payload, false, 'listeners only see the inner payload');
  }
});

test('incoming traffic is rate limited', () => {
  const received = [];
  const link = new DeviceLink(null, (payload) => received.push(payload), {
    rateLimit: { maxPerSecond: 2, now: () => 0 }
  });
  const conn = makeFakeConn();
  link.setupConnection(conn);

  for (let i = 0; i < 5; i++) conn.emit('data', { type: 'ping' });

  assert.equal(received.length, 2);
});

test('incoming connections auto-accept by default', () => {
  const statuses = [];
  const link = new DeviceLink((status) => statuses.push(status));
  const conn = makeFakeConn('DIGI-111111');

  link.handleIncomingConnection(conn);

  assert.equal(link.conn, conn);
  assert.ok(statuses.some((s) => s.state === 'connected' && s.peerId === 'DIGI-111111'));
});

test('approval handler can accept an incoming connection', () => {
  let request = null;
  const link = new DeviceLink(null, null, {
    onIncomingConnection: (incoming) => {
      request = incoming;
    }
  });
  const conn = makeFakeConn('DIGI-222222');

  link.handleIncomingConnection(conn);
  assert.equal(link.conn, null, 'connection is not wired up before approval');
  assert.equal(request.peerId, 'DIGI-222222');
  assert.equal(typeof request.accept, 'function');
  assert.equal(typeof request.reject, 'function');

  request.accept();
  assert.equal(link.conn, conn);

  request.reject();
  assert.equal(conn.closed, false, 'settled approvals cannot be reversed');
});

test('approval handler can reject an incoming connection', () => {
  const statuses = [];
  let request = null;
  const link = new DeviceLink((status) => statuses.push(status), null, {
    onIncomingConnection: (incoming) => {
      request = incoming;
    }
  });
  const conn = makeFakeConn('DIGI-333333');

  link.handleIncomingConnection(conn);
  request.reject();

  assert.equal(link.conn, null);
  assert.equal(conn.closed, true);
  assert.ok(statuses.some((s) => s.state === 'rejected' && s.peerId === 'DIGI-333333'));
});

test('setApprovalHandler installs and clears the hook', () => {
  const link = new DeviceLink();
  let request = null;

  link.setApprovalHandler((incoming) => {
    request = incoming;
  });
  const gated = makeFakeConn('DIGI-444444');
  link.handleIncomingConnection(gated);
  assert.equal(link.conn, null);
  assert.equal(request.peerId, 'DIGI-444444');
  request.reject();
  assert.equal(gated.closed, true);

  link.setApprovalHandler(null);
  const auto = makeFakeConn('DIGI-555555');
  link.handleIncomingConnection(auto);
  assert.equal(link.conn, auto);
});

test('a throwing approval handler rejects safely', () => {
  const statuses = [];
  const link = new DeviceLink((status) => statuses.push(status), null, {
    onIncomingConnection: () => {
      throw new Error('boom');
    }
  });
  const conn = makeFakeConn('DIGI-666666');

  assert.doesNotThrow(() => link.handleIncomingConnection(conn));
  assert.equal(link.conn, null);
  assert.equal(conn.closed, true);
  assert.ok(statuses.some((s) => s.state === 'rejected'));
});
