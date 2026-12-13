#!/usr/bin/env node
/**
 * Something in the Static — Phase 4 device / accessibility / installability matrix.
 *
 * WHAT IT DOES
 *   Builds the app with Vite, serves dist/ from Node's http module on an
 *   ephemeral 127.0.0.1 port, launches headless Chrome with the DevTools
 *   Protocol enabled, and drives the real UI through a tiny hand-written CDP
 *   client (global WebSocket + fetch, no Playwright/Puppeteer).
 *
 *   For every viewport in the matrix it checks:
 *     - no horizontal document overflow
 *     - all six dock buttons stay inside the viewport
 *     - CARE drawer stays inside the viewport and above the dock, with an
 *       internal scroller when its content overflows
 *     - compact controls expose >= 24x24 CSS px touch targets
 *     - key controls are real buttons / role=button, the drawer has no
 *       aria-live, and the canvas has an accessible label
 *     - forced-colors emulation keeps visible borders and no h-overflow
 *     - prefers-reduced-motion emulation zeroes dock transitions
 *   Soft-keyboard shrink is emulated on two phone viewports; PWA
 *   installability errors are read via Page.getInstallabilityErrors.
 *
 * USAGE
 *   node scripts/device-matrix.mjs
 *   CHROME_BIN=/path/to/chrome node scripts/device-matrix.mjs
 *
 * stdout is a JSON summary; progress goes to stderr. Exits non-zero on any
 * failed check or unfiltered runtime/console error. Dependency-free, Node 20+.
 */
import { createServer } from 'node:http';
import { localStartFixture } from './local-start.mjs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

// Phones / tablets are emulated as mobile; the two wide viewports as desktop.
const VIEWPORTS = [
  { id: 'phone-320x568', width: 320, height: 568, mobile: true, touch: true, note: 'smallest supported phone (iPhone SE 1st gen / Galaxy A01)' },
  { id: 'phone-360x740', width: 360, height: 740, mobile: true, touch: true, note: 'compact Android' },
  { id: 'phone-375x667', width: 375, height: 667, mobile: true, touch: true, note: 'iPhone 8 / SE 2nd gen' },
  { id: 'phone-390x844', width: 390, height: 844, mobile: true, touch: true, note: 'iPhone 12/13/14' },
  { id: 'phone-412x915', width: 412, height: 915, mobile: true, touch: true, note: 'Pixel 7' },
  { id: 'tablet-768x1024', width: 768, height: 1024, mobile: true, touch: true, note: 'iPad mini portrait' },
  { id: 'phone-landscape-667x375', width: 667, height: 375, mobile: true, touch: true, note: 'iPhone landscape' },
  { id: 'tablet-1024x768', width: 1024, height: 768, mobile: true, touch: true, note: 'iPad landscape' },
  { id: 'desktop-1440x900', width: 1440, height: 900, mobile: false, touch: false, note: 'desktop PWA window' }
];

const SOFT_KEYBOARD_VIEWPORTS = new Set(['phone-390x844', 'phone-375x667']);
const KEYBOARD_SHRINK_PX = 300;
const MIN_TOUCH_TARGET = 24;

