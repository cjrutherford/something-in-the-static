#!/usr/bin/env node
/**
 * Something in the Static — Phase 3 browser performance / long-save soak.
 *
 * What it does
 *   1. Builds dist/ with the local Vite binary.
 *   2. Serves dist/ from Node's http module on an ephemeral 127.0.0.1 port.
 *   3. Launches headless Chrome with remote debugging and talks to it over a
 *      hand-written CDP client using Node's built-in WebSocket.
 *   4. Boots the real app, dismisses the tutorial, runs a ~25s interaction
 *      soak (drawers + widget modes), forces thousands of evolution forecast
 *      evaluations, and lets the 15s simulation heartbeat run.
 *   5. Measures JS heap (Runtime.getHeapUsage) and page metrics
 *      (Performance.enable / Performance.getMetrics) before and after.
 *   6. Prints one compact JSON summary to stdout and exits non-zero on any
 *      budget/error violation. Progress output goes to stderr.
 *
 * Usage
 *   node scripts/soak.mjs
 *   CHROME_BIN=/path/to/chrome node scripts/soak.mjs
 *   SOAK_MS=30000 node scripts/soak.mjs
 *
 * This file intentionally has no package.json dependency. It mirrors the
 * dependency-free bootstrap in scripts/e2e.mjs and runs on Node 20+ (Node 22+
 * has WebSocket enabled by default; Node 20 needs --experimental-websocket).
 */
