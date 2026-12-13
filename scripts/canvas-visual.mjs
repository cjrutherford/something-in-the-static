#!/usr/bin/env node
/**
 * Something in the Static — deterministic canvas visual-regression harness.
 *
 * WHAT IT DOES
 *   Builds the app with Vite, serves dist/ from Node's http module on an
 *   ephemeral 127.0.0.1 port, launches headless Chrome with the DevTools
 *   protocol enabled, and captures the real <canvas id="lcdCanvas"> bitmap
 *   (not the DOM HUD) for a fixed set of scenes.
 *
 *   Animation is frozen with CDP virtual time:
 *     - Emulation.setVirtualTimePolicy(pauseIfNetworkFetchesPending, budget)
 *       during boot, so the document loads while the virtual clock only
 *       advances deterministically.
 *     - Emulation.setVirtualTimePolicy(advance, budget) immediately before
 *       each capture, then virtual time pauses at the end of the budget.
 *     - Captures are pinned to an absolute 400 ms "animation tick" index
 *       (the app's setInterval ticker). A tiny pre-app shim counts those
 *       ticks and records their virtual start time, so the harness can
 *       advance to a fixed tick regardless of boot-time jitter.
 *
 *   The seed script injects, before any app module runs:
 *     - a fixed UTC Date (2026-06-15T12:00:00Z),
 *     - a seeded PRNG (deterministic dungeon layouts / particles),
 *     - prefers-reduced-motion: reduce (set via Emulation.setEmulatedMedia),
 *     - a pinned, not-charging battery (level 1.0),
 *     - a fixed Baby I / Puffil sanctuary fixture in localStorage,
 *     - a WebSocket guard that deterministically blocks PeerJS broker traffic.
 *
 *   The comparison decodes PNGs in a separate blank Chrome target through
 *   data URLs + 2D canvas, exactly like scripts/visual.mjs. The canvas itself
 *   is captured with canvas.toDataURL(), which yields only the canvas bitmap
 *   (no DOM HUD overlay, no compositor screenshot path).
 *
 * USAGE
 *   node scripts/canvas-visual.mjs            # compare with tests/canvas-baseline/
 *   node scripts/canvas-visual.mjs --update   # write baselines + manifest
 *   node scripts/canvas-visual.mjs --help
 *   CHROME_BIN=/path/to/chrome node scripts/canvas-visual.mjs
 *
 * The machine-readable JSON summary goes to stdout; progress goes to stderr.
 * Exit code is non-zero when a comparison fails or a fatal error occurs.
 *
 * This file intentionally has no package.json dependency. It mirrors the
 * bootstrap of scripts/e2e.mjs and scripts/visual.mjs (which it does not
 * modify) so it runs with plain Node 20+.
 */
import { createServer } from 'node:http';
import { localStartFixture } from './local-start.mjs';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST = path.join(ROOT, 'dist');
const VITE_BIN = path.join(ROOT, 'node_modules/vite/bin/vite.js');
const BASELINE_DIR = path.join(ROOT, 'tests/canvas-baseline');
const MANIFEST_PATH = path.join(ROOT, 'tests/canvas-baselines.json');
const UPDATE = process.argv.includes('--update');
const HELP = process.argv.includes('--help') || process.argv.includes('-h');

// Fixed UTC wall clock: 2026-06-15T12:00:00Z. TZ=UTC makes getHours() === 12
// (DAY circadian phase) on every machine.
const FIXED_CLOCK = Date.UTC(2026, 5, 15, 12, 0, 0);

// Virtual-time budget used while the document boots. It is large enough for
// the module graph, fonts and first layout, and small enough that the app's
// 15 s simulation heartbeat does not fire before the first capture.
const BOOT_BUDGET_MS = 3000;

// The app's visual ticker: setInterval(..., 400) in src/main.js. Each tick
// toggles the 2-frame sprite animation and advances renderer.animationTick.
const TICK_MS = 400;

// Absolute tick indices for each scene. Captures happen half a tick after the
// target tick (target + 0.5), so the target callback has definitely run and
// no interval callback is racing the pause boundary. All targets keep total
// virtual time well below the 15 s simulation heartbeat.
const TICK_TARGETS = {
  'desktop-room': 24,
  'desktop-expedition': 28,
  'mobile-room': 24
};

// Documented comparison thresholds (see docs/phase4-canvas-visual-report.md).
// These are deliberately tighter than the HUD suite because the canvas is
// frozen at a fixed tick and captured without compositor scaling.
const THRESHOLDS = {
  // A pixel counts as "changed" when its largest RGB channel delta exceeds this.
  pixelDelta: 8,
  // Fail when more than this percentage of canvas pixels changed.
  changedPixelsPct: 0.5,
  // Fail when the mean per-pixel RGB delta (0..255) exceeds this.
  meanDelta: 3,
  // Fail when the 16x16 grayscale perceptual fingerprint drifts by more than
  // this many average luma levels.
  fingerprintMeanDelta: 2
};

