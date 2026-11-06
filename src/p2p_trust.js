// Persistent trust store for the Digivice Prong link.
//
// Keeps a small, bounded allowlist of `DIGI-XXXXXX` peer IDs so a returning
// tamer can skip the incoming-link confirmation modal. Everything here is
// defensive: storage may be missing, blocked (privacy mode), or contain
// corrupt JSON, and no public method is allowed to throw because of it.
//
// Storage shape (JSON string under `key`):
//   { "v": 1, "peers": [{ "peerId", "label", "trustedAt", "lastSeenAt" }] }
// A bare array is also accepted on read so older/hand-written data still loads.
//
// Expiry: `maxAgeDays` is opt-in (default: disabled). When set, a peer expires
// once `maxAgeDays` have passed since its most recent activity
// (`max(trustedAt, lastSeenAt)`). Expired peers are ignored by `isTrusted` and
// `list`, and physically removed by `prune()`.
//
// Integration in `main.js` (kept out of this change on purpose):
//   import { createTrustStore } from './p2p_trust.js';
//   deviceLink.setTrustStore(createTrustStore({ maxAgeDays: 90 }));
// Then wire the in-game toggle to `deviceLink.trustPeer(peerId, label)` /
// `deviceLink.untrustPeer(peerId)`, and show a "TRUSTED" badge when
// `status.trusted` is true on the `connected` status or on the `trusted`
// status emitted for an auto-accepted reconnect.

import { normalizePeerId } from './p2p_protocol.js';

export const TRUST_STORE_VERSION = 1;
export const DEFAULT_TRUST_KEY = 'AETHERIA_TRUSTED_PRONG_PEERS';
export const DEFAULT_TRUST_LIMIT = 32;
export const MAX_TRUST_LABEL_LENGTH = 64;
export const DAY_MS = 24 * 60 * 60 * 1000;

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function sanitizeLabel(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(CONTROL_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TRUST_LABEL_LENGTH);
}

function normalizeLimit(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_TRUST_LIMIT;
  return Math.floor(parsed);
}