// Known non-app noise: the Web Audio / haptics paths and PeerJS cloud discovery
// when the machine is offline. Anything not matched here fails the run.
const IGNORED_ERROR_PATTERNS = [
  /navigator\.vibrate/i,
  /vibrate/i,
  /peerjs/i,
  /0\.peerjs\.com/i,
  /peer\s*(connection|disconnected|unavailable|offline)/i,
  /net::ERR_(CONNECTION|NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|BLOCKED_BY_CLIENT)/i,
  /Failed to load resource: net::ERR_/i,
  /WebSocket connection to .*failed/i
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

function isIgnoredError(text) {
  return IGNORED_ERROR_PATTERNS.some((pattern) => pattern.test(text));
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
    maxBuffer: 32 * 1024 * 1024,
    timeout: 180000
  });
  if (result.error) throw result.error;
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
          'Cache-Control': 'no-store',
          'Service-Worker-Allowed': '/'
        });
        res.end(req.method === 'HEAD' ? undefined : body);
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
      if (raw instanceof ArrayBuffer) raw = new TextDecoder().decode(raw);
      else if (ArrayBuffer.isView(raw)) raw = new TextDecoder().decode(raw);
      else if (typeof raw?.text === 'function') raw = await raw.text();
      else raw = String(raw);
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
      if (message.error) pending.reject(new Error(`${pending.method}: ${message.error.message || 'CDP error'}`));
      else pending.resolve(message.result);
      return;
    }

    if (!message.method) return;
    for (const cb of this.listeners.get(message.method) || []) {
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
// Chrome lifecycle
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
    if (child.exitCode !== null) fail(`Chrome exited early (code ${child.exitCode}).\n${stderr.slice(-3000)}`);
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
  const response = await fetch(endpoint, { method: 'PUT', signal: AbortSignal.timeout(15000) });
  if (!response.ok) {
    throw new Error(`PUT /json/new failed with HTTP ${response.status}: ${await response.text()}`);
  }
  const target = await response.json();
  if (!target?.webSocketDebuggerUrl) {
    throw new Error(`/json/new did not return a webSocketDebuggerUrl: ${JSON.stringify(target)}`);
  }
  return target;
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

// ---------------------------------------------------------------------------
// Page helpers
// ---------------------------------------------------------------------------
class Page {
  constructor(cdp) {
    this.cdp = cdp;
    this.exceptions = [];
    this.logErrors = [];
  }

  installCollectors() {
    this.cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
      const description = exceptionDetails?.exception?.description
        || exceptionDetails?.exception?.value
        || exceptionDetails?.text
        || 'Unknown runtime exception';
      this.exceptions.push({
        kind: 'exception',
        text: String(description).slice(0, 2000),
        url: exceptionDetails?.url || null,
        line: exceptionDetails?.lineNumber ?? null,
        at: Date.now()
      });
    });

    this.cdp.on('Log.entryAdded', ({ entry }) => {
      if (entry?.level !== 'error') return;
      this.logErrors.push({
        kind: 'console',
        text: String(entry.text || '').slice(0, 1200),
        url: entry.url || null,
        line: entry.lineNumber ?? null,
        source: entry.source || null,
        at: Date.now()
      });
    });
  }

  async evaluate(expression, { timeout = 15000, awaitPromise = true } = {}) {
    const response = await this.cdp.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true,
      userGesture: true
    }, timeout);

    if (response.exceptionDetails) {
      const details = response.exceptionDetails;
      const text = details.exception?.description || details.exception?.value || details.text || 'Evaluation failed';
      throw new Error(String(text).slice(0, 1500));
    }
    return response.result?.value;
  }

  async poll(expression, timeoutMs = 5000, intervalMs = 100) {
    const deadline = Date.now() + timeoutMs;
    let lastError = null;
    while (Date.now() < deadline) {
      try {
        if (await this.evaluate(expression)) return true;
        lastError = null;
      } catch (error) {
        lastError = error;
      }
      await sleep(intervalMs);
    }
    if (lastError) throw lastError;
    return false;
  }

  async waitFor(expression, label, timeoutMs = 5000, intervalMs = 100) {
    const ok = await this.poll(expression, timeoutMs, intervalMs);
    if (!ok) throw new Error(`Timed out waiting for ${label}`);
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

  /** Flush style/layout and give the app's rAF loop two frames. */
  async settle(extraMs = 90) {
    await this.evaluate(`new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, ${extraMs})));
    })`, { awaitPromise: true });
  }

  errorsSince(mark) {
    return [...this.exceptions, ...this.logErrors]
      .filter((entry) => entry.at >= mark)
      .filter((entry) => !isIgnoredError(entry.text));
  }

  allFilteredErrors() {
    return [...this.exceptions, ...this.logErrors].filter((entry) => !isIgnoredError(entry.text));
  }
}

function makeRecorder() {
  const checks = [];
  const add = (name, ok, extra = {}) => {
    const entry = { name, ok };
    if (extra.detail !== undefined) entry.detail = extra.detail;
    if (!ok) entry.error = extra.error || 'failed';
    checks.push(entry);
    return ok;
  };
  const assert = (name, condition, detail, error) => add(name, Boolean(condition), {
    detail,
    error: error || (condition ? undefined : detail)
  });
  return { checks, add, assert };
}

const RECT_HELPERS = `
  const rectOf = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      left: Math.round(r.left * 100) / 100,
      top: Math.round(r.top * 100) / 100,
      right: Math.round(r.right * 100) / 100,
      bottom: Math.round(r.bottom * 100) / 100,
      width: Math.round(r.width * 100) / 100,
      height: Math.round(r.height * 100) / 100
    };
  };
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0.5 && r.height > 0.5;
  };
`;

function parseSeconds(value) {
  // computed style can be "0.001ms", "0.15s" or a comma-separated list.
  return String(value || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = /^(-?[\d.]+(?:e[+-]?\d+)?)(ms|s)$/i.exec(part);
      if (!match) return NaN;
      const number = Number(match[1]);
      return match[2] === 'ms' ? number / 1000 : number;
    });
}

async function applyViewport(page, vp) {
  await page.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: 1,
    mobile: Boolean(vp.mobile),
    screenWidth: vp.width,
    screenHeight: vp.height,
    screenOrientation: vp.width > vp.height
      ? { type: 'landscapePrimary', angle: 90 }
      : { type: 'portraitPrimary', angle: 0 },
    positionX: 0,
    positionY: 0
  });
  await page.cdp.send('Emulation.setTouchEmulationEnabled', {
    enabled: Boolean(vp.touch),
    maxTouchPoints: vp.touch ? 5 : 1
  }).catch(() => {});
  await page.waitFor(
    `window.innerWidth === ${vp.width} && window.innerHeight === ${vp.height}`,
    `${vp.id} viewport ${vp.width}x${vp.height}`,
    4000
  );
  await page.settle();
}

async function waitForBoot(page, timeoutMs = 25000) {
  await page.waitFor(
    `document.querySelector('#app[data-booted="true"]') !== null && window.__e2ePreReload !== true`,
    'app boot marker',
    timeoutMs
  );
  await page.waitFor(
    `(() => {
      const strip = document.getElementById('liveVitalsStrip');
      const hint = document.getElementById('statusHint');
      const text = (strip?.textContent || '').replace(/\\s+/g, ' ').trim();
      return text.length > 0 && !/Synchronizing Something in the Static habitat/i.test(hint?.textContent || '');
    })()`,
    'stable HUD (vitals + status hint)',
    timeoutMs
  );
}