const VIEWPORTS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  mobile: { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }
};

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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (...args) => console.error(...args);

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------
function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function pngDimensions(buffer) {
  if (buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47 || buffer.readUInt32BE(4) !== 0x0d0a1a0a) {
    throw new Error('Capture is not a PNG');
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function roundMetric(value, digits = 4) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

// ---------------------------------------------------------------------------
// Fixed companion fixture (same Baby I shape as scripts/visual.mjs)
// ---------------------------------------------------------------------------
const FIXED_PET = {
  speciesId: 'puffil',
  previousStageSpeciesId: 'egg_solar',
  name: 'Nova',
  personality: 'Brave',
  birthTimestamp: FIXED_CLOCK - (3 * 60 * 60 * 1000),
  lastSimTimestamp: FIXED_CLOCK,
  stageStartedTimestamp: FIXED_CLOCK - (30 * 60 * 1000),
  careAccelerationMs: 0,
  ageDays: 0.125,
  hp: 22,
  maxHp: 22,
  energy: 91,
  maxEnergy: 100,
  satiety: 82,
  maxSatiety: 100,
  happiness: 88,
  maxHappiness: 100,
  discipline: 62,
  weight: 12,
  atk: 14,
  def: 8,
  spd: 10,
  spi: 12,
  tamerBondXp: 45,
  tamerBondLevel: 2,
  poopCount: 0,
  isSick: false,
  isSleeping: false,
  careMistakes: 0,
  trainingsCount: 3,
  pvpWins: 0,
  battlesWon: 0,
  battlesLost: 0,
  isDead: false,
  deathReason: '',
  dietMeat: 24,
  dietSnack: 4,
  discoveredSpecies: { egg_solar: true, puffil: true },
  stepsWalked: 40,
  itemsFound: 2,
  currentZoneIndex: 0,
  inventory: { meat: 4, energyBerries: 3, ancientRunes: 1, elementalShards: 2 },
  eggCarrierSteps: 25,
  eggWarmthTaps: 8,
  nurseryGamesPlayed: 1,
  lullabiesSung: 1,
  crawlsCompleted: 3,
  targetDrillsHit: 0,
  sparringMatchesWon: 0,
  meditationCount: 0,
  relicsForged: 0,
  dailyQuests: [
    { id: 'nursery_peek', text: 'Play Nursery Peek-A-Boo', target: 3, current: 1, reward: '🍖 Protein Meat x3', completed: false },
    { id: 'baby_lullaby', text: 'Rock baby with calm Lullaby', target: 2, current: 1, reward: '💖 +20 Morale', completed: false },
    { id: 'crawl_exercise', text: 'Guide baby through Crawl drill', target: 2, current: 2, reward: '⚡ Agility Berry x3', completed: true },
    { id: 'baby_feed', text: 'Nourish baby with warm meals', target: 4, current: 1, reward: '💎 2x Elemental Shards', completed: false },
    { id: 'clean_crib', text: 'Maintain clean habitat (poop flushed)', target: 2, current: 0, reward: '✨ +25 Bond XP', completed: false }
  ],
  lastDailyReset: FIXED_CLOCK
};

// ---------------------------------------------------------------------------
// Build + static server
// ---------------------------------------------------------------------------
function buildApp() {
  if (!existsSync(VITE_BIN)) {
    throw new Error(`Vite not found at ${VITE_BIN}. Run npm install first.`);
  }
  const result = spawnSync(process.execPath, [VITE_BIN, 'build'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024
  });
  if (result.status !== 0) {
    const out = `${result.stdout || ''}\n${result.stderr || ''}`.trim();
    throw new Error(`vite build failed (status ${result.status}):\n${out.slice(-4000)}`);
  }
  return (result.stdout || '').trim().split('\n').slice(-3).join('\n');
}

function startServer() {
  return new Promise((resolve, reject) => {
    const server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url || '/', 'http://127.0.0.1');
        let pathname;
        try {
          pathname = decodeURIComponent(url.pathname);
        } catch {
          res.writeHead(400).end('Bad request');
          return;
        }

        const relative = pathname.replace(/^\/+/, '');
        let filePath = path.resolve(DIST, relative || 'index.html');
        if (filePath !== DIST && !filePath.startsWith(DIST + path.sep)) {
          res.writeHead(403).end('Forbidden');
          return;
        }

        let info = await stat(filePath).catch(() => null);
        if (info?.isDirectory()) {
          filePath = path.join(filePath, 'index.html');
          info = await stat(filePath).catch(() => null);
        }

        // SPA fallback for navigation routes; missing assets keep their 404.
        if (!info && !path.extname(relative)) {
          filePath = path.join(DIST, 'index.html');
          info = await stat(filePath).catch(() => null);
        }

        if (!info) {
          res.writeHead(404).end('Not found');
          return;
        }

        const body = localStartFixture(filePath, await readFile(filePath));
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        });
        res.end(body);
      } catch (error) {
        res.writeHead(500).end(String(error));
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// ---------------------------------------------------------------------------
// Minimal CDP client over the built-in global WebSocket
// ---------------------------------------------------------------------------
class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.closed = false;
  }

  async open() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out opening CDP WebSocket')), 15000);
      const onOpen = () => {
        clearTimeout(timer);
        this.ws.removeEventListener('error', onError);
        resolve();
      };
      const onError = () => {
        clearTimeout(timer);
        this.ws.removeEventListener('open', onOpen);
        reject(new Error('CDP WebSocket connection failed'));
      };
      this.ws.addEventListener('open', onOpen, { once: true });
      this.ws.addEventListener('error', onError, { once: true });
    });

    this.ws.addEventListener('message', (event) => {
      this.#handleMessage(event).catch((error) => {
        log('CDP message handling failed:', error?.message || error);
      });
    });
    this.ws.addEventListener('close', () => {
      this.closed = true;
      for (const { reject, timer } of this.pending.values()) {
        clearTimeout(timer);
        reject(new Error('CDP connection closed'));
      }
      this.pending.clear();
    });
  }

  async #handleMessage(event) {
    let raw = event.data;
    if (typeof raw !== 'string') {
      if (raw instanceof ArrayBuffer) {
        raw = new TextDecoder().decode(raw);
      } else if (ArrayBuffer.isView(raw)) {
        raw = new TextDecoder().decode(raw);
      } else if (typeof raw?.text === 'function') {
        raw = await raw.text();
      } else {
        raw = String(raw);
      }
    }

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
        pending.reject(new Error(`${pending.method}: ${message.error.message || 'CDP error'}`));
      } else {
        pending.resolve(message.result);
      }
      return;
    }

    if (!message.method) return;
    const callbacks = this.listeners.get(message.method);
    if (!callbacks) return;
    for (const cb of [...callbacks]) {
      try {
        cb(message.params || {});
      } catch (error) {
        log(`CDP listener for ${message.method} threw:`, error?.message || error);
      }
    }
  }

  on(method, callback) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(callback);
  }

  send(method, params = {}, timeoutMs = 30000) {
    if (this.closed || !this.ws || this.ws.readyState !== 1) {
      return Promise.reject(new Error(`Cannot send ${method}: CDP socket is not open`));
    }
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method}: CDP command timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.closed = true;
    try { this.ws?.close(); } catch {}
  }
}

/**
 * Resolve on the next occurrence of a CDP event, removing the listener
 * afterwards. A leak here would let a later budget-expiry event resolve an
 * earlier promise and silently skip a virtual-time advance.
 */
function once(cdp, method, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const list = cdp.listeners.get(method) || [];
    const callback = (params) => {
      clearTimeout(timer);
      const index = list.indexOf(callback);
      if (index >= 0) list.splice(index, 1);
      resolve(params);
    };
    list.push(callback);
    cdp.listeners.set(method, list);
    const timer = setTimeout(() => {
      const index = list.indexOf(callback);
      if (index >= 0) list.splice(index, 1);
      reject(new Error(`Timed out waiting for CDP event ${method}`));
    }, timeoutMs);
  });
}

// ---------------------------------------------------------------------------
// Page helpers
// ---------------------------------------------------------------------------
async function evaluate(cdp, expression, timeout = 30000) {
  const response = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true
  }, timeout);

  if (response.exceptionDetails) {
    const details = response.exceptionDetails;
    const text = details.exception?.description
      || details.exception?.value
      || details.text
      || 'Evaluation failed';
    throw new Error(String(text).slice(0, 2000));
  }
  return response.result?.value;
}

async function poll(cdp, expression, timeoutMs = 5000, intervalMs = 50) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if (await evaluate(cdp, expression)) return true;
    } catch {
      // Navigation may be swapping documents; retry until the deadline.
    }
    await sleep(intervalMs);
  }
  return false;
}

async function waitFor(cdp, expression, label, timeoutMs = 8000, intervalMs = 50) {
  const ok = await poll(cdp, expression, timeoutMs, intervalMs);
  if (!ok) throw new Error(`Timed out waiting for ${label}: ${expression}`);
}

async function click(cdp, selector, label = selector) {
  const clicked = await evaluate(cdp, `(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    el.click();
    return true;
  })()`);
  if (!clicked) throw new Error(`Could not click ${label}: selector not found (${selector})`);
}

// ---------------------------------------------------------------------------
// Chrome launch
// ---------------------------------------------------------------------------
function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.CHROME_PATH,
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

async function launchChrome(chromePath, userDataDir) {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--disable-sync',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--force-color-profile=srgb',
    '--disable-lcd-text',
    '--run-all-compositor-stages-before-draw',
    '--window-size=1440,900',
    '--remote-debugging-port=0',
    '--remote-allow-origins=*',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ];

  const child = spawn(chromePath, args, {
    stdio: ['ignore', 'ignore', 'pipe'],
    env: { ...process.env, TZ: 'UTC' }
  });
  let stderr = '';
  let spawnError = null;
  child.on('error', (error) => { spawnError = error; });
  child.stderr?.on('data', (chunk) => {
    stderr += String(chunk);
    if (stderr.length > 128 * 1024) stderr = stderr.slice(-64 * 1024);
  });

  const fail = (message) => {
    try { child.kill('SIGKILL'); } catch {}
    throw new Error(message);
  };

  const portFile = path.join(userDataDir, 'DevToolsActivePort');
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (spawnError) fail(`Failed to spawn Chrome: ${spawnError.message}`);
    if (child.exitCode !== null) {
      fail(`Chrome exited early (code ${child.exitCode}).\n${stderr.slice(-3000)}`);
    }
    if (existsSync(portFile)) {
      const text = await readFile(portFile, 'utf8').catch(() => '');
      const [portLine, wsPath] = text.trim().split('\n');
      const port = Number(portLine);
      if (Number.isInteger(port) && port > 0) {
        return { child, userDataDir, port, browserWsPath: wsPath || '', stderr: () => stderr };
      }
    }
    await sleep(50);
  }
  fail(`Timed out waiting for DevToolsActivePort.\n${stderr.slice(-3000)}`);
}