function normalizeMaxAgeDays(value) {
  if (value == null) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function toTimestamp(value, fallback) {
  const parsed = Number(value);
  if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  return fallback;
}

function cloneRecord(record) {
  return {
    peerId: record.peerId,
    label: record.label,
    trustedAt: record.trustedAt,
    lastSeenAt: record.lastSeenAt
  };
}

// Browsers can throw on *accessing* globalThis.localStorage (blocked storage /
// sandboxed iframes), so the default is resolved defensively.
function defaultStorage() {
  try {
    const candidate = globalThis.localStorage;
    if (candidate && typeof candidate.getItem === 'function') return candidate;
  } catch {
    // Fall through to memory-only mode.
  }
  return null;
}

function safeGet(storage, key) {
  try {
    if (!storage || typeof storage.getItem !== 'function') return null;
    const raw = storage.getItem(key);
    return typeof raw === 'string' ? raw : null;
  } catch {
    return null;
  }
}

function safeSet(storage, key, value) {
  try {
    if (!storage || typeof storage.setItem !== 'function') return false;
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Parse a stored payload into a list of sanitized records.
 * Invalid entries are dropped; duplicates keep the most recently active record.
 */
function parseStoredPeers(raw, fallbackNow) {
  if (typeof raw !== 'string' || raw === '') return [];

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  let entries = null;
  if (Array.isArray(parsed)) {
    entries = parsed;
  } else if (isPlainObject(parsed) && Array.isArray(parsed.peers)) {
    entries = parsed.peers;
  }
  if (!entries) return [];

  const byPeerId = new Map();
  for (const entry of entries) {
    if (!isPlainObject(entry)) continue;
    const peerId = normalizePeerId(entry.peerId);
    if (!peerId) continue;

    const trustedAt = toTimestamp(entry.trustedAt, fallbackNow);
    const record = {
      peerId,
      label: sanitizeLabel(entry.label),
      trustedAt,
      lastSeenAt: toTimestamp(entry.lastSeenAt, trustedAt)
    };

    const existing = byPeerId.get(peerId);
    if (!existing || record.lastSeenAt >= existing.lastSeenAt) {
      byPeerId.set(peerId, record);
    }
  }

  return Array.from(byPeerId.values()).sort((a, b) => b.trustedAt - a.trustedAt);
}

/**
 * Create a persistent trust store.
 *
 * @param {object} [options]
 * @param {Storage | null} [options.storage] storage adapter (default: localStorage).
 *   Pass `null` for a memory-only store. Any object with `getItem`/`setItem`
 *   works, which is how tests inject a shim.
 * @param {string} [options.key] storage key.
 * @param {number} [options.limit] maximum remembered peers (default 32, newest kept).
 * @param {() => number} [options.now] injectable clock (default `Date.now`).
 * @param {number | null} [options.maxAgeDays] opt-in expiry, e.g. 90. `null`
 *   (default) keeps entries until removed manually.
 */
export function createTrustStore(options = {}) {
  const opts = isPlainObject(options) ? options : {};
  const storage = hasOwn(opts, 'storage') ? opts.storage : defaultStorage();
  const storageRef = storage && typeof storage === 'object' ? storage : null;
  const key = typeof opts.key === 'string' && opts.key.trim() !== ''
    ? opts.key.trim()
    : DEFAULT_TRUST_KEY;
  const limit = normalizeLimit(opts.limit);
  const maxAgeDays = normalizeMaxAgeDays(opts.maxAgeDays);
  const clock = typeof opts.now === 'function' ? opts.now : Date.now;
  const persistent = Boolean(
    storageRef
    && typeof storageRef.getItem === 'function'
    && typeof storageRef.setItem === 'function'
  );

  function currentTime() {
    let stamp;
    try {
      stamp = Number(clock());
    } catch {
      stamp = NaN;
    }
    return Number.isFinite(stamp) ? stamp : Date.now();
  }

  let records = parseStoredPeers(safeGet(storageRef, key), currentTime()).slice(0, limit);

  function persist() {
    return safeSet(storageRef, key, JSON.stringify({
      v: TRUST_STORE_VERSION,
      peers: records
    }));
  }

  function isExpired(record, stamp) {
    if (maxAgeDays == null) return false;
    const lastActivity = Math.max(record.trustedAt, record.lastSeenAt);
    return stamp - lastActivity > maxAgeDays * DAY_MS;
  }

  function liveRecords() {
    const stamp = currentTime();
    return records.filter((record) => !isExpired(record, stamp));
  }

  function findRecord(peerId) {
    return records.find((record) => record.peerId === peerId) || null;
  }

  /** @returns {boolean} true when the canonical id is currently trusted. */
  function isTrusted(peerId) {
    const id = normalizePeerId(peerId);
    if (!id) return false;
    const record = findRecord(id);
    if (!record) return false;
    return !isExpired(record, currentTime());
  }

  /**
   * Remember a peer. Re-trusting refreshes `trustedAt`/`lastSeenAt`, preserves
   * the previous label when no new label is supplied, and moves it to the front.
   * @returns {{ peerId: string, label: string, trustedAt: number, lastSeenAt: number } | null}
   *   a copy of the stored record, or null for an invalid id.
   */
  function trust(peerId, trustOptions = {}) {
    const id = normalizePeerId(peerId);
    if (!id) return null;

    const trustOpts = isPlainObject(trustOptions) ? trustOptions : {};
    const label = sanitizeLabel(trustOpts.label);
    const stamp = currentTime();
    const existing = findRecord(id);
    const record = {
      peerId: id,
      label: label !== '' ? label : (existing ? existing.label : ''),
      trustedAt: stamp,
      lastSeenAt: stamp
    };

    records = [record, ...records.filter((entry) => entry.peerId !== id)].slice(0, limit);
    persist();
    return cloneRecord(record);
  }

  /** Forget a peer. @returns {boolean} true when something was removed. */
  function untrust(peerId) {
    const id = normalizePeerId(peerId);
    if (!id) return false;

    const before = records.length;
    records = records.filter((record) => record.peerId !== id);
    if (records.length === before) return false;

    persist();
    return true;
  }

  /** Refresh `lastSeenAt` after a successful trusted link. @returns {boolean} */
  function touch(peerId) {
    const id = normalizePeerId(peerId);
    if (!id) return false;

    const record = findRecord(id);
    if (!record) return false;

    const stamp = currentTime();
    if (isExpired(record, stamp)) return false;

    record.lastSeenAt = stamp;
    persist();
    return true;
  }

  /** Copies of the currently trusted peers, newest first. */
  function list() {
    return liveRecords().map(cloneRecord);
  }

  /** Remove every peer. @returns {number} how many records were dropped. */
  function clear() {
    const removed = records.length;
    records = [];
    persist();
    return removed;
  }

  /**
   * Remove expired peers, then enforce `limit`.
   * @returns {number} how many records were dropped.
   */
  function prune() {
    const stamp = currentTime();
    const before = records.length;
    records = records
      .filter((record) => !isExpired(record, stamp))
      .slice(0, limit);

    const removed = before - records.length;
    if (removed > 0) persist();
    return removed;
  }

  /**
   * Read-only view of the raw store state (expired records are included until
   * `prune()` runs). Safe to hand to diagnostics/UI code.
   *
   * `persistent` reports whether a `getItem`/`setItem` adapter is configured;
   * writes remain best-effort and can still fail silently (quota, blocked
   * storage), so treat it as a hint rather than a guarantee.
   */
  function snapshot() {
    return {
      version: TRUST_STORE_VERSION,
      key,
      limit,
      maxAgeDays,
      count: records.length,
      persistent,
      peers: records.map(cloneRecord)
    };
  }

  return {
    isTrusted,
    trust,
    untrust,
    touch,
    list,
    clear,
    prune,
    snapshot
  };
}
