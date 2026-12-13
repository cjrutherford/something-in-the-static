#!/usr/bin/env node
/**
 * Phase 4 — save / reload / backup integrity harness.
 *
 * Builds dist/, serves it from Node's http module on an ephemeral 127.0.0.1
 * port, launches headless Chrome through the DevTools protocol, and drives the
 * real UI. No Playwright/Puppeteer, no package.json dependency.
 *
 * WHAT IT PROVES
 *   1. A fixed Baby I fixture injected into localStorage boots cleanly.
 *   2. A real UI care action (Konfabulator FEED) mutates + auto-saves state.
 *   3. A full page reload preserves species, vitals, inventory, quests,
 *      stage epoch and activity counters (integer stats allow <=1 point of
 *      documented time decay; accumulators are checked as a range).
 *   4. The SYSTEM-menu "Export Save Backup" path creates a real Blob with a
 *      valid checksum envelope and the expected sanctuary/codex shape.
 *   5. A hostile/tampered sanctuary record is sanitized on boot without a
 *      page exception or crash.
 *   6. The SYSTEM-menu "Restore Save Backup" path restores the exported
 *      sanctuary through the app's real FileReader + importSaveBackup code.
 *
 * The OS download folder and the native file-picker window are the only
 * things NOT exercised: the Blob is captured after the real export call, and
 * the file input's click is intercepted so a synthetic File can be delivered
 * to the real change handler. See docs/phase4-save-report.md.
 *
 * USAGE
 *   node scripts/save-cycle.mjs
 *   CHROME_BIN=/path/to/chrome node scripts/save-cycle.mjs
 *
 * stdout is the JSON summary; progress goes to stderr. Exits non-zero on any
 * failed assertion or captured runtime exception.
 */
