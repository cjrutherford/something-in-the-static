// P2P wire protocol for the Digivice Prong link.
//
// This module is intentionally dependency-free and browser-agnostic so it can be
// unit tested under Node. It defines the versioned envelope shape, payload
// validation, short-code helpers, and a deterministic rate limiter.

export const PROTOCOL_VERSION = 1;

export const ALLOWED_MESSAGE_TYPES = new Set([
  'battle_challenge',
  'battle_accept',
  'battle_decline',
  'ping',
  'pong'
]);

// Serialized JSON size cap for the inner payload. Keeps malformed or hostile
// peers from pushing large blobs through the data channel.
export const MAX_PAYLOAD_BYTES = 4096;

const SHORT_CODE_PATTERN = /^DIGI-\d{6}$/;

const textEncoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

// Best-effort unique id that works in browsers, Node, and locked-down runtimes.
function randomId() {
  const cryptoRef = globalThis.crypto;
  if (cryptoRef && typeof cryptoRef.randomUUID === 'function') {
    return cryptoRef.randomUUID();
  }
  if (cryptoRef && typeof cryptoRef.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    cryptoRef.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Byte length of a payload once serialized as JSON.
 * Returns Infinity when the payload cannot be serialized (circular, BigInt, ...).
 */
export function payloadByteLength(payload) {
  let json;
  try {
    json = JSON.stringify(payload);
  } catch {
    return Infinity;
  }
  if (typeof json !== 'string') return Infinity;
  if (textEncoder) return textEncoder.encode(json).length;

  // Fallback for runtimes without TextEncoder.
  let bytes = 0;
  for (const char of json) {
    const codePoint = char.codePointAt(0);
    if (codePoint <= 0x7f) bytes += 1;
    else if (codePoint <= 0x7ff) bytes += 2;
    else if (codePoint <= 0xffff) bytes += 3;
    else bytes += 4;
  }
  return bytes;
}

/**
 * Validate an inner payload object.
 * @returns {{ ok: boolean, reason: string | null }}
 */
export function validatePayload(payload) {
  if (!isPlainObject(payload)) return { ok: false, reason: 'invalid_payload' };
  if (typeof payload.type !== 'string') return { ok: false, reason: 'missing_type' };
  if (!ALLOWED_MESSAGE_TYPES.has(payload.type)) {
    return { ok: false, reason: 'unsupported_type' };
  }
  if (payloadByteLength(payload) > MAX_PAYLOAD_BYTES) {
    return { ok: false, reason: 'payload_too_large' };
  }
  return { ok: true, reason: null };
}

/**
 * Wrap a validated payload in a versioned envelope.
 * Throws a TypeError (with `.code` set to the rejection reason) for invalid input.
 */
export function wrapMessage(payload) {
  const check = validatePayload(payload);
  if (!check.ok) {
    const error = new TypeError(`Cannot wrap P2P message: ${check.reason}`);
    error.code = check.reason;
    throw error;
  }
  return {
    v: PROTOCOL_VERSION,
    id: randomId(),
    ts: Date.now(),
    payload
  };
}

function isEnvelope(value) {
  if (!isPlainObject(value)) return false;
  if (hasOwn(value, 'v')) return true;
  // A modern envelope may omit `v` only if it is recognisably envelope-shaped;
  // legacy raw payloads always carry a top-level `type`.
  return hasOwn(value, 'payload') && !hasOwn(value, 'type');
}

/**
 * Unwrap and validate an incoming message.
 *
 * Accepts both versioned envelopes and legacy raw payloads (older peers). Only
 * legacy payloads that pass the same type/size validation are accepted.
 *
 * @returns {{ ok: boolean, payload: object | null, reason: string | null }}
 */
export function unwrapMessage(envelope) {
  if (!isPlainObject(envelope)) {
    return { ok: false, payload: null, reason: 'invalid_envelope' };
  }

  let payload = envelope;
  if (isEnvelope(envelope)) {
    if (!Number.isInteger(envelope.v) || envelope.v !== PROTOCOL_VERSION) {
      return { ok: false, payload: null, reason: 'unsupported_version' };
    }
    payload = envelope.payload;
  }

  const check = validatePayload(payload);
  if (!check.ok) {
    return { ok: false, payload: null, reason: check.reason };
  }
  return { ok: true, payload, reason: null };
}

/**
 * Sliding-window rate limiter. The clock is injectable so behaviour is fully
 * deterministic in tests.
 */
export function createRateLimiter({ maxPerSecond = 12, now = Date.now } = {}) {
  const parsedLimit = Number(maxPerSecond);
  const limit = Number.isFinite(parsedLimit) && parsedLimit >= 1
    ? Math.floor(parsedLimit)
    : 1;
  const windowMs = 1000;
  const hits = [];

  return {
    allow() {
      const stamp = Number(now());
      if (!Number.isFinite(stamp)) return false;

      while (hits.length > 0 && stamp - hits[0] >= windowMs) {
        hits.shift();
      }
      if (hits.length >= limit) return false;
      hits.push(stamp);
      return true;
    }
  };
}

/**
 * Normalize user-entered short codes to `DIGI-XXXXXX`.
 * Accepts lowercase, surrounding whitespace, `DIGI123456`, or a bare six-digit
 * code. Returns '' when the input cannot be normalized.
 */
export function sanitizeShortCode(value) {
  if (typeof value !== 'string') return '';
  const compact = value.trim().toUpperCase().replace(/[\s_]/g, '');
  if (compact === '') return '';

  let code = compact;
  if (!code.startsWith('DIGI-')) {
    if (code.startsWith('DIGI') && /^\d{6}$/.test(code.slice(4))) {
      code = `DIGI-${code.slice(4)}`;
    } else if (/^\d{6}$/.test(code)) {
      code = `DIGI-${code}`;
    } else {
      return '';
    }
  }

  return SHORT_CODE_PATTERN.test(code) ? code : '';
}

/**
 * Canonicalize a peer/link ID to uppercase `DIGI-XXXXXX`.
 *
 * This is the strict form used for trust decisions: surrounding whitespace and
 * casing are tolerated, but bare digits, a missing prefix, or a wrong digit
 * count are rejected (unlike `sanitizeShortCode`, which is for user input).
 *
 * @returns {string} the canonical id, or '' when the value is not a valid id.
 */
export function normalizePeerId(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().toUpperCase();
  return SHORT_CODE_PATTERN.test(trimmed) ? trimmed : '';
}

/**
 * Strict check for a canonical `DIGI-XXXXXX` code (case-insensitive).
 */
export function isValidShortCode(value) {
  return normalizePeerId(value) !== '';
}
