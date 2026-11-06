import * as PeerModule from 'peerjs';
import {
  createRateLimiter,
  sanitizeShortCode,
  unwrapMessage,
  validatePayload,
  wrapMessage
} from './p2p_protocol.js';

// PeerJS ships both ESM and CJS builds. A namespace import lets us resolve the
// constructor in browsers (named export) and in Node/CJS (nested default)
// without a static named import that would throw under Node.
export function resolvePeerConstructor(moduleLike) {
  if (!moduleLike) return null;
  if (typeof moduleLike === 'function') return moduleLike;
  if (typeof moduleLike.Peer === 'function') return moduleLike.Peer;
  if (typeof moduleLike.default === 'function') return moduleLike.default;
  if (moduleLike.default && typeof moduleLike.default.Peer === 'function') {
    return moduleLike.default.Peer;
  }
  return null;
}

function defaultPeerConstructor() {
  return resolvePeerConstructor(PeerModule) || resolvePeerConstructor(PeerModule?.default);
}

export class DeviceLink {
  /**
   * @param {(status: object) => void} [onStatusChange]
   * @param {(payload: object) => void} [onMessageReceived]
   * @param {object} [options]
   * @param {(request: { peerId: string, trusted: boolean, accept: (options?: { trust?: boolean, label?: string }) => void, reject: () => void }) => void} [options.onIncomingConnection]
   * @param {{ isTrusted: (peerId: string) => boolean, trust?: Function, untrust?: Function, touch?: Function } | null} [options.trustStore] optional persistent trust store (see `p2p_trust.js`)
   * @param {number} [options.rateLimit] shorthand for options.rateLimit.maxPerSecond
   * @param {{ maxPerSecond?: number, now?: () => number }} [options.rateLimit]
   * @param {typeof import('peerjs').Peer | null} [options.Peer] explicit Peer constructor (tests)
   */
  constructor(onStatusChange, onMessageReceived, options = {}) {
    const opts = options && typeof options === 'object' ? options : {};
    this.peer = null;
    this.conn = null;
    this.myPeerId = '';
    this.onStatusChange = typeof onStatusChange === 'function' ? onStatusChange : () => {};
    this.onMessageReceived = typeof onMessageReceived === 'function' ? onMessageReceived : () => {};
    this.approvalHandler = typeof opts.onIncomingConnection === 'function'
      ? opts.onIncomingConnection
      : null;
    this.trustStore = null;
    this.setTrustStore(opts.trustStore);
    this.peerOptions = opts.peerOptions && typeof opts.peerOptions === 'object'
      ? opts.peerOptions
      : { debug: 1 };
    this.PeerCtor = Object.prototype.hasOwnProperty.call(opts, 'Peer')
      ? opts.Peer
      : defaultPeerConstructor();
    this.rateLimiter = opts.rateLimiter || createRateLimiter(
      opts.rateLimit && typeof opts.rateLimit === 'object' ? opts.rateLimit : undefined
    );
    this._initAttempts = 0;
  }

  /**
   * Register (or clear, with null) the incoming-connection approval hook.
   * The handler receives `{ peerId, trusted, accept, reject }`; default remains
   * auto-accept. `accept({ trust: true, label })` remembers the peer.
   */
  setApprovalHandler(fn) {
    this.approvalHandler = typeof fn === 'function' ? fn : null;
    return this;
  }

  /**
   * Register (or clear, with null/undefined) the persistent trust store.
   * The store only needs an `isTrusted(peerId)` method; `trust`, `untrust`,
   * and `touch` are used when present.
   */
  setTrustStore(store) {
    this.trustStore = store
      && typeof store === 'object'
      && typeof store.isTrusted === 'function'
      ? store
      : null;
    return this;
  }

  /** True when the peer id is in the trust store. Never throws. */
  isPeerTrusted(peerId) {
    if (!this.trustStore) return false;
    try {
      return this.trustStore.isTrusted(peerId) === true;
    } catch (err) {
      console.warn('Trust store lookup failed', err);
      return false;
    }
  }

  /**
   * Remember a peer (`{ trust: true }` path for the approval UI).
   * @returns {object | null} the stored record, or null when unavailable/invalid.
   */
  trustPeer(peerId, label) {
    if (!this.trustStore || typeof this.trustStore.trust !== 'function') return null;
    try {
      return this.trustStore.trust(peerId, { label });
    } catch (err) {
      console.warn('Trust store write failed', err);
      return null;
    }
  }

  /** Forget a peer. @returns {boolean} true when a record was removed. */
  untrustPeer(peerId) {
    if (!this.trustStore || typeof this.trustStore.untrust !== 'function') return false;
    try {
      return this.trustStore.untrust(peerId) === true;
    } catch (err) {
      console.warn('Trust store delete failed', err);
      return false;
    }
  }

  // Refresh lastSeenAt without letting a broken store break the link.
  touchTrustedPeer(peerId) {
    if (!this.trustStore || typeof this.trustStore.touch !== 'function') return false;
    try {
      return this.trustStore.touch(peerId) === true;
    } catch {
      return false;
    }
  }

  // Generate an easy-to-type Digivice link code (e.g. DIGI-729431).
  // Six digits reduce accidental collisions and casual code guessing.
  generateShortCode() {
    const num = Math.floor(100000 + Math.random() * 900000);
    return `DIGI-${num}`;
  }

