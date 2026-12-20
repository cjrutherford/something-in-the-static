#!/usr/bin/env node
// Dependency-free PWA / offline verification.
//
//   1. Builds dist/ with Vite.
//   2. Serves dist/ on 127.0.0.1 with an ephemeral port.
//   3. Launches headless Chrome and drives it over the DevTools Protocol using
//      a tiny built-in WebSocket client (no Playwright/Puppeteer, no npx).
//   4. Verifies the manifest, service worker activation, cache contents,
//      network-first deploy pickup, and a real offline reload.
//   5. Prints a JSON summary and exits non-zero on any failed check.
//
// Node.js 22+ required. Set CHROME_BIN if Chrome is not at /usr/bin/google-chrome.
import { createServer } from 'node:http';
import { localStartFixture } from './local-start.mjs';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = path.join(root, 'dist');

// Root hosting is the default. Set BASE_PATH=/repo-name/ to verify a subpath
// build, which is how GitHub Pages project sites are served.
function normalizeBase(value) {
  if (!value || value === '/') return '/';
  const withLeadingSlash = value.startsWith('/') ? value : `/${value}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}
const BASE_PATH = normalizeBase(process.env.BASE_PATH);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.aether': 'application/json; charset=utf-8'
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Build + static server
// ---------------------------------------------------------------------------

function buildApp() {
  const viteBin = path.join(root, 'node_modules/vite/bin/vite.js');
  if (!existsSync(viteBin)) {
    throw new Error('Vite is not installed. Run npm install first.');
  }
  const buildArgs = [viteBin, 'build'];
  if (BASE_PATH !== '/') buildArgs.push('--base', BASE_PATH);
  const result = spawnSync(process.execPath, buildArgs, {
    cwd: root,
    encoding: 'utf8',
    timeout: 180000
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`vite build failed (exit ${result.status})\n${result.stdout || ''}\n${result.stderr || ''}`);
  }
}

function startServer() {
  // Used by the network-first check: a marker injected into the served shell
  // after the worker is active must appear on the next online reload.
  const state = { deployMarker: null };

  const server = createServer(async (req, res) => {
    try {
      const requestUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(requestUrl.pathname);

      if (BASE_PATH !== '/') {
        const baseWithoutSlash = BASE_PATH.slice(0, -1);
        if (pathname === baseWithoutSlash) {
          res.writeHead(302, { Location: `${BASE_PATH}${requestUrl.search || ''}` }).end();
          return;
        }
        if (!pathname.startsWith(BASE_PATH)) {
          res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
          return;
        }
        pathname = pathname.slice(BASE_PATH.length - 1);
      }

      const candidate = pathname === '/' ? '/index.html' : pathname;
      let filePath = path.resolve(dist, `.${candidate}`);

      if (!filePath.startsWith(dist + path.sep)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' }).end('Forbidden');
        return;
      }

      let fileStat = await stat(filePath).catch(() => null);
      if ((!fileStat || fileStat.isDirectory()) && !path.extname(pathname)) {
        // SPA fallback for extensionless deep links.
        filePath = path.join(dist, 'index.html');
        fileStat = await stat(filePath).catch(() => null);
      }
      if (!fileStat || fileStat.isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
        return;
      }

      let body = localStartFixture(filePath, await readFile(filePath));
      const ext = path.extname(filePath).toLowerCase();
      const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };

      // no-store keeps the browser HTTP cache out of the offline check, so a
      // passing offline boot can only come from the service worker CacheStorage.
      headers['Cache-Control'] = 'no-store';
      headers['Pragma'] = 'no-cache';
      if (pathname === '/sw.js') {
        headers['Service-Worker-Allowed'] = BASE_PATH;
      }
      if (ext === '.html' && state.deployMarker) {
        body = Buffer.from(body.toString('utf8').replace('</head>', `${state.deployMarker}</head>`));
      }

      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain' }).end(String(error));
    }
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, state }));
  });
}

// ---------------------------------------------------------------------------
// Minimal RFC 6455 WebSocket client (CDP is the only consumer)
// ---------------------------------------------------------------------------

class WebSocketConnection {
  constructor(socket) {
    this.socket = socket;
    this.buffer = Buffer.alloc(0);
    this.fragments = [];
    this.fragmentOpcode = 0;
    this.closed = false;
    this.onmessage = null;
    this.onclose = null;
    socket.setNoDelay(true);
    socket.on('data', (chunk) => this.feed(chunk));
    socket.on('close', () => this.finish());
    socket.on('error', () => this.finish());
  }

  feed(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    this.drain();
  }

  drain() {
    while (!this.closed) {
      if (this.buffer.length < 2) return;
      const first = this.buffer[0];
      const second = this.buffer[1];
      const fin = (first & 0x80) !== 0;
      const opcode = first & 0x0f;
      const masked = (second & 0x80) !== 0;
      let length = second & 0x7f;
      let offset = 2;

      if (length === 126) {
        if (this.buffer.length < 4) return;
        length = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (length === 127) {
        if (this.buffer.length < 10) return;
        const big = this.buffer.readBigUInt64BE(2);
        if (big > BigInt(Number.MAX_SAFE_INTEGER)) {
          this.socket.destroy();
          this.finish();
          return;
        }
        length = Number(big);
        offset = 10;
      }

      let mask = null;
      if (masked) {
        if (this.buffer.length < offset + 4) return;
        mask = this.buffer.subarray(offset, offset + 4);
        offset += 4;
      }
      if (this.buffer.length < offset + length) return;

      const payload = Buffer.from(this.buffer.subarray(offset, offset + length));
      this.buffer = this.buffer.subarray(offset + length);
      if (mask) {
        for (let i = 0; i < payload.length; i += 1) payload[i] ^= mask[i % 4];
      }

      if (opcode === 0x8) {
        this.socket.end();
        this.finish();
        return;
      }
      if (opcode === 0x9) {
        this.sendFrame(0xa, payload);
        continue;
      }
      if (opcode === 0xa) continue;

      if (opcode === 0x1 || opcode === 0x2) {
        this.fragmentOpcode = opcode;
        this.fragments = [payload];
      } else if (opcode === 0x0) {
        this.fragments.push(payload);
      } else {
        continue;
      }

      if (fin) {
        const message = Buffer.concat(this.fragments);
        this.fragments = [];
        if (this.fragmentOpcode === 0x1) this.onmessage?.(message.toString('utf8'));
      }
    }
  }

  sendFrame(opcode, payload) {
    if (this.closed) return;
    const mask = randomBytes(4);
    let header;
    if (payload.length < 126) {
      header = Buffer.from([0x80 | opcode, 0x80 | payload.length]);
    } else if (payload.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(payload.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(payload.length), 2);
    }
    const masked = Buffer.alloc(payload.length);
    for (let i = 0; i < payload.length; i += 1) masked[i] = payload[i] ^ mask[i % 4];
    this.socket.write(Buffer.concat([header, mask, masked]));
  }

  send(text) {
    this.sendFrame(0x1, Buffer.from(text, 'utf8'));
  }

  close() {
    if (this.closed) return;
    this.sendFrame(0x8, Buffer.alloc(0));
    this.socket.end();
    this.finish();
  }

  finish() {
    if (this.closed) return;
    this.closed = true;
    this.onclose?.();
  }
}

function openWebSocket(wsUrl, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const url = new URL(wsUrl);
    const socket = connect({ host: url.hostname, port: Number(url.port) });
    const key = randomBytes(16).toString('base64');
    let handshakeBuffer = Buffer.alloc(0);
    let done = false;

    const timer = setTimeout(() => {
      fail(new Error(`WebSocket handshake timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    const fail = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      socket.destroy();
      reject(error);
    };

    const onError = (error) => fail(error);
    socket.once('error', onError);

    const onData = (chunk) => {
      handshakeBuffer = Buffer.concat([handshakeBuffer, chunk]);
      const headerEnd = handshakeBuffer.indexOf('\r\n\r\n');
      if (headerEnd === -1) {
        if (handshakeBuffer.length > 32768) fail(new Error('WebSocket handshake header too large'));
        return;
      }

      const head = handshakeBuffer.subarray(0, headerEnd).toString('latin1');
      const rest = handshakeBuffer.subarray(headerEnd + 4);
      if (!/^HTTP\/1\.1 101\b/.test(head)) {
        fail(new Error(`WebSocket upgrade rejected: ${head.split('\r\n')[0] || '(empty response)'}`));
        return;
      }

      done = true;
      clearTimeout(timer);
      socket.removeListener('data', onData);
      socket.removeListener('error', onError);
      const connection = new WebSocketConnection(socket);
      if (rest.length) connection.feed(rest);
      resolve(connection);
    };

    socket.on('data', onData);
    socket.once('connect', () => {
      socket.write(
        `GET ${url.pathname}${url.search} HTTP/1.1\r\n` +
        `Host: ${url.host}\r\n` +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Key: ${key}\r\n` +
        'Sec-WebSocket-Version: 13\r\n\r\n'
      );
    });
    socket.once('error', fail);
  });
}

class CDP {
  constructor(connection) {
    this.connection = connection;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.closed = false;

    connection.onmessage = (raw) => {
      let message;
      try {
        message = JSON.parse(raw);
      } catch {
        return;
      }
      if (message.id !== undefined) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        clearTimeout(pending.timer);
        if (message.error) {
          pending.reject(new Error(`${pending.method}: ${message.error.message || 'CDP error'} (${message.error.code})`));
        } else {
          pending.resolve(message.result);
        }
        return;
      }
      const handlers = this.listeners.get(message.method);
      if (!handlers) return;
      for (const handler of handlers) handler(message.params, message.sessionId);
    };

    connection.onclose = () => {
      this.closed = true;
      for (const pending of this.pending.values()) {
        clearTimeout(pending.timer);
        pending.reject(new Error('CDP connection closed'));
      }
      this.pending.clear();
    };
  }

  send(method, params = {}, sessionId = undefined, timeoutMs = 30000) {
    if (this.closed) return Promise.reject(new Error(`CDP closed before ${method}`));
    const id = this.nextId;
    this.nextId += 1;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method}: CDP command timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      const message = { id, method, params };
      if (sessionId) message.sessionId = sessionId;
      this.connection.send(JSON.stringify(message));
    });
  }

  on(method, handler) {
    const handlers = this.listeners.get(method) || [];
    handlers.push(handler);
    this.listeners.set(method, handlers);
  }
}

// ---------------------------------------------------------------------------
// Chrome lifecycle
// ---------------------------------------------------------------------------

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'google-chrome',
    'chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);

  for (const candidate of candidates) {
    const check = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
    if (!check.error && check.status === 0) return candidate;
  }
  return null;
}

async function waitForDevToolsPort(userDataDir, child, timeoutMs = 25000) {
  const portFile = path.join(userDataDir, 'DevToolsActivePort');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Chrome exited during startup (exit ${child.exitCode})`);
    }
    const text = await readFile(portFile, 'utf8').catch(() => null);
    if (text) {
      const [portLine, wsPath] = text.trim().split('\n');
      const port = Number(portLine);
      if (Number.isInteger(port) && port > 0 && wsPath) {
        return { port, wsUrl: `ws://127.0.0.1:${port}${wsPath.trim()}` };
      }
    }
    await delay(100);
  }
  throw new Error('Timed out waiting for Chrome DevToolsActivePort');
}