import { createServer } from 'node:http';
import { localStartFixture } from './local-start.mjs';
import { readFile, rm, stat, mkdtemp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST = path.join(ROOT, 'dist');
const VITE_BIN = path.join(ROOT, 'node_modules/vite/bin/vite.js');
const TMP_BASE = existsSync('/tmp/opencode') ? '/tmp/opencode' : tmpdir();

const SOAK_MS = clampInt(process.env.SOAK_MS, 25000, 15000, 45000);
const HEAP_GROWTH_BUDGET_BYTES = 12 * 1024 * 1024; // 12 MiB, see docs/phase3-performance-report.md
const MAX_FORECAST_BRANCHES = 7;
const FORECAST_ITERATIONS = 2000;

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
  '.aether': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function clampInt(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function fmtMiB(bytes) {
  return Number((bytes / 1024 / 1024).toFixed(3));
}

async function waitForExit(child, timeoutMs) {
  if (!child || child.exitCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve();
    }, timeoutMs);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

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

// ---------------------------------------------------------------------------
// Build + static server (same contract as scripts/e2e.mjs)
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
  return (result.stdout || '').trim().split('\n').slice(-4).join('\n');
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

        // SPA fallback for navigation routes. Missing assets still 404 so a
        // broken bundle fails loudly instead of silently serving index.html.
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
          'Cache-Control': 'no-store',
          'Service-Worker-Allowed': '/'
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
// Minimal CDP client over Node's built-in global WebSocket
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
        console.error('CDP message handling failed:', error?.message || error);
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
        console.error(`CDP listener for ${message.method} threw:`, error?.message || error);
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

// ---------------------------------------------------------------------------
// Chrome launch / page target
// ---------------------------------------------------------------------------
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
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1280,900',
    '--remote-debugging-port=0',
    '--remote-allow-origins=*',
    // Keep timers/rAF awake in headless so the real 15s heartbeat runs.
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    // More accurate heap numbers and an explicit GC handle for stable deltas.
    '--enable-precise-memory-info',
    '--js-flags=--expose-gc',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ];

  const child = spawn(chromePath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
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
// Error classification
// ---------------------------------------------------------------------------
// The app intentionally probes navigator.vibrate and can attempt a PeerJS
// signalling connection in offline CI. Both produce browser-level noise that
// is not a product regression, so they are counted but ignored for failure.
function isKnownNoise(text, url = '') {
  const haystack = `${text || ''} ${url || ''}`;
  if (/vibrate/i.test(haystack)) return true;
  if (/peerjs/i.test(haystack)) return true;
  if (/0\.peerjs\.com/i.test(haystack)) return true;
  if (/net::ERR_(NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|CONNECTION_REFUSED)/i.test(haystack) && /peer/i.test(haystack)) {
    return true;
  }
  return false;
}

function formatConsoleArgs(args = []) {
  return args.map((arg) => {
    if (arg?.value !== undefined) return String(arg.value);
    if (arg?.description) return String(arg.description);
    if (arg?.unserializableValue) return String(arg.unserializableValue);
    return arg?.type || 'unknown';
  }).join(' ');
}

// ---------------------------------------------------------------------------
// Page helper
// ---------------------------------------------------------------------------
class Page {
  constructor(cdp) {
    this.cdp = cdp;
    this.exceptions = [];
    this.consoleErrors = [];
    this.ignoredNoise = [];
  }

  installCollectors() {
    this.cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
      const description = exceptionDetails?.exception?.description
        || exceptionDetails?.exception?.value
        || exceptionDetails?.text
        || 'Unknown runtime exception';
      const entry = {
        text: String(description).slice(0, 2000),
        url: exceptionDetails?.url || null,
        line: exceptionDetails?.lineNumber ?? null,
        column: exceptionDetails?.columnNumber ?? null
      };
      if (isKnownNoise(entry.text, entry.url || '')) {
        this.ignoredNoise.push({ kind: 'exception', ...entry });
      } else {
        this.exceptions.push(entry);
      }
    });

    this.cdp.on('Runtime.consoleAPICalled', ({ type, args }) => {
      if (type !== 'error') return;
      const text = formatConsoleArgs(args);
      if (isKnownNoise(text)) {
        this.ignoredNoise.push({ kind: 'console', text: text.slice(0, 1000) });
      } else {
        this.consoleErrors.push({ source: 'console', text: text.slice(0, 1000) });
      }
    });

    this.cdp.on('Log.entryAdded', ({ entry }) => {
      if (entry?.level !== 'error') return;
      const text = String(entry.text || '').slice(0, 1000);
      const url = entry.url || null;
      if (isKnownNoise(text, url || '')) {
        this.ignoredNoise.push({ kind: 'log', text, url });
      } else {
        this.consoleErrors.push({
          source: entry.source || 'log',
          text,
          url,
          line: entry.lineNumber ?? null
        });
      }
    });
  }

  async evaluate(expression, { timeout = 20000 } = {}) {
    const response = await this.cdp.send('Runtime.evaluate', {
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
      throw new Error(String(text).slice(0, 1500));
    }
    return response.result?.value;
  }

  async poll(expression, timeoutMs = 5000, intervalMs = 80) {
    const deadline = Date.now() + timeoutMs;
    let lastError = null;
    while (Date.now() < deadline) {
      try {
        const value = await this.evaluate(expression);
        if (value) return true;
        lastError = null;
      } catch (error) {
        lastError = error;
      }
      await sleep(intervalMs);
    }
    if (lastError) {
      throw new Error(`Timed out after ${timeoutMs}ms polling ${expression}\nLast error: ${lastError.message}`);
    }
    return false;
  }

  async waitFor(expression, label, timeoutMs = 5000, intervalMs = 80) {
    const ok = await this.poll(expression, timeoutMs, intervalMs);
    if (!ok) throw new Error(`Timed out waiting for ${label} (${timeoutMs}ms): ${expression}`);
  }

  async click(selector, label = selector) {
    const clicked = await this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.click();
      return true;
    })()`);
    if (!clicked) throw new Error(`Could not click ${label}: selector not found (${selector})`);
  }

  async waitForBoot(timeoutMs = 20000) {
    await this.waitFor(
      `document.querySelector('#app[data-booted="true"]') !== null && window.__soakPreReload !== true`,
      'app boot marker (#app[data-booted="true"])',
      timeoutMs,
      100
    );
  }

  async reload() {
    await this.evaluate('window.__soakPreReload = true; true').catch(() => {});
    await this.cdp.send('Page.reload', { ignoreCache: true });
  }
}

// ---------------------------------------------------------------------------
// Measurement helpers
// ---------------------------------------------------------------------------
async function collectGarbage(page) {
  await page.cdp.send('HeapProfiler.enable').catch(() => {});
  await page.cdp.send('HeapProfiler.collectGarbage').catch(() => {});
  await page.evaluate('typeof gc === "function" ? (gc(), true) : false').catch(() => {});
  await sleep(120);
  await page.cdp.send('HeapProfiler.collectGarbage').catch(() => {});
  await sleep(80);
}

async function measureHeap(page) {
  const usage = await page.cdp.send('Runtime.getHeapUsage');
  return {
    usedBytes: usage.usedSize,
    totalBytes: usage.totalSize,
    embedderHeapUsedBytes: usage.embedderHeapUsedSize ?? 0,
    backingStorageBytes: usage.backingStorageSize ?? 0,
    usedMiB: fmtMiB(usage.usedSize),
    totalMiB: fmtMiB(usage.totalSize)
  };
}

async function measurePerformance(page) {
  const { metrics = [] } = await page.cdp.send('Performance.getMetrics');
  return Object.fromEntries(metrics.map((metric) => [metric.name, metric.value]));
}

function metricDelta(before, after, name) {
  const a = Number(before?.[name] ?? 0);
  const b = Number(after?.[name] ?? 0);
  return Number((b - a).toFixed(3));
}

async function snapshotVitals(page) {
  return page.evaluate(`(() => {
    const pet = window.pet;
    if (!pet) return { error: 'window.pet is missing' };
    const numericFields = [
      'hp', 'maxHp', 'energy', 'maxEnergy', 'satiety', 'maxSatiety',
      'happiness', 'maxHappiness', 'discipline', 'weight', 'careMistakes',
      'poopCount', 'ageDays', 'atk', 'def', 'spd', 'spi'
    ];
    const values = {};
    const nonFinite = [];
    const outOfRange = [];
    const bounds = {
      satiety: [0, 'maxSatiety'],
      energy: [0, 'maxEnergy'],
      happiness: [0, 'maxHappiness'],
      hp: [0, 'maxHp'],
      discipline: [0, 100],
      weight: [0, 10000],
      careMistakes: [0, 1000],
      poopCount: [0, 4]
    };
    for (const field of numericFields) {
      const n = Number(pet[field]);
      values[field] = Number.isFinite(n) ? n : String(pet[field]);
      if (!Number.isFinite(n)) nonFinite.push(field);
    }
    for (const [field, [min, maxField]] of Object.entries(bounds)) {
      const n = Number(pet[field]);
      const max = typeof maxField === 'number' ? maxField : Number(pet[maxField]);
      if (Number.isFinite(n) && (n < min || n > max)) {
        outOfRange.push({ field, value: n, min, max });
      }
    }
    const forecast = pet.getEvolutionForecast();
    return {
      speciesId: pet.speciesId,
      speciesName: pet.species?.name || null,
      stageLevel: pet.species?.stageLevel ?? null,
      isDead: Boolean(pet.isDead),
      isSick: Boolean(pet.isSick),
      lastSimTimestamp: pet.lastSimTimestamp,
      values,
      nonFinite,
      outOfRange,
      forecast: {
        branchCount: forecast.branches?.length ?? null,
        epochProgressPct: forecast.epochProgressPct,
        canEvolveNow: forecast.canEvolveNow
      }
    };
  })()`);
}

async function runForecastProbe(page) {
  return page.evaluate(`(() => {
    const livePet = window.pet;
    const Ctor = livePet?.constructor;
    if (!Ctor) return { error: 'window.pet.constructor is missing' };

    const ids = ['puffil', 'droplette', 'ignisrex'];
    const species = [];

    for (const speciesId of ids) {
      // Build a real Pet so the forecast traverses the same fields a save
      // would have after weeks of play. This constructor writes to the
      // ephemeral profile's localStorage, not to window.pet.
      const probe = new Ctor();
      probe.speciesId = speciesId;
      probe.stageStartedTimestamp = Date.now() - (20 * 24 * 60 * 60 * 1000);
      probe.careAccelerationMs = 0;
      probe.careMistakes = 0;
      probe.weight = 30;
      probe.dietMeat = 6;
      probe.dietSnack = 2;
      probe.trainingsCount = 20;
      probe.battlesWon = 10;
      probe.stepsWalked = 300;
      probe.nurseryGamesPlayed = 4;
      probe.lullabiesSung = 3;
      probe.crawlsCompleted = 3;
      probe.targetDrillsHit = 8;
      probe.sparringMatchesWon = 5;

      const first = probe.getEvolutionForecast();
      const firstCount = first.branches.length;
      const firstTargets = first.branches.map((b) => b.targetId).join(',');
      for (let i = 0; i < ${FORECAST_ITERATIONS}; i++) probe.getEvolutionForecast();
      const last = probe.getEvolutionForecast();

      species.push({
        speciesId,
        first: firstCount,
        last: last.branches.length,
        stable: firstCount === last.branches.length && first.branches.length === last.branches.length,
        targetsStable: firstTargets === last.branches.map((b) => b.targetId).join(','),
        branchCount: last.branches.length
      });
    }

    const liveFirst = livePet.getEvolutionForecast();
    const liveFirstCount = liveFirst.branches.length;
    const liveTargets = liveFirst.branches.map((b) => b.targetId).join(',');
    for (let i = 0; i < ${FORECAST_ITERATIONS}; i++) livePet.getEvolutionForecast();
    const liveLast = livePet.getEvolutionForecast();

    return {
      iterationsPerSubject: ${FORECAST_ITERATIONS},
      totalCalls: (ids.length + 1) * (${FORECAST_ITERATIONS} + 2),
      species,
      live: {
        speciesId: livePet.speciesId,
        first: liveFirstCount,
        last: liveLast.branches.length,
        stable: liveFirstCount === liveLast.branches.length,
        targetsStable: liveTargets === liveLast.branches.map((b) => b.targetId).join(','),
        branchCount: liveLast.branches.length
      }
    };
  })()`, { timeout: 90000 });
}

// ---------------------------------------------------------------------------
// Interaction recipes
// ---------------------------------------------------------------------------
const DRAWERS = [
  ['#dockBtnCare', 'CARE'],
  ['#dockBtnTrain', 'TRAIN'],
  ['#dockBtnExplore', 'EXPLORE'],
  ['#dockBtnEvolve', 'EVOLVE'],
  ['#dockBtnStatus', 'STATUS'],
  ['#dockBtnSystem', 'SYSTEM']
];

async function openAndCloseDrawer(page, selector, label) {
  await page.click(selector, `${label} dock button`);
  await page.waitFor(
    `document.querySelector('#hudPanelDrawer.open') !== null && document.querySelector('#drawerCloseBtn') !== null`,
    `${label} drawer to open`,
    5000,
    50
  );
  await page.click('#drawerCloseBtn', `${label} drawer close button`);
  await page.waitFor(`document.querySelector('#hudPanelDrawer.open') === null`, `${label} drawer to close`, 5000, 50);
}

async function toggleWidgetMode(page, buttonSelector, bodyClass, rootSelector, label) {
  await page.click(buttonSelector, `${label} mode button`);
  await page.waitFor(`document.body.classList.contains(${JSON.stringify(bodyClass)})`, `${label} body class`, 5000, 50);
  if (rootSelector) {
    await page.waitFor(`document.querySelector(${JSON.stringify(rootSelector)}) !== null`, `${label} root`, 5000, 50);
  }
  await page.click(buttonSelector, `${label} mode off button`);
  await page.waitFor(`!document.body.classList.contains(${JSON.stringify(bodyClass)})`, `${label} body class removal`, 5000, 50);
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
async function main() {
  const started = Date.now();
  const summary = {
    ok: false,
    phase: 'phase3',
    startedAt: new Date().toISOString(),
    durationMs: 0,
    node: process.version,
    chromePath: null,
    build: null,
    baseUrl: null,
    budgets: {
      heapGrowthBytes: HEAP_GROWTH_BUDGET_BYTES,
      heapGrowthMiB: fmtMiB(HEAP_GROWTH_BUDGET_BYTES),
      forecastBranchMax: MAX_FORECAST_BRANCHES,
      soakMs: SOAK_MS
    },
    soak: null,
    failures: [],
    cleanup: {}
  };

  let server = null;
  let chrome = null;
  let userDataDir = null;
  let cdp = null;
  let page = null;

  const check = (condition, message) => {
    if (!condition) summary.failures.push(message);
    return condition;
  };

  try {
    if (typeof WebSocket !== 'function') {
      throw new Error('This soak harness needs the built-in global WebSocket (Node 22+, or Node 20 with --experimental-websocket).');
    }

    const chromePath = findChrome();
    if (!chromePath) {
      throw new Error('No Chrome/Chromium binary found. Set CHROME_BIN to run the soak harness.');
    }
    summary.chromePath = chromePath;
    console.error(`Chrome: ${chromePath}`);

    console.error('Building app...');
    summary.build = buildApp();
    console.error(summary.build.split('\n').map((line) => `  ${line}`).join('\n'));

    server = await startServer();
    const port = server.address().port;
    summary.baseUrl = `http://127.0.0.1:${port}/`;
    console.error(`Serving dist/ at ${summary.baseUrl}`);

    userDataDir = await mkdtemp(path.join(TMP_BASE, 'aetheria-soak-'));
    chrome = await launchChrome(chromePath, userDataDir);
    console.error(`Chrome DevTools on 127.0.0.1:${chrome.port}`);

    const target = await createPageTarget(chrome.port, summary.baseUrl);
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.open();

    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');
    await cdp.send('Network.setBypassServiceWorker', { bypass: true }).catch(() => {});
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }).catch(() => {});
    await cdp.send('Performance.enable').catch(() => {});

    page = new Page(cdp);
    page.installCollectors();

    // Reload with instrumentation attached so boot-time exceptions are seen.
    await page.reload();
    await page.waitForBoot(20000);

    const boot = await page.evaluate(`(() => {
      const app = document.getElementById('app');
      return {
        booted: app?.dataset.booted === 'true',
        speciesId: window.pet?.speciesId ?? null,
        tutorialPresent: document.querySelector('#tutorialBackdrop') !== null
      };
    })()`);
    check(boot.booted === true, 'app did not set data-booted="true"');
    console.error(`Booted ${boot.speciesId || 'unknown species'}`);

    // Tutorial: fresh profile shows it after 400ms. Dismiss via the in-game
    // CLOSE button; never a native dialog.
    const tutorialAppeared = await page.poll(`document.querySelector('#tutorialBackdrop') !== null`, 4000, 100);
    if (tutorialAppeared) {
      await page.click('#btnTutorialSkip', 'tutorial CLOSE button');
      await page.waitFor(`document.querySelector('#tutorialBackdrop') === null`, 'tutorial dismissal', 3000, 50);
    }
    console.error(`Tutorial: ${tutorialAppeared ? 'dismissed' : 'not shown'}`);

    // Settle one animation frame before the baseline heap reading.
    await sleep(500);
    await collectGarbage(page);
    const heapBefore = await measureHeap(page);
    const perfBefore = await measurePerformance(page);
    const vitalsBefore = await snapshotVitals(page);

    console.error(`Baseline heap: ${heapBefore.usedMiB} MiB used / ${heapBefore.totalMiB} MiB total`);

    const interactionErrors = [];
    let interactions = 0;
    let drawerCycles = 0;
    let widgetToggles = 0;
    const soakStarted = Date.now();

    while (Date.now() - soakStarted < SOAK_MS) {
      const step = interactions % (DRAWERS.length + 2);
      try {
        if (step < DRAWERS.length) {
          const [selector, label] = DRAWERS[step];
          await openAndCloseDrawer(page, selector, label);
          drawerCycles++;
        } else if (step === DRAWERS.length) {
          await toggleWidgetMode(page, '#btnKonfabMode', 'mode-konfab-widget', '#konfabWidgetRoot', 'KONFAB');
          widgetToggles++;
        } else {
          await toggleWidgetMode(page, '#btnBubbleMode', 'mode-mobile-bubble', '#mobileBubbleRoot', 'BUBBLE');
          widgetToggles++;
        }
      } catch (error) {
        interactionErrors.push(String(error?.message || error).slice(0, 500));
      }
      interactions++;

      const remaining = SOAK_MS - (Date.now() - soakStarted);
      if (remaining <= 0) break;
      await sleep(Math.min(180, remaining));
    }
    console.error(`Soak loop: ${interactions} interactions in ${Date.now() - soakStarted}ms`);

    // Force real forecast evaluations through the page runtime.
    console.error('Running evolution forecast probe...');
    const forecastProbe = await runForecastProbe(page);
    console.error(`Forecast probe: ${forecastProbe.totalCalls} calls`);

    // Ensure at least one 15s heartbeat has fired after our baseline snapshot.
    const sinceBootWait = Date.now() - soakStarted;
    if (sinceBootWait < 16000) {
      await sleep(16000 - sinceBootWait);
    }

    const vitalsAfter = await snapshotVitals(page);
    await collectGarbage(page);
    const heapAfter = await measureHeap(page);
    const perfAfter = await measurePerformance(page);

    console.error(`Final heap: ${heapAfter.usedMiB} MiB used / ${heapAfter.totalMiB} MiB total`);

    const heapGrowthBytes = heapAfter.usedBytes - heapBefore.usedBytes;
    const heartbeatAdvanced = Number(vitalsAfter.lastSimTimestamp) > Number(vitalsBefore.lastSimTimestamp);

    const performance = {
      before: {
        JSHeapUsedSize: perfBefore.JSHeapUsedSize,
        JSHeapTotalSize: perfBefore.JSHeapTotalSize,
        Nodes: perfBefore.Nodes,
        Documents: perfBefore.Documents,
        LayoutCount: perfBefore.LayoutCount,
        RecalcStyleCount: perfBefore.RecalcStyleCount,
        TaskDuration: perfBefore.TaskDuration,
        ScriptDuration: perfBefore.ScriptDuration
      },
      after: {
        JSHeapUsedSize: perfAfter.JSHeapUsedSize,
        JSHeapTotalSize: perfAfter.JSHeapTotalSize,
        Nodes: perfAfter.Nodes,
        Documents: perfAfter.Documents,
        LayoutCount: perfAfter.LayoutCount,
        RecalcStyleCount: perfAfter.RecalcStyleCount,
        TaskDuration: perfAfter.TaskDuration,
        ScriptDuration: perfAfter.ScriptDuration
      },
      delta: {
        JSHeapUsedSize: metricDelta(perfBefore, perfAfter, 'JSHeapUsedSize'),
        JSHeapTotalSize: metricDelta(perfBefore, perfAfter, 'JSHeapTotalSize'),
        Nodes: metricDelta(perfBefore, perfAfter, 'Nodes'),
        Documents: metricDelta(perfBefore, perfAfter, 'Documents'),
        LayoutCount: metricDelta(perfBefore, perfAfter, 'LayoutCount'),
        RecalcStyleCount: metricDelta(perfBefore, perfAfter, 'RecalcStyleCount'),
        TaskDuration: metricDelta(perfBefore, perfAfter, 'TaskDuration'),
        ScriptDuration: metricDelta(perfBefore, perfAfter, 'ScriptDuration')
      }
    };

    summary.soak = {
      durationMs: Date.now() - soakStarted,
      interactions,
      drawerCycles,
      widgetToggles,
      interactionErrors,
      heartbeat: {
        advanced: heartbeatAdvanced,
        beforeLastSimTimestamp: vitalsBefore.lastSimTimestamp,
        afterLastSimTimestamp: vitalsAfter.lastSimTimestamp
      },
      forecast: forecastProbe,
      vitals: {
        before: {
          speciesId: vitalsBefore.speciesId,
          stageLevel: vitalsBefore.stageLevel,
          lastSimTimestamp: vitalsBefore.lastSimTimestamp,
          values: vitalsBefore.values
        },
        after: {
          speciesId: vitalsAfter.speciesId,
          stageLevel: vitalsAfter.stageLevel,
          values: vitalsAfter.values,
          nonFinite: vitalsAfter.nonFinite,
          outOfRange: vitalsAfter.outOfRange,
          forecast: vitalsAfter.forecast
        }
      },
      heap: {
        before: heapBefore,
        after: heapAfter,
        growthBytes: heapGrowthBytes,
        growthMiB: fmtMiB(heapGrowthBytes),
        budgetBytes: HEAP_GROWTH_BUDGET_BYTES,
        budgetMiB: fmtMiB(HEAP_GROWTH_BUDGET_BYTES),
        withinBudget: heapGrowthBytes < HEAP_GROWTH_BUDGET_BYTES
      },
      performance,
      errors: {
        runtimeExceptionCount: page.exceptions.length,
        consoleErrorCount: page.consoleErrors.length,
        ignoredNoiseCount: page.ignoredNoise.length,
        runtimeExceptions: page.exceptions.slice(0, 10),
        consoleErrors: page.consoleErrors.slice(0, 10),
        ignoredNoise: page.ignoredNoise.slice(0, 10)
      }
    };

    // ---- Assertions (accumulated, then folded into summary.ok) ----
    check(interactionErrors.length === 0, `interaction errors: ${interactionErrors.join(' | ')}`);
    check(page.exceptions.length === 0, `${page.exceptions.length} unexpected runtime exception(s)`);
    check(page.consoleErrors.length === 0, `${page.consoleErrors.length} unexpected console error(s)`);
    check(heartbeatAdvanced, 'the 15s simulation heartbeat did not advance pet.lastSimTimestamp');
    check(vitalsAfter.nonFinite.length === 0, `non-finite vitals: ${vitalsAfter.nonFinite.join(', ')}`);
    check(vitalsAfter.outOfRange.length === 0, `out-of-range vitals: ${JSON.stringify(vitalsAfter.outOfRange)}`);
    check(
      Number.isFinite(Number(vitalsAfter.forecast?.epochProgressPct)),
      `forecast epochProgressPct is not finite: ${vitalsAfter.forecast?.epochProgressPct}`
    );

    const forecasts = [forecastProbe.live, ...(forecastProbe.species || [])];
    for (const item of forecasts) {
      const label = item.speciesId || 'unknown';
      check(item.stable === true, `${label}: forecast branch count was unstable (${item.first} -> ${item.last})`);
      check(item.targetsStable === true, `${label}: forecast branch targets changed across calls`);
      check(
        Number.isInteger(item.branchCount) && item.branchCount > 0 && item.branchCount <= MAX_FORECAST_BRANCHES,
        `${label}: branch count ${item.branchCount} is outside 1..${MAX_FORECAST_BRANCHES}`
      );
    }
    check(
      Number(vitalsAfter.forecast?.branchCount) <= MAX_FORECAST_BRANCHES,
      `live forecast branch count ${vitalsAfter.forecast?.branchCount} exceeds ${MAX_FORECAST_BRANCHES}`
    );
    check(
      heapGrowthBytes < HEAP_GROWTH_BUDGET_BYTES,
      `JS heap grew ${fmtMiB(heapGrowthBytes)} MiB, budget is ${fmtMiB(HEAP_GROWTH_BUDGET_BYTES)} MiB`
    );
  } catch (error) {
    summary.fatalError = String(error?.stack || error?.message || error).slice(0, 6000);
    console.error(`\nFATAL: ${error?.message || error}`);
  } finally {
    summary.durationMs = Date.now() - started;
    summary.ok = !summary.fatalError && summary.failures.length === 0;

    try { cdp?.close(); } catch {}

    if (chrome?.child && chrome.child.exitCode === null) {
      try { chrome.child.kill('SIGTERM'); } catch {}
      await waitForExit(chrome.child, 2000);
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

    console.log(JSON.stringify(summary));
  }

  if (!summary.ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  console.log(JSON.stringify({
    ok: false,
    phase: 'phase3',
    fatalError: String(error?.stack || error?.message || error)
  }));
  process.exit(1);
});