  init(customId = null) {
    const id = customId || this.generateShortCode();

    if (typeof this.PeerCtor !== 'function') {
      this.onStatusChange({
        state: 'unavailable',
        message: 'P2P Prong link is unavailable in this environment.'
      });
      return null;
    }

    let peer;
    try {
      peer = new this.PeerCtor(id, this.peerOptions);
    } catch (err) {
      console.warn('Peer init failed', err);
      this.onStatusChange({
        state: 'error',
        message: err && err.message ? err.message : 'P2P link unavailable.'
      });
      return null;
    }

    if (!peer || typeof peer.on !== 'function') {
      this.onStatusChange({ state: 'error', message: 'P2P link unavailable.' });
      return null;
    }

    this.peer = peer;

    peer.on('open', (openId) => {
      this._initAttempts = 0;
      this.myPeerId = openId;
      this.onStatusChange({ state: 'ready', peerId: openId, message: `DigiPort Open! Your Link Code is ${openId}` });
    });

    peer.on('connection', (conn) => {
      this.handleIncomingConnection(conn);
    });

    peer.on('error', (err) => {
      console.warn('Peer error', err);
      // If code was taken, try automatic random fallback (bounded retries).
      if (err && err.type === 'unavailable-id' && this._initAttempts < 3) {
        this._initAttempts += 1;
        this.init(this.generateShortCode());
      } else {
        this.onStatusChange({ state: 'error', message: err && err.message ? err.message : 'Peer error' });
      }
    });

    return peer;
  }

  /**
   * Decide whether to accept an inbound connection.
   *
   * Order of precedence:
   * 1. Known/trusted peer (trust store) -> accept immediately and emit a
   *    `{ state: 'trusted', peerId }` status before the usual `connected`.
   * 2. Approval handler -> handler receives `{ peerId, trusted, accept, reject }`.
   *    `accept({ trust: true, label })` remembers the peer before connecting.
   * 3. No handler -> auto-accept (original behaviour).
   */
  handleIncomingConnection(conn) {
    if (!conn) return;

    const peerId = typeof conn.peer === 'string' && conn.peer ? conn.peer : 'unknown-peer';
    const trusted = this.isPeerTrusted(peerId);
    let settled = false;

    const accept = (acceptOptions = {}) => {
      if (settled) return;
      settled = true;

      const opts = acceptOptions && typeof acceptOptions === 'object' ? acceptOptions : {};
      if (opts.trust) this.trustPeer(peerId, opts.label);
      this.touchTrustedPeer(peerId);

      this.setupConnection(conn);
      this.onStatusChange({
        state: 'connected',
        peerId,
        trusted: this.isPeerTrusted(peerId),
        message: `Connected to Pet Master ${peerId}!`
      });
    };

    const reject = () => {
      if (settled) return;
      settled = true;
      try {
        if (typeof conn.close === 'function') conn.close();
      } catch (err) {
        console.warn('Failed to close rejected connection', err);
      }
      this.onStatusChange({
        state: 'rejected',
        peerId,
        message: `Declined link from ${peerId}.`
      });
    };

    if (trusted) {
      this.onStatusChange({
        state: 'trusted',
        peerId,
        trusted: true,
        message: `Trusted Prong ${peerId} re-linked automatically.`
      });
      accept();
      return;
    }

    if (!this.approvalHandler) {
      accept();
      return;
    }

    try {
      this.approvalHandler({ peerId, trusted, accept, reject });
    } catch (err) {
      console.warn('Incoming connection approval handler failed', err);
      reject();
    }
  }

  connectToPet(remoteCode) {
    if (!this.peer) return false;

    // Preserve arbitrary custom ids while normalizing DIGI-XXXXXX input.
    const code = sanitizeShortCode(remoteCode)
      || String(remoteCode == null ? '' : remoteCode).trim().toUpperCase();
    if (!code) return false;

    this.onStatusChange({ state: 'connecting', message: `Linking prongs to ${code}...` });
    const conn = this.peer.connect(code);
    this.setupConnection(conn);
    return true;
  }

  setupConnection(conn) {
    this.conn = conn;

    this.conn.on('open', () => {
      this.onStatusChange({ state: 'connected', peerId: conn.peer, message: `Link Established with ${conn.peer}!` });
    });

    this.conn.on('data', (data) => {
      // Rate limit before parsing so hostile traffic cannot force large
      // serialization work on every message.
      if (!this.rateLimiter.allow()) return;

      const result = unwrapMessage(data);
      if (!result.ok) return;

      this.onMessageReceived(result.payload);
    });

    this.conn.on('close', () => {
      this.onStatusChange({ state: 'disconnected', message: 'Prong Link Disconnected.' });
      this.conn = null;
    });

    this.conn.on('error', () => {
      this.onStatusChange({ state: 'error', message: 'Connection error' });
    });
  }

  send(payload) {
    if (!this.conn || !this.conn.open) return false;

    const check = validatePayload(payload);
    if (!check.ok) {
      console.warn(`Refused to send P2P message: ${check.reason}`);
      return false;
    }

    let envelope;
    try {
      envelope = wrapMessage(payload);
    } catch (err) {
      console.warn('Refused to send P2P message', err);
      return false;
    }

    try {
      this.conn.send(envelope);
      return true;
    } catch (err) {
      console.warn('P2P send failed', err);
      return false;
    }
  }

  disconnect() {
    if (this.conn) {
      this.conn.close();
      this.conn = null;
    }
  }
}