function waitForExit(child, timeoutMs) {
  return new Promise((resolve) => {
    if (child.exitCode !== null) {
      resolve(true);
      return;
    }
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve(false);
    }, timeoutMs);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve(true);
    });
  });
}

// ---------------------------------------------------------------------------
// CDP helpers
// ---------------------------------------------------------------------------

async function evaluate(cdp, sessionId, expression, { awaitPromise = false } = {}) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise,
    returnByValue: true,
    userGesture: false
  }, sessionId);
  if (result.exceptionDetails) {
    const description = result.exceptionDetails.exception?.description
      || result.exceptionDetails.text
      || 'Runtime.evaluate exception';
    throw new Error(description.split('\n')[0]);
  }
  return result.result?.value;
}

async function waitForValue(cdp, sessionId, expression, { timeoutMs = 30000, intervalMs = 150, awaitPromise = false, accept = Boolean, label = 'condition' } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastValue;
  let lastError;
  while (Date.now() < deadline) {
    try {
      lastValue = await evaluate(cdp, sessionId, expression, { awaitPromise });
      if (accept(lastValue)) return lastValue;
    } catch (error) {
      // Navigation destroys the old execution context; retry until the new one exists.
      lastError = error;
    }
    await delay(intervalMs);
  }
  const suffix = lastError ? ` (last error: ${lastError.message})` : ` (last value: ${JSON.stringify(lastValue)?.slice(0, 300)})`;
  throw new Error(`Timed out after ${timeoutMs}ms waiting for ${label}${suffix}`);
}