async function dismissTutorial(page) {
  const appeared = await page.poll(`document.querySelector('#tutorialBackdrop') !== null`, 3500, 100);
  if (!appeared) return { present: false, dismissed: false };
  await page.click('#btnTutorialSkip', 'tutorial CLOSE');
  await page.waitFor(`!document.querySelector('#tutorialBackdrop')`, 'tutorial dismissal', 3000);
  return { present: true, dismissed: true };
}

async function resetToRoom(page) {
  // Close drawer through the app's own close button so listeners run cleanly.
  await page.evaluate(`(() => {
    const drawer = document.getElementById('hudPanelDrawer');
    if (drawer?.classList.contains('open')) {
      const close = document.getElementById('drawerCloseBtn');
      if (close) close.click();
      else document.querySelector('#dockBtnCare')?.click();
    }
    const prong = document.getElementById('prongModalContainer');
    if (prong) prong.innerHTML = '';
    const tutorial = document.getElementById('tutorialContainer');
    if (tutorial && tutorial.innerHTML.trim()) {
      const skip = document.getElementById('btnTutorialSkip');
      if (skip) skip.click();
    }
    return true;
  })()`).catch(() => {});
  await page.waitFor(`!document.querySelector('#hudPanelDrawer.open')`, 'drawer to close', 3000).catch(() => {});
  await page.settle(60);
}

// ---------------------------------------------------------------------------
// Per-viewport checks
// ---------------------------------------------------------------------------
async function checkOverflow(page, vp, rec) {
  const metrics = await page.evaluate(`(() => {
    const de = document.documentElement;
    return {
      scrollWidth: de.scrollWidth,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      bodyScrollWidth: document.body.scrollWidth,
      clientWidth: de.clientWidth
    };
  })()`);
  rec.assert(
    'no-horizontal-overflow',
    metrics.scrollWidth <= metrics.innerWidth + 0.5,
    metrics,
    `documentElement.scrollWidth ${metrics.scrollWidth} exceeds innerWidth ${metrics.innerWidth}`
  );
  return metrics;
}

async function checkDock(page, vp, rec) {
  const dock = await page.evaluate(`(() => {
    ${RECT_HELPERS}
    const buttons = [...document.querySelectorAll('.dock-btn')];
    return {
      count: buttons.length,
      buttons: buttons.map((btn) => ({ id: btn.id, ...rectOf(btn) })),
      dock: rectOf(document.getElementById('mainActionDock'))
    };
  })()`);

  const problems = [];
  if (dock.count !== 6) problems.push(`expected 6 dock buttons, found ${dock.count}`);
  for (const btn of dock.buttons) {
    if (!(btn.width > 0 && btn.height > 0)) problems.push(`${btn.id} has no box`);
    if (btn.right > vp.width + 0.5) problems.push(`${btn.id} right ${btn.right} > ${vp.width}`);
    if (btn.bottom > vp.height + 0.5) problems.push(`${btn.id} bottom ${btn.bottom} > ${vp.height}`);
    if (btn.left < -0.5) problems.push(`${btn.id} left ${btn.left} < 0`);
    if (btn.top < -0.5) problems.push(`${btn.id} top ${btn.top} < 0`);
  }
  rec.assert('dock-buttons-inside-viewport', problems.length === 0, dock, problems.join('; '));
  return dock;
}

async function checkTouchTargets(page, vp, rec) {
  const staticSelectors = ['.action-pill-btn', '.sfx-toggle-btn', '.pet-slot-tab', '.trajectory-pill'];
  const measured = await page.evaluate(`(() => {
    ${RECT_HELPERS}
    const out = {};
    for (const selector of ${JSON.stringify(staticSelectors)}) {
      const nodes = [...document.querySelectorAll(selector)].filter(visible);
      out[selector] = nodes.map((el) => ({ id: el.id || null, text: (el.textContent || '').trim().slice(0, 40), ...rectOf(el) }));
    }
    return out;
  })()`);

  const problems = [];
  for (const selector of staticSelectors) {
    const items = measured[selector] || [];
    if (items.length === 0) problems.push(`${selector}: no visible element`);
    for (const item of items) {
      if (item.width < MIN_TOUCH_TARGET) problems.push(`${selector}${item.id ? '#' + item.id : ''} width ${item.width} < ${MIN_TOUCH_TARGET}`);
      if (item.height < MIN_TOUCH_TARGET) problems.push(`${selector}${item.id ? '#' + item.id : ''} height ${item.height} < ${MIN_TOUCH_TARGET}`);
    }
  }
  rec.assert('touch-targets-static', problems.length === 0, measured, problems.join('; '));

  // Konfabulator mini controls only exist while the desklet mode is mounted.
  let konfab = null;
  let konfabProblems = [];
  try {
    await page.click('#btnKonfabMode', 'KONFAB mode');
    await page.waitFor(`document.body.classList.contains('mode-konfab-widget')`, 'konfab mode class', 4000);
    await page.waitFor(`(() => { const el = document.querySelector('.konfab-mini-btn'); return el && el.getBoundingClientRect().width > 0; })()`, 'konfab mini button', 4000);
    konfab = await page.evaluate(`(() => {
      ${RECT_HELPERS}
      return [...document.querySelectorAll('.konfab-mini-btn')].map((el) => ({ id: el.id, ...rectOf(el) }));
    })()`);
    for (const item of konfab) {
      if (item.width < MIN_TOUCH_TARGET) konfabProblems.push(`${item.id} width ${item.width} < ${MIN_TOUCH_TARGET}`);
      if (item.height < MIN_TOUCH_TARGET) konfabProblems.push(`${item.id} height ${item.height} < ${MIN_TOUCH_TARGET}`);
    }
    if (konfab.length === 0) konfabProblems.push('no .konfab-mini-btn elements found');
  } finally {
    await page.evaluate(`(() => {
      const close = document.getElementById('btnKonfabClose');
      if (close) close.click();
      else document.getElementById('btnKonfabMode')?.click();
      return true;
    })()`).catch(() => {});
    await page.waitFor(`!document.body.classList.contains('mode-konfab-widget')`, 'konfab mode exit', 3000).catch(() => {});
    await page.settle(60);
  }
  rec.assert('touch-targets-konfab', konfabProblems.length === 0, konfab, konfabProblems.join('; '));
  return { ...measured, '.konfab-mini-btn': konfab };
}

