#!/usr/bin/env node
/**
 * Something in the Static — dependency-free end-to-end browser harness.
 *
 * WHAT IT DOES
 *   Builds the app with Vite, serves dist/ from Node's http module on an
 *   ephemeral 127.0.0.1 port, launches headless Chrome with the DevTools
 *   protocol enabled, and drives the real UI with a tiny hand-written CDP
 *   client (global WebSocket + fetch, no Playwright/Puppeteer).
 *
 * USAGE
 *   node scripts/e2e.mjs
 *   CHROME_BIN=/path/to/chrome node scripts/e2e.mjs
 *
 * The final JSON summary is written to stdout (progress goes to stderr). The
 * process exits non-zero if any assertion fails or the page throws a runtime
 * exception. Chrome stderr warnings (TensorFlow, audio, GPU, etc.) are
 * collected as diagnostics only and never fail the run by themselves.
 *
 * This file intentionally has no package.json dependency. It mirrors the
 * existing scripts/smoke.mjs bootstrap so it can run with plain Node 20+.
 */
import { createServer } from 'node:http';
import { localStartFixture } from './local-start.mjs';
import { readFile, rm, stat, mkdtemp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { duet } from '../src/finds.js';
import { ALL_SPECIES } from '../src/creatures.js';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST = path.join(ROOT, 'dist');
const VITE_BIN = path.join(ROOT, 'node_modules/vite/bin/vite.js');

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

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

        // SPA fallback: unknown navigation routes serve index.html. Missing
        // static assets keep their real 404 so a broken bundle is obvious.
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
// Harness (assertions + page evaluation)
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
        column: exceptionDetails?.columnNumber ?? null,
        at: new Date().toISOString()
      });
    });

    this.cdp.on('Log.entryAdded', ({ entry }) => {
      if (entry?.level !== 'error') return;
      this.logErrors.push({
        source: entry.source || null,
        text: String(entry.text || '').slice(0, 1000),
        url: entry.url || null,
        line: entry.lineNumber ?? null,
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

  /** Bounded polling helper. Returns false on timeout instead of throwing. */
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

// ---------------------------------------------------------------------------
// Test steps
// ---------------------------------------------------------------------------
async function waitForBoot(h, timeoutMs = 20000) {
  // __e2ePreReload is stamped on the outgoing document right before a reload.
  // Requiring it to be absent guarantees we are looking at the fresh document
  // instead of the still-booted old one.
  await h.waitFor(
    `document.querySelector('#app[data-booted="true"]') !== null && window.__e2ePreReload !== true`,
    'app boot marker (#app[data-booted="true"])',
    timeoutMs,
    100
  );
}

async function reloadPage(h) {
  await h.evaluate('window.__e2ePreReload = true; true').catch(() => {});
  await h.cdp.send('Page.reload', { ignoreCache: true });
}

async function testBoot(h) {
  await waitForBoot(h);

  const state = await h.evaluate(`(() => {
    const strip = document.getElementById('liveVitalsStrip');
    const text = (strip?.textContent || '').replace(/\\s+/g, ' ').trim();
    return {
      booted: document.getElementById('app')?.dataset.booted === 'true',
      vitalsText: text,
      stageLevel: window.pet?.species?.stageLevel ?? null,
      species: window.pet?.species?.name ?? null
    };
  })()`);

  assert.equal(state.booted, true, 'app should be marked data-booted="true"');
  assert.ok(state.vitalsText.length > 0, 'live vitals strip should not be empty');

  // Egg stage shows HATCH; post-hatch stages show FOOD. Accept either token,
  // but require the one that matches the current stage.
  const expected = state.stageLevel === 0 ? 'HATCH' : 'FOOD';
  assert.ok(
    state.vitalsText.toUpperCase().includes(expected),
    `live vitals should include ${expected} at stage ${state.stageLevel}; got: ${state.vitalsText}`
  );
  assert.equal(h.exceptions.length, 0, `page threw runtime exceptions during boot: ${h.exceptions.map(e => e.description).join(' | ')}`);

  return state;
}

async function testTutorial(h) {
  // A fresh save opens on the prologue, then the arrival card, then the coach.
  await h.waitFor("document.getElementById('btnCoachNext') !== null", 'prologue', 4000, 100);
  await h.click('#btnTutorialSkip', 'skip the prologue');
  const appeared = await h.poll(`document.querySelector('#tutorialBackdrop') !== null`, 4000, 100);
  assert.ok(appeared, 'a fresh save should meet a shell in the Static');
  assert.ok(await h.evaluate("Boolean(document.getElementById('arrivalTitle'))"));
  await h.click('#btnTutorialNext', 'warm the arriving shell');
  assert.equal(await h.evaluate('window.pet.eggWarmthTaps'), 1);
  // Two more gentle taps finish the warm step; the coach then offers the name card.
  await h.evaluate('window.pet.warmEgg(); window.pet.warmEgg()');
  await h.waitFor(`document.querySelector('#coachCaption [data-coach="name"]') !== null`, 'coach name step', 3000, 50);
  await h.click('#coachCaption [data-coach="name"]', 'name it from the coach');
  await h.waitFor("document.querySelector('#renamePetInput') !== null", 'name card', 3000, 50);
  await h.evaluate("document.getElementById('renamePetInput').value = 'Echo'");
  await h.click('#btnRenameSave', 'save the first name');
  assert.equal(await h.evaluate('window.pet.name'), 'Echo');
  assert.equal(await h.evaluate("JSON.parse(localStorage.getItem('AETHERIA_DRIFTFALL_PENDING')).history[0]"), await h.evaluate('window.pet.speciesId'));
  await h.waitFor(
    `document.querySelector('#tutorialBackdrop') === null`,
    'tutorial backdrop to disappear',
    3000,
    50
  );
  const history = await h.evaluate("localStorage.getItem('AETHERIA_DRIFTFALL_PENDING')");
  await h.click('.add-slot-btn', 'open arrival inbox');
  assert.ok(await h.evaluate("document.querySelector('#hudPanelDrawer').textContent.includes('Scan the Drift')"));
  await h.evaluate(`[...document.querySelectorAll('[data-menu-idx]')].find(b => b.textContent.includes('Release Active Companion')).click()`);
  await h.click('#btnConfirmCancel', 'keep the original egg');
  assert.equal(await h.evaluate("localStorage.getItem('AETHERIA_DRIFTFALL_PENDING')"), history);
  await reloadPage(h);
  await waitForBoot(h);
  assert.equal(await h.evaluate('window.pet.name'), 'Echo');
  assert.equal(await h.evaluate("localStorage.getItem('AETHERIA_DRIFTFALL_PENDING')"), history);
  assert.equal(await h.evaluate("document.getElementById('tutorialBackdrop') === null"), true);
  return { present: true, dismissed: true };
}

async function openSystemMenu(h) {
  await h.click('#dockBtnSystem', 'SYSTEM dock button');
  await h.waitFor(
    `document.querySelector('#hudPanelDrawer.open') !== null`,
    'SYSTEM drawer to open',
    4000,
    100
  );
  await h.waitFor(
    `(document.querySelector('#hudPanelDrawer')?.textContent || '').includes('SYSTEM')`,
    'SYSTEM menu content',
    4000,
    100
  );
}

async function testHatchFlow(h) {
  // First Light is the one-time onboarding ritual: it completes the first
  // egg's incubation and opens the Evolution tree without waiting two hours.
  await h.waitFor(
    `document.getElementById('topFirstLightPill') !== null`,
    'First Light hatch button',
    4000,
    100
  );
  const firstLightClicked = await h.evaluate(`(() => {
    const button = document.getElementById('topFirstLightPill');
    if (!button) return false;
    button.click();
    return true;
  })()`);
  assert.equal(firstLightClicked, true, 'the first egg should offer the First Light hatch action');

  // First Light opens the Evolution drawer with the hatch recipe satisfied.
  await h.waitFor(
    `document.querySelector('#btnDomEvolveNow') !== null`,
    'evolution CTA after fast-forward',
    6000,
    100
  );
  const ctaText = await h.evaluate(`(document.getElementById('btnDomEvolveNow')?.textContent || '').replace(/\\s+/g, ' ').trim()`);
  assert.match(ctaText, /ASCEND NOW/i, `unexpected evolution CTA text: ${ctaText}`);

  await h.click('#btnDomEvolveNow', 'evolution CTA');

  await h.waitFor(
    `window.pet && window.pet.species && window.pet.species.stageLevel === 1`,
    'companion to reach stage level 1',
    6000,
    50
  );

  // The ascension ceremony is canvas-only. Its 3.2s progress gate makes a
  // direct click time-sensitive, so use the documented C/ESC shortcut to
  // leave the ceremony. Dispatch through the app's real keydown handler.
  const escapeDispatched = await h.evaluate(`(() => {
    const companion = document.getElementById('habitatCompanionCard');
    const ceremonyActive = companion && getComputedStyle(companion).display === 'none';
    const ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    window.dispatchEvent(ev);
    return ceremonyActive;
  })()`);
  assert.equal(escapeDispatched, true, 'ascension ceremony should hide the companion card while active');

  await h.waitFor(
    `(() => {
      const card = document.getElementById('habitatCompanionCard');
      return card && getComputedStyle(card).display !== 'none';
    })()`,
    'ceremony dismissal back to the room',
    4000,
    50
  );

  const result = await h.evaluate(`(() => ({
    stageLevel: window.pet.species.stageLevel,
    species: window.pet.species.name,
    stage: window.pet.species.stage
  }))()`);
  assert.equal(result.stageLevel, 1, 'companion should be stage 1 after hatching');
  return result;
}

async function testSitter(h) {
  await h.click('#btnToolsMenu');
  await h.click('#btnSitter');
  await h.click('#btnConfirmOk');
  await reloadPage(h);
  await waitForBoot(h);
  assert.equal(await h.evaluate("document.querySelector('#sitterBadge').hidden"), false);
  await h.click('#btnToolsMenu');
  await h.click('#btnSitter');
  await h.click('#btnConfirmOk');
  assert.equal(await h.evaluate("document.querySelector('#sitterBadge').hidden"), true);
}

// The sill is a memory game: notes are played, never written out. Work out the
// expected reply with the game's own rules, then wait for the player's turn.
async function sillAnswer(h) {
  const raw = await h.evaluate("JSON.stringify((({ sill, personality, social, isSleeping, isDead, speciesId }) => ({ sill, personality, social, isSleeping, isDead, speciesId }))(window.pet))");
  const pet = JSON.parse(raw);
  pet.species = ALL_SPECIES[pet.speciesId];
  return duet(pet);
}
async function sillTurn(h) {
  await h.waitFor("document.querySelector('#sill span')?.textContent.includes('Your turn')", 'the call to finish', 8000, 50);
}
const sillKey = n => '#sill button:nth-of-type(' + (n + 1) + ')';

async function testFriends(h) {
  await h.evaluate(`(() => {
    const key = 'AETHERIA_SANCTUARY_PETS';
    const [active] = JSON.parse(localStorage.getItem(key));
    const friend = { ...active, sill: { ...active.sill, pending: null }, name: 'Fern', social: { id: 'visitor' }, speciesId: 'sproutlet' };
    active.social.friends = [{ id: 'visitor', visits: 2, species: 'sproutlet', name: 'Fern' }];
    active.sill.pending = 'shell';
    localStorage.setItem(key, JSON.stringify([active, friend]));
  })()`);
  await reloadPage(h);
  await waitForBoot(h);
  assert.match(await h.evaluate("document.querySelector('#sill button').textContent"), /with Fern/);
  const { cue, answer } = await sillAnswer(h);
  assert.match(cue, /^Their game/);
  await h.click('#sill button');
  await sillTurn(h);
  for (const n of answer) await h.click(sillKey(n));
  assert.equal(await h.evaluate('window.pet.sill.pending'), null);
  await h.click('.pet-slot-tab:nth-child(2)');
  assert.equal(await h.evaluate('window.pet.name'), 'Fern');
  assert.equal(await h.evaluate('window.pet.social.friends[0].visits'), 3);
}

async function testSill(h) {
  // Simulate a half-hour absence without changing the wall clock or inventory.
  await h.evaluate('window.pet.advanceSimulation(31 * 60000); true');
  await reloadPage(h);
  await waitForBoot(h);
  await h.waitFor("document.querySelector('#sill button') !== null", 'find on the sill', 3000, 50);
  const id = await h.evaluate('window.pet.sill.pending');
  const { answer: signal } = await sillAnswer(h);
  assert.equal(signal.length, 2);
  await h.click('#sill button');
  await sillTurn(h);
  assert.equal(await h.evaluate("/Low|Mid|High/.test(document.querySelector('#sill span').textContent)"), false, 'the call is never written out');
  await h.click(sillKey((signal[0] + 1) % 3));
  assert.equal(await h.evaluate('window.pet.sill.pending'), id);
  await sillTurn(h);
  for (const n of signal) await h.click(sillKey(n));
  await reloadPage(h);
  await waitForBoot(h);
  assert.deepEqual(await h.evaluate('window.pet.sill.shared'), [id]);
  assert.equal(await h.evaluate('window.pet.sill.pending'), null);
  return { id, signal };
}

async function testMultiToneSill(h) {
  // Verify multi-tone (>2 notes) call-and-response registers notes 3 & 4 cleanly,
  // and locks buttons during retry_wait so premature taps can't wipe progress.
  await h.evaluate(`(() => {
    const key = 'AETHERIA_SANCTUARY_PETS';
    const pets = JSON.parse(localStorage.getItem(key));
    pets[0].speciesId = 'pyrodrake';
    pets[0].sill = { pending: 'coal', shared: [], rounds: 0 };
    pets[0].social = { ...(pets[0].social || {}), guest: null, round: -1 };
    localStorage.setItem(key, JSON.stringify(pets));
    localStorage.setItem('AETHERIA_ACTIVE_SLOT', '0');
  })()`);
  await reloadPage(h);
  await waitForBoot(h);
  await h.waitFor("document.querySelector('#sill button') !== null", 'multi-tone find on sill', 3000, 50);
  const { answer: signal } = await sillAnswer(h);
  assert.equal(signal.length, 4, 'Rookie round 0 should be a 4-note call-and-response');
  await h.click('#sill button');
  await sillTurn(h);
  // Accept notes 1 and 2, then deliberately miss note 3 to test retry lock.
  await h.click(sillKey(signal[0]));
  await h.click(sillKey(signal[1]));
  const afterTwo = await h.evaluate("document.querySelector('#sill span')?.textContent || ''");
  assert.ok(afterTwo.includes('● ● ○ ○'), `expected two accepted notes, got: ${afterTwo}`);
  await h.click(sillKey((signal[2] + 1) % 3));
  assert.equal(await h.evaluate("document.querySelector('#sill button:nth-of-type(1)')?.disabled"), true, 'keys must lock during retry_wait');
  await sillTurn(h);
  // Now enter all 4 notes cleanly — notes 3 and 4 MUST register and complete.
  for (let i = 0; i < signal.length; i++) {
    await h.click(sillKey(signal[i]));
    if (i === 2) {
      const afterThree = await h.evaluate("document.querySelector('#sill span')?.textContent || ''");
      assert.ok(afterThree.includes('● ● ● ○'), `note 3 must register cleanly, got: ${afterThree}`);
    }
  }
  assert.equal(await h.evaluate('window.pet.sill.pending'), null, '4th note must complete the round');
  return { length: signal.length, signal };
}

async function testCareRecovery(h) {
  await h.evaluate("Object.assign(window.pet, {speciesId: 'puffil', careMistakes: 1, poopCount: 1}); window.pet.cleanPoop(); true");
  await h.click('#dockBtnStatus');
  await h.waitFor("document.querySelector('.care-recovery')?.textContent.includes('✓ Feed')", 'care progress');
  assert.equal(await h.evaluate("!!document.querySelector('#btnDomRetryStage')"), false);
  await h.click('#drawerCloseBtn');
  await h.evaluate("Object.assign(window.pet, {speciesId: 'slimesludge', previousStageSpeciesId: 'puffil'}); true");
  await h.click('#dockBtnEvolve');
  await h.click('#btnDomRetryStage');
  await h.click('#btnConfirmCancel');
  assert.equal(await h.evaluate('window.pet.speciesId'), 'slimesludge');
  await h.click('#drawerCloseBtn');
  await h.click('#dockBtnStatus');
  await h.click('#btnDomRetryStage');
  await h.click('#btnConfirmOk');
  await h.waitFor("window.pet.speciesId === 'puffil' && window.pet.careMistakes === 0", 'clean checkpoint');
  return { restored: true };
}

async function testEvolutionTree(h) {
  await h.click('#dockBtnEvolve', 'EVOLVE dock button');
  await h.waitFor(
    `document.querySelector('#hudPanelDrawer.open') !== null`,
    'EVOLVE drawer to open',
    4000,
    100
  );
  await h.waitFor(
    `(document.querySelector('#hudPanelDrawer')?.textContent || '').includes('EVOLUTION WEB')`,
    'evolution web content',
    4000,
    100
  );

  const tree = await h.evaluate(`(() => {
    const nodes = [...document.querySelectorAll('#hudPanelDrawer [data-branch-idx]')];
    return {
      count: nodes.length,
      names: nodes.map(n => (n.querySelector('.evo-branch-name')?.textContent || '').trim()),
      texts: nodes.map(n => (n.textContent || '').replace(/\\s+/g, ' ').trim())
    };
  })()`);

  const expected = await h.evaluate("window.pet.speciesId === 'glintling' ? 2 : 4");
  assert.equal(tree.count, expected, `evolution tree should show ${expected} paths at stage 1, saw ${tree.count}: ${tree.names.join(', ')}`);

  const slimeEntries = tree.names.filter((name) => /slime[\s-]*sludge/i.test(name));
  assert.equal(
    slimeEntries.length,
    1,
    `evolution tree should contain exactly one Slime-Sludge penalty branch, saw ${slimeEntries.length}: ${tree.names.join(', ')}`
  );

  assert.equal(
    new Set(tree.names.map((n) => n.toLowerCase())).size,
    tree.names.length,
    `evolution tree contains duplicate branch names: ${tree.names.join(', ')}`
  );

  return { count: tree.count, names: tree.names, slimeEntries: slimeEntries.length };
}

async function testWidgetFeed(h) {
  // Close the evolution drawer before switching into the desklet mode.
  if (await h.evaluate(`document.querySelector('#hudPanelDrawer.open') !== null`)) {
    await h.click('#drawerCloseBtn', 'evolution drawer close button');
    await h.waitFor(`!document.querySelector('#hudPanelDrawer.open')`, 'drawer to close', 3000, 50);
  }

  // Companion modes live behind the Tools menu to keep the top bar calm.
  await h.click('#btnToolsMenu', 'TOOLS menu button');
  await h.waitFor(`document.querySelector('#toolsMenuPanel')?.hidden === false`, 'Tools panel to open', 3000, 50);
  await h.click('#btnKonfabMode', 'KONFAB WIDGET mode button');
  await h.waitFor(`document.querySelector('#toolsMenuPanel')?.hidden === true`, 'Tools panel to close', 3000, 50);
  await h.waitFor(
    `document.body.classList.contains('mode-konfab-widget')`,
    'Konfabulator mode class',
    4000,
    50
  );
  await h.waitFor(
    `(() => { const el = document.querySelector('#konfabWidgetRoot [data-widget-act="feed"]'); return !!el; })()`,
    'Konfabulator feed button',
    4000,
    50
  );

  const before = await h.evaluate(`Number(window.pet.satiety)`);
  const beforeMeat = await h.evaluate(`Number(window.pet.inventory?.meat || 0)`);
  assert.ok(Number.isFinite(before), 'pet satiety should be readable before feeding');
  assert.ok(beforeMeat > 0, 'the companion should start with at least one Protein Meat');

  await h.click('#konfabWidgetRoot [data-widget-act="feed"]', 'Konfabulator FEED button');

  const increased = await h.poll(
    `Number(window.pet.satiety) > ${before}`,
    4000,
    50
  );
  assert.equal(increased, true, `satiety should increase after Konfabulator FEED (before: ${before})`);

  const after = await h.evaluate(`Number(window.pet.satiety)`);
  const afterMeat = await h.evaluate(`Number(window.pet.inventory?.meat || 0)`);
  assert.ok(after > before, `satiety should increase after feeding; before=${before}, after=${after}`);
  assert.equal(afterMeat, beforeMeat - 1, `feeding must consume one Protein Meat (before=${beforeMeat}, after=${afterMeat})`);

  return { before, after, delta: after - before, beforeMeat, afterMeat };
}

async function testWebPopout(h) {
  // Return to sanctuary from Konfab mode first.
  if (await h.evaluate(`document.body.classList.contains('mode-konfab-widget')`)) {
    await h.click('#btnKonfabClose', 'Konfab close button');
    await h.waitFor(`!document.body.classList.contains('mode-konfab-widget')`, 'sanctuary mode restored', 3000, 50);
  }

  const floatVisible = await h.evaluate(`(() => {
    const btn = document.getElementById('floatCompanion');
    if (!btn) return false;
    const r = btn.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && btn.textContent.includes('FLOAT');
  })()`);
  assert.equal(floatVisible, true, '#floatCompanion top-bar button must be visible on Web');

  // Capture whichever real window the browser opens (Document PiP or popup) without stubbing behavior.
  await h.evaluate(`(() => {
    window.__lastPopoutWin = null;
    const origOpen = window.open.bind(window);
    window.__origOpen = origOpen;
    window.open = (...args) => {
      const w = origOpen(...args);
      if (w) window.__lastPopoutWin = w;
      return w;
    };
    if (window.documentPictureInPicture?.requestWindow) {
      const origPip = window.documentPictureInPicture.requestWindow.bind(window.documentPictureInPicture);
      window.__origPip = origPip;
      window.documentPictureInPicture.requestWindow = async (...args) => {
        const w = await origPip(...args);
        if (w) window.__lastPopoutWin = w;
        return w;
      };
    }
    return true;
  })()`);

  try {
    await h.click('#floatCompanion', 'FLOAT top-bar shortcut');
    await h.waitFor(`Boolean(window.__lastPopoutWin && !window.__lastPopoutWin.closed)`, 'pop-out window to open', 5000, 50);
    await h.waitFor(`document.getElementById('floatCompanion')?.getAttribute('aria-pressed') === 'true'`, 'float button active state', 3000, 50);

    const popState = await h.evaluate(`(() => {
      const w = window.__lastPopoutWin;
      const root = w.document.getElementById('konfabWidgetRoot');
      const bar = w.document.getElementById('konfabPopoutCareBar');
      const ring = root?.querySelector('.konfab-radial-ring');
      const btn = bar?.querySelector('[data-popout-act="pet_tap"]');
      btn?.click();
      const toast = w.document.getElementById('konfabPopoutToast')?.textContent || '';
      return {
        hasPopoutClass: Boolean(root?.classList.contains('popout-mode')),
        hasCareBar: Boolean(bar && bar.querySelectorAll('[data-popout-act]').length >= 4),
        ringInert: Boolean(ring?.inert),
        toast
      };
    })()`);

    assert.equal(popState.hasPopoutClass, true, 'pop-out window must apply .popout-mode');
    assert.equal(popState.hasCareBar, true, 'pop-out window must expose inline care buttons');
    assert.equal(popState.ringInert, true, 'radial ring must be inert inside pop-out');
    assert.ok(popState.toast.length > 0, `inline pop-out toast must show feedback, got: ${JSON.stringify(popState.toast)}`);

    // Close pop-out and confirm clean restoration back into #app.
    await h.evaluate(`(() => { window.__lastPopoutWin?.close(); return true; })()`);
    await h.waitFor(
      `Boolean(document.getElementById('app')?.contains(document.getElementById('konfabWidgetRoot'))) && document.getElementById('floatCompanion')?.getAttribute('aria-pressed') === 'false'`,
      'pop-out cleanup and restore',
      4000,
      50
    );
    return { toast: popState.toast };
  } finally {
    await h.evaluate(`(() => {
      if (window.__origOpen) window.open = window.__origOpen;
      if (window.__origPip && window.documentPictureInPicture) window.documentPictureInPicture.requestWindow = window.__origPip;
      try { window.__lastPopoutWin?.close(); } catch {}
      delete window.__lastPopoutWin;
      return true;
    })()`);
  }
}

async function testDungeonResume(h) {
  if (await h.evaluate(`document.querySelector('#hudPanelDrawer.open') !== null`)) {
    await h.click('#drawerCloseBtn', 'drawer close button');
    await h.waitFor(`!document.querySelector('#hudPanelDrawer.open')`, 'drawer to close', 3000, 50);
  }

  await h.click('#dockBtnExplore', 'EXPLORE dock button');
  await h.waitFor(`document.querySelector('#hudPanelDrawer.open') !== null`, 'explore drawer', 4000, 50);
  await h.click('#hudPanelDrawer [data-card-idx="0"]', 'DUNGEON EXPEDITION card');
  await h.waitFor(`document.querySelector('#hudPanelDrawer.open') === null`, 'expedition screen', 5000, 50);

  // Start the run, then leave the expedition screen to trigger the resume banner.
  await h.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', {
    key: ' ', code: 'Space', keyCode: 32, bubbles: true, cancelable: true
  }))`);
  await h.click('#dockBtnCare', 'CARE dock button');
  await h.waitFor(`document.querySelector('#runResumeBanner') !== null`, 'run resume banner', 5000, 50);

  const bannerText = await h.evaluate(`
    document.querySelector('#runResumeBanner .runtime-banner-text')?.textContent || ''
  `);
  assert.match(bannerText, /RUN IN PROGRESS — FLOOR 1\/5/);
  assert.match(bannerText, /Find the Warden Sigil/);

  await h.click('#runResumeBanner .runtime-banner-action', 'resume run button');
  await h.waitFor(`document.querySelector('#runResumeBanner') === null`, 'resume banner to clear', 4000, 50);

  // End the run through the real retreat confirmation so later tests start clean.
  await h.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true
  }))`);
  await h.waitFor(`document.querySelector('#btnConfirmOk') !== null`, 'retreat confirmation', 4000, 50);
  await h.click('#btnConfirmOk', 'retreat confirm button');
  await h.waitFor(`document.querySelector('#btnConfirmOk') === null`, 'retreat confirmation to close', 4000, 50);
  await h.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', {
    key: ' ', code: 'Space', keyCode: 32, bubbles: true, cancelable: true
  }))`);
  await h.evaluate(`new Promise((resolve) => setTimeout(resolve, 350))`);

  await h.click('#dockBtnCare', 'CARE dock after retreat');
  await h.waitFor(`document.querySelector('#hudPanelDrawer.open') !== null`, 'care drawer after retreat', 4000, 50);
  const runGone = await h.evaluate(`document.querySelector('#runResumeBanner') === null`);
  assert.equal(runGone, true, 'a finished run must not show a resume banner');
  await h.click('#drawerCloseBtn', 'close care drawer');
  await h.waitFor(`!document.querySelector('#hudPanelDrawer.open')`, 'drawer to close', 3000, 50);

  return { bannerText };
}

async function testMobileGeometry(h) {
  await h.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
    screenWidth: 390,
    screenHeight: 844,
    positionX: 0,
    positionY: 0
  });
  await h.cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }).catch(() => {});

  await reloadPage(h);
  await waitForBoot(h, 20000);

  await h.waitFor(
    `document.getElementById('companionNameplatePill')?.getBoundingClientRect().width > 0`,
    'mobile nameplate to render',
    5000,
    100
  );

  const geometry = await h.evaluate(`(() => {
    const rect = (el) => el ? el.getBoundingClientRect() : null;
    const pack = (r) => r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } : null;
    const deck = rect(document.querySelector('.top-right-deck'));
    const strip = rect(document.querySelector('.live-vitals-strip'));
    const plate = rect(document.querySelector('#companionNameplatePill'));
    const overlap = (a, b) => {
      if (!a || !b) return { width: 0, height: 0, area: 0 };
      const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return { width, height, area: width * height };
    };
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      deck: pack(deck),
      strip: pack(strip),
      plate: pack(plate),
      nameplateVitalsOverlap: overlap(plate, strip)
    };
  })()`);

  assert.equal(geometry.innerWidth, 390, `viewport width should be 390, got ${geometry.innerWidth}`);
  assert.ok(geometry.deck, 'top-right deck should exist');
  assert.ok(
    geometry.deck.right <= 390 + 0.5,
    `top-right deck right edge ${geometry.deck.right.toFixed(2)} exceeds 390px viewport`
  );
  assert.ok(geometry.plate && geometry.plate.width > 0, 'companion nameplate should be visible on mobile');
  assert.ok(geometry.strip && geometry.strip.width > 0, 'live vitals strip should be visible on mobile');
  assert.ok(
    geometry.nameplateVitalsOverlap.area === 0,
    `nameplate overlaps the vitals strip by ${geometry.nameplateVitalsOverlap.area.toFixed(2)}px² `
      + `(nameplate bottom ${geometry.plate.bottom.toFixed(2)}, strip top ${geometry.strip.top.toFixed(2)})`
  );

  // Open CARE and verify the drawer does not slide under the dock.
  await h.click('#dockBtnCare', 'CARE dock button');
  await h.waitFor(
    `document.querySelector('#hudPanelDrawer.open') !== null`,
    'CARE drawer to open on mobile',
    4000,
    100
  );

  const drawerGeometry = await h.evaluate(`(() => {
    const pack = (r) => r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } : null;
    const drawer = document.querySelector('#hudPanelDrawer');
    const dock = document.querySelector('#mainActionDock');
    return {
      drawer: pack(drawer?.getBoundingClientRect()),
      dock: pack(dock?.getBoundingClientRect())
    };
  })()`);

  assert.ok(drawerGeometry.drawer, 'CARE drawer should exist');
  assert.ok(drawerGeometry.dock, 'main action dock should exist');
  assert.ok(drawerGeometry.drawer.height > 0, 'CARE drawer should be laid out and visible on mobile');
  assert.ok(drawerGeometry.dock.height > 0, 'main action dock should be laid out and visible on mobile');
  assert.ok(
    drawerGeometry.drawer.bottom <= drawerGeometry.dock.top + 0.5,
    `CARE drawer bottom ${drawerGeometry.drawer.bottom.toFixed(2)} overlaps dock top ${drawerGeometry.dock.top.toFixed(2)}`
  );
  assert.ok(drawerGeometry.dock.top > 0 && drawerGeometry.dock.top < 844, 'dock should be inside the viewport');

  return {
    deckRight: geometry.deck.right,
    nameplateVitalsOverlap: geometry.nameplateVitalsOverlap.area,
    drawerBottom: drawerGeometry.drawer.bottom,
    dockTop: drawerGeometry.dock.top
  };
}

async function testAccessibilityTree(harness) {
  await harness.cdp.send('Accessibility.enable');
  const { nodes } = await harness.cdp.send('Accessibility.getFullAXTree');
  const buttons = nodes.filter((node) => node.role?.value === 'button');
  const unnamed = buttons.filter((node) => !node.name?.value || !node.name.value.trim());
  const canvas = nodes.find((node) => node.role?.value === 'image' && /habitat/i.test(node.name?.value || ''));

  assert.ok(buttons.length >= 10, `expected at least 10 buttons in the AX tree, got ${buttons.length}`);
  assert.equal(unnamed.length, 0, `${unnamed.length} buttons have no accessible name`);
  assert.ok(canvas, 'the habitat canvas should expose an image role and accessible name');

  return {
    buttonCount: buttons.length,
    unnamedCount: unnamed.length,
    canvasName: canvas.name.value
  };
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
    tests: [],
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

  try {
    if (typeof WebSocket !== 'function') {
      throw new Error('This harness needs the built-in global WebSocket (Node 22+, or Node 20 with --experimental-websocket).');
    }

    const chromePath = findChrome();
    if (!chromePath) {
      throw new Error('No Chrome/Chromium binary found. Set CHROME_BIN to run the E2E suite.');
    }
    summary.chromePath = chromePath;
    summary.node = process.version;
    console.error(`Chrome: ${chromePath}`);

    console.error('Building app…');
    summary.build = buildApp();
    console.error(summary.build.split('\n').map((line) => `  ${line}`).join('\n'));

    server = await startServer();
    const port = server.address().port;
    summary.baseUrl = `http://127.0.0.1:${port}/`;
    console.error(`Serving dist/ at ${summary.baseUrl}`);

    // Create the profile in main so its path is available to the finally
    // cleanup even if Chrome itself fails to launch.
    userDataDir = await mkdtemp(path.join(tmpdir(), 'aetheria-e2e-'));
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

    // The target may already have begun loading before we attached. Reload
    // with instrumentation in place so the boot test sees every exception.
    await reloadPage(harness);

    const bootEntry = await harness.runTest('1. Boot & live vitals', () => testBoot(harness));
    if (!bootEntry.ok) {
      throw new Error('Boot failed; dependent UI tests were skipped.');
    }

    await harness.runTest('2. Driftfall, warmth and naming', () => testTutorial(harness));
    await harness.runTest('3. Hatch flow through the First Light ritual', () => testHatchFlow(harness));
    await harness.runTest('3b. Discover, retry and remember a find', () => testSill(harness));
    await harness.runTest('3c. Sitter start, reload and return', () => testSitter(harness));
    await harness.runTest('4. Evolution tree branch integrity', () => testEvolutionTree(harness));
    await harness.runTest('5. Dungeon resume banner and retreat', () => testDungeonResume(harness));
    await harness.runTest('6. Konfabulator widget feed action', () => testWidgetFeed(harness));
    await harness.runTest('6b. Web pop-out button, inline care controls & cleanup', () => testWebPopout(harness));
    await harness.runTest('7. Mobile geometry at 390×844', () => testMobileGeometry(harness));
    await harness.runTest('8. Accessibility tree names & canvas label', () => testAccessibilityTree(harness));

    await harness.runTest('9. Friends answer alternate chirps and remember both sides', () => testFriends(harness));
    await harness.runTest('9b. Multi-tone 4-note call-and-response registers past note 2', () => testMultiToneSill(harness));

    await harness.runTest('10. Trust Repair and checkpoint confirmation', () => testCareRecovery(harness));

    // Any exception at any point in the run fails the suite.
    if (harness.exceptions.length > 0) {
      console.error(`\n${harness.exceptions.length} runtime exception(s) captured during the run.`);
    }

    const failedTests = harness.tests.filter((test) => !test.ok);
    summary.ok = failedTests.length === 0 && harness.exceptions.length === 0;
    summary.failureCount = failedTests.length;
    summary.runtimeExceptionCount = harness.exceptions.length;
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
    summary.failureCount = summary.tests.filter((test) => !test.ok).length;
    summary.ok = summary.ok
      && summary.failureCount === 0
      && summary.exceptions.length === 0
      && !summary.fatalError;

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

    // stdout is reserved for the machine-readable summary.
    console.log(JSON.stringify(summary, null, 2));
  }

  if (!summary.ok) process.exitCode = 1;
}

main().catch((error) => {
  // Last-resort guard: still print a JSON summary and fail non-zero.
  console.error(error);
  console.log(JSON.stringify({
    ok: false,
    fatalError: String(error?.stack || error?.message || error)
  }, null, 2));
  process.exit(1);
});
