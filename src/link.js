import { Peer } from 'peerjs';

export class DeviceLink {
  constructor(onStatusChange, onMessageReceived) {
    this.peer = null;
    this.conn = null;
    this.myPeerId = '';
    this.onStatusChange = onStatusChange || (() => {});
    this.onMessageReceived = onMessageReceived || (() => {});
  }

  // Generate an authentic easy-to-type Digivice link code (e.g. DIGI-7294)
  generateShortCode() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `DIGI-${num}`;
  }

  init(customId = null) {
    const id = customId || this.generateShortCode();
    this.peer = new Peer(id, {
      debug: 1
    });

    this.peer.on('open', (id) => {
      this.myPeerId = id;
      this.onStatusChange({ state: 'ready', peerId: id, message: `DigiPort Open! Your Link Code is ${id}` });
    });

    this.peer.on('connection', (conn) => {
      this.setupConnection(conn);
      this.onStatusChange({ state: 'connected', peerId: conn.peer, message: `Connected to Pet Master ${conn.peer}!` });
    });

    this.peer.on('error', (err) => {
      console.warn('Peer error', err);
      // If code was taken, try automatic random fallback
      if (err.type === 'unavailable-id') {
        this.init(this.generateShortCode());
      } else {
        this.onStatusChange({ state: 'error', message: err.message });
      }
    });
  }

  connectToPet(remoteCode) {
    if (!this.peer) return;
    this.onStatusChange({ state: 'connecting', message: `Linking prongs to ${remoteCode}...` });
    const conn = this.peer.connect(remoteCode.trim().toUpperCase());
    this.setupConnection(conn);
  }

  setupConnection(conn) {
    this.conn = conn;

    this.conn.on('open', () => {
      this.onStatusChange({ state: 'connected', peerId: conn.peer, message: `Link Established with ${conn.peer}!` });
    });

    this.conn.on('data', (data) => {
      this.onMessageReceived(data);
    });

    this.conn.on('close', () => {
      this.onStatusChange({ state: 'disconnected', message: 'Prong Link Disconnected.' });
      this.conn = null;
    });

    this.conn.on('error', (err) => {
      this.onStatusChange({ state: 'error', message: 'Connection error' });
    });
  }

  send(payload) {
    if (this.conn && this.conn.open) {
      this.conn.send(payload);
      return true;
    }
    return false;
  }

  disconnect() {
    if (this.conn) {
      this.conn.close();
      this.conn = null;
    }
  }
}