async function createPageTarget(port, url) {
  const endpoint = `http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`;
  const response = await fetch(endpoint, {
    method: 'PUT',
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) {
    throw new Error(`PUT /json/new failed with HTTP ${response.status}: ${await response.text()}`);
  }
  const target = await response.json();
  if (!target?.webSocketDebuggerUrl) {
    throw new Error(`/json/new did not return a webSocketDebuggerUrl: ${JSON.stringify(target)}`);
  }
  return target;
}

// ---------------------------------------------------------------------------
// Page bootstrap (runs before app modules, every navigation)
// ---------------------------------------------------------------------------
function buildSeedScript() {
  const fixedClock = FIXED_CLOCK;
  const pet = JSON.stringify(FIXED_PET);
  return `(() => {
  try {
    // Freeze wall-clock time for deterministic epochs, timestamps, circadian
    // phase, dungeon seeds and log lines. Timers stay under virtual time.
    const RealDate = Date;
    const FIXED = ${fixedClock};
    function FakeDate(...args) {
      if (!new.target) return new RealDate(FIXED).toString();
      if (args.length === 0) return new RealDate(FIXED);
      return new RealDate(...args);
    }
    FakeDate.now = () => FIXED;
    FakeDate.parse = RealDate.parse;
    FakeDate.UTC = RealDate.UTC;
    FakeDate.prototype = RealDate.prototype;
    window.Date = FakeDate;

    // Count the app's 400ms visual ticker and remember its virtual start time.
    // The canvas harness advances to an absolute tick, so a one-tick phase
    // drift between browser sessions cannot change the captured frame.
    window.__cv = { tick: 0, start: null };

    // RAF synchronization barrier. Under CDP virtual time the
    // virtualTimeBudgetExpired event can be delivered before the renderer's
    // final BeginFrame, which would let a capture read a stale bitmap. Keep
    // the pending callbacks and flush them synchronously before reading.
    window.__cv.raf = { next: 0, pending: new Map(), nativeToLocal: new Map() };
    const realRAF = window.requestAnimationFrame.bind(window);
    const realCancelRAF = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = function (callback) {
      const local = window.__cv.raf.next + 1;
      window.__cv.raf.next = local;
      let native = 0;
      const wrapped = function (timestamp) {
        window.__cv.raf.pending.delete(local);
        window.__cv.raf.nativeToLocal.delete(native);
        return callback(timestamp);
      };
      native = realRAF(wrapped);
      window.__cv.raf.pending.set(local, { wrapped, native });
      window.__cv.raf.nativeToLocal.set(native, local);
      return native;
    };
    window.cancelAnimationFrame = function (native) {
      const local = window.__cv.raf.nativeToLocal.get(native);
      if (local !== undefined) {
        window.__cv.raf.pending.delete(local);
        window.__cv.raf.nativeToLocal.delete(native);
      }
      return realCancelRAF(native);
    };
    window.__cv.flushRaf = function () {
      const callbacks = [...window.__cv.raf.pending.values()];
      window.__cv.raf.pending.clear();
      window.__cv.raf.nativeToLocal.clear();
      for (const { wrapped, native } of callbacks) {
        // Cancel the native copy before invoking it manually, otherwise every
        // flush would leave an extra live RAF chain rendering in parallel.
        try { realCancelRAF(native); } catch {}
        try { wrapped(performance.now()); }
        catch (error) { console.error('[canvas-visual] RAF flush failed', error); }
      }
      return callbacks.length;
    };

    const realSetInterval = window.setInterval.bind(window);
    window.setInterval = function (fn, ms, ...args) {
      if (ms === 400 && window.__cv.start === null) {
        window.__cv.start = performance.now();
        const wrapped = function (...callArgs) {
          window.__cv.tick += 1;
          return fn.apply(this, callArgs);
        };
        return realSetInterval(wrapped, ms, ...args);
      }
      return realSetInterval(fn, ms, ...args);
    };

    // Deterministic PRNG for canvas particles, dungeon layouts and P2P codes.
    let prngState = 0x9e3779b9;
    Math.random = function seededRandom() {
      prngState = (prngState + 0x6d2b79f5) | 0;
      let t = Math.imul(prngState ^ (prngState >>> 15), 1 | prngState);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    // PeerJS opens a WebSocket to its cloud broker. That is a network/timing
    // dependency the canvas suite does not cover; fail that socket
    // deterministically and leave the PRONG button in its initial state.
    const RealWebSocket = window.WebSocket;
    window.WebSocket = new Proxy(RealWebSocket, {
      construct(target, args) {
        const url = String(args?.[0] ?? '');
        if (/peerjs/i.test(url)) {
          throw new DOMException('P2P broker disabled for canvas harness', 'SecurityError');
        }
        return new target(...args);
      }
    });

    // Pin the Battery Status API to a fully charged, not-charging battery so
    // the symbiosis buff never activates and host telemetry cannot vary.
    if (navigator.getBattery) {
      const fakeBattery = {
        level: 1,
        charging: false,
        chargingTime: Infinity,
        dischargingTime: Infinity,
        addEventListener() {},
        removeEventListener() {},
        onchargingchange: null,
        onlevelchange: null
      };
      Object.defineProperty(navigator, 'getBattery', {
        configurable: true,
        value: () => Promise.resolve(fakeBattery)
      });
    }

    if (location.protocol === 'http:' || location.protocol === 'https:') {
      localStorage.setItem('AETHERIA_SANCTUARY_PETS', JSON.stringify([${pet}]));
      localStorage.setItem('AETHERIA_ACTIVE_SLOT', '0');
      localStorage.setItem('AETHERIA_KEYMAP', JSON.stringify({ btnA: 'a', btnB: ' ', btnC: 'Escape' }));
      localStorage.setItem('AETHERIA_TUTORIAL_SEEN', 'true');
      localStorage.removeItem('AETHERIA_VPET_SAVE');
      localStorage.removeItem('AETHERIA_VPET_SAVE_SIG');
    }
  } catch (error) {
    console.error('[canvas-visual] seed failed', error);
  }
})();`;
}

const DISABLE_MOTION_CSS = `
*, *::before, *::after {
  animation: none !important;
  animation-duration: 0s !important;
  animation-delay: 0s !important;
  animation-iteration-count: 1 !important;
  transition: none !important;
  transition-duration: 0s !important;
  transition-delay: 0s !important;
  scroll-behavior: auto !important;
  caret-color: transparent !important;
}
:focus { outline: none !important; }
html, body { scroll-behavior: auto !important; }
`;

async function injectStyle(cdp, id, css) {
  await evaluate(cdp, `(() => {
    let style = document.getElementById(${JSON.stringify(id)});
    if (!style) {
      style = document.createElement('style');
      style.id = ${JSON.stringify(id)};
      (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = ${JSON.stringify(css)};
    return true;
  })()`);
}

// ---------------------------------------------------------------------------
// Virtual-time control
// ---------------------------------------------------------------------------
async function setViewport(cdp, viewport) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: viewport.deviceScaleFactor,
    mobile: viewport.mobile,
    screenWidth: viewport.width,
    screenHeight: viewport.height,
    positionX: 0,
    positionY: 0
  });
  if (viewport.mobile) {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }).catch(() => {});
  } else {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(() => {});
  }
}