async function checkCareDrawer(page, vp, rec) {
  await page.click('#dockBtnCare', 'CARE dock button');
  await page.waitFor(`document.querySelector('#hudPanelDrawer.open') !== null`, 'CARE drawer open', 4000);
  await page.settle(120);

  const geo = await page.evaluate(`(() => {
    ${RECT_HELPERS}
    const drawer = document.getElementById('hudPanelDrawer');
    const dock = document.getElementById('mainActionDock');
    const body = drawer?.querySelector('.drawer-body');
    const bodyStyle = body ? getComputedStyle(body) : null;
    return {
      drawer: rectOf(drawer),
      dock: rectOf(dock),
      drawerRole: drawer?.getAttribute('role') || null,
      drawerAriaLive: drawer?.getAttribute('aria-live') || null,
      body: body ? {
        scrollHeight: body.scrollHeight,
        clientHeight: body.clientHeight,
        overflowY: bodyStyle.overflowY,
        rect: rectOf(body)
      } : null,
      drawerScrollHeight: drawer?.scrollHeight ?? null,
      drawerClientHeight: drawer?.clientHeight ?? null
    };
  })()`);

  const problems = [];
  const drawer = geo.drawer;
  const dock = geo.dock;
  if (!drawer || !dock) {
    problems.push('drawer or dock missing');
  } else {
    if (drawer.left < -0.5) problems.push(`drawer left ${drawer.left} < 0`);
    if (drawer.right > vp.width + 0.5) problems.push(`drawer right ${drawer.right} > ${vp.width}`);
    if (drawer.top < -0.5) problems.push(`drawer top ${drawer.top} < 0`);
    if (drawer.bottom > dock.top + 0.5) problems.push(`drawer bottom ${drawer.bottom} overlaps dock top ${dock.top}`);
    if (drawer.bottom > vp.height + 0.5) problems.push(`drawer bottom ${drawer.bottom} > viewport ${vp.height}`);
    if (!(drawer.height > 0)) problems.push('drawer has no height');
  }
  if (!geo.body) {
    problems.push('drawer has no .drawer-body');
  } else if (geo.body.scrollHeight > geo.body.clientHeight + 1) {
    if (!['auto', 'scroll'].includes(geo.body.overflowY)) {
      problems.push(`drawer content overflows (${geo.body.scrollHeight} > ${geo.body.clientHeight}) but overflow-y is ${geo.body.overflowY}`);
    }
  }

  rec.assert('care-drawer-geometry', problems.length === 0, geo, problems.join('; '));
  return geo;
}