const BOOT_STATE_EXPRESSION = `(() => {
  const app = document.querySelector('#app');
  const strip = document.querySelector('#liveVitalsStrip');
  const vitalsText = (strip?.textContent || '').replace(/\\s+/g, ' ').trim();
  return {
    offlineShell: document.documentElement.dataset.aetheriaOffline === 'true',
    booted: app?.dataset.booted === 'true',
    vitals: /(WARMTH|HATCH|FOOD|NRG|HAP|EPOCH)/.test(vitalsText),
    vitalsText: vitalsText.slice(0, 240),
    controller: !!navigator.serviceWorker.controller,
    online: navigator.onLine,
    failedOverlay: /SOMETHING IN THE STATIC FAILED TO BOOT/i.test(document.body?.innerText || '')
  };
})()`;

// ---------------------------------------------------------------------------
// Manifest validation
// ---------------------------------------------------------------------------

function pngDimensions(buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(signature)) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const DISPLAY_MODES = new Set(['fullscreen', 'standalone', 'minimal-ui', 'browser', 'window-controls-overlay']);
const ICON_PURPOSES = new Set(['any', 'maskable', 'monochrome']);

async function checkManifest(origin, checks) {
  const add = (name, ok, detail) => {
    checks.push(ok ? { name, ok: true, detail } : { name, ok: false, error: detail });
    return ok;
  };

  let manifest;
  let indexHtml = '';
  let manifestUrl;

  const appOrigin = `${origin}${BASE_PATH}`;
  try {
    indexHtml = await (await fetch(`${appOrigin}index.html`)).text();
    const response = await fetch(`${appOrigin}manifest.json`, { redirect: 'follow' });
    manifestUrl = response.url;
    const contentType = response.headers.get('content-type') || '';
    const body = await response.text();
    add('manifest-fetch', response.status === 200 && /json/i.test(contentType), {
      status: response.status,
      contentType,
      url: response.url
    });
    try {
      manifest = JSON.parse(body);
      add('manifest-json', true, { bytes: body.length });
    } catch (error) {
      add('manifest-json', false, `invalid JSON: ${error.message}`);
      return;
    }
  } catch (error) {
    add('manifest-fetch', false, error.message);
    return;
  }

  const sameOriginPath = (value) => {
    try {
      const url = new URL(value, appOrigin);
      return { ok: url.origin === new URL(origin).origin, pathname: url.pathname };
    } catch {
      return { ok: false, pathname: null };
    }
  };

  const required = ['id', 'name', 'short_name', 'start_url', 'scope', 'display', 'background_color', 'theme_color', 'icons'];
  const missing = required.filter((field) => manifest[field] === undefined || manifest[field] === null || manifest[field] === '');
  const start = sameOriginPath(manifest.start_url || '');
  const scope = sameOriginPath(manifest.scope || '');
  const id = sameOriginPath(manifest.id || '');
  const scopePath = scope.pathname || '/';
  const inScope = (pathname) => pathname === scopePath || (scopePath.endsWith('/') ? pathname.startsWith(scopePath) : pathname === scopePath);
  const fieldProblems = [];
  if (missing.length) fieldProblems.push(`missing: ${missing.join(', ')}`);
  if (!start.ok) fieldProblems.push('start_url is not same-origin');
  if (!scope.ok) fieldProblems.push('scope is not same-origin');
  if (!id.ok) fieldProblems.push('id is not same-origin');
  if (start.ok && !inScope(start.pathname)) fieldProblems.push('start_url is outside scope');
  if (id.ok && !inScope(id.pathname)) fieldProblems.push('id is outside scope');
  if (manifest.display && !DISPLAY_MODES.has(manifest.display)) fieldProblems.push(`invalid display "${manifest.display}"`);
  if (manifest.display_override !== undefined) {
    if (!Array.isArray(manifest.display_override)) {
      fieldProblems.push('display_override is not an array');
    } else {
      const invalid = manifest.display_override.filter((mode) => !DISPLAY_MODES.has(mode));
      if (invalid.length) fieldProblems.push(`invalid display_override: ${invalid.join(', ')}`);
      if (!manifest.display_override.includes(manifest.display)) fieldProblems.push('display_override does not include display');
    }
  }
  if (!/^#[0-9a-f]{6}$/i.test(manifest.theme_color || '')) fieldProblems.push('theme_color is not a 6-digit hex color');
  if (!/^#[0-9a-f]{6}$/i.test(manifest.background_color || '')) fieldProblems.push('background_color is not a 6-digit hex color');
  if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) fieldProblems.push('icons is empty');
  add('manifest-required-fields', fieldProblems.length === 0, fieldProblems.length ? fieldProblems : {
    id: manifest.id,
    start_url: manifest.start_url,
    scope: manifest.scope,
    display: manifest.display
  });

  // Icon honesty: declared size, real PNG dimensions and content-type must agree.
  const iconProblems = [];
  const iconDetails = [];
  const declaredSizes = new Set();
  for (const icon of manifest.icons || []) {
    if (!icon || typeof icon.src !== 'string') {
      iconProblems.push('icon without src');
      continue;
    }
    const resolved = sameOriginPath(icon.src);
    if (!resolved.ok) {
      iconProblems.push(`${icon.src} is not same-origin`);
      continue;
    }
    const purpose = String(icon.purpose || 'any').split(/\s+/).filter(Boolean);
    const badPurpose = purpose.filter((entry) => !ICON_PURPOSES.has(entry));
    if (badPurpose.length) iconProblems.push(`${icon.src} has invalid purpose: ${badPurpose.join(', ')}`);
    if (!icon.sizes || icon.sizes === 'any') {
      iconProblems.push(`${icon.src} needs concrete sizes for installability`);
      continue;
    }
    const match = /^(\d+)x(\d+)$/.exec(icon.sizes);
    if (!match) {
      iconProblems.push(`${icon.src} has malformed sizes "${icon.sizes}"`);
      continue;
    }
    declaredSizes.add(icon.sizes);
    try {
      const response = await fetch(new URL(icon.src, manifestUrl));
      const contentType = response.headers.get('content-type') || '';
      const buffer = Buffer.from(await response.arrayBuffer());
      const dimensions = pngDimensions(buffer);
      if (response.status !== 200) iconProblems.push(`${icon.src} returned ${response.status}`);
      if (icon.type && contentType && contentType.split(';')[0] !== icon.type) {
        iconProblems.push(`${icon.src} content-type ${contentType} does not match ${icon.type}`);
      }
      if (dimensions && (dimensions.width !== Number(match[1]) || dimensions.height !== Number(match[2]))) {
        iconProblems.push(`${icon.src} is ${dimensions.width}x${dimensions.height}, manifest says ${icon.sizes}`);
      }
      if (icon.type === 'image/png' && !dimensions) iconProblems.push(`${icon.src} is not a readable PNG`);
      iconDetails.push({ src: icon.src, status: response.status, bytes: buffer.length, dimensions });
    } catch (error) {
      iconProblems.push(`${icon.src} fetch failed: ${error.message}`);
    }
  }
  if (!declaredSizes.has('192x192')) iconProblems.push('no 192x192 icon declared');
  if (!declaredSizes.has('512x512')) iconProblems.push('no 512x512 icon declared');
  add('manifest-icons', iconProblems.length === 0, iconProblems.length ? iconProblems : iconDetails);

  // Shortcuts: names unique, URLs same-origin and inside scope, icons resolve.
  const shortcutProblems = [];
  const shortcutUrls = new Set();
  if (manifest.shortcuts !== undefined && !Array.isArray(manifest.shortcuts)) {
    shortcutProblems.push('shortcuts is not an array');
  }
  for (const shortcut of manifest.shortcuts || []) {
    if (!shortcut?.name || !shortcut?.url) {
      shortcutProblems.push('shortcut without name or url');
      continue;
    }
    const resolved = sameOriginPath(shortcut.url);
    if (!resolved.ok) {
      shortcutProblems.push(`${shortcut.name} url is not same-origin`);
      continue;
    }
    if (!inScope(resolved.pathname)) shortcutProblems.push(`${shortcut.name} url is outside scope`);
    // Shortcut identity includes the query string: /?mode=konfab and
    // /?mode=bubble are distinct destinations.
    const shortcutKey = `${resolved.pathname}${new URL(shortcut.url, appOrigin).search}`;
    if (shortcutUrls.has(shortcutKey)) shortcutProblems.push(`${shortcut.name} duplicates another shortcut`);
    shortcutUrls.add(shortcutKey);
    try {
      const response = await fetch(new URL(shortcut.url, appOrigin));
      if (response.status !== 200) shortcutProblems.push(`${shortcut.name} url returned ${response.status}`);
    } catch (error) {
      shortcutProblems.push(`${shortcut.name} url fetch failed: ${error.message}`);
    }
    for (const icon of shortcut.icons || []) {
      if (!icon?.src) {
        shortcutProblems.push(`${shortcut.name} has an icon without src`);
        continue;
      }
      const iconResponse = await fetch(new URL(icon.src, manifestUrl)).catch(() => null);
      if (!iconResponse || iconResponse.status !== 200) shortcutProblems.push(`${shortcut.name} icon ${icon.src} is unreachable`);
    }
  }
  add('manifest-shortcuts', shortcutProblems.length === 0, shortcutProblems.length ? shortcutProblems : {
    count: (manifest.shortcuts || []).length,
    urls: [...shortcutUrls]
  });

  const themeMeta = /<meta\s+name="theme-color"\s+content="([^"]+)"/i.exec(indexHtml)?.[1] || null;
  add('manifest-theme-consistency',
    themeMeta && themeMeta.toLowerCase() === String(manifest.theme_color).toLowerCase(),
    { manifest: manifest.theme_color, htmlMeta: themeMeta });

  const htmlLang = /<html[^>]*\blang="([^"]+)"/i.exec(indexHtml)?.[1] || null;
  const langOk = manifest.lang === htmlLang && ['ltr', 'rtl', 'auto'].includes(manifest.dir);
  add('manifest-lang-consistency', langOk, { manifest: { lang: manifest.lang, dir: manifest.dir }, htmlLang });

  add('manifest-url', /\/manifest\.json$/i.test(new URL(manifestUrl).pathname), { url: manifestUrl });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const checks = [];
  const diagnostics = { exceptions: [], consoleErrors: [] };
  let server;
  let state;
  let chromeProcess;
  let cdp;
  let connection;
  let sessionId;
  let targetId;
  let userDataDir;
  let serverClosed = false;

  const shutdownServer = async () => {
    if (!server || serverClosed) return;
    serverClosed = true;
    // Drop keep-alive sockets as well: CDP offline emulation applies to the
    // page target, not to fetch() calls made by the service-worker target.
    // Closing the origin server makes the offline phase real for both.
    server.closeIdleConnections?.();
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  };

  try {
    buildApp();
    ({ server, state } = await startServer());
    const origin = `http://127.0.0.1:${server.address().port}`;

    const chrome = findChrome();
    if (!chrome) throw new Error('No Chrome/Chromium binary found. Set CHROME_BIN.');

    userDataDir = await mkdtemp(path.join(tmpdir(), 'aetheria-pwa-check-'));
    chromeProcess = spawn(chrome, [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--disable-sync',
      '--disable-background-networking',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--no-first-run',
      '--no-default-browser-check',
      '--mute-audio',
      '--window-size=1280,900',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank'
    ], { stdio: ['ignore', 'pipe', 'pipe'] });

    let chromeStderr = '';
    chromeProcess.stderr.on('data', (chunk) => {
      if (chromeStderr.length < 20000) chromeStderr += chunk;
    });

    const { wsUrl } = await waitForDevToolsPort(userDataDir, chromeProcess);
    connection = await openWebSocket(wsUrl);
    cdp = new CDP(connection);

    cdp.on('Runtime.exceptionThrown', (params, sid) => {
      if (sid !== sessionId) return;
      const details = params.exceptionDetails;
      diagnostics.exceptions.push((details.exception?.description || details.text || 'exception').split('\n')[0]);
    });
    cdp.on('Log.entryAdded', (params, sid) => {
      if (sid !== sessionId) return;
      if (params.entry?.level === 'error') diagnostics.consoleErrors.push(params.entry.text);
    });

    const created = await cdp.send('Target.createTarget', { url: 'about:blank' });
    targetId = created.targetId;
    const attached = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    sessionId = attached.sessionId;

    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Network.enable', {}, sessionId);
    await cdp.send('Log.enable', {}, sessionId);

    // ---- 1. Online boot -------------------------------------------------
    await cdp.send('Page.navigate', { url: `${origin}${BASE_PATH}` }, sessionId);
    const onlineBoot = await waitForValue(cdp, sessionId, BOOT_STATE_EXPRESSION, {
      timeoutMs: 30000,
      accept: (value) => value?.booted && value.vitals && !value.failedOverlay,
      label: 'online app boot'
    });
    checks.push({
      name: 'online-boot',
      ok: onlineBoot.booted && onlineBoot.vitals && !onlineBoot.failedOverlay,
      detail: onlineBoot
    });

    // ---- 2. Service worker active and controlling ----------------------
    const swExpression = `(async () => {
      if (!('serviceWorker' in navigator)) return { supported: false };
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) return { supported: true, registered: false };
      return {
        supported: true,
        registered: true,
        active: registration.active?.state ?? null,
        installing: registration.installing?.state ?? null,
        waiting: registration.waiting?.state ?? null,
        controller: !!navigator.serviceWorker.controller,
        scope: registration.scope
      };
    })()`;
    let swState;
    try {
      swState = await waitForValue(cdp, sessionId, swExpression, {
        timeoutMs: 25000,
        awaitPromise: true,
        accept: (value) => value?.registered && value.active === 'activated' && value.controller === true,
        label: 'active controlling service worker'
      });
    } catch (error) {
      swState = await evaluate(cdp, sessionId, swExpression, { awaitPromise: true }).catch(() => null);
      checks.push({ name: 'service-worker-active', ok: false, error: error.message, detail: swState });
    }
    if (!checks.some((check) => check.name === 'service-worker-active')) {
      checks.push({ name: 'service-worker-active', ok: true, detail: swState });
    }

    // ---- 3. Manifest ----------------------------------------------------
    await checkManifest(origin, checks);

    // ---- 4. CacheStorage contents --------------------------------------
    const cacheExpression = `(async () => {
      const BASE = ${JSON.stringify(BASE_PATH)};
      const names = await caches.keys();
      const aetheria = names.filter((name) => name.startsWith('aetheria-vpet-'));
      if (aetheria.length === 0) return { names, aetheria, urls: [] };
      const cache = await caches.open(aetheria[0]);
      const requests = await cache.keys();
      const indexResponse = await cache.match(BASE + 'index.html');
      const assets = requests.map((request) => new URL(request.url).pathname);
      let assetStatuses = {};
      for (const asset of assets.filter((path) => path.startsWith(BASE + 'assets/'))) {
        const response = await cache.match(asset);
        assetStatuses[asset] = response ? response.status : null;
      }
      return {
        names,
        aetheria,
        cacheName: aetheria[0],
        urls: assets,
        indexStatus: indexResponse ? indexResponse.status : null,
        assetStatuses
      };
    })()`;
    const cacheInfo = await evaluate(cdp, sessionId, cacheExpression, { awaitPromise: true });
    const cacheProblems = [];
    if (!cacheInfo || cacheInfo.aetheria?.length !== 1) {
      cacheProblems.push(`expected exactly one aetheria cache, found ${JSON.stringify(cacheInfo?.aetheria)}`);
    }
    const requiredShell = [`${BASE_PATH}index.html`, BASE_PATH, `${BASE_PATH}manifest.json`, `${BASE_PATH}favicon-32x32.png`];
    for (const required of requiredShell) {
      if (!cacheInfo?.urls?.includes(required)) cacheProblems.push(`cache is missing ${required}`);
    }
    if (cacheInfo?.indexStatus !== 200) cacheProblems.push(`cached ${BASE_PATH}index.html status is ${cacheInfo?.indexStatus}`);
    const escapedBase = BASE_PATH.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const scriptPattern = new RegExp(`^${escapedBase}assets/.*\\.js$`);
    const stylePattern = new RegExp(`^${escapedBase}assets/.*\\.css$`);
    const cachedScripts = (cacheInfo?.urls || []).filter((url) => scriptPattern.test(url));
    const cachedStyles = (cacheInfo?.urls || []).filter((url) => stylePattern.test(url));
    if (cachedScripts.length === 0) cacheProblems.push('cache has no build JS asset (first offline boot would fail)');
    if (cachedStyles.length === 0) cacheProblems.push('cache has no build CSS asset');
    // Lazily imported chunks (pixel sprites) must be precached too, or a first
    // offline launch renders every companion as an empty frame.
    for (const file of (await readdir(path.join(dist, 'assets'))).filter((f) => f.endsWith('.js'))) {
      if (!cachedScripts.includes(`${BASE_PATH}assets/${file}`)) cacheProblems.push(`cache is missing lazy chunk assets/${file}`);
    }
    for (const [asset, status] of Object.entries(cacheInfo?.assetStatuses || {})) {
      if (status !== 200) cacheProblems.push(`${asset} cached with status ${status}`);
    }
    checks.push({
      name: 'cache-app-shell',
      ok: cacheProblems.length === 0,
      ...(cacheProblems.length ? { error: cacheProblems } : {}),
      detail: {
        version: cacheInfo?.cacheName,
        entryCount: cacheInfo?.urls?.length,
        scripts: cachedScripts,
        styles: cachedStyles
      }
    });

    // ---- 5. Network-first deploy pickup --------------------------------
    const markerToken = `check-${Date.now()}`;
    state.deployMarker = `<meta name="pwa-check-deploy" content="${markerToken}">`;
    await cdp.send('Page.reload', { ignoreCache: true }, sessionId);
    let deployState;
    try {
      deployState = await waitForValue(
        cdp,
        sessionId,
        `(() => ({
          marker: document.querySelector('meta[name="pwa-check-deploy"]')?.content || null,
          booted: document.querySelector('#app')?.dataset.booted === 'true'
        }))()`,
        {
          timeoutMs: 30000,
          accept: (value) => value?.marker === markerToken && value.booted,
          label: 'online reload with new deployment marker'
        }
      );
      checks.push({ name: 'navigation-network-first', ok: true, detail: deployState });
    } catch (error) {
      deployState = await evaluate(cdp, sessionId, `(() => ({
        marker: document.querySelector('meta[name="pwa-check-deploy"]')?.content || null,
        booted: document.querySelector('#app')?.dataset.booted === 'true',
        body: (document.body?.innerText || '').slice(0, 200)
      }))()`).catch(() => null);
      checks.push({ name: 'navigation-network-first', ok: false, error: error.message, detail: deployState });
    } finally {
      state.deployMarker = null;
    }

    // ---- 6. Offline reload ---------------------------------------------
    // Disable the HTTP cache so only service-worker CacheStorage can satisfy
    // the offline reload; otherwise the browser cache could hide SW gaps.
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }, sessionId);
    await cdp.send('Network.emulateNetworkConditions', {
      offline: true,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
      connectionType: 'none'
    }, sessionId);
    await shutdownServer();
    await cdp.send('Page.reload', {}, sessionId);

    let offlineBoot;
    try {
      offlineBoot = await waitForValue(cdp, sessionId, BOOT_STATE_EXPRESSION, {
        timeoutMs: 30000,
        accept: (value) => value?.booted && value.vitals && !value.offlineShell && !value.failedOverlay,
        label: 'offline app boot from service-worker cache'
      });
      const offlineProblems = [];
      if (offlineBoot.controller !== true) offlineProblems.push('page is not controlled by the service worker');
      if (offlineBoot.online !== false) offlineProblems.push(`navigator.onLine is ${offlineBoot.online}`);
      checks.push({
        name: 'offline-boot',
        ok: offlineProblems.length === 0,
        ...(offlineProblems.length ? { error: offlineProblems } : {}),
        detail: offlineBoot
      });
    } catch (error) {
      const failureState = await evaluate(cdp, sessionId, BOOT_STATE_EXPRESSION).catch(() => null);
      checks.push({ name: 'offline-boot', ok: false, error: error.message, detail: failureState });
    }

    // ---- 7. Last-resort offline page -----------------------------------
    // Delete every cache, then load a URL the cache has never seen. With the
    // network offline and no cached shell, the worker must return its
    // self-contained fallback instead of a bare network error.
    const cachesBefore = await evaluate(cdp, sessionId, 'caches.keys()', { awaitPromise: true }).catch(() => null);
    await evaluate(cdp, sessionId, `(async () => {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
      return names;
    })()`, { awaitPromise: true });
    const cachesAfter = await evaluate(cdp, sessionId, 'caches.keys()', { awaitPromise: true });
    const offlineProbeUrl = `${origin}${BASE_PATH}__pwa-offline-probe-${Date.now()}__`;
    await cdp.send('Page.navigate', { url: offlineProbeUrl }, sessionId);
    let fallbackState;
    try {
      fallbackState = await waitForValue(
        cdp,
        sessionId,
        `(() => {
          const navigation = performance.getEntriesByType('navigation')[0];
          return {
            offline: document.documentElement.dataset.aetheriaOffline === 'true',
            text: (document.body?.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 200),
            status: navigation?.responseStatus ?? null,
            title: document.title,
            url: location.href,
            controller: !!navigator.serviceWorker.controller,
            caches: null
          };
        })()`,
        {
          timeoutMs: 20000,
          accept: (value) => value?.offline === true && /OFFLINE/i.test(value.text),
          label: 'last-resort offline fallback page'
        }
      );
      checks.push({
        name: 'offline-fallback-page',
        ok: true,
        detail: { status: fallbackState.status, title: fallbackState.title, text: fallbackState.text }
      });
    } catch (error) {
      fallbackState = await evaluate(cdp, sessionId, `(() => ({
        offline: document.documentElement.dataset.aetheriaOffline === 'true',
        text: (document.body?.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 200),
        title: document.title,
        url: location.href,
        controller: !!navigator.serviceWorker.controller,
        navigation: performance.getEntriesByType('navigation')[0]?.type ?? null,
        status: performance.getEntriesByType('navigation')[0]?.responseStatus ?? null
      }))()`).catch(() => null);
      checks.push({
        name: 'offline-fallback-page',
        ok: false,
        error: error.message,
        detail: { cachesBefore, cachesAfter, pendingUrl: offlineProbeUrl, page: fallbackState }
      });
    }

    // Restore networking for a clean shutdown.
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
      connectionType: 'wifi'
    }, sessionId).catch(() => {});

    return {
      origin,
      basePath: BASE_PATH,
      chrome,
      chromeStderr: chromeStderr.split('\n').filter(Boolean).slice(-8),
      checks,
      diagnostics
    };
  } finally {
    if (cdp && targetId) {
      await cdp.send('Target.closeTarget', { targetId }, undefined, 3000).catch(() => {});
      await cdp.send('Browser.close', {}, undefined, 3000).catch(() => {});
    }
    connection?.close();
    if (chromeProcess) {
      await waitForExit(chromeProcess, 3000);
    }
    await shutdownServer();
    if (userDataDir) {
      await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

main()
  .then((result) => {
    const failed = result.checks.filter((check) => !check.ok);
    const summary = {
      ok: failed.length === 0,
      checkedAt: new Date().toISOString(),
      build: 'vite build',
      url: `${result.origin}${result.basePath || '/'}`,
      basePath: result.basePath || '/',
      chrome: result.chrome,
      summary: {
        total: result.checks.length,
        passed: result.checks.length - failed.length,
        failed: failed.length
      },
      checks: result.checks,
      diagnostics: result.diagnostics,
      chromeStderr: result.chromeStderr
    };
    console.log(JSON.stringify(summary, null, 2));
    process.exitCode = summary.ok ? 0 : 1;
  })
  .catch((error) => {
    console.log(JSON.stringify({
      ok: false,
      checkedAt: new Date().toISOString(),
      error: error?.stack || String(error)
    }, null, 2));
    process.exitCode = 1;
  });