async function advanceVirtualTime(cdp, budgetMs) {
  const expired = once(cdp, 'Emulation.virtualTimeBudgetExpired', 20000);
  await cdp.send('Emulation.setVirtualTimePolicy', {
    policy: 'advance',
    budget: Math.max(1, Math.ceil(budgetMs)),
    maxVirtualTimeTaskStarvationCount: 10000
  });
  await expired;
}

/**
 * Boot a page under virtual time.
 *
 * Page.navigate and the virtual-time policy are dispatched in the same turn:
 * the policy is `pauseIfNetworkFetchesPending`, so the virtual clock pauses
 * while the document/scripts are in flight and then advances the fixed budget.
 * A budget-expiry event is therefore a deterministic "boot finished" signal.
 */
async function bootPage(cdp, url, viewport, label) {
  await setViewport(cdp, viewport);

  const expired = once(cdp, 'Emulation.virtualTimeBudgetExpired', 25000);
  const navigate = cdp.send('Page.navigate', { url });
  const policy = cdp.send('Emulation.setVirtualTimePolicy', {
    policy: 'pauseIfNetworkFetchesPending',
    budget: BOOT_BUDGET_MS,
    maxVirtualTimeTaskStarvationCount: 10000
  });
  await Promise.all([navigate, policy]);
  await expired;

  let booted = await poll(
    cdp,
    `document.querySelector('#app[data-booted="true"]') !== null && window.__cv && window.__cv.start !== null`,
    10000,
    50
  );

  // Defensive fallback for very slow hosts: grant extra virtual time instead
  // of relying on real wall-clock sleeps. Targets are still absolute ticks.
  let extraBudgets = 0;
  while (!booted && extraBudgets < 3) {
    extraBudgets += 1;
    log(`  ${label}: boot marker not set; advancing an extra 1000ms of virtual time`);
    await advanceVirtualTime(cdp, 1000);
    booted = await poll(cdp, `document.querySelector('#app[data-booted="true"]') !== null`, 2000, 50);
  }
  if (!booted) throw new Error(`${label}: app did not boot under virtual time`);

  const fontsLoaded = await poll(cdp, `document.fonts.status === 'loaded'`, 5000, 50);
  if (!fontsLoaded) throw new Error(`${label}: document.fonts did not reach "loaded"`);

  // Tutorial is disabled by the fixture, but dismiss it if a future change
  // re-enables it for first-run profiles.
  if (await evaluate(cdp, `document.getElementById('tutorialBackdrop') !== null`)) {
    await click(cdp, '#btnTutorialSkip', 'tutorial CLOSE button');
    await waitFor(cdp, `document.getElementById('tutorialBackdrop') === null`, 'tutorial dismissal', 3000, 50);
  }

  await injectStyle(cdp, 'cv-disable-motion', DISABLE_MOTION_CSS);

  const pet = await evaluate(cdp, `(() => ({
    stageLevel: window.pet?.species?.stageLevel ?? null,
    stage: window.pet?.species?.stage ?? null,
    speciesId: window.pet?.speciesId ?? null,
    species: window.pet?.species?.name ?? null,
    name: window.pet?.name ?? null
  }))()`);
  if (pet.stageLevel !== 1 || pet.speciesId !== 'puffil') {
    throw new Error(`${label}: unexpected fixture state ${JSON.stringify(pet)}`);
  }

  const tick = await evaluate(cdp, `({ tick: window.__cv.tick, start: window.__cv.start, now: performance.now() })`);
  return { pet, extraBudgets, bootTick: tick.tick, bootStart: tick.start };
}

/**
 * Advance virtual time to exactly `targetTick` (half a tick before the next
 * interval), then leave the clock paused. Because the target is expressed as
 * an absolute tick index measured from the ticker's recorded start, a boot
 * that lands a few milliseconds earlier or later cannot change the frame.
 */
async function advanceToTick(cdp, targetTick, label) {
  const before = await evaluate(cdp, `({
    now: performance.now(),
    start: window.__cv?.start,
    tick: window.__cv?.tick
  })`);
  if (before.start === null || before.start === undefined) {
    throw new Error(`${label}: animation ticker was not observed`);
  }
  if (before.tick > targetTick) {
    throw new Error(`${label}: already past target tick ${targetTick} (current ${before.tick})`);
  }

  // (target + 0.5) ticks is safely after the target callback and safely
  // before the next one, so the pause boundary cannot race a timer.
  const targetTime = before.start + (targetTick + 0.5) * TICK_MS;
  const budget = targetTime - before.now;
  if (budget <= 0) {
    throw new Error(`${label}: target tick ${targetTick} is in the past (now=${before.now}, start=${before.start})`);
  }

  await advanceVirtualTime(cdp, budget);

  const after = await evaluate(cdp, `({
    now: performance.now(),
    start: window.__cv?.start,
    tick: window.__cv?.tick
  })`);
  if (after.tick !== targetTick) {
    throw new Error(`${label}: expected tick ${targetTick}, observed ${after.tick}`);
  }
  const driftMs = Math.abs(after.now - targetTime);
  if (driftMs > 50) {
    throw new Error(`${label}: virtual-time drift ${driftMs.toFixed(2)}ms exceeds 50ms`);
  }
  return {
    tick: after.tick,
    targetTick,
    virtualTimeMs: roundMetric(after.now, 2),
    driftMs: roundMetric(driftMs, 3)
  };
}

// ---------------------------------------------------------------------------
// Canvas capture
// ---------------------------------------------------------------------------
const CAPTURE_EXPRESSION = `(() => {
  const canvas = document.getElementById('lcdCanvas');
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  return {
    dataUrl: canvas.toDataURL('image/png'),
    bitmapWidth: canvas.width,
    bitmapHeight: canvas.height,
    cssWidth: rect.width,
    cssHeight: rect.height,
    tick: window.__cv?.tick ?? null,
    virtualTimeMs: performance.now()
  };
})()`;

/**
 * Synchronous repaint barrier. Invokes the callbacks queued for the next
 * animation frame (the app's render loop re-queues itself) until two
 * consecutive flushes produce the same canvas bitmap. This makes the capture
 * independent of whether CDP delivered the budget-expired event before or
 * after the renderer's final BeginFrame.
 */
async function flushCanvasFrame(cdp, scene) {
  let previousHash = null;
  let lastCallbacks = 0;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    lastCallbacks = await evaluate(cdp, `window.__cv.flushRaf()`);
    if (!lastCallbacks) {
      throw new Error(`${scene}: no pending requestAnimationFrame callback to flush (attempt ${attempt})`);
    }
    const dataUrl = await evaluate(cdp, `document.getElementById('lcdCanvas').toDataURL('image/png')`);
    const buffer = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
    const hash = sha256(buffer);
    if (previousHash !== null && hash === previousHash) {
      return { flushes: attempt, callbacks: lastCallbacks, hash };
    }
    previousHash = hash;
  }
  throw new Error(`${scene}: canvas did not stabilize after 3 synchronous RAF flushes`);
}