async function checkSemantics(page, vp, rec) {
  await page.settle(60);
  const semantics = await page.evaluate(`(() => {
    const describe = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      return {
        tag: el.tagName,
        role: el.getAttribute('role'),
        type: el.getAttribute('type'),
        ariaLabel: el.getAttribute('aria-label'),
        ariaLive: el.getAttribute('aria-live')
      };
    };
    return {
      prongPort: describe('#prongPort'),
      statusHint: describe('#statusHint'),
      drawer: describe('#hudPanelDrawer'),
      canvas: describe('#lcdCanvas'),
      canvasRole: document.getElementById('lcdCanvas')?.getAttribute('role') || null,
      canvasLabel: document.getElementById('lcdCanvas')?.getAttribute('aria-label') || ''
    };
  })()`);

  const isButtonLike = (item) => item && item.tag === 'BUTTON' || (item && item.role === 'button');
  const problems = [];
  if (!isButtonLike(semantics.prongPort)) problems.push('#prongPort is not a button or role=button');
  if (!isButtonLike(semantics.statusHint)) problems.push('#statusHint is not a button or role=button');
  if (!semantics.drawer) problems.push('#hudPanelDrawer missing');
  if (semantics.drawer?.ariaLive) problems.push(`#hudPanelDrawer has aria-live="${semantics.drawer.ariaLive}"`);
  if (!semantics.canvas) problems.push('canvas #lcdCanvas missing');
  if (!semantics.canvasLabel.trim()) problems.push('canvas #lcdCanvas has no aria-label');

  rec.assert('semantics-static', problems.length === 0, semantics, problems.join('; '));

  // #copyCodeBox only exists while the PRONG modal is mounted.
  await page.click('#prongPort', 'PRONG button');
  await page.waitFor(`document.getElementById('copyCodeBox') !== null`, 'PRONG modal', 4000);
  // activateModal() moves initial focus on the next animation frame; let it
  // land before the harness takes focus for the soft-keyboard pass.
  await page.settle(80);
  const prong = await page.evaluate(`(() => {
    const el = document.getElementById('copyCodeBox');
    const input = document.getElementById('remoteCodeInput');
    const connect = document.getElementById('btnConnectProng');
    const card = document.querySelector('.link-modal-card');
    const backdrop = document.querySelector('.link-modal-backdrop');
    return {
      copyCodeBox: el ? { tag: el.tagName, role: el.getAttribute('role'), tabindex: el.getAttribute('tabindex'), text: (el.textContent || '').trim() } : null,
      input: !!input,
      connect: connect ? { tag: connect.tagName, text: (connect.textContent || '').trim() } : null,
      card: card ? (() => { const r = card.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })() : null,
      backdrop: backdrop ? { scrollHeight: backdrop.scrollHeight, clientHeight: backdrop.clientHeight, overflowY: getComputedStyle(backdrop).overflowY } : null
    };
  })()`);

  const prongProblems = [];
  if (!prong.copyCodeBox) prongProblems.push('#copyCodeBox missing');
  else {
    const okTag = prong.copyCodeBox.tag === 'BUTTON' || prong.copyCodeBox.role === 'button';
    if (!okTag) prongProblems.push(`#copyCodeBox tag=${prong.copyCodeBox.tag} role=${prong.copyCodeBox.role}`);
  }
  if (!prong.input) prongProblems.push('#remoteCodeInput missing');
  if (!prong.connect || prong.connect.tag !== 'BUTTON') prongProblems.push('LINK control is not a button');
  rec.assert('semantics-prong-controls', prongProblems.length === 0, prong, prongProblems.join('; '));

  return { semantics, prong };
}

async function checkSoftKeyboard(page, vp, rec) {
  // Modal is already open from checkSemantics; focus the real input.
  const focusResult = await page.evaluate(`(() => {
    const input = document.getElementById('remoteCodeInput');
    if (!input) return { found: false, active: null };
    input.focus();
    input.value = 'DIGI-TEST01';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return { found: true, active: document.activeElement?.id || null };
  })()`);
  rec.assert(
    `soft-keyboard-focus-${vp.id}`,
    focusResult.found && focusResult.active === 'remoteCodeInput',
    focusResult,
    `could not focus #remoteCodeInput (activeElement=${focusResult.active})`
  );

  const reducedHeight = Math.max(200, vp.height - KEYBOARD_SHRINK_PX);
  await page.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: vp.width,
    height: reducedHeight,
    deviceScaleFactor: 1,
    mobile: true,
    screenWidth: vp.width,
    screenHeight: vp.height,
    screenOrientation: { type: 'portraitPrimary', angle: 0 },
    positionX: 0,
    positionY: 0
  });
  await page.waitFor(`window.innerHeight === ${reducedHeight}`, 'shrunk visual viewport', 4000);
  await page.settle(150);

  const readState = () => page.evaluate(`(() => {
    ${RECT_HELPERS}
    const input = document.getElementById('remoteCodeInput');
    const link = document.getElementById('btnConnectProng');
    const backdrop = document.querySelector('.link-modal-backdrop');
    const card = document.querySelector('.link-modal-card');
    const vv = window.visualViewport;
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      visualViewport: vv ? { width: Math.round(vv.width), height: Math.round(vv.height), scale: vv.scale } : null,
      input: rectOf(input),
      link: rectOf(link),
      card: rectOf(card),
      backdrop: backdrop ? {
        scrollHeight: backdrop.scrollHeight,
        clientHeight: backdrop.clientHeight,
        overflowY: getComputedStyle(backdrop).overflowY
      } : null,
      activeId: document.activeElement?.id || null
    };
  })()`);

  const inside = (rect, height) => rect && rect.top >= -1 && rect.bottom <= height + 1;
  let state = await readState();
  let visible = inside(state.input, state.innerHeight) && inside(state.link, state.innerHeight);
  let scrolled = false;
  if (!visible) {
    await page.evaluate(`(() => {
      const input = document.getElementById('remoteCodeInput');
      input?.scrollIntoView({ block: 'center', inline: 'nearest' });
      return true;
    })()`).catch(() => {});
    await page.settle(120);
    state = await readState();
    visible = inside(state.input, state.innerHeight) && inside(state.link, state.innerHeight);
    scrolled = true;
  }

  const backdropScrollable = Boolean(state.backdrop && state.backdrop.scrollHeight > state.backdrop.clientHeight + 1
    && ['auto', 'scroll'].includes(state.backdrop.overflowY));
  const ok = visible || (backdropScrollable && inside(state.input, state.innerHeight));
  const detail = { ...state, reducedHeight, scrolled, backdropScrollable };

  rec.assert(
    `soft-keyboard-shrink-${vp.id}`,
    ok,
    detail,
    `input/link not reachable in ${vp.width}x${reducedHeight} visual viewport and modal is not scrollable`
  );
  rec.assert(
    `soft-keyboard-focus-retained-${vp.id}`,
    state.activeId === 'remoteCodeInput',
    { activeId: state.activeId },
    `focus moved away from #remoteCodeInput after viewport shrink (activeElement=${state.activeId})`
  );

  // Restore the original viewport and close the modal.
  await page.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: 1,
    mobile: true,
    screenWidth: vp.width,
    screenHeight: vp.height,
    screenOrientation: { type: 'portraitPrimary', angle: 0 },
    positionX: 0,
    positionY: 0
  });
  await page.waitFor(`window.innerHeight === ${vp.height}`, 'restored viewport', 4000);
  await page.evaluate(`(() => { document.getElementById('remoteCodeInput')?.blur(); document.getElementById('btnCloseProngModal')?.click(); return true; })()`).catch(() => {});
  await page.waitFor(`document.getElementById('copyCodeBox') === null`, 'PRONG modal close', 3000).catch(() => {});
  await page.settle(60);
  return detail;
}