import { createServer } from 'node:http';
import { localStartFixture } from './local-start.mjs';
import { readFile, rm, stat, mkdtemp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST = path.join(ROOT, 'dist');
const VITE_BIN = path.join(ROOT, 'node_modules/vite/bin/vite.js');

const SAVE_KEY = 'AETHERIA_VPET_SAVE';
const SANCTUARY_KEY = 'AETHERIA_SANCTUARY_PETS';
const ACTIVE_SLOT_KEY = 'AETHERIA_ACTIVE_SLOT';
const CODEX_KEY = 'AETHERIA_CODEX_UNLOCKED';
const TUTORIAL_KEY = 'AETHERIA_TUTORIAL_SEEN';
const SALT = 'AETHERIA_SECRET_SALT_2026_NEO';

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

function computeSaveSignature(jsonString) {
  let hash = 0;
  const str = SALT + jsonString + SALT;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return 'SIG_' + Math.abs(hash).toString(16).padStart(8, '0');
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
// Browser/session helpers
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
// Harness
// ---------------------------------------------------------------------------
class Harness {
  constructor(cdp) {
    this.cdp = cdp;
    this.exceptions = [];
    this.logErrors = [];
    this.tests = [];
  }

  installCollectors() {
    this.cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
      const description = exceptionDetails?.exception?.description
        || exceptionDetails?.exception?.value
        || exceptionDetails?.text
        || 'Unknown runtime exception';
      this.exceptions.push({
        description: String(description).slice(0, 2000),
        url: exceptionDetails?.url || null,
        line: exceptionDetails?.lineNumber ?? null,
        at: new Date().toISOString()
      });
    });

    this.cdp.on('Log.entryAdded', ({ entry }) => {
      if (entry?.level !== 'error') return;
      this.logErrors.push({
        source: entry.source || null,
        text: String(entry.text || '').slice(0, 1000),
        url: entry.url || null,
        at: new Date().toISOString()
      });
    });
  }

  async evaluate(expression, { timeout = 15000 } = {}) {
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

  async poll(expression, timeoutMs = 5000, intervalMs = 100) {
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
      throw new Error(`Timed out after ${timeoutMs}ms polling ${expression}\nLast evaluation error: ${lastError.message}`);
    }
    return false;
  }

  async waitFor(expression, label, timeoutMs = 5000, intervalMs = 100) {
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

  async runTest(name, fn) {
    const started = Date.now();
    console.error(`\n▶ ${name}`);
    try {
      const details = await fn();
      const entry = { name, ok: true, durationMs: Date.now() - started };
      if (details !== undefined) entry.details = details;
      this.tests.push(entry);
      console.error(`  ✓ ${name} (${entry.durationMs}ms)`);
      return entry;
    } catch (error) {
      const entry = {
        name,
        ok: false,
        durationMs: Date.now() - started,
        error: String(error?.message || error).slice(0, 3000)
      };
      this.tests.push(entry);
      console.error(`  ✗ ${name}: ${entry.error}`);
      return entry;
    }
  }
}

async function waitForBoot(h, timeoutMs = 20000) {
  await h.waitFor(
    `document.querySelector('#app[data-booted="true"]') !== null`
      + ` && window.__saveCyclePreReload !== true`
      + ` && window.__saveCyclePreImport !== true`,
    'app boot marker on a fresh document',
    timeoutMs,
    100
  );
}

async function reloadPage(h) {
  await h.evaluate('window.__saveCyclePreReload = true; true').catch(() => {});
  await h.cdp.send('Page.reload', { ignoreCache: true });
}

function makeFixture() {
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;
  return {
    speciesId: 'puffil',
    previousStageSpeciesId: 'egg_solar',
    name: 'TestPuff',
    personality: 'Brave',
    birthTimestamp: now - (3 * DAY),
    lastSimTimestamp: now,
    stageStartedTimestamp: now - (2 * DAY),
    stageMilestones: { stageStartedAt: now - (2 * DAY), claimed: [25, 50, 75, 100] },
    careAccelerationMs: 0,
    satietyAccumMs: 0,
    energyAccumMs: 0,
    poopAccumMs: 0,
    neglectAccumMs: 0,
    sicknessAccumMs: 0,
    starvationAccumMs: 0,
    ageDays: 3,
    hp: 22,
    maxHp: 22,
    energy: 73,
    maxEnergy: 100,
    satiety: 40,
    maxSatiety: 100,
    happiness: 68,
    maxHappiness: 100,
    discipline: 55,
    weight: 11,
    atk: 7,
    def: 4,
    spd: 5,
    spi: 10,
    tamerBondXp: 15,
    tamerBondLevel: 1,
    poopCount: 0,
    isSick: false,
    isSleeping: false,
    careMistakes: 1,
    trainingsCount: 2,
    pvpWins: 0,
    battlesWon: 1,
    battlesLost: 0,
    isDead: false,
    deathReason: '',
    dietMeat: 3,
    dietSnack: 1,
    discoveredSpecies: { egg_solar: true, puffil: true },
    stepsWalked: 12,
    itemsFound: 0,
    currentZoneIndex: 0,
    inventory: { meat: 5, energyBerries: 4, ancientRunes: 1, elementalShards: 2 },
    eggCarrierSteps: 8,
    eggWarmthTaps: 6,
    nurseryGamesPlayed: 1,
    lullabiesSung: 1,
    crawlsCompleted: 1,
    targetDrillsHit: 0,
    sparringMatchesWon: 0,
    meditationCount: 0,
    relicsForged: 0,
    dailyQuests: [
      { id: 'baby_feed', text: 'Nourish baby with warm meals', target: 4, current: 1, completed: false, reward: '💎 2x Elemental Shards' },
      { id: 'nursery_peek', text: 'Play Nursery Peek-A-Boo', target: 3, current: 0, completed: false, reward: '🍖 Protein Meat x3' },
      { id: 'crawl_exercise', text: 'Guide baby through Crawl drill', target: 2, current: 0, completed: false, reward: '⚡ Agility Berry x3' }
    ],
    lastDailyReset: now
  };
}

async function readSnapshot(h) {
  return h.evaluate(`(() => {
    const p = window.pet;
    if (!p) return null;
    let sanctuary = [];
    try { sanctuary = JSON.parse(localStorage.getItem(${JSON.stringify(SANCTUARY_KEY)}) || '[]'); } catch {}
    return {
      booted: document.querySelector('#app')?.dataset.booted === 'true',
      speciesId: p.speciesId,
      speciesName: p.species?.name,
      stageLevel: p.species?.stageLevel,
      name: p.name,
      satiety: p.satiety,
      energy: p.energy,
      happiness: p.happiness,
      weight: p.weight,
      careMistakes: p.careMistakes,
      stageStartedTimestamp: p.stageStartedTimestamp,
      careAccelerationMs: p.careAccelerationMs,
      satietyAccumMs: p.satietyAccumMs,
      energyAccumMs: p.energyAccumMs,
      poopAccumMs: p.poopAccumMs,
      lastSimTimestamp: p.lastSimTimestamp,
      inventory: { ...p.inventory },
      dailyQuestCount: Array.isArray(p.dailyQuests) ? p.dailyQuests.length : -1,
      dailyQuests: p.dailyQuests,
      eggWarmthTaps: p.eggWarmthTaps,
      activeSlot: Number(localStorage.getItem(${JSON.stringify(ACTIVE_SLOT_KEY)}) || 0),
      sanctuaryLength: Array.isArray(sanctuary) ? sanctuary.length : -1,
      sanctuaryNames: Array.isArray(sanctuary) ? sanctuary.map((s) => s?.name) : []
    };
  })()`);
}

function assertFiniteStats(snapshot, label) {
  const ranges = {
    satiety: [0, 100],
    energy: [0, 100],
    happiness: [0, 100],
    weight: [0, 10000],
    careMistakes: [0, 1000],
    careAccelerationMs: [0, Number.MAX_SAFE_INTEGER],
    satietyAccumMs: [0, Number.MAX_SAFE_INTEGER],
    energyAccumMs: [0, Number.MAX_SAFE_INTEGER],
    poopAccumMs: [0, Number.MAX_SAFE_INTEGER]
  };
  for (const [key, [min, max]] of Object.entries(ranges)) {
    assert.ok(Number.isFinite(snapshot[key]), `${label}: ${key} is not finite (${String(snapshot[key])})`);
    assert.ok(snapshot[key] >= min && snapshot[key] <= max, `${label}: ${key} out of range (${snapshot[key]})`);
  }
}

function assertSurvives(before, after, driftMs) {
  assert.equal(after.speciesId, before.speciesId, 'speciesId changed across reload');
  assert.equal(after.speciesName, before.speciesName, 'species name changed across reload');
  assert.equal(after.stageLevel, before.stageLevel, 'stage level changed across reload');
  assert.equal(after.name, before.name, 'pet name changed across reload');
  assert.equal(after.stageStartedTimestamp, before.stageStartedTimestamp, 'stageStartedTimestamp changed across reload');
  assert.equal(after.careAccelerationMs, before.careAccelerationMs, 'careAccelerationMs changed across reload');
  assert.equal(after.careMistakes, before.careMistakes, 'careMistakes changed across reload');
  assert.equal(after.weight, before.weight, 'weight changed across reload');
  assert.equal(after.happiness, before.happiness, 'happiness changed across reload');
  assert.deepEqual(after.inventory, before.inventory, 'inventory changed across reload');
  assert.equal(after.dailyQuestCount, before.dailyQuestCount, 'daily quest count changed across reload');
  assert.deepEqual(after.dailyQuests, before.dailyQuests, 'daily quests changed across reload');
  assert.equal(after.eggWarmthTaps, before.eggWarmthTaps, 'eggWarmthTaps changed across reload');
  assert.equal(after.activeSlot, before.activeSlot, 'active slot changed across reload');
  assert.equal(after.sanctuaryLength, before.sanctuaryLength, 'sanctuary length changed across reload');
  assertFiniteStats(after, 'after reload');

  // Documented time-based drift: only satiety/energy may decay, and only by a
  // point or two during the sub-second-to-few-second reload window.
  const drift = {
    satiety: after.satiety - before.satiety,
    energy: after.energy - before.energy,
    satietyAccumMs: after.satietyAccumMs - before.satietyAccumMs,
    energyAccumMs: after.energyAccumMs - before.energyAccumMs,
    elapsedWallMs: driftMs
  };
  assert.ok(drift.satiety <= 0 && drift.satiety >= -2, `satiety drifted unexpectedly: ${drift.satiety}`);
  assert.ok(drift.energy <= 0 && drift.energy >= -2, `energy drifted unexpectedly: ${drift.energy}`);
  assert.ok(
    after.satietyAccumMs >= 0 && after.satietyAccumMs < 10 * 60 * 1000,
    `satietyAccumMs out of plausible range: ${after.satietyAccumMs}`
  );
  assert.ok(
    after.energyAccumMs >= 0 && after.energyAccumMs < 12 * 60 * 1000,
    `energyAccumMs out of plausible range: ${after.energyAccumMs}`
  );
  return drift;
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
async function main() {
  const started = Date.now();
  const summary = {
    ok: false,
    startedAt: new Date().toISOString(),
    durationMs: 0,
    build: null,
    baseUrl: null,
    chromePath: null,
    node: process.version,
    tests: [],
    snapshots: {},
    backup: null,
    hostile: null,
    importRestore: null,
    exceptions: [],
    logErrors: [],
    chromeStderrTail: '',
    cleanup: {}
  };

  let server = null;
  let chrome = null;
  let userDataDir = null;
  let cdp = null;
  let harness = null;

  const requireStep = async (name, fn) => {
    const entry = await harness.runTest(name, fn);
    if (!entry.ok) throw new Error(`Stopping after failed step: ${name}`);
    return entry;
  };

  try {
    if (typeof WebSocket !== 'function') {
      throw new Error('This harness needs the built-in global WebSocket (Node 22+, or Node 20 with --experimental-websocket).');
    }

    const chromePath = findChrome();
    if (!chromePath) {
      throw new Error('No Chrome/Chromium binary found. Set CHROME_BIN to run this harness.');
    }
    summary.chromePath = chromePath;
    console.error(`Chrome: ${chromePath}`);

    console.error('Building app…');
    summary.build = buildApp();
    console.error(summary.build.split('\n').map((line) => `  ${line}`).join('\n'));

    server = await startServer();
    const port = server.address().port;
    summary.baseUrl = `http://127.0.0.1:${port}/`;
    console.error(`Serving dist/ at ${summary.baseUrl}`);

    userDataDir = await mkdtemp(path.join(tmpdir(), 'aetheria-save-cycle-'));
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

    harness = new Harness(cdp);
    harness.installCollectors();

    await reloadPage(harness);
    await waitForBoot(harness);

    await requireStep('1. Boot & tutorial dismissal', async () => {
      const booted = await harness.evaluate(`({
        booted: document.getElementById('app')?.dataset.booted === 'true',
        stageLevel: window.pet?.species?.stageLevel ?? null,
        species: window.pet?.species?.name ?? null
      })`);
      assert.equal(booted.booted, true);
      assert.ok(Number.isInteger(booted.stageLevel), 'window.pet should be a live Pet');

      const tutorialPresent = await harness.evaluate(`document.querySelector('#tutorialBackdrop') !== null`);
      if (tutorialPresent) {
        await harness.click('#btnTutorialSkip', 'tutorial CLOSE button');
        await harness.waitFor(`document.querySelector('#tutorialBackdrop') === null`, 'tutorial dismissal', 3000, 50);
      }
      return { ...booted, tutorialPresent };
    });

    await requireStep('2. Inject fixed Baby I fixture and boot from it', async () => {
      const fixture = makeFixture();
      const fixtureJson = JSON.stringify([fixture]);
      const codexJson = JSON.stringify({ egg_solar: true, puffil: true });
      await harness.evaluate(`(() => {
        localStorage.clear();
        localStorage.setItem(${JSON.stringify(SANCTUARY_KEY)}, ${JSON.stringify(fixtureJson)});
        localStorage.setItem(${JSON.stringify(ACTIVE_SLOT_KEY)}, '0');
        localStorage.setItem(${JSON.stringify(CODEX_KEY)}, ${JSON.stringify(codexJson)});
        localStorage.setItem(${JSON.stringify(TUTORIAL_KEY)}, 'true');
        localStorage.removeItem(${JSON.stringify(SAVE_KEY)});
        localStorage.removeItem(${JSON.stringify(SAVE_KEY + '_SIG')});
        return true;
      })()`);

      await reloadPage(harness);
      await waitForBoot(harness);

      const loaded = await harness.evaluate(`({
        speciesId: window.pet.speciesId,
        speciesName: window.pet.species?.name,
        stageLevel: window.pet.species?.stageLevel,
        name: window.pet.name,
        satiety: window.pet.satiety,
        inventory: { ...window.pet.inventory },
        eggWarmthTaps: window.pet.eggWarmthTaps,
        stageStartedTimestamp: window.pet.stageStartedTimestamp,
        questCount: window.pet.dailyQuests?.length ?? -1,
        tutorial: document.querySelector('#tutorialBackdrop') !== null
      })`);
      assert.equal(loaded.speciesName, 'Puffil');
      assert.equal(loaded.stageLevel, 1);
      assert.equal(loaded.name, 'TestPuff');
      assert.equal(loaded.satiety, fixture.satiety);
      assert.deepEqual(loaded.inventory, fixture.inventory);
      assert.equal(loaded.eggWarmthTaps, fixture.eggWarmthTaps);
      assert.equal(loaded.stageStartedTimestamp, fixture.stageStartedTimestamp);
      assert.equal(loaded.questCount, fixture.dailyQuests.length);
      assert.equal(loaded.tutorial, false, 'tutorial should stay dismissed for fixture boot');
      return loaded;
    });

    await requireStep('3. Real UI care action (Konfabulator FEED)', async () => {
      await harness.evaluate(`document.getElementById('btnKonfabMode').click(); true`);
      await harness.waitFor(
        `!!document.querySelector('#konfabWidgetRoot [data-widget-act="feed"]')`,
        'Konfabulator feed control',
        5000,
        50
      );
      const before = await harness.evaluate(`Number(window.pet.satiety)`);
      await harness.evaluate(`document.querySelector('#konfabWidgetRoot [data-widget-act="feed"]').click(); true`);
      const increased = await harness.poll(`Number(window.pet.satiety) > ${before}`, 4000, 50);
      assert.equal(increased, true, `satiety should rise after FEED (before ${before})`);
      const after = await harness.evaluate(`({
        satiety: Number(window.pet.satiety),
        weight: Number(window.pet.weight),
        questCurrent: window.pet.dailyQuests?.find((q) => q.id === 'baby_feed')?.current ?? null
      })`);
      assert.ok(after.satiety > before);
      assert.equal(after.questCurrent, 2, 'feeding should advance the baby_feed daily quest');

      // Return to the full sanctuary HUD.
      await harness.evaluate(`document.getElementById('btnKonfabMode').click(); true`);
      await harness.waitFor(`!document.body.classList.contains('mode-konfab-widget')`, 'return to sanctuary mode', 3000, 50);
      return { before, ...after };
    });

    const beforeSnapshot = await readSnapshot(harness);
    summary.snapshots.before = beforeSnapshot;
    assert.ok(beforeSnapshot, 'expected a pre-reload snapshot');

    await requireStep('4. UI export produces a checksum-verified .aether payload', async () => {
      // Hook the real export path: capture the Blob and the <a download> metadata
      // instead of relying on an OS download folder.
      await harness.evaluate(`(() => {
        window.__saveCycleExportBlob = null;
        window.__saveCycleExportAnchor = null;
        const origCreateURL = URL.createObjectURL.bind(URL);
        URL.createObjectURL = (blob) => {
          window.__saveCycleExportBlob = blob;
          return origCreateURL(blob);
        };
        const origCreateElement = Document.prototype.createElement;
        Document.prototype.createElement = function(tag) {
          const el = origCreateElement.call(this, tag);
          if (String(tag).toLowerCase() === 'a') {
            const origClick = el.click.bind(el);
            el.click = () => {
              window.__saveCycleExportAnchor = { href: el.href, download: el.download };
              return origClick();
            };
          }
          return el;
        };
        return true;
      })()`);

      await harness.click('#dockBtnSystem', 'SYSTEM dock button');
      await harness.waitFor(
        `document.querySelector('#hudPanelDrawer.open') !== null`,
        'SYSTEM drawer',
        4000,
        100
      );
      const clicked = await harness.evaluate(`(() => {
        const cards = [...document.querySelectorAll('#hudPanelDrawer [data-menu-idx]')];
        const el = cards.find((card) => /Export Save Backup/i.test(card.textContent || ''));
        if (!el) return false;
        el.click();
        return true;
      })()`);
      assert.equal(clicked, true, 'SYSTEM menu should expose "Export Save Backup"');

      const captured = await harness.poll(`window.__saveCycleExportBlob !== null`, 5000, 50);
      assert.equal(captured, true, 'export should create a Blob');

      const exported = await harness.evaluate(`(async () => {
        const blob = window.__saveCycleExportBlob;
        const text = await blob.text();
        return {
          text,
          size: blob.size,
          type: blob.type,
          anchor: window.__saveCycleExportAnchor
        };
      })()`);

      assert.ok(exported.size > 0, 'exported Blob should not be empty');
      assert.match(exported.anchor?.download || '', /^SomethingInTheStatic_Backup_\d{4}-\d{2}-\d{2}\.aether$/, 'unexpected download filename');

      const backupObj = JSON.parse(exported.text);
      assert.equal(typeof backupObj.aetherData, 'string');
      assert.match(backupObj.signature, /^SIG_[0-9a-f]{8}$/);
      assert.equal(
        computeSaveSignature(backupObj.aetherData),
        backupObj.signature,
        'exported checksum must match the app algorithm'
      );

      const payload = JSON.parse(backupObj.aetherData);
      assert.equal(payload.version, '2.0.0');
      assert.equal(payload.activeSlot, 0);
      assert.equal(payload.sanctuary.length, 1);
      assert.equal(payload.sanctuary[0].name, 'TestPuff');
      assert.equal(payload.sanctuary[0].speciesId, 'puffil');
      assert.deepEqual(payload.sanctuary[0].inventory, beforeSnapshot.inventory);
      assert.equal(payload.sanctuary[0].eggWarmthTaps, beforeSnapshot.eggWarmthTaps);
      assert.equal(payload.codex.puffil, true);

      summary.backup = {
        size: exported.size,
        type: exported.type,
        filename: exported.anchor.download,
        hrefPrefix: String(exported.anchor.href || '').slice(0, 12),
        signature: backupObj.signature,
        signatureValid: true,
        sanctuaryCount: payload.sanctuary.length,
        codexKeys: Object.keys(payload.codex)
      };
      summary.__backupText = exported.text;
      summary.__backupPayload = payload;
      return summary.backup;
    });

    await requireStep('5. Full page reload preserves the saved companion', async () => {
      const reloadStarted = Date.now();
      await reloadPage(harness);
      await waitForBoot(harness);
      const reloadMs = Date.now() - reloadStarted;
      const afterSnapshot = await readSnapshot(harness);
      summary.snapshots.after = afterSnapshot;
      assert.ok(afterSnapshot, 'expected a post-reload snapshot');

      const drift = assertSurvives(beforeSnapshot, afterSnapshot, reloadMs);
      summary.snapshots.drift = drift;

      // The sanctuary record itself must agree with the live Pet.
      assert.deepEqual(afterSnapshot.sanctuaryNames, [beforeSnapshot.name]);
      assert.deepEqual(afterSnapshot.inventory, beforeSnapshot.inventory);
      return { reloadMs, drift };
    });

    await requireStep('6. Hostile localStorage record is sanitized without a crash', async () => {
      const hostileRecord = {
        speciesId: 'definitely_not_a_species',
        previousStageSpeciesId: 'also_fake',
        name: '<img src=x onerror=alert(1)>Evil',
        personality: '<b>Mean</b>',
        satiety: '__INF__',
        maxSatiety: -10,
        energy: 'NaN',
        happiness: 9999,
        weight: -50,
        careMistakes: -3,
        hp: '__INF__',
        maxHp: -1,
        poopCount: 99,
        ageDays: -3,
        stageStartedTimestamp: Date.now(),
        lastSimTimestamp: Date.now(),
        inventory: {
          meat: '__INF__',
          energyBerries: -9,
          ancientRunes: 'NaN',
          elementalShards: 999999,
          mysteryItem: 42
        },
        discoveredSpecies: { puffil: true, definitely_not_a_species: true },
        dailyQuests: [
          null,
          'not-a-quest',
          {
            id: '<script>',
            text: '<b>boom</b>',
            target: -4,
            current: '__INF__',
            completed: 'yes',
            reward: '<i>loot</i>',
            extra: 'dropped'
          }
        ]
      };
      const hostileJson = JSON.stringify([hostileRecord]).replace(/"__INF__"/g, '1e999');

      await harness.evaluate(`(() => {
        localStorage.clear();
        localStorage.setItem(${JSON.stringify(SANCTUARY_KEY)}, ${JSON.stringify(hostileJson)});
        localStorage.setItem(${JSON.stringify(ACTIVE_SLOT_KEY)}, '0');
        localStorage.setItem(${JSON.stringify(TUTORIAL_KEY)}, 'true');
        localStorage.removeItem(${JSON.stringify(SAVE_KEY)});
        localStorage.removeItem(${JSON.stringify(SAVE_KEY + '_SIG')});
        return true;
      })()`);

      await reloadPage(harness);
      await waitForBoot(harness);

      const hostile = await harness.evaluate(`(() => {
        const p = window.pet;
        if (!p) return null;
        return {
          booted: document.querySelector('#app')?.dataset.booted === 'true',
          speciesId: p.speciesId,
          stageLevel: p.species?.stageLevel,
          name: p.name,
          personality: p.personality,
          satiety: p.satiety,
          energy: p.energy,
          happiness: p.happiness,
          weight: p.weight,
          careMistakes: p.careMistakes,
          poopCount: p.poopCount,
          hp: p.hp,
          maxHp: p.maxHp,
          ageDays: p.ageDays,
          inventory: { ...p.inventory },
          questCount: Array.isArray(p.dailyQuests) ? p.dailyQuests.length : -1,
          quests: p.dailyQuests,
          discoveredSpecies: { ...p.discoveredSpecies },
          vitalsText: (document.getElementById('liveVitalsStrip')?.textContent || '').replace(/\\s+/g, ' ').trim()
        };
      })()`);

      assert.ok(hostile, 'window.pet should still exist after loading a hostile record');
      assert.equal(hostile.booted, true);
      assert.equal(hostile.speciesId, 'egg_solar', 'invalid species should fall back');
      assert.equal(hostile.stageLevel, 0);
      assert.ok(!/[<>"'`]/.test(hostile.name), `HTML leaked into name: ${hostile.name}`);
      assert.ok(hostile.name.length > 0 && hostile.name.length <= 24);
      assert.ok(!/[<>]/.test(hostile.personality));
      assert.equal(hostile.satiety, 80);
      assert.equal(hostile.energy, 100);
      assert.equal(hostile.happiness, 100);
      assert.equal(hostile.weight, 5);
      assert.equal(hostile.careMistakes, 0);
      assert.equal(hostile.poopCount, 4);
      assert.equal(hostile.hp, 100);
      assert.equal(hostile.maxHp, 1);
      assert.equal(hostile.ageDays, 0);
      assert.deepEqual(hostile.inventory, {
        meat: 6,
        energyBerries: 0,
        ancientRunes: 0,
        elementalShards: 9999
      });
      assert.equal(hostile.questCount, 1);
      assert.ok(!/[<>]/.test(hostile.quests[0].id));
      assert.ok(!/[<>]/.test(hostile.quests[0].text));
      assert.equal(hostile.quests[0].target, 1);
      assert.equal(hostile.quests[0].current, 0);
      assert.equal(hostile.discoveredSpecies.definitely_not_a_species, undefined);
      assert.equal(hostile.discoveredSpecies.puffil, true);
      assertFiniteStats({ ...hostile, satietyAccumMs: 0, energyAccumMs: 0, poopAccumMs: 0, careAccelerationMs: 0 }, 'hostile boot');
      assert.ok(hostile.vitalsText.length > 0, 'HUD should still render after sanitization');

      summary.hostile = {
        speciesId: hostile.speciesId,
        stageLevel: hostile.stageLevel,
        name: hostile.name,
        satiety: hostile.satiety,
        energy: hostile.energy,
        happiness: hostile.happiness,
        weight: hostile.weight,
        careMistakes: hostile.careMistakes,
        inventory: hostile.inventory,
        questCount: hostile.questCount,
        vitalsText: hostile.vitalsText.slice(0, 160)
      };
      return summary.hostile;
    });

    await requireStep('7. UI restore imports the exported backup', async () => {
      // Intercept the native file-picker click, then feed a synthetic File to
      // the real `change` handler. This exercises openBackupRestoreDialog(),
      // FileReader, importSaveBackup(), the toast and the 1.2s reload.
      await harness.evaluate(`(() => {
        window.__saveCycleRestoreInput = null;
        if (!window.__saveCycleRestoreHooked) {
          const origClick = HTMLInputElement.prototype.click;
          HTMLInputElement.prototype.click = function() {
            if (this.type === 'file') {
              window.__saveCycleRestoreInput = this;
              return;
            }
            return origClick.call(this);
          };
          window.__saveCycleRestoreHooked = true;
        }
        window.__saveCyclePreImport = true;
        return true;
      })()`);

      await harness.click('#dockBtnSystem', 'SYSTEM dock button');
      await harness.waitFor(
        `document.querySelector('#hudPanelDrawer.open') !== null`,
        'SYSTEM drawer before restore',
        4000,
        100
      );
      const clicked = await harness.evaluate(`(() => {
        const cards = [...document.querySelectorAll('#hudPanelDrawer [data-menu-idx]')];
        const el = cards.find((card) => /Restore Save Backup/i.test(card.textContent || ''));
        if (!el) return false;
        el.click();
        return true;
      })()`);
      assert.equal(clicked, true, 'SYSTEM menu should expose "Restore Save Backup"');

      const inputReady = await harness.poll(`window.__saveCycleRestoreInput !== null`, 4000, 50);
      assert.equal(inputReady, true, 'restore dialog should create a file input');

      const delivered = await harness.evaluate(`(() => {
        const input = window.__saveCycleRestoreInput;
        const text = ${JSON.stringify(summary.__backupText)};
        const file = new File([text], 'Aetheria_Backup_ui_test.aether', { type: 'application/json' });
        const transfer = new DataTransfer();
        transfer.items.add(file);
        input.files = transfer.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return { name: file.name, size: file.size, fileCount: input.files.length };
      })()`);
      assert.equal(delivered.fileCount, 1);

      await waitForBoot(harness, 20000);
      const restored = await readSnapshot(harness);
      summary.snapshots.restored = restored;
      assert.ok(restored, 'expected a post-import snapshot');
      assert.equal(restored.name, 'TestPuff');
      assert.equal(restored.speciesId, 'puffil');
      assert.equal(restored.stageLevel, 1);
      assert.equal(restored.activeSlot, 0);
      assert.equal(restored.sanctuaryLength, 1);
      assert.equal(restored.eggWarmthTaps, beforeSnapshot.eggWarmthTaps);
      assert.deepEqual(restored.inventory, beforeSnapshot.inventory);
      assert.equal(restored.stageStartedTimestamp, beforeSnapshot.stageStartedTimestamp);
      assert.ok(Math.abs(restored.satiety - beforeSnapshot.satiety) <= 1, 'restored satiety drifted');
      assert.ok(Math.abs(restored.energy - beforeSnapshot.energy) <= 1, 'restored energy drifted');
      assertFiniteStats(restored, 'restored');

      const restoredCodex = await harness.evaluate(`(() => {
        try { return JSON.parse(localStorage.getItem(${JSON.stringify(CODEX_KEY)}) || '{}'); } catch { return {}; }
      })()`);
      assert.equal(restoredCodex.puffil, true);

      summary.importRestore = {
        file: delivered,
        name: restored.name,
        speciesId: restored.speciesId,
        satiety: restored.satiety,
        inventory: restored.inventory,
        codexPuffil: restoredCodex.puffil === true
      };
      return summary.importRestore;
    });

    await requireStep('8. checked-in pre-rebrand fixture restores', async () => {
      // This is the R07 upgrade proof: a real .aether file created before the
      // rebrand must still verify and load with its original companion name.
      const fixture = await readFile(
        path.join(ROOT, 'tests/fixtures/legacy-save-v2.0.0.aether'),
        'utf8'
      );

      await harness.evaluate(`(() => {
        window.__saveCycleRestoreInput = null;
        if (!window.__saveCycleRestoreHooked) {
          const origClick = HTMLInputElement.prototype.click;
          HTMLInputElement.prototype.click = function() {
            if (this.type === 'file') {
              window.__saveCycleRestoreInput = this;
              return;
            }
            return origClick.call(this);
          };
          window.__saveCycleRestoreHooked = true;
        }
        // waitForBoot() only accepts a fresh document once this flag is set.
        window.__saveCyclePreImport = true;
        return true;
      })()`);

      await harness.click('#dockBtnSystem', 'SYSTEM dock button for legacy fixture');
      await harness.waitFor(
        `document.querySelector('#hudPanelDrawer.open') !== null`,
        'SYSTEM drawer before legacy restore',
        4000,
        100
      );
      const clicked = await harness.evaluate(`(() => {
        const cards = [...document.querySelectorAll('#hudPanelDrawer [data-menu-idx]')];
        const el = cards.find((card) => /Restore Save Backup/i.test(card.textContent || ''));
        if (!el) return false;
        el.click();
        return true;
      })()`);
      assert.equal(clicked, true, 'SYSTEM menu should expose "Restore Save Backup"');

      const inputReady = await harness.poll(`window.__saveCycleRestoreInput !== null`, 4000, 50);
      assert.equal(inputReady, true, 'restore dialog should create a file input');

      const delivered = await harness.evaluate(`(() => {
        const input = window.__saveCycleRestoreInput;
        const text = ${JSON.stringify(fixture)};
        const file = new File([text], 'legacy-save-v2.0.0.aether', { type: 'application/json' });
        const transfer = new DataTransfer();
        transfer.items.add(file);
        input.files = transfer.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return { name: file.name, size: file.size, fileCount: input.files.length };
      })()`);
      assert.equal(delivered.fileCount, 1);

      await waitForBoot(harness, 20000);
      const legacy = await readSnapshot(harness);
      summary.snapshots.legacyFixture = legacy;
      assert.ok(legacy, 'expected a snapshot after legacy restore');
      assert.equal(legacy.name, 'Aetheria');
      assert.equal(legacy.speciesId, 'ignisrex');
      assert.equal(legacy.sanctuaryLength, 1);
      assert.equal(legacy.activeSlot, 0);
      assertFiniteStats(legacy, 'legacy fixture');

      summary.legacyFixture = {
        file: delivered.name,
        bytes: delivered.size,
        name: legacy.name,
        speciesId: legacy.speciesId,
        sanctuaryLength: legacy.sanctuaryLength
      };
      return summary.legacyFixture;
    });

    const failedTests = harness.tests.filter((entry) => !entry.ok);
    summary.ok = failedTests.length === 0 && harness.exceptions.length === 0;
  } catch (error) {
    summary.ok = false;
    summary.fatalError = String(error?.stack || error?.message || error).slice(0, 5000);
    console.error(`\nFATAL: ${error?.message || error}`);
  } finally {
    summary.durationMs = Date.now() - started;
    if (harness) {
      summary.tests = harness.tests;
      summary.exceptions = harness.exceptions;
      summary.logErrors = harness.logErrors.slice(0, 50);
    }
    summary.runtimeExceptionCount = summary.exceptions.length;
    summary.failureCount = summary.tests.filter((entry) => !entry.ok).length;
    summary.ok = summary.ok
      && summary.failureCount === 0
      && summary.exceptions.length === 0
      && !summary.fatalError;

    // The full backup text/payload are evidence only; keep the stdout summary small.
    delete summary.__backupText;
    delete summary.__backupPayload;

    try { cdp?.close(); } catch {}

    if (chrome?.child && chrome.child.exitCode === null) {
      try { chrome.child.kill('SIGTERM'); } catch {}
      await waitForExit(chrome.child, 2000);
      summary.cleanup.chromeStopped = true;
    }
    if (chrome?.stderr) {
      summary.chromeStderrTail = chrome.stderr().slice(-3000);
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

main().catch((error) => {
  console.error(error);
  console.log(JSON.stringify({
    ok: false,
    fatalError: String(error?.stack || error?.message || error)
  }, null, 2));
  process.exit(1);
});