async function captureCanvas(cdp, scene, viewport) {
  const flush = await flushCanvasFrame(cdp, scene);
  const raw = await evaluate(cdp, CAPTURE_EXPRESSION, 60000);
  if (!raw?.dataUrl?.startsWith('data:image/png;base64,')) {
    throw new Error(`${scene}: canvas.toDataURL() did not return a PNG`);
  }
  const buffer = Buffer.from(raw.dataUrl.slice('data:image/png;base64,'.length), 'base64');
  const captureSha = sha256(buffer);
  if (flush.hash !== captureSha) {
    throw new Error(`${scene}: canvas changed after stabilization (${flush.hash.slice(0, 12)}… -> ${captureSha.slice(0, 12)}…)`);
  }
  const size = pngDimensions(buffer);
  const expectedWidth = viewport.width * viewport.deviceScaleFactor;
  const expectedHeight = viewport.height * viewport.deviceScaleFactor;
  if (size.width !== expectedWidth || size.height !== expectedHeight) {
    throw new Error(
      `${scene}: canvas PNG is ${size.width}x${size.height}, expected ${expectedWidth}x${expectedHeight}`
    );
  }
  if (raw.bitmapWidth !== expectedWidth || raw.bitmapHeight !== expectedHeight) {
    throw new Error(
      `${scene}: canvas bitmap is ${raw.bitmapWidth}x${raw.bitmapHeight}, expected ${expectedWidth}x${expectedHeight}`
    );
  }
  if (Math.abs(raw.cssWidth - viewport.width) > 1 || Math.abs(raw.cssHeight - viewport.height) > 1) {
    throw new Error(
      `${scene}: canvas CSS box is ${raw.cssWidth}x${raw.cssHeight}, expected ${viewport.width}x${viewport.height}`
    );
  }

  return {
    scene,
    viewport,
    buffer,
    width: size.width,
    height: size.height,
    canvas: {
      bitmapWidth: raw.bitmapWidth,
      bitmapHeight: raw.bitmapHeight,
      cssWidth: roundMetric(raw.cssWidth, 2),
      cssHeight: roundMetric(raw.cssHeight, 2)
    },
    tick: raw.tick,
    virtualTimeMs: roundMetric(raw.virtualTimeMs, 2),
    flush,
    sha256: captureSha
  };
}

// Test-only text probe: records strings the canvas renderer paints. It calls
// the original fillText, so the rendered pixels are unchanged. Used to prove
// the expedition capture really is the dungeon scene, not the room.
async function installCanvasTextProbe(cdp) {
  await evaluate(cdp, `(() => {
    if (window.__cvTextProbe) return true;
    const proto = CanvasRenderingContext2D.prototype;
    const original = proto.fillText;
    window.__cvTexts = [];
    proto.fillText = function (text, ...rest) {
      try {
        window.__cvTexts.push(String(text));
        if (window.__cvTexts.length > 400) window.__cvTexts.splice(0, 200);
      } catch {}
      return original.call(this, text, ...rest);
    };
    window.__cvTextProbe = true;
    return true;
  })()`);
}

async function readCanvasTexts(cdp, limit = 60) {
  return evaluate(cdp, `(window.__cvTexts || []).slice(-${limit})`);
}

// ---------------------------------------------------------------------------
// In-browser PNG decode / diff (blank page, no app state)
// ---------------------------------------------------------------------------
const IMAGE_HELPERS = `
  const loadImage = (url) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('PNG decode failed'));
    img.src = url;
  });
  const makeCanvas = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  };
  const fingerprintImage = (img, size) => {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    const bytes = new Uint8Array(size * size);
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 1) {
      const o = i * 4;
      const luma = Math.round(0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]);
      bytes[i] = luma;
      sum += luma;
    }
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return {
      size,
      encoding: 'base64',
      data: btoa(binary),
      meanLuma: Math.round((sum / bytes.length) * 100) / 100
    };
  };
`;

async function describeImage(diffCdp, dataUrl) {
  const expression = `(async () => {
    ${IMAGE_HELPERS}
    const img = await loadImage(${JSON.stringify(dataUrl)});
    const fingerprint = fingerprintImage(img, 16);
    return { width: img.naturalWidth, height: img.naturalHeight, fingerprint };
  })()`;
  return evaluate(diffCdp, expression, 60000);
}

async function diffImages(diffCdp, baselineDataUrl, currentDataUrl) {
  const payload = {
    baseline: baselineDataUrl,
    current: currentDataUrl,
    pixelThreshold: THRESHOLDS.pixelDelta
  };
  const expression = `(async () => {
    ${IMAGE_HELPERS}
    const payload = ${JSON.stringify(payload)};
    const [baseline, current] = await Promise.all([
      loadImage(payload.baseline),
      loadImage(payload.current)
    ]);
    if (baseline.naturalWidth !== current.naturalWidth || baseline.naturalHeight !== current.naturalHeight) {
      return {
        error: 'size-mismatch',
        baseline: { width: baseline.naturalWidth, height: baseline.naturalHeight },
        current: { width: current.naturalWidth, height: current.naturalHeight }
      };
    }
    const width = baseline.naturalWidth;
    const height = baseline.naturalHeight;
    const baselineCanvas = makeCanvas(width, height);
    const baselineCtx = baselineCanvas.getContext('2d', { willReadFrequently: true });
    baselineCtx.drawImage(baseline, 0, 0);
    const basePixels = baselineCtx.getImageData(0, 0, width, height).data;

    const currentCanvas = makeCanvas(width, height);
    const currentCtx = currentCanvas.getContext('2d', { willReadFrequently: true });
    currentCtx.drawImage(current, 0, 0);
    const curPixels = currentCtx.getImageData(0, 0, width, height).data;

    let changedPixels = 0;
    let deltaSum = 0;
    let maxDelta = 0;
    for (let i = 0; i < basePixels.length; i += 4) {
      const dr = Math.abs(basePixels[i] - curPixels[i]);
      const dg = Math.abs(basePixels[i + 1] - curPixels[i + 1]);
      const db = Math.abs(basePixels[i + 2] - curPixels[i + 2]);
      const pixelDelta = Math.max(dr, dg, db);
      deltaSum += (dr + dg + db) / 3;
      if (pixelDelta > maxDelta) maxDelta = pixelDelta;
      if (pixelDelta > payload.pixelThreshold) changedPixels += 1;
    }

    const totalPixels = width * height;
    return {
      width,
      height,
      totalPixels,
      changedPixels,
      changedPct: totalPixels ? (changedPixels / totalPixels) * 100 : 0,
      meanDelta: totalPixels ? deltaSum / totalPixels : 0,
      maxDelta,
      fingerprint: fingerprintImage(current, 16)
    };
  })()`;
  return evaluate(diffCdp, expression, 120000);
}

function decodeFingerprint(fingerprint) {
  if (!fingerprint?.data) return null;
  return Buffer.from(fingerprint.data, 'base64');
}

function compareFingerprints(baselineFingerprint, currentFingerprint) {
  const a = decodeFingerprint(baselineFingerprint);
  const b = decodeFingerprint(currentFingerprint);
  if (!a || !b) return { ok: false, reason: 'missing-fingerprint' };
  if (a.length !== b.length) return { ok: false, reason: 'length-mismatch' };
  let sum = 0;
  let max = 0;
  for (let i = 0; i < a.length; i += 1) {
    const delta = Math.abs(a[i] - b[i]);
    sum += delta;
    if (delta > max) max = delta;
  }
  const mean = sum / a.length;
  return {
    ok: mean <= THRESHOLDS.fingerprintMeanDelta,
    meanDelta: roundMetric(mean, 3),
    maxDelta: max
  };
}

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------
async function captureDesktopRoom(cdp, viewport) {
  const timing = await advanceToTick(cdp, TICK_TARGETS['desktop-room'], 'desktop-room');
  const capture = await captureCanvas(cdp, 'desktop-room', viewport);
  if (capture.tick !== timing.tick) {
    throw new Error(`desktop-room: capture tick ${capture.tick} != advance target ${timing.tick}`);
  }
  return { capture, timing };
}

async function captureDebugStepHash(cdp, label) {
  if (!process.env.CANVAS_VISUAL_DEBUG_DIR) return;
  const dataUrl = await evaluate(cdp, `document.getElementById('lcdCanvas').toDataURL('image/png')`);
  const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
  log(`  [debug] ${label}: ${sha256(buffer).slice(0, 16)}… (${buffer.length} bytes, tick ${await evaluate(cdp, 'window.__cv?.tick')})`);
}