async function closeProngModal(page) {
  await page.evaluate(`(() => { document.getElementById('remoteCodeInput')?.blur(); document.getElementById('btnCloseProngModal')?.click(); return true; })()`).catch(() => {});
  await page.waitFor(`document.getElementById('copyCodeBox') === null`, 'PRONG modal close', 2500).catch(() => {});
}

async function checkForcedColors(page, vp, rec) {
  await resetToRoom(page);
  await page.cdp.send('Emulation.setEmulatedMedia', {
    media: '',
    features: [{ name: 'forced-colors', value: 'active' }]
  });
  await page.settle(120);

  await page.click('#dockBtnCare', 'CARE dock button (forced colors)');
  await page.waitFor(`document.querySelector('#hudPanelDrawer.open') !== null`, 'CARE drawer open (forced colors)', 4000);
  await page.settle(100);

  const result = await page.evaluate(`(() => {
    const matches = window.matchMedia('(forced-colors: active)').matches;
    const probe = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const style = getComputedStyle(el);
      return {
        borderStyle: style.borderTopStyle,
        borderWidth: style.borderTopWidth,
        outlineStyle: style.outlineStyle,
        background: style.backgroundColor,
        boxShadow: style.boxShadow
      };
    };
    return {
      matches,
      drawer: probe('#hudPanelDrawer'),
      dockBtn: probe('#dockBtnCare'),
      controlBtn: probe('#btn-a'),
      panel: probe('.drawer-header'),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    };
  })()`);

  const problems = [];
  if (!result.matches) problems.push('forced-colors media query did not activate');
  for (const key of ['drawer', 'dockBtn', 'controlBtn']) {
    const probe = result[key];
    if (!probe) problems.push(`${key} missing`);
    else if (probe.borderStyle === 'none' || parseFloat(probe.borderWidth) <= 0) {
      problems.push(`${key} has no visible border (${probe.borderStyle} ${probe.borderWidth})`);
    }
  }
  if (result.scrollWidth > result.innerWidth + 0.5) {
    problems.push(`horizontal overflow under forced colors (${result.scrollWidth} > ${result.innerWidth})`);
  }
  rec.assert('forced-colors', problems.length === 0, result, problems.join('; '));

  await resetToRoom(page);
  await page.cdp.send('Emulation.setEmulatedMedia', { media: '', features: [] }).catch(() => {});
  await page.settle(60);
  return result;
}

async function checkReducedMotion(page, vp, rec) {
  const mark = Date.now();
  await page.cdp.send('Emulation.setEmulatedMedia', {
    media: '',
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  });
  await page.settle(120);

  const result = await page.evaluate(`(() => {
    const matches = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const btn = document.querySelector('.dock-btn');
    const style = btn ? getComputedStyle(btn) : null;
    return {
      matches,
      transitionDuration: style?.transitionDuration || null,
      transitionDelay: style?.transitionDelay || null,
      animationDuration: style?.animationDuration || null
    };
  })()`);
  await page.settle(80);

  const durations = parseSeconds(result.transitionDuration);
  const problems = [];
  if (!result.matches) problems.push('prefers-reduced-motion media query did not activate');
  if (!durations.length || durations.some((value) => !Number.isFinite(value))) {
    problems.push(`unparseable transition-duration "${result.transitionDuration}"`);
  } else if (durations.some((value) => value > 0.01)) {
    problems.push(`dock transition-duration ${result.transitionDuration} > 0.01s`);
  }
  const errors = page.errorsSince(mark);
  if (errors.length) problems.push(`page errors during reduced-motion pass: ${errors.map((entry) => entry.text).join(' | ')}`);

  rec.assert('reduced-motion', problems.length === 0, { ...result, errors: errors.length }, problems.join('; '));

  await page.cdp.send('Emulation.setEmulatedMedia', { media: '', features: [] }).catch(() => {});
  await page.settle(60);
  return result;
}

