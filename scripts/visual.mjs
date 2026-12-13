#!/usr/bin/env node
/**
 * Something in the Static - dependency-free visual regression harness.
 *
 * WHAT IT DOES
 *   Builds the app with Vite, serves dist/ from Node's http module on an
 *   ephemeral 127.0.0.1 port, launches headless Chrome with the DevTools
 *   protocol enabled, and drives the real UI with a tiny hand-written CDP
 *   client (global WebSocket + fetch, no Playwright/Puppeteer/npm installs).
 *
 *   For every scene it captures two images:
 *     1. <scene>.png      - the reference screenshot (habitat canvas visible)
 *     2. <scene>.hud.png  - the same scene with canvas#lcdCanvas hidden
 *
 *   Pixel comparison uses (2). The canvas is a continuously animating
 *   requestAnimationFrame surface, so masking it is the only way to keep the
 *   comparison meaningful without weakening the HUD/DOM threshold. The full
 *   screenshot is kept as the human-reviewable artifact.
 *
 * USAGE
 *   node scripts/visual.mjs            # compare against tests/visual-baseline/
 *   node scripts/visual.mjs --update   # write/refresh baselines + manifest
 *   CHROME_BIN=/path/to/chrome node scripts/visual.mjs
 *
 * The machine-readable JSON summary is written to stdout; progress and
 * diagnostics go to stderr. Exit code is non-zero when a comparison fails.
 *
 * DETERMINISM
 *   - Chrome runs with TZ=UTC and the page's Date is frozen at a fixed epoch
 *     before any app module executes (Page.addScriptToEvaluateOnNewDocument).
 *   - localStorage is seeded with a fixed Baby I companion fixture, so no RNG
 *     or real elapsed time enters the rendered state.
 *   - Emulation.setEmulatedMedia advertises prefers-reduced-motion: reduce and
 *     an injected style disables CSS animations/transitions.
 *   - The harness waits for document.fonts.ready, a stable layout, and for the
 *     toast banner to be hidden before every capture.
 *
 * This file intentionally has no package.json dependency. It mirrors the
 * bootstrap of scripts/e2e.mjs (which it does not modify).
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
const BASELINE_DIR = path.join(ROOT, 'tests/visual-baseline');
const MANIFEST_PATH = path.join(ROOT, 'tests/visual-baselines.json');
const UPDATE = process.argv.includes('--update');
const HELP = process.argv.includes('--help') || process.argv.includes('-h');

// Fixed UTC wall clock: 2026-06-15T12:00:00Z. TZ=UTC makes getHours() === 12
// (DAY circadian phase) on every machine, not just this one.
const FIXED_CLOCK = Date.UTC(2026, 5, 15, 12, 0, 0);

// Documented comparison thresholds. See docs/phase3-visual-report.md.
const THRESHOLDS = {
  // A pixel counts as "changed" when its largest RGB channel delta exceeds this.
  pixelDelta: 12,
  // Fail when more than this percentage of compared pixels changed.
  changedPixelsPct: 2.5,
  // Fail when the mean per-pixel RGB delta (0..255) exceeds this.
  meanDelta: 8,
  // Fail when a required HUD box moves/resizes by more than this many CSS px.
  layoutShiftPx: 2,
  // Fail when the 16x16 grayscale perceptual fingerprint drifts by more than
  // this many average luma levels. Masked images should normally score 0.
  fingerprintMeanDelta: 3
};

const VIEWPORTS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  mobile: { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }
};

// These are the boxes the task explicitly requires us to gate on. The rest are
// used as additional screenshot masks/reporting context.
const REQUIRED_LAYOUT = [
  '.hud-top-bar',
  '.hud-dock',
  '#hudPanelDrawer',
  '#habitatTelemetryRail'
];
const MASK_SELECTORS = [
  ...REQUIRED_LAYOUT,
  '.habitat-log-rail',
  '.hud-bottom-controls',
  '#habitatCompanionCard'
];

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
// Fixed companion fixture
// ---------------------------------------------------------------------------
// Baby I (Puffil) mid-epoch. Values are intentionally hand-picked so the
// CARE drawer and EVOLVE requirements render non-empty, stable progress bars.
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
    for (const cb of callbacks) {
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

async function poll(cdp, expression, timeoutMs = 5000, intervalMs = 100) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if (await evaluate(cdp, expression)) return true;
    } catch {
      // The document may be swapping during navigation; retry until deadline.
    }
    await sleep(intervalMs);
  }
  return false;
}

async function waitFor(cdp, expression, label, timeoutMs = 8000, intervalMs = 100) {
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
// Page bootstrap (runs before app modules)
// ---------------------------------------------------------------------------
function buildSeedScript() {
  const fixedClock = FIXED_CLOCK;
  const pet = JSON.stringify(FIXED_PET);
  return `(() => {
  try {
    // Freeze wall-clock time for deterministic epochs, timestamps, circadian
    // phase, and log lines. Timers and performance.now() stay real.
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

    // Deterministic PRNG for the few UI bits that call Math.random() (for
    // example the P2P short code and canvas decorative particles).
    let prngState = 0x9e3779b9;
    Math.random = function seededRandom() {
      prngState = (prngState + 0x6d2b79f5) | 0;
      let t = Math.imul(prngState ^ (prngState >>> 15), 1 | prngState);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    // PeerJS opens a WebSocket to its cloud broker and rewrites the PRONG
    // button when it becomes ready. That is a network/timing dependency the
    // visual suite does not cover, so fail that socket deterministically and
    // leave the button in its initial "🔗 PRONG" state.
    const RealWebSocket = window.WebSocket;
    window.WebSocket = new Proxy(RealWebSocket, {
      construct(target, args) {
        const url = String(args?.[0] ?? '');
        if (/peerjs/i.test(url)) {
          throw new DOMException('P2P broker disabled for visual harness', 'SecurityError');
        }
        return new target(...args);
      }
    });

    // Battery Status API in headless Chrome can report host-dependent values.
    // Pin it to a fully charged, not-charging battery so the symbiosis buff
    // (which would accelerate the epoch every 15s) never activates.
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
      localStorage.removeItem('AETHERIA_SAVE');
      localStorage.removeItem('AETHERIA_SAVE_SIG');
    }
  } catch (error) {
    console.error('[visual] seed failed', error);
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

const CANVAS_MASK_CSS = `
canvas#lcdCanvas { visibility: hidden !important; }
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

async function removeStyle(cdp, id) {
  await evaluate(cdp, `(() => {
    document.getElementById(${JSON.stringify(id)})?.remove();
    return true;
  })()`);
}

// ---------------------------------------------------------------------------
// HUD geometry + capture
// ---------------------------------------------------------------------------
const READ_LAYOUT_EXPRESSION = `(() => {
  const selectors = ${JSON.stringify([...new Set([...REQUIRED_LAYOUT, ...MASK_SELECTORS])])};
  const out = {};
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (!el) { out[selector] = null; continue; }
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const hidden = style.display === 'none' || style.visibility === 'hidden';
    out[selector] = {
      display: style.display,
      visibility: style.visibility,
      hidden,
      left: Math.round(rect.left * 100) / 100,
      top: Math.round(rect.top * 100) / 100,
      right: Math.round(rect.right * 100) / 100,
      bottom: Math.round(rect.bottom * 100) / 100,
      width: Math.round(rect.width * 100) / 100,
      height: Math.round(rect.height * 100) / 100
    };
  }
  return out;
})()`;

async function waitForStableLayout(cdp, label = 'layout') {
  const ok = await evaluate(cdp, `(async () => {
    await document.fonts.ready;
    const read = () => {
      const selectors = ${JSON.stringify([...new Set([...REQUIRED_LAYOUT, ...MASK_SELECTORS])])};
      return selectors.map((selector) => {
        const el = document.querySelector(selector);
        if (!el) return [selector, null];
        const style = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return [selector, style.display, style.visibility,
          Math.round(r.left * 100) / 100, Math.round(r.top * 100) / 100,
          Math.round(r.width * 100) / 100, Math.round(r.height * 100) / 100];
      });
    };
    const nextFrame = () => new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)));
    let previous = JSON.stringify(read());
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await nextFrame();
      const current = JSON.stringify(read());
      if (current === previous) return true;
      previous = current;
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    return false;
  })()`, 15000);
  if (!ok) throw new Error(`Layout did not stabilize for ${label}`);
}

async function waitForToasts(cdp) {
  await poll(cdp, `(() => {
    const toast = document.getElementById('hudToast');
    return !toast || !toast.classList.contains('show');
  })()`, 7000, 100);
}

function pngDimensions(buffer) {
  if (buffer.readUInt32BE(0) !== 0x89504e47 || buffer.readUInt32BE(4) !== 0x0d0a1a0a) {
    throw new Error('Capture is not a PNG');
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function captureScreenshot(cdp, viewport, name) {
  await waitForToasts(cdp);
  await waitForStableLayout(cdp, name);

  const layout = await evaluate(cdp, READ_LAYOUT_EXPRESSION);
  const full = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: false
  }, 30000);
  const fullBuffer = Buffer.from(full.data, 'base64');
  const fullSize = pngDimensions(fullBuffer);
  if (fullSize.width !== viewport.width || fullSize.height !== viewport.height) {
    throw new Error(
      `${name}: screenshot is ${fullSize.width}x${fullSize.height}, expected ${viewport.width}x${viewport.height}`
    );
  }

  // Capture the HUD-only image used for pixel comparison.
  await injectStyle(cdp, 'visual-canvas-mask', CANVAS_MASK_CSS);
  await evaluate(cdp, `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
  const hud = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: false
  }, 30000);
  const hudBuffer = Buffer.from(hud.data, 'base64');
  await removeStyle(cdp, 'visual-canvas-mask');

  const hudSize = pngDimensions(hudBuffer);
  if (hudSize.width !== viewport.width || hudSize.height !== viewport.height) {
    throw new Error(
      `${name}: canvas-masked screenshot is ${hudSize.width}x${hudSize.height}, expected ${viewport.width}x${viewport.height}`
    );
  }

  return {
    name,
    viewport,
    layout,
    fullBuffer,
    hudBuffer,
    masks: buildMasks(layout, viewport)
  };
}

function buildMasks(layout, viewport) {
  const masks = [];
  for (const selector of MASK_SELECTORS) {
    const box = layout?.[selector];
    if (!box || box.hidden) continue;
    const left = Math.max(0, Math.floor(box.left));
    const top = Math.max(0, Math.floor(box.top));
    const right = Math.min(viewport.width, Math.ceil(box.right));
    const bottom = Math.min(viewport.height, Math.ceil(box.bottom));
    if (right - left <= 0 || bottom - top <= 0) continue;
    masks.push({ selector, x: left, y: top, width: right - left, height: bottom - top });
  }
  return masks;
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
  const insideMask = (x, y, masks) => {
    for (const mask of masks) {
      if (x >= mask.x && x < mask.x + mask.width && y >= mask.y && y < mask.y + mask.height) return true;
    }
    return false;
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

async function diffImages(diffCdp, baselineDataUrl, currentDataUrl, masks) {
  const payload = {
    baseline: baselineDataUrl,
    current: currentDataUrl,
    masks,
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
    let hudPixels = 0;
    let hudChanged = 0;
    let hudDeltaSum = 0;
    let hudMaxDelta = 0;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = ((y * width) + x) * 4;
        const dr = Math.abs(basePixels[offset] - curPixels[offset]);
        const dg = Math.abs(basePixels[offset + 1] - curPixels[offset + 1]);
        const db = Math.abs(basePixels[offset + 2] - curPixels[offset + 2]);
        const pixelDelta = Math.max(dr, dg, db);
        const meanPixelDelta = (dr + dg + db) / 3;
        const changed = pixelDelta > payload.pixelThreshold;

        deltaSum += meanPixelDelta;
        if (pixelDelta > maxDelta) maxDelta = pixelDelta;
        if (changed) changedPixels += 1;

        if (insideMask(x, y, payload.masks)) {
          hudPixels += 1;
          hudDeltaSum += meanPixelDelta;
          if (pixelDelta > hudMaxDelta) hudMaxDelta = pixelDelta;
          if (changed) hudChanged += 1;
        }
      }
    }

    const totalPixels = width * height;
    const fingerprint = fingerprintImage(current, 16);
    return {
      width,
      height,
      totalPixels,
      changedPixels,
      changedPct: totalPixels ? (changedPixels / totalPixels) * 100 : 0,
      meanDelta: totalPixels ? deltaSum / totalPixels : 0,
      maxDelta,
      hud: {
        pixels: hudPixels,
        changedPixels: hudChanged,
        changedPct: hudPixels ? (hudChanged / hudPixels) * 100 : 0,
        meanDelta: hudPixels ? hudDeltaSum / hudPixels : 0,
        maxDelta: hudMaxDelta
      },
      fingerprint
    };
  })()`;
  return evaluate(diffCdp, expression, 120000);
}

function decodeFingerprint(fp) {
  if (!fp?.data) return null;
  return Buffer.from(fp.data, 'base64');
}

function compareFingerprints(baseFp, curFp) {
  const a = decodeFingerprint(baseFp);
  const b = decodeFingerprint(curFp);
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
    meanDelta: Math.round(mean * 1000) / 1000,
    maxDelta: max
  };
}

// ---------------------------------------------------------------------------
// Scene flow
// ---------------------------------------------------------------------------
async function waitForBoot(cdp, timeoutMs = 20000) {
  await waitFor(
    cdp,
    `document.querySelector('#app[data-booted="true"]') !== null && window.__visualPreReload !== true`,
    'app boot marker (#app[data-booted="true"])',
    timeoutMs,
    100
  );
}

async function dismissTutorial(cdp) {
  const appeared = await poll(cdp, `document.querySelector('#tutorialBackdrop') !== null`, 4000, 100);
  if (!appeared) return { present: false, dismissed: false };
  await click(cdp, '#btnTutorialSkip', 'tutorial CLOSE button');
  await waitFor(cdp, `document.querySelector('#tutorialBackdrop') === null`, 'tutorial dismissal', 4000, 50);
  return { present: true, dismissed: true };
}

async function ensureHatched(cdp) {
  const stage = await evaluate(cdp, `Number(window.pet?.species?.stageLevel ?? -1)`);
  if (stage !== 0) return { hatched: false, stage };

  // The default fixture starts at Baby I. This fallback keeps the harness
  // usable if the fixture is changed to an egg: SYSTEM -> +2 Hours grants the
  // 25 warmth/steps needed by the hatch branch, then ASCEND NOW evolves.
  await click(cdp, '#dockBtnSystem', 'SYSTEM dock button');
  await waitFor(cdp, `document.querySelector('#hudPanelDrawer.open') !== null`, 'SYSTEM drawer', 5000, 100);
  const clicked = await evaluate(cdp, `(() => {
    const cards = [...document.querySelectorAll('#hudPanelDrawer [data-menu-idx]')];
    const target = cards.find((el) => /Fast-Forward \\(\\+2 Hours\\)/i.test(el.textContent || ''));
    if (!target) return false;
    target.click();
    return true;
  })()`);
  if (!clicked) throw new Error('SYSTEM menu did not expose the +2 Hours fast-forward card');
  await waitFor(cdp, `document.getElementById('btnDomEvolveNow') !== null`, 'hatch CTA', 8000, 100);
  await click(cdp, '#btnDomEvolveNow', 'hatch CTA');
  await waitFor(cdp, `window.pet?.species?.stageLevel === 1`, 'companion hatch', 8000, 50);
  await evaluate(cdp, `(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return true;
  })()`);
  await waitFor(
    cdp,
    `(() => { const card = document.getElementById('habitatCompanionCard'); return card && getComputedStyle(card).display !== 'none'; })()`,
    'return from hatch ceremony',
    5000,
    50
  );
  return { hatched: true, stage: 1 };
}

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

async function preparePage(cdp, viewport) {
  await cdp.send('Page.bringToFront').catch(() => {});
  await setViewport(cdp, viewport);
  await cdp.send('Emulation.setEmulatedMedia', {
    media: 'screen',
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  }).catch(() => {});
  await waitForBoot(cdp);
  const tutorial = await dismissTutorial(cdp);
  await injectStyle(cdp, 'visual-disable-motion', DISABLE_MOTION_CSS);
  await waitForStableLayout(cdp, 'page ready');
  return { tutorial };
}

async function captureDesktopScenes(cdp, baseUrl) {
  await setViewport(cdp, VIEWPORTS.desktop);
  await cdp.send('Emulation.setEmulatedMedia', {
    media: 'screen',
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  }).catch(() => {});
  await evaluate(cdp, 'window.__visualPreReload = true; true').catch(() => {});
  await cdp.send('Page.navigate', { url: baseUrl });
  const ready = await preparePage(cdp, VIEWPORTS.desktop);

  const hatch = await ensureHatched(cdp);
  await injectStyle(cdp, 'visual-disable-motion', DISABLE_MOTION_CSS);
  await waitForStableLayout(cdp, 'room');

  const captures = [];
  captures.push({
    scene: 'desktop-room',
    description: 'Desktop room, tutorial dismissed',
    ...(await captureScreenshot(cdp, VIEWPORTS.desktop, 'desktop-room'))
  });

  await click(cdp, '#dockBtnCare', 'CARE dock button');
  await waitFor(cdp, `document.querySelector('#hudPanelDrawer.open') !== null`, 'CARE drawer open', 5000, 100);
  await waitFor(
    cdp,
    `(document.querySelector('#hudPanelDrawer')?.textContent || '').includes('SANCTUARY CARE')`,
    'CARE drawer content',
    5000,
    100
  );
  captures.push({
    scene: 'desktop-care',
    description: 'Desktop CARE drawer open',
    ...(await captureScreenshot(cdp, VIEWPORTS.desktop, 'desktop-care'))
  });

  await click(cdp, '#drawerCloseBtn', 'drawer close button');
  await waitFor(cdp, `document.querySelector('#hudPanelDrawer.open') === null`, 'drawer close', 4000, 50);
  await click(cdp, '#dockBtnEvolve', 'EVOLVE dock button');
  await waitFor(cdp, `document.querySelector('#hudPanelDrawer.open') !== null`, 'EVOLVE drawer open', 5000, 100);
  await waitFor(
    cdp,
    `(document.querySelector('#hudPanelDrawer')?.textContent || '').includes('EVOLUTION WEB')`,
    'EVOLVE tree content',
    5000,
    100
  );
  const branchCount = await evaluate(
    cdp,
    `document.querySelectorAll('#hudPanelDrawer [data-branch-idx]').length`
  );
  if (branchCount < 1) throw new Error('EVOLVE drawer rendered no branch cards');
  captures.push({
    scene: 'desktop-evolve',
    description: 'Desktop EVOLVE tree open',
    branchCount,
    ...(await captureScreenshot(cdp, VIEWPORTS.desktop, 'desktop-evolve'))
  });

  return { captures, ready, hatch, branchCount };
}

async function captureMobileScene(cdp, baseUrl) {
  await setViewport(cdp, VIEWPORTS.mobile);
  await evaluate(cdp, 'window.__visualPreReload = true; true').catch(() => {});
  await cdp.send('Page.navigate', { url: baseUrl });
  const ready = await preparePage(cdp, VIEWPORTS.mobile);
  await waitForStableLayout(cdp, 'mobile room');
  const capture = {
    scene: 'mobile-room',
    description: 'Mobile 390x844 room',
    ...(await captureScreenshot(cdp, VIEWPORTS.mobile, 'mobile-room'))
  };
  return { capture, ready };
}

// ---------------------------------------------------------------------------
// Manifest + comparison
// ---------------------------------------------------------------------------
function serializeScene(capture, extra = {}) {
  const fullSha = sha256(capture.fullBuffer);
  const hudSha = sha256(capture.hudBuffer);
  return {
    scene: capture.scene,
    description: extra.description || capture.scene,
    viewport: capture.viewport,
    image: `${capture.scene}.png`,
    imageSha256: fullSha,
    imageBytes: capture.fullBuffer.length,
    maskedImage: `${capture.scene}.hud.png`,
    maskedImageSha256: hudSha,
    maskedImageBytes: capture.hudBuffer.length,
    canvasMasked: true,
    layout: capture.layout,
    masks: capture.masks,
    ...extra
  };
}

function layoutDifferences(baseline, current) {
  const failures = [];
  for (const selector of REQUIRED_LAYOUT) {
    const base = baseline?.[selector];
    const cur = current?.[selector];
    if (!base || !cur) {
      failures.push({ selector, reason: 'missing-box' });
      continue;
    }
    if (base.display !== cur.display) {
      failures.push({ selector, reason: 'display-changed', baseline: base.display, current: cur.display });
      continue;
    }
    for (const key of ['left', 'top', 'width', 'height']) {
      const delta = Math.abs((base[key] ?? 0) - (cur[key] ?? 0));
      if (delta > THRESHOLDS.layoutShiftPx) {
        failures.push({ selector, reason: `${key}-shift`, delta: Math.round(delta * 100) / 100, baseline: base[key], current: cur[key] });
      }
    }
  }
  return failures;
}

function roundMetric(value, digits = 4) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function compareScene(manifestScene, capture, diffCdp) {
  const failures = [];
  const baselineBuffer = manifestScene.__baselineBuffer;

  const layoutFailures = layoutDifferences(manifestScene.layout, capture.layout);
  if (layoutFailures.length) {
    failures.push({ check: 'layout', failures: layoutFailures });
  }

  const baselineUrl = `data:image/png;base64,${baselineBuffer.toString('base64')}`;
  const currentUrl = `data:image/png;base64,${capture.hudBuffer.toString('base64')}`;
  return diffImages(diffCdp, baselineUrl, currentUrl, capture.masks).then((diff) => {
    if (diff.error) {
      failures.push({ check: 'pixels', error: diff.error, baseline: diff.baseline, current: diff.current });
      return { failures, diff: null, fingerprint: null };
    }

    if (diff.changedPct > THRESHOLDS.changedPixelsPct) {
      failures.push({
        check: 'pixels',
        region: 'full',
        reason: 'changed-pct',
        value: roundMetric(diff.changedPct),
        limit: THRESHOLDS.changedPixelsPct
      });
    }
    if (diff.meanDelta > THRESHOLDS.meanDelta) {
      failures.push({
        check: 'pixels',
        region: 'full',
        reason: 'mean-delta',
        value: roundMetric(diff.meanDelta),
        limit: THRESHOLDS.meanDelta
      });
    }
    if (diff.hud.changedPct > THRESHOLDS.changedPixelsPct) {
      failures.push({
        check: 'pixels',
        region: 'hud',
        reason: 'changed-pct',
        value: roundMetric(diff.hud.changedPct),
        limit: THRESHOLDS.changedPixelsPct
      });
    }
    if (diff.hud.meanDelta > THRESHOLDS.meanDelta) {
      failures.push({
        check: 'pixels',
        region: 'hud',
        reason: 'mean-delta',
        value: roundMetric(diff.hud.meanDelta),
        limit: THRESHOLDS.meanDelta
      });
    }

    const fingerprint = compareFingerprints(manifestScene.fingerprint, diff.fingerprint);
    if (!fingerprint.ok) {
      failures.push({
        check: 'fingerprint',
        reason: fingerprint.reason || 'drift',
        value: fingerprint.meanDelta ?? null,
        limit: THRESHOLDS.fingerprintMeanDelta
      });
    }

    return {
      failures,
      diff: {
        width: diff.width,
        height: diff.height,
        changedPixels: diff.changedPixels,
        changedPct: roundMetric(diff.changedPct),
        meanDelta: roundMetric(diff.meanDelta, 4),
        maxDelta: diff.maxDelta,
        hud: {
          pixels: diff.hud.pixels,
          changedPixels: diff.hud.changedPixels,
          changedPct: roundMetric(diff.hud.changedPct),
          meanDelta: roundMetric(diff.hud.meanDelta, 4),
          maxDelta: diff.hud.maxDelta
        }
      },
      fingerprint: {
        meanDelta: fingerprint.meanDelta ?? null,
        maxDelta: fingerprint.maxDelta ?? null,
        baselineMeanLuma: manifestScene.fingerprint?.meanLuma ?? null,
        currentMeanLuma: diff.fingerprint.meanLuma
      },
      currentFingerprint: diff.fingerprint
    };
  });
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
    baselines: {
      directory: path.relative(ROOT, BASELINE_DIR),
      manifest: path.relative(ROOT, MANIFEST_PATH)
    },
    scenes: [],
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
      throw new Error('No Chrome/Chromium binary found. Set CHROME_BIN to run the visual harness.');
    }
    summary.chromePath = chromePath;
    summary.node = process.version;
    summary.fixedClock = new Date(FIXED_CLOCK).toISOString();
    log(`Chrome: ${chromePath}`);

    log('Building app...');
    summary.build = buildApp();
    log(summary.build.split('\n').map((line) => `  ${line}`).join('\n'));

    server = await startServer();
    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}/`;
    summary.baseUrl = baseUrl;
    log(`Serving dist/ at ${baseUrl}`);

    userDataDir = await mkdtemp(path.join(tmpdir(), 'aetheria-visual-'));
    chrome = await launchChrome(chromePath, userDataDir);
    log(`Chrome DevTools on 127.0.0.1:${chrome.port}`);

    const target = await createPageTarget(chrome.port, 'about:blank');
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.open();
    const version = await cdp.send('Browser.getVersion').catch(() => null);
    summary.browser = version ? { product: version.product, revision: version.revision, protocolVersion: version.protocolVersion } : null;

    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Network.enable').catch(() => {});
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }).catch(() => {});
    await cdp.send('Network.setBlockedURLs', { urls: ['*peerjs*'] }).catch(() => {});
    await cdp.send('Emulation.setEmulatedMedia', {
      media: 'screen',
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
    }).catch(() => {});
    const seed = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: buildSeedScript()
    });
    summary.seedScriptId = seed.identifier;

    // A separate blank target decodes PNGs and computes diffs, keeping the app
    // page free of extra canvases/state. It is created lazily AFTER captures:
    // creating/focusing a second target makes the app tab hidden, which pauses
    // requestAnimationFrame in headless Chrome and stalls layout settling.
    let ensureDiffPage = async () => {
      if (diffCdp) return diffCdp;
      diffTarget = await createPageTarget(chrome.port, 'about:blank');
      diffCdp = new CDP(diffTarget.webSocketDebuggerUrl);
      await diffCdp.open();
      await diffCdp.send('Runtime.enable');
      return diffCdp;
    };

    log('\nCapturing desktop scenes...');
    const desktop = await captureDesktopScenes(cdp, baseUrl);
    summary.fixture = {
      species: 'puffil',
      stageLevel: 1,
      name: FIXED_PET.name,
      description: 'Fixed Baby I companion seeded into localStorage before boot'
    };
    summary.desktop = {
      tutorial: desktop.ready.tutorial,
      hatch: desktop.hatch,
      branchCount: desktop.branchCount
    };

    log('Capturing mobile scene...');
    const mobile = await captureMobileScene(cdp, baseUrl);
    summary.mobile = { tutorial: mobile.ready.tutorial };

    const captures = [...desktop.captures, mobile.capture];

    if (UPDATE) {
      await mkdir(BASELINE_DIR, { recursive: true });
      const scenes = [];
      for (const capture of captures) {
        const scene = serializeScene(capture, {
          description: capture.scene === 'mobile-room'
            ? 'Mobile 390x844 room'
            : capture.description
        });
        scene.fingerprint = await describeImage(await ensureDiffPage(), `data:image/png;base64,${capture.hudBuffer.toString('base64')}`)
          .then((info) => info.fingerprint);
        await writeFile(path.join(BASELINE_DIR, scene.image), capture.fullBuffer);
        await writeFile(path.join(BASELINE_DIR, scene.maskedImage), capture.hudBuffer);
        scenes.push(scene);
        summary.scenes.push({
          scene: scene.scene,
          ok: true,
          viewport: scene.viewport,
          image: scene.image,
          imageBytes: scene.imageBytes,
          maskedImage: scene.maskedImage,
          maskedImageBytes: scene.maskedImageBytes,
          fingerprintMeanLuma: scene.fingerprint.meanLuma
        });
        log(`  wrote ${scene.image} (${Math.round(scene.imageBytes / 1024)} KiB) and ${scene.maskedImage} (${Math.round(scene.maskedImageBytes / 1024)} KiB)`);
      }

      const manifest = {
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        generatedWith: {
          node: process.version,
          chrome: summary.browser?.product || chromePath,
          platform: `${process.platform}-${process.arch}`,
          timezone: 'UTC',
          fixedClock: summary.fixedClock,
          deviceScaleFactor: 1
        },
        fixture: summary.fixture,
        thresholds: THRESHOLDS,
        masking: {
          canvas: 'canvas#lcdCanvas is hidden with visibility:hidden for the *.hud.png comparison images',
          css: 'all CSS animations/transitions are disabled with an injected stylesheet',
          media: 'prefers-reduced-motion: reduce is emulated'
        },
        scenes
      };
      await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
      log(`Wrote ${path.relative(ROOT, MANIFEST_PATH)}`);
      summary.ok = true;
      summary.manifest = path.relative(ROOT, MANIFEST_PATH);
    } else {
      if (!existsSync(MANIFEST_PATH)) {
        throw new Error(`No baseline manifest at ${MANIFEST_PATH}. Run: node scripts/visual.mjs --update`);
      }
      const manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
      if (manifest.schemaVersion !== 1) {
        throw new Error(`Unsupported baseline schema version ${manifest.schemaVersion}`);
      }
      summary.baselineGeneratedAt = manifest.generatedAt;
      summary.baselineGeneratedWith = manifest.generatedWith;

      const capturesByName = new Map(captures.map((capture) => [capture.scene, capture]));
      const manifestByName = new Map((manifest.scenes || []).map((scene) => [scene.scene, scene]));
      const sceneNames = [...manifestByName.keys()];
      for (const capture of captures) {
        if (!manifestByName.has(capture.scene)) sceneNames.push(capture.scene);
      }

      for (const name of sceneNames) {
        const manifestScene = manifestByName.get(name);
        const capture = capturesByName.get(name);
        const entry = {
          scene: name,
          ok: false,
          viewport: capture?.viewport || manifestScene?.viewport || null
        };

        if (!manifestScene) {
          entry.failures = [{ check: 'baseline', reason: 'scene-missing-from-manifest' }];
          summary.scenes.push(entry);
          continue;
        }
        if (!capture) {
          entry.failures = [{ check: 'capture', reason: 'scene-not-captured' }];
          summary.scenes.push(entry);
          continue;
        }

        const baselinePath = path.join(BASELINE_DIR, manifestScene.maskedImage);
        if (!existsSync(baselinePath)) {
          entry.failures = [{ check: 'baseline', reason: 'masked-image-missing', file: manifestScene.maskedImage }];
          summary.scenes.push(entry);
          continue;
        }
        const buffer = await readFile(baselinePath);
        const actualSha = sha256(buffer);
        if (manifestScene.maskedImageSha256 && actualSha !== manifestScene.maskedImageSha256) {
          entry.failures = [{ check: 'baseline', reason: 'masked-image-sha256-mismatch' }];
          summary.scenes.push(entry);
          continue;
        }
        manifestScene.__baselineBuffer = buffer;

        const result = await compareScene(manifestScene, capture, await ensureDiffPage());
        entry.ok = result.failures.length === 0;
        entry.failures = result.failures;
        entry.pixels = result.diff;
        entry.fingerprint = result.fingerprint;
        entry.layout = Object.fromEntries(
          REQUIRED_LAYOUT.map((selector) => {
            const base = manifestScene.layout?.[selector];
            const cur = capture.layout?.[selector];
            const delta = {};
            if (base && cur) {
              for (const key of ['left', 'top', 'width', 'height']) {
                delta[key] = roundMetric(Math.abs((base[key] ?? 0) - (cur[key] ?? 0)), 2);
              }
            }
            return [selector, { baseline: base, current: cur, delta }];
          })
        );
        summary.scenes.push(entry);
      }

      summary.ok = summary.scenes.length > 0 && summary.scenes.every((scene) => scene.ok);
      if (!summary.ok) {
        summary.failureCount = summary.scenes.filter((scene) => !scene.ok).length;
      }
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

    console.log(JSON.stringify(summary, null, 2));
  }

  if (!summary.ok) process.exitCode = 1;
}

if (HELP) {
  console.log(`Something in the Static visual regression harness

Usage:
  node scripts/visual.mjs            Compare current captures to tests/visual-baseline/
  node scripts/visual.mjs --update   Write/refresh baselines and tests/visual-baselines.json
  CHROME_BIN=/path/to/chrome node scripts/visual.mjs

Thresholds:
  changed pixels > ${THRESHOLDS.changedPixelsPct}% (per-pixel max RGB delta > ${THRESHOLDS.pixelDelta})
  mean delta > ${THRESHOLDS.meanDelta}/255
  required HUD box shift > ${THRESHOLDS.layoutShiftPx}px
  fingerprint mean luma delta > ${THRESHOLDS.fingerprintMeanDelta}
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