async function captureDesktopExpedition(cdp, viewport) {
  await installCanvasTextProbe(cdp);
  await captureDebugStepHash(cdp, 'before explore click');

  // Open EXPLORE -> DUNGEON EXPEDITION through the real UI. Both clicks are
  // synchronous state changes; the canvas redraw happens during the virtual
  // time advance below.
  await click(cdp, '#dockBtnExplore', 'EXPLORE dock button');
  await waitFor(cdp, `document.querySelector('#hudPanelDrawer.open') !== null`, 'EXPLORE drawer', 5000, 50);
  await waitFor(
    cdp,
    `(document.querySelector('#hudPanelDrawer')?.textContent || '').includes('DUNGEON EXPEDITION')`,
    'DUNGEON EXPEDITION card',
    5000,
    50
  );
  await click(cdp, '#hudPanelDrawer [data-card-idx="0"]', 'DUNGEON EXPEDITION card');
  await waitFor(cdp, `document.querySelector('#hudPanelDrawer.open') === null`, 'expedition screen', 5000, 50);
  await captureDebugStepHash(cdp, 'after expedition card click');

  // B/SPACE on the expedition gateway starts a new rogue-lite dungeon run.
  // DungeonMap generation uses the seeded PRNG, so the floor layout, room
  // types and entity positions are stable across runs.
  const started = await evaluate(cdp, `(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', {
      key: ' ', code: 'Space', keyCode: 32, bubbles: true, cancelable: true
    }));
    return true;
  })()`);
  if (!started) throw new Error('could not dispatch the dungeon-start key');

  await captureDebugStepHash(cdp, 'after dungeon-start key');
  const timing = await advanceToTick(cdp, TICK_TARGETS['desktop-expedition'], 'desktop-expedition');
  await captureDebugStepHash(cdp, 'after advance to expedition tick');
  const capture = await captureCanvas(cdp, 'desktop-expedition', viewport);
  if (capture.tick !== timing.tick) {
    throw new Error(`desktop-expedition: capture tick ${capture.tick} != advance target ${timing.tick}`);
  }
  const statusAfterCapture = await evaluate(cdp, `(document.getElementById('gameStatus')?.textContent || '').trim()`);
  const texts = await readCanvasTexts(cdp, 120);
  // The dungeon header is painted as "SANCTUARY GATEWAY [FLOOR 1/5]" and is
  // distinct from the gateway log line "(Floor 1/5)!".
  const dungeonHeaders = texts.filter((text) => /(?:\[\s*)?FLOOR\s+\d+\s*\/\s*\d+/i.test(text));
  if (dungeonHeaders.length === 0) {
    throw new Error(`desktop-expedition: canvas did not paint a dungeon floor banner; recent text: ${JSON.stringify(texts.slice(-12))}`);
  }
  const floorText = dungeonHeaders.slice(-1)[0];
  return { capture, timing, floorText, canvasTextSample: texts.slice(-20), statusAfterCapture };
}

async function captureMobileRoom(cdp, viewport, baseUrl) {
  // Re-navigate so the mobile document is a fresh boot: responsive CSS,
  // renderer.resize() and the animation ticker all start from a clean state.
  const boot = await bootPage(cdp, baseUrl, viewport, 'mobile-room');
  const timing = await advanceToTick(cdp, TICK_TARGETS['mobile-room'], 'mobile-room');
  const capture = await captureCanvas(cdp, 'mobile-room', viewport);
  if (capture.tick !== timing.tick) {
    throw new Error(`mobile-room: capture tick ${capture.tick} != advance target ${timing.tick}`);
  }
  return { capture, timing, boot };
}

// ---------------------------------------------------------------------------
// Manifest serialization
// ---------------------------------------------------------------------------
function serializeScene(capture, extra = {}) {
  return {
    scene: capture.scene,
    description: extra.description || capture.scene,
    viewport: capture.viewport,
    image: `${capture.scene}.png`,
    imageSha256: capture.sha256,
    imageBytes: capture.buffer.length,
    width: capture.width,
    height: capture.height,
    canvas: capture.canvas,
    tick: capture.tick,
    virtualTimeMs: capture.virtualTimeMs,
    frameSync: {
      method: 'synchronous RAF flush until two consecutive canvas hashes match',
      flushes: capture.flush?.flushes ?? null,
      callbacksPerFlush: capture.flush?.callbacks ?? null
    },
    setup: extra.setup || null,
    canvasTextSample: extra.canvasTextSample || null,
    fingerprint: extra.fingerprint || null
  };
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
async function main() {
  const started = Date.now();
  const summary = {
    ok: false,
    mode: UPDATE ? 'update' : 'compare',
    startedAt: new Date().toISOString(),
    durationMs: 0,
    thresholds: THRESHOLDS,
    virtualTime: {
      method: 'Emulation.setVirtualTimePolicy',
      bootPolicy: 'pauseIfNetworkFetchesPending',
      bootBudgetMs: BOOT_BUDGET_MS,
      capturePolicy: 'advance',
      tickIntervalMs: TICK_MS,
      tickTargets: TICK_TARGETS
    },
    fixture: {
      speciesId: FIXED_PET.speciesId,
      species: 'Puffil',
      stageLevel: 1,
      name: FIXED_PET.name,
      fixedClock: new Date(FIXED_CLOCK).toISOString(),
      battery: { level: 1, charging: false },
      peerjs: 'blocked (WebSocket proxy + Network.setBlockedURLs)',
      tutorialSeen: true
    },
    baselines: {
      directory: path.relative(ROOT, BASELINE_DIR),
      manifest: path.relative(ROOT, MANIFEST_PATH)
    },
    scenes: [],
    exceptions: [],
    fatalError: null,
    cleanup: {}
  };

  let server = null;
  let chrome = null;
  let userDataDir = null;
  let cdp = null;
  let diffCdp = null;
  let diffTarget = null;

  try {
    if (typeof WebSocket !== 'function') {
      throw new Error('This harness needs the built-in global WebSocket (Node 22+, or Node 20 with --experimental-websocket).');
    }

    const chromePath = findChrome();
    if (!chromePath) {
      throw new Error('No Chrome/Chromium binary found. Set CHROME_BIN to run the canvas visual harness.');
    }
    summary.chromePath = chromePath;
    summary.node = process.version;
    log(`Chrome: ${chromePath}`);

    log('Building app...');
    summary.build = buildApp();
    log(summary.build.split('\n').map((line) => `  ${line}`).join('\n'));

    server = await startServer();
    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}/`;
    summary.baseUrl = baseUrl;
    log(`Serving dist/ at ${baseUrl}`);

    userDataDir = await mkdtemp(path.join(tmpdir(), 'aetheria-canvas-visual-'));
    chrome = await launchChrome(chromePath, userDataDir);
    log(`Chrome DevTools on 127.0.0.1:${chrome.port}`);

    const target = await createPageTarget(chrome.port, 'about:blank');
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.open();
    const version = await cdp.send('Browser.getVersion').catch(() => null);
    summary.browser = version ? { product: version.product, revision: version.revision, protocolVersion: version.protocolVersion } : null;

    cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
      const description = exceptionDetails?.exception?.description
        || exceptionDetails?.exception?.value
        || exceptionDetails?.text
        || 'Unknown runtime exception';
      summary.exceptions.push({
        description: String(description).slice(0, 2000),
        url: exceptionDetails?.url || null,
        line: exceptionDetails?.lineNumber ?? null,
        at: new Date().toISOString()
      });
    });

    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Network.enable').catch(() => {});
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }).catch(() => {});
    await cdp.send('Network.setBypassServiceWorker', { bypass: true }).catch(() => {});
    await cdp.send('Network.setBlockedURLs', { urls: ['*peerjs*'] }).catch(() => {});
    await cdp.send('Emulation.setEmulatedMedia', {
      media: 'screen',
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
    }).catch(() => {});
    const seed = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: buildSeedScript()
    });
    summary.seedScriptId = seed.identifier;

    // A separate blank target decodes PNGs and computes diffs. It is created
    // lazily after all captures: creating/focusing a second target can make
    // the app tab hidden and pause its requestAnimationFrame loop.
    let ensureDiffPage = async () => {
      if (diffCdp) return diffCdp;
      diffTarget = await createPageTarget(chrome.port, 'about:blank');
      diffCdp = new CDP(diffTarget.webSocketDebuggerUrl);
      await diffCdp.open();
      await diffCdp.send('Runtime.enable');
      return diffCdp;
    };

    log('\nBooting desktop session under virtual time...');
    const desktopBoot = await bootPage(cdp, baseUrl, VIEWPORTS.desktop, 'desktop');
    log(`  boot tick ${desktopBoot.bootTick} at ${roundMetric(desktopBoot.bootStart, 2)}ms (extra budgets: ${desktopBoot.extraBudgets})`);

    log('Capturing desktop room...');
    const room = await captureDesktopRoom(cdp, VIEWPORTS.desktop);
    log(`  desktop-room: tick ${room.capture.tick}, ${room.capture.buffer.length} bytes`);

    log('Capturing desktop expedition...');
    const expedition = await captureDesktopExpedition(cdp, VIEWPORTS.desktop);
    log(`  desktop-expedition: tick ${expedition.capture.tick}, ${expedition.capture.buffer.length} bytes, ${expedition.floorText}`);

    log('Capturing mobile room...');
    const mobile = await captureMobileRoom(cdp, VIEWPORTS.mobile, baseUrl);
    log(`  mobile-room: tick ${mobile.capture.tick}, ${mobile.capture.buffer.length} bytes`);

    const captures = [
      {
        capture: room.capture,
        extra: {
          description: 'Desktop 1440x900 room with the fixed Baby I companion',
          setup: 'boot -> advance to absolute tick 24'
        }
      },
      {
        capture: expedition.capture,
        extra: {
          description: 'Desktop 1440x900 expedition dungeon (Floor 1 spawn room)',
          setup: 'boot -> EXPLORE -> DUNGEON EXPEDITION -> B/SPACE -> advance to absolute tick 28',
          canvasTextSample: expedition.canvasTextSample
        }
      },
      {
        capture: mobile.capture,
        extra: {
          description: 'Mobile 390x844 room with the fixed Baby I companion',
          setup: 're-navigate at 390x844 -> advance to absolute tick 24'
        }
      }
    ];

    summary.boot = {
      desktop: {
        tick: desktopBoot.bootTick,
        startMs: roundMetric(desktopBoot.bootStart, 2),
        extraBudgets: desktopBoot.extraBudgets,
        fixture: desktopBoot.pet
      },
      mobile: {
        tick: mobile.boot.bootTick,
        startMs: roundMetric(mobile.boot.bootStart, 2),
        extraBudgets: mobile.boot.extraBudgets,
        fixture: mobile.boot.pet
      }
    };
    summary.expedition = {
      floorText: expedition.floorText,
      statusAfterCapture: expedition.statusAfterCapture,
      canvasTextSample: expedition.canvasTextSample
    };

    // Optional failure-diagnostics dumps. Never written unless explicitly
    // requested, so normal runs leave only the manifest/PNGs in the repo.
    const debugDir = process.env.CANVAS_VISUAL_DEBUG_DIR;
    if (debugDir) {
      await mkdir(debugDir, { recursive: true });
      for (const item of captures) {
        const file = path.join(debugDir, `${item.capture.scene}.current.png`);
        await writeFile(file, item.capture.buffer);
        log(`  debug: wrote ${file} (sha256 ${sha256(item.capture.buffer).slice(0, 16)}…)`);
      }
    }

    if (UPDATE) {
      await mkdir(BASELINE_DIR, { recursive: true });
      const diff = await ensureDiffPage();
      const scenes = [];
      for (const item of captures) {
        const { capture, extra } = item;
        const info = await describeImage(diff, `data:image/png;base64,${capture.buffer.toString('base64')}`);
        const scene = serializeScene(capture, { ...extra, fingerprint: info.fingerprint });
        if (info.width !== capture.width || info.height !== capture.height) {
          throw new Error(`${capture.scene}: decoded PNG size disagrees with capture`);
        }
        await writeFile(path.join(BASELINE_DIR, scene.image), capture.buffer);
        scenes.push(scene);
        summary.scenes.push({
          scene: scene.scene,
          ok: true,
          viewport: scene.viewport,
          image: scene.image,
          imageBytes: scene.imageBytes,
          imageSha256: scene.imageSha256,
          tick: scene.tick,
          frameSync: scene.frameSync,
          fingerprintMeanLuma: scene.fingerprint.meanLuma
        });
        log(`  wrote ${scene.image} (${Math.round(scene.imageBytes / 1024)} KiB, sha256 ${scene.imageSha256.slice(0, 12)}…)`);
      }

      const manifest = {
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        generatedWith: {
          node: process.version,
          chrome: summary.browser?.product || chromePath,
          chromeRevision: summary.browser?.revision || null,
          platform: `${process.platform}-${process.arch}`,
          timezone: 'UTC',
          fixedClock: summary.fixture.fixedClock,
          deviceScaleFactor: 1,
          forceColorProfile: 'srgb',
          gpu: 'disabled (software rasterization)'
        },
        thresholds: THRESHOLDS,
        virtualTime: summary.virtualTime,
        fixture: summary.fixture,
        capture: {
          source: 'canvas.toDataURL("image/png") on #lcdCanvas',
          note: 'Canvas bitmap only; no DOM HUD or compositor scaling is included.',
          viewportCssPx: true
        },
        scenes
      };
      await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
      log(`Wrote ${path.relative(ROOT, MANIFEST_PATH)}`);
      summary.manifest = path.relative(ROOT, MANIFEST_PATH);
      summary.manifestScenes = scenes.length;
      summary.ok = scenes.length > 0 && summary.exceptions.length === 0;
    } else {
      if (!existsSync(MANIFEST_PATH)) {
        throw new Error(`No canvas baseline manifest at ${MANIFEST_PATH}. Run: node scripts/canvas-visual.mjs --update`);
      }
      const manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
      if (manifest.schemaVersion !== 1) {
        throw new Error(`Unsupported canvas baseline schema version ${manifest.schemaVersion}`);
      }
      summary.baselineGeneratedAt = manifest.generatedAt;
      summary.baselineGeneratedWith = manifest.generatedWith;

      const capturesByName = new Map(captures.map((item) => [item.capture.scene, item]));
      const manifestByName = new Map((manifest.scenes || []).map((scene) => [scene.scene, scene]));
      const sceneNames = [...manifestByName.keys()];
      for (const item of captures) {
        if (!manifestByName.has(item.capture.scene)) sceneNames.push(item.capture.scene);
      }

      const diff = await ensureDiffPage();

      for (const name of sceneNames) {
        const manifestScene = manifestByName.get(name);
        const item = capturesByName.get(name);
        const entry = {
          scene: name,
          ok: false,
          viewport: item?.capture.viewport || manifestScene?.viewport || null
        };

        if (!manifestScene) {
          entry.failures = [{ check: 'baseline', reason: 'scene-missing-from-manifest' }];
          summary.scenes.push(entry);
          continue;
        }
        if (!item) {
          entry.failures = [{ check: 'capture', reason: 'scene-not-captured' }];
          summary.scenes.push(entry);
          continue;
        }

        const { capture } = item;
        const failures = [];
        const baselinePath = path.join(BASELINE_DIR, manifestScene.image);
        if (!existsSync(baselinePath)) {
          entry.failures = [{ check: 'baseline', reason: 'image-missing', file: manifestScene.image }];
          summary.scenes.push(entry);
          continue;
        }
        const baselineBuffer = await readFile(baselinePath);
        const baselineSha = sha256(baselineBuffer);
        if (manifestScene.imageSha256 && baselineSha !== manifestScene.imageSha256) {
          entry.failures = [{ check: 'baseline', reason: 'image-sha256-mismatch', expected: manifestScene.imageSha256, actual: baselineSha }];
          summary.scenes.push(entry);
          continue;
        }

        // Determinism guards: the frame must be the same tick and size.
        if (manifestScene.tick !== null && manifestScene.tick !== undefined && capture.tick !== manifestScene.tick) {
          failures.push({
            check: 'freeze',
            reason: 'tick-mismatch',
            baseline: manifestScene.tick,
            current: capture.tick
          });
        }
        if (capture.width !== manifestScene.width || capture.height !== manifestScene.height) {
          failures.push({
            check: 'dimensions',
            reason: 'size-mismatch',
            baseline: { width: manifestScene.width, height: manifestScene.height },
            current: { width: capture.width, height: capture.height }
          });
        }

        const currentUrl = `data:image/png;base64,${capture.buffer.toString('base64')}`;
        const baselineUrl = `data:image/png;base64,${baselineBuffer.toString('base64')}`;
        const diffResult = await diffImages(diff, baselineUrl, currentUrl);

        if (diffResult.error) {
          failures.push({
            check: 'pixels',
            error: diffResult.error,
            baseline: diffResult.baseline,
            current: diffResult.current
          });
          entry.failures = failures;
          summary.scenes.push(entry);
          continue;
        }

        if (diffResult.changedPct > THRESHOLDS.changedPixelsPct) {
          failures.push({
            check: 'pixels',
            reason: 'changed-pct',
            value: roundMetric(diffResult.changedPct),
            limit: THRESHOLDS.changedPixelsPct
          });
        }
        if (diffResult.meanDelta > THRESHOLDS.meanDelta) {
          failures.push({
            check: 'pixels',
            reason: 'mean-delta',
            value: roundMetric(diffResult.meanDelta),
            limit: THRESHOLDS.meanDelta
          });
        }

        const fingerprint = compareFingerprints(manifestScene.fingerprint, diffResult.fingerprint);
        if (!fingerprint.ok) {
          failures.push({
            check: 'fingerprint',
            reason: fingerprint.reason || 'drift',
            value: fingerprint.meanDelta ?? null,
            limit: THRESHOLDS.fingerprintMeanDelta
          });
        }

        const currentSha = sha256(capture.buffer);
        entry.ok = failures.length === 0;
        entry.failures = failures;
        entry.image = manifestScene.image;
        entry.imageBytes = capture.buffer.length;
        entry.baselineImageBytes = baselineBuffer.length;
        entry.imageSha256 = currentSha;
        entry.baselineImageSha256 = baselineSha;
        entry.identical = currentSha === baselineSha;
        entry.tick = capture.tick;
        entry.baselineTick = manifestScene.tick;
        entry.virtualTimeMs = capture.virtualTimeMs;
        entry.frameSync = capture.flush;
        entry.pixels = {
          width: diffResult.width,
          height: diffResult.height,
          totalPixels: diffResult.totalPixels,
          changedPixels: diffResult.changedPixels,
          changedPct: roundMetric(diffResult.changedPct),
          meanDelta: roundMetric(diffResult.meanDelta),
          maxDelta: diffResult.maxDelta
        };
        entry.fingerprint = {
          meanDelta: fingerprint.meanDelta ?? null,
          maxDelta: fingerprint.maxDelta ?? null,
          baselineMeanLuma: manifestScene.fingerprint?.meanLuma ?? null,
          currentMeanLuma: diffResult.fingerprint.meanLuma
        };
        summary.scenes.push(entry);
      }

      summary.failureCount = summary.scenes.filter((scene) => !scene.ok).length;
      summary.ok = summary.scenes.length > 0
        && summary.failureCount === 0
        && summary.exceptions.length === 0;
    }
  } catch (error) {
    summary.ok = false;
    summary.fatalError = String(error?.stack || error?.message || error).slice(0, 6000);
    log(`\nFATAL: ${error?.message || error}`);
  } finally {
    summary.durationMs = Date.now() - started;

    if (diffCdp) {
      try { diffCdp.close(); } catch {}
    }
    if (diffTarget?.id) {
      await fetch(`http://127.0.0.1:${chrome?.port}/json/close/${diffTarget.id}`).catch(() => {});
    }
    if (cdp) {
      try { cdp.close(); } catch {}
    }

    if (chrome?.child && chrome.child.exitCode === null) {
      try { chrome.child.kill('SIGTERM'); } catch {}
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          try { chrome.child.kill('SIGKILL'); } catch {}
          resolve();
        }, 2000);
        chrome.child.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
      });
      summary.cleanup.chromeStopped = true;
    }
    if (chrome?.stderr) {
      summary.chromeStderrTail = chrome.stderr().slice(-2000);
    }

    if (server) {
      try {
        server.closeAllConnections?.();
        await new Promise((resolve) => server.close(resolve));
        summary.cleanup.serverClosed = true;
      } catch (error) {
        summary.cleanup.serverError = String(error?.message || error);
      }
    }

    if (userDataDir) {
      try {
        await rm(userDataDir, { recursive: true, force: true, maxRetries: 3 });
        summary.cleanup.profileRemoved = true;
      } catch (error) {
        summary.cleanup.profileRemovalError = String(error?.message || error);
      }
    }

    // stdout is reserved for the machine-readable summary.
    console.log(JSON.stringify(summary, null, 2));
  }

  if (!summary.ok) process.exitCode = 1;
}