// ---------------------------------------------------------------------------
// Global checks
// ---------------------------------------------------------------------------
async function checkInstallability(page, origin, rec) {
  let installability = null;
  let apiAvailable = false;
  let apiError = null;
  try {
    installability = await page.cdp.send('Page.getInstallabilityErrors', {}).catch((error) => {
      apiError = error.message;
      return null;
    });
    apiAvailable = installability !== null;
  } catch (error) {
    apiError = error.message;
  }

  let manifestErrors = null;
  try {
    const appManifest = await page.cdp.send('Page.getAppManifest', {});
    manifestErrors = appManifest?.errors ?? null;
    if (!apiAvailable && manifestErrors && manifestErrors.length === 0) apiAvailable = true;
  } catch (error) {
    manifestErrors = apiError || error.message;
  }

  const errors = installability?.installabilityErrors || [];
  const detail = {
    api: apiAvailable ? 'Page.getInstallabilityErrors' : 'unavailable',
    apiError,
    errors,
    manifestErrors
  };
  // Chrome reports installability problems per missing criterion. A non-empty
  // list is a real product defect, not harness noise; surface it as a failure.
  rec.assert(
    'pwa-installability-errors',
    apiAvailable && errors.length === 0,
    detail,
    apiAvailable ? `installability errors: ${JSON.stringify(errors)}` : `Page.getInstallabilityErrors unavailable: ${apiError}`
  );

  let manifest = null;
  let manifestFetch = null;
  try {
    const response = await fetch(`${origin}/manifest.json`, { signal: AbortSignal.timeout(10000) });
    manifestFetch = { status: response.status, contentType: response.headers.get('content-type') };
    manifest = await response.json();
  } catch (error) {
    manifestFetch = { error: error.message };
  }

  const manifestProblems = [];
  const required = ['id', 'name', 'short_name', 'start_url', 'scope', 'display', 'background_color', 'theme_color', 'icons'];
  for (const field of required) {
    if (manifest?.[field] === undefined || manifest?.[field] === null || manifest?.[field] === '') {
      manifestProblems.push(`missing ${field}`);
    }
  }
  const sizes = new Set((manifest?.icons || []).map((icon) => icon.sizes));
  if (!sizes.has('192x192')) manifestProblems.push('no 192x192 icon');
  if (!sizes.has('512x512')) manifestProblems.push('no 512x512 icon');
  if (!['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].includes(manifest?.display)) {
    manifestProblems.push(`unexpected display "${manifest?.display}"`);
  }

  rec.assert('manifest-required-fields', manifestProblems.length === 0, {
    fetch: manifestFetch,
    id: manifest?.id,
    name: manifest?.name,
    short_name: manifest?.short_name,
    start_url: manifest?.start_url,
    scope: manifest?.scope,
    display: manifest?.display,
    theme_color: manifest?.theme_color,
    background_color: manifest?.background_color,
    icons: (manifest?.icons || []).map((icon) => ({ src: icon.src, sizes: icon.sizes, purpose: icon.purpose }))
  }, manifestProblems.join('; '));

  return { installability: detail, manifest: manifestFetch };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const started = Date.now();
  const summary = {
    ok: false,
    phase: 'phase4-device-matrix',
    startedAt: new Date().toISOString(),
    durationMs: 0,
    node: process.version,
    chromePath: null,
    build: null,
    baseUrl: null,
    viewports: [],
    globalChecks: [],
    installability: null,
    manifest: null,
    diagnostics: { exceptions: [], consoleErrors: [], ignored: [] },
    cleanup: {}
  };

  let server = null;
  let chrome = null;
  let userDataDir = null;
  let cdp = null;
  let page = null;

  try {
    if (typeof WebSocket !== 'function') {
      throw new Error('This harness needs the built-in global WebSocket (Node 22+, or Node 20 with --experimental-websocket).');
    }

    const chromePath = findChrome();
    if (!chromePath) throw new Error('No Chrome/Chromium binary found. Set CHROME_BIN.');
    summary.chromePath = chromePath;
    console.error(`Chrome: ${chromePath}`);

    console.error('Building app…');
    summary.build = buildApp();
    console.error(summary.build.split('\n').map((line) => `  ${line}`).join('\n'));

    server = await startServer();
    const port = server.address().port;
    const origin = `http://127.0.0.1:${port}`;
    summary.baseUrl = `${origin}/`;
    console.error(`Serving dist/ at ${summary.baseUrl}`);

    userDataDir = await mkdtemp(path.join(tmpdir(), 'aetheria-device-matrix-'));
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

    page = new Page(cdp);
    page.installCollectors();

    // Boot at the primary phone viewport so later viewport switches are pure
    // emulation changes and no reload is needed.
    const bootVp = VIEWPORTS.find((vp) => vp.id === 'phone-390x844');
    await applyViewport(page, bootVp);
    await cdp.send('Page.reload', { ignoreCache: true });
    await waitForBoot(page);
    const tutorial = await dismissTutorial(page);
    console.error(`Boot OK (tutorial ${tutorial.dismissed ? 'dismissed' : 'not shown'}).`);

    for (const vp of VIEWPORTS) {
      const viewportStart = Date.now();
      const rec = makeRecorder();
      console.error(`\n▶ ${vp.id} (${vp.width}x${vp.height}, mobile=${vp.mobile})`);

      try {
        await resetToRoom(page);
        await applyViewport(page, vp);
        // The habitat rails and dock relayout from the resize event; give the
        // canvas renderer one more frame before measuring.
        await page.waitFor(
          `document.getElementById('liveVitalsStrip')?.getBoundingClientRect().width > 0`,
          'HUD relayout',
          5000
        );
        await page.settle(80);

        await checkOverflow(page, vp, rec);
        await checkDock(page, vp, rec);
        await checkTouchTargets(page, vp, rec);
        await checkCareDrawer(page, vp, rec);
        const semantics = await checkSemantics(page, vp, rec);

        let keyboard = null;
        if (SOFT_KEYBOARD_VIEWPORTS.has(vp.id)) {
          keyboard = await checkSoftKeyboard(page, vp, rec);
        } else {
          await closeProngModal(page);
        }

        await checkForcedColors(page, vp, rec);
        await checkReducedMotion(page, vp, rec);

        const ok = rec.checks.every((check) => check.ok);
        summary.viewports.push({
          id: vp.id,
          width: vp.width,
          height: vp.height,
          mobile: vp.mobile,
          touch: vp.touch,
          note: vp.note,
          ok,
          durationMs: Date.now() - viewportStart,
          checks: rec.checks,
          ...(keyboard ? { softKeyboard: keyboard } : {}),
          semantics: semantics.semantics
        });
        console.error(`  ${ok ? '✓ PASS' : '✗ FAIL'} (${Date.now() - viewportStart}ms)`);
      } catch (error) {
        summary.viewports.push({
          id: vp.id,
          width: vp.width,
          height: vp.height,
          mobile: vp.mobile,
          touch: vp.touch,
          note: vp.note,
          ok: false,
          durationMs: Date.now() - viewportStart,
          checks: rec.checks,
          fatalError: String(error?.message || error).slice(0, 3000)
        });
        console.error(`  ✗ FATAL ${error?.message || error}`);
        await resetToRoom(page).catch(() => {});
      }
    }

    // Installability is measured on a live page in the primary phone viewport.
    const globalRec = makeRecorder();
    await applyViewport(page, bootVp);
    await resetToRoom(page);
    const install = await checkInstallability(page, origin, globalRec);
    summary.installability = install.installability;
    summary.manifest = install.manifest;
    summary.globalChecks = globalRec.checks;

    const filtered = page.allFilteredErrors();
    summary.diagnostics.exceptions = page.exceptions.filter((entry) => !isIgnoredError(entry.text)).slice(0, 50);
    summary.diagnostics.consoleErrors = page.logErrors.filter((entry) => !isIgnoredError(entry.text)).slice(0, 50);
    summary.diagnostics.ignored = [...page.exceptions, ...page.logErrors]
      .filter((entry) => isIgnoredError(entry.text))
      .slice(0, 50)
      .map((entry) => ({ kind: entry.kind, text: entry.text }));

    summary.ok = summary.viewports.length === VIEWPORTS.length
      && summary.viewports.every((vp) => vp.ok)
      && summary.globalChecks.every((check) => check.ok)
      && filtered.length === 0;
  } catch (error) {
    summary.ok = false;
    summary.fatalError = String(error?.stack || error?.message || error).slice(0, 5000);
    console.error(`\nFATAL: ${error?.message || error}`);
  } finally {
    summary.durationMs = Date.now() - started;
    if (page) {
      summary.diagnostics.exceptions = page.exceptions.filter((entry) => !isIgnoredError(entry.text)).slice(0, 50);
      summary.diagnostics.consoleErrors = page.logErrors.filter((entry) => !isIgnoredError(entry.text)).slice(0, 50);
      summary.diagnostics.ignored = [...page.exceptions, ...page.logErrors]
        .filter((entry) => isIgnoredError(entry.text))
        .slice(0, 50)
        .map((entry) => ({ kind: entry.kind, text: entry.text }));
      const filtered = page.allFilteredErrors();
      if (filtered.length && summary.ok) summary.ok = false;
    }

    try { cdp?.close(); } catch {}

    if (chrome?.child && chrome.child.exitCode === null) {
      try { chrome.child.kill('SIGTERM'); } catch {}
      await waitForExit(chrome.child, 2000);
      summary.cleanup.chromeStopped = true;
    }
    if (chrome?.stderr) summary.chromeStderrTail = chrome.stderr().slice(-2000);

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

    summary.summary = {
      viewports: summary.viewports.length,
      viewportsPassed: summary.viewports.filter((vp) => vp.ok).length,
      checks: summary.viewports.reduce((sum, vp) => sum + (vp.checks?.length || 0), 0) + summary.globalChecks.length,
      checksPassed: summary.viewports.reduce((sum, vp) => sum + (vp.checks || []).filter((check) => check.ok).length, 0)
        + summary.globalChecks.filter((check) => check.ok).length
    };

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
  process.exitCode = 1;
});