if (HELP) {
  console.log(`Something in the Static deterministic canvas visual-regression harness

Usage:
  node scripts/canvas-visual.mjs            Compare current canvas captures to tests/canvas-baseline/
  node scripts/canvas-visual.mjs --update   Write/refresh PNG baselines and tests/canvas-baselines.json
  CHROME_BIN=/path/to/chrome node scripts/canvas-visual.mjs

Scenes (canvas bitmap only, captured via canvas.toDataURL):
  desktop-room         1440x900,  fixed Baby I companion
  desktop-expedition   1440x900,  floor-1 rogue-lite dungeon spawn room
  mobile-room          390x844,   fixed Baby I companion

Freeze method:
  CDP Emulation.setVirtualTimePolicy (pauseIfNetworkFetchesPending boot budget
  ${BOOT_BUDGET_MS}ms -> advance to an absolute ${TICK_MS}ms animation tick -> pause),
  fixed Date, seeded PRNG, prefers-reduced-motion, pinned battery, PeerJS blocked.

Thresholds:
  changed pixels > ${THRESHOLDS.changedPixelsPct}% (per-pixel max RGB delta > ${THRESHOLDS.pixelDelta})
  mean delta > ${THRESHOLDS.meanDelta}/255
  fingerprint mean luma delta > ${THRESHOLDS.fingerprintMeanDelta}
  animation tick index must match the baseline exactly
`);
  process.exit(0);
}

main().catch((error) => {
  log(error);
  console.log(JSON.stringify({
    ok: false,
    fatalError: String(error?.stack || error?.message || error)
  }, null, 2));
  process.exit(1);
});
