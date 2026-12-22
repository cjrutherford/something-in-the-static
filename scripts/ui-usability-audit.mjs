#!/usr/bin/env node
/**
 * Something in the Static — Dependency-free UI Usability & Viewport Layout Audit.
 *
 * Launches headless Chrome via CDP against the built `dist/` bundle and checks
 * zero bounding-box overlap, zero clipping, and always-accessible pet care HUD
 * across 5 viewports and 3 pop-out modes.
 *
 * USAGE:
 *   node scripts/ui-usability-audit.mjs
 */
import { createServer } from 'node:http';
import { readFile, rm, stat, mkdtemp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localStartFixture } from './local-start.mjs';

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
  '.webp': 'image/webp'
};

const VIEWPORTS = [
  { name: 'desktop_1280x800', width: 1280, height: 800, mobile: false },
  { name: 'narrow_desktop_800x600', width: 800, height: 600, mobile: false },
  { name: 'portrait_phone_390x844', width: 390, height: 844, mobile: true },
  { name: 'small_phone_360x640', width: 360, height: 640, mobile: true },
  { name: 'landscape_phone_844x390', width: 844, height: 390, mobile: true }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'google-chrome',
    'chromium'
  ].filter(Boolean);
  for (const c of candidates) {
    const res = spawnSync(c, ['--version'], { stdio: 'ignore' });
    if (!res.error && res.status === 0) return c;
  }
  return null;
}

function buildApp() {
  if (!existsSync(VITE_BIN)) throw new Error('Vite not found');
  const res = spawnSync(process.execPath, [VITE_BIN, 'build'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (res.status !== 0) throw new Error(`vite build failed:\n${(res.stderr || res.stdout || '').slice(-3000)}`);
}

function startServer() {
  return new Promise((resolve, reject) => {
    const server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url || '/', 'http://127.0.0.1');
        const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
        let filePath = path.resolve(DIST, rel || 'index.html');
        if (filePath !== DIST && !filePath.startsWith(DIST + path.sep)) return res.writeHead(403).end();
        let info = await stat(filePath).catch(() => null);
        if (info?.isDirectory()) { filePath = path.join(filePath, 'index.html'); info = await stat(filePath).catch(() => null); }
        if (!info && !path.extname(rel)) { filePath = path.join(DIST, 'index.html'); info = await stat(filePath).catch(() => null); }
        if (!info) return res.writeHead(404).end();
        const body = localStartFixture(filePath, await readFile(filePath));
        res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(body);
      } catch (err) {
        res.writeHead(500).end(String(err));
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 0; this.pending = new Map(); this.errors = []; }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((res, rej) => { this.ws.addEventListener('open', res, { once: true }); this.ws.addEventListener('error', rej, { once: true }); });
    this.ws.addEventListener('message', (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.errors.push(msg.params?.exceptionDetails?.text || 'Runtime exception');
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const res = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result?.value;
  }
  close() { try { this.ws?.close(); } catch {} }
}

async function launchChrome(chromeBin) {
  const userDataDir = await mkdtemp(path.join(tmpdir(), 'sits-ui-audit-'));
  const child = spawn(chromeBin, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=0', `--user-data-dir=${userDataDir}`, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let wsUrl = null;
  const deadline = Date.now() + 15000;
  let stderr = '';
  child.stderr.on('data', (d) => {
    stderr += d.toString();
    const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (m) wsUrl = m[1];
  });
  while (!wsUrl && Date.now() < deadline) await sleep(50);
  if (!wsUrl) throw new Error(`Chrome failed to start:\n${stderr}`);

  const port = new URL(wsUrl).port;
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
  const page = targets.find((t) => t.type === 'page') || targets[0];
  return { child, userDataDir, wsUrl: page.webSocketDebuggerUrl };
}

function boxOverlaps(a, b, tol = 1.5) {
  if (!a || !b) return false;
  return a.x < b.x + b.width - tol && a.x + a.width > b.x + tol &&
         a.y < b.y + b.height - tol && a.y + a.height > b.y + tol;
}

function boxInside(inner, outer, tol = 2) {
  if (!inner || !outer) return false;
  return inner.x >= outer.x - tol &&
         inner.y >= outer.y - tol &&
         inner.x + inner.width <= outer.x + outer.width + tol &&
         inner.y + inner.height <= outer.y + outer.height + tol;
}

const failures = [];
function check(ok, msg) {
  if (!ok) {
    failures.push(msg);
    console.error('  ✗ FAIL:', msg);
  }
}

async function auditViewport(cdp, baseUrl, vp) {
  console.error(`\n[Audit] ${vp.name} (${vp.width}×${vp.height}, mobile=${vp.mobile})`);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.mobile
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: vp.mobile, maxTouchPoints: vp.mobile ? 5 : 1 });

  await cdp.send('Page.navigate', { url: `${baseUrl}/?debug=1` });
  await sleep(600);

  // Seed a hatched Rookie companion + tutorial/onboarding seen so we can audit all gameplay screens cleanly.
  await cdp.eval(`(() => {
    localStorage.clear();
    localStorage.setItem('AETHERIA_TUTORIAL_SEEN', 'true');
    localStorage.setItem('AETHERIA_ONBOARDING', JSON.stringify({
      prologueSeen: true, dismissed: true, steps: { warm: true, name: true, hatch: true, feed: true, play: true, clean: true, sleep: true }, chaptersSeen: { driftfall: true }
    }));
    const pet = {
      name: 'Ember', speciesId: 'emberpup', originEggId: 'egg_solar',
      hunger: 80, happiness: 85, energy: 90, health: 100,
      atk: 26, def: 22, spd: 20, maxHp: 120, bond: 40,
      inventory: { meat: 5, energyBerries: 5, elementalShards: 10, ancientRunes: 3 },
      birthTimestamp: Date.now() - 86400000, stageStartedTimestamp: Date.now() - 3600000,
      lastSimTimestamp: Date.now()
    };
    localStorage.setItem('AETHERIA_SANCTUARY_V2', JSON.stringify([pet]));
    localStorage.setItem('AETHERIA_ACTIVE_SLOT', '0');
  })()`);

  await cdp.send('Page.navigate', { url: `${baseUrl}/?debug=1` });
  await sleep(900);

  const measureChrome = () => cdp.eval(`(() => {
    const r = (el) => {
      if (!el || el.hidden) return null;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') return null;
      const b = el.getBoundingClientRect();
      return b.height > 0 && b.width > 0 ? { x: b.left, y: b.top, width: b.width, height: b.height, bottom: b.bottom, right: b.right } : null;
    };
    const dbg = window.__AETHERIA_DEBUG__;
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      screenMode: dbg?.screenMode,
      safeTop: dbg?.renderer?.safeTop,
      safeBottom: dbg?.renderer?.safeBottom,
      stage: dbg?.renderer?.getStageRect?.(6),
      layoutBoxes: dbg?.renderer?.layoutBoxes || {},
      topBar: r(document.querySelector('.hud-top-bar')),
      bottomBar: r(document.querySelector('.hud-bottom-controls')),
      careBtn: r(document.getElementById('dockBtnCare')),
      touchBar: r(document.getElementById('touchDungeonControls')),
      drawer: r(document.querySelector('.hud-panel-drawer.open')),
      card: r(document.getElementById('habitatCompanionCard')),
      coach: r(document.getElementById('coachCaption')),
      canvasPainted: (() => {
        const c = document.getElementById('lcdCanvas');
        if (!c || !c.width || !c.height) return false;
        const px = c.getContext('2d').getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data;
        return px[3] > 0;
      })()
    };
  })()`);

  // 1. Sanctuary Home
  const home = await measureChrome();
  check(home.canvasPainted, `${vp.name} [home]: canvas must be painted (not wiped blank)`);
  check(home.scrollWidth <= vp.width + 1, `${vp.name} [home]: horizontal overflow (${home.scrollWidth} > ${vp.width})`);
  check(Boolean(home.topBar), `${vp.name} [home]: topBar missing`);
  check(Boolean(home.bottomBar && home.careBtn), `${vp.name} [home]: bottomBar/careBtn missing`);
  check(!boxOverlaps(home.topBar, home.bottomBar), `${vp.name} [home]: topBar overlaps bottomBar`);
  if (home.card) {
    check(!boxOverlaps(home.card, home.bottomBar), `${vp.name} [home]: companion card overlaps bottomBar`);
  }

  // 2. Open key drawers (CARE, EVOLVE, STATUS, SYSTEM)
  for (const id of ['dockBtnCare', 'dockBtnEvolve', 'dockBtnStatus', 'dockBtnSystem']) {
    await cdp.eval(`document.getElementById('${id}').click()`);
    await sleep(220);
    const d = await measureChrome();
    check(Boolean(d.drawer), `${vp.name} [${id}]: drawer failed to open`);
    if (d.drawer) {
      check(!boxOverlaps(d.drawer, d.topBar), `${vp.name} [${id}]: drawer overlaps topBar`);
      check(!boxOverlaps(d.drawer, d.bottomBar), `${vp.name} [${id}]: drawer overlaps bottomBar`);
      check(d.drawer.y >= -1 && d.drawer.bottom <= vp.height + 1, `${vp.name} [${id}]: drawer outside viewport`);
    }
    await cdp.eval(`document.getElementById('${id}').click()`);
    await sleep(150);
  }

  // 3. Enter Dungeon Crawl
  await cdp.eval(`(() => {
    const dbg = window.__AETHERIA_DEBUG__;
    document.getElementById('dockBtnExplore').click();
  })()`);
  await sleep(200);
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('#hudPanelDrawer button')].find(b => /Dungeon|Expedition/i.test(b.textContent));
    btn?.click();
  })()`);
  await sleep(250);
  // Start dungeon run if at gateway
  await cdp.eval(`(() => {
    const dbg = window.__AETHERIA_DEBUG__;
    if (!dbg.expedition.inDungeonRun) dbg.expedition.startDungeonRun();
    dbg.refreshUi();
    window.dispatchEvent(new Event('resize'));
  })()`);
  await sleep(350);

  const dung = await measureChrome();
  check(dung.canvasPainted, `${vp.name} [dungeon]: dungeon canvas must be painted (not wiped blank)`);
  check(Boolean(dung.topBar), `${vp.name} [dungeon]: top vitals bar MUST remain visible during dungeon`);
  check(Boolean(dung.bottomBar && dung.careBtn), `${vp.name} [dungeon]: pet care dock MUST remain visible during dungeon`);
  const dBox = dung.layoutBoxes?.dungeon;
  check(Boolean(dBox), `${vp.name} [dungeon]: dungeon layoutBoxes missing`);
  if (dBox) {
    const vpBox = { x: 0, y: 0, width: vp.width, height: vp.height };
    for (const part of ['header', 'resource', 'arena', 'panel', 'minimap', 'legend']) {
      check(boxInside(dBox[part], vpBox), `${vp.name} [dungeon]: ${part} outside viewport (${JSON.stringify(dBox[part])})`);
      check(!boxOverlaps(dBox[part], dung.topBar), `${vp.name} [dungeon]: ${part} overlaps topBar`);
      check(!boxOverlaps(dBox[part], dung.bottomBar), `${vp.name} [dungeon]: ${part} overlaps pet care dock!`);
      if (dung.touchBar) {
        check(!boxOverlaps(dBox[part], dung.touchBar), `${vp.name} [dungeon]: ${part} overlaps mobile touch bar!`);
      }
    }
    check(boxInside(dBox.minimap, dBox.panel), `${vp.name} [dungeon]: minimap spills outside panel`);
    check(boxInside(dBox.legend, dBox.panel), `${vp.name} [dungeon]: minimap legend spills outside panel`);
    check(!boxOverlaps(dBox.arena, dBox.panel), `${vp.name} [dungeon]: arena overlaps panel`);
    if (dung.touchBar) {
      check(!boxOverlaps(dung.touchBar, dung.bottomBar), `${vp.name} [dungeon]: touchBar overlaps bottomBar`);
    }
  }

  // 4. Dungeon Boss Defeated (DESCEND / EXTRACT buttons)
  await cdp.eval(`(() => {
    const dbg = window.__AETHERIA_DEBUG__;
    const map = dbg.expedition.dungeonMap;
    for (const r of map.rooms.values()) {
      if (r.isBoss) { map.playerX = r.x; map.playerY = r.y; r.isExplored = true; r.isCleared = true; }
    }
    map.sigilFound = true;
    map.bossDefeated = true;
    dbg.refreshUi();
  })()`);
  await sleep(250);
  const boss = await measureChrome();
  const bBox = boss.layoutBoxes?.dungeon;
  if (bBox?.exitBtn && bBox?.extractBtn) {
    check(boxInside(bBox.exitBtn, bBox.panel), `${vp.name} [dungeon-boss]: DESCEND button overflows panel`);
    check(boxInside(bBox.extractBtn, bBox.panel), `${vp.name} [dungeon-boss]: EXTRACT button overflows panel`);
    check(!boxOverlaps(bBox.exitBtn, boss.bottomBar), `${vp.name} [dungeon-boss]: DESCEND button covered by care dock`);
    check(!boxOverlaps(bBox.extractBtn, boss.bottomBar), `${vp.name} [dungeon-boss]: EXTRACT button covered by care dock`);
    if (boss.touchBar) {
      check(!boxOverlaps(bBox.exitBtn, boss.touchBar), `${vp.name} [dungeon-boss]: DESCEND button covered by touch bar`);
    }
  } else {
    check(false, `${vp.name} [dungeon-boss]: exitBtn/extractBtn missing`);
  }

  // 5. Dungeon Puzzle Modal & Reward Splash Card
  await cdp.eval(`(() => {
    const dbg = window.__AETHERIA_DEBUG__;
    dbg.expedition.activePuzzle = {
      title: 'ANCIENT SHRINE',
      prompt: 'Carved under the basin: "Feed me and I grow. Give me water and I die."',
      options: ['🔥 IGNIS', '💧 ABYSS', '🌿 TERRA']
    };
    dbg.refreshUi();
  })()`);
  await sleep(250);
  const puz = await measureChrome();
  check(Boolean(puz.layoutBoxes?.overlay), `${vp.name} [dungeon-puzzle]: overlay missing`);
  if (puz.layoutBoxes?.overlay) {
    check(!boxOverlaps(puz.layoutBoxes.overlay, puz.topBar), `${vp.name} [dungeon-puzzle]: overlaps topBar`);
    check(!boxOverlaps(puz.layoutBoxes.overlay, puz.bottomBar), `${vp.name} [dungeon-puzzle]: overlaps care dock`);
  }

  await cdp.eval(`(() => {
    const dbg = window.__AETHERIA_DEBUG__;
    dbg.expedition.activePuzzle = null;
    dbg.expedition.nodeResult = {
      title: 'INSCRIPTION RECOVERED',
      subtitle: 'A line on the wall reads: "Three notes make a door. Two are written."',
      isVictory: true,
      items: [
        { icon: '💎', name: 'Shards', count: 3 },
        { icon: '📜', name: 'Runes', count: 1 },
        { icon: '🍖', name: 'Meat', count: 2 }
      ]
    };
    dbg.refreshUi();
  })()`);
  await sleep(250);
  const rew = await measureChrome();
  check(Boolean(rew.layoutBoxes?.overlay), `${vp.name} [dungeon-reward]: overlay missing`);
  if (rew.layoutBoxes?.overlay) {
    check(!boxOverlaps(rew.layoutBoxes.overlay, rew.topBar), `${vp.name} [dungeon-reward]: overlaps topBar`);
    check(!boxOverlaps(rew.layoutBoxes.overlay, rew.bottomBar), `${vp.name} [dungeon-reward]: overlaps care dock`);
  }

  // 6. Open CARE drawer mid-dungeon
  await cdp.eval(`(() => {
    const dbg = window.__AETHERIA_DEBUG__;
    dbg.expedition.nodeResult = null;
    document.getElementById('dockBtnCare').click();
  })()`);
  await sleep(260);
  const midCare = await measureChrome();
  check(Boolean(midCare.drawer), `${vp.name} [mid-dungeon-care]: CARE drawer failed to open`);
  if (midCare.drawer) {
    check(!boxOverlaps(midCare.drawer, midCare.topBar), `${vp.name} [mid-dungeon-care]: drawer overlaps topBar/resume banner`);
    check(!boxOverlaps(midCare.drawer, midCare.bottomBar), `${vp.name} [mid-dungeon-care]: drawer overlaps bottom dock`);
  }
  // End dungeon cleanly before battle/drills
  await cdp.eval(`(() => {
    const dbg = window.__AETHERIA_DEBUG__;
    dbg.expedition.inDungeonRun = false;
    document.getElementById('dockBtnCare').click();
  })()`);
  await sleep(150);

  // 7. Battle scene
  await cdp.eval(`document.getElementById('dockBtnExplore').click()`);
  await sleep(200);
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('#hudPanelDrawer button')].find(b => /Colosseum/i.test(b.textContent));
    btn?.click();
  })()`);
  await sleep(200);
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('#hudPanelDrawer button')].find(b => /LV\.|Challenger|Ember|Puffil|Spar/i.test(b.textContent));
    btn?.click();
  })()`);
  await sleep(300);
  const bat = await measureChrome();
  if (bat.layoutBoxes?.battle) {
    for (const part of ['p1Bar', 'p2Bar', 'intentBar', 'actionBar']) {
      check(!boxOverlaps(bat.layoutBoxes.battle[part], bat.topBar), `${vp.name} [battle]: ${part} overlaps topBar`);
      check(!boxOverlaps(bat.layoutBoxes.battle[part], bat.bottomBar), `${vp.name} [battle]: ${part} overlaps bottomBar`);
    }
  }
  await cdp.eval(`(() => { window.__AETHERIA_DEBUG__.battleEngine.inProgress = false; document.getElementById('dockBtnStatus').click(); document.getElementById('dockBtnStatus').click(); })()`);
  await sleep(150);

  // 8. Guard & Combo drills
  for (const [label, regex, boxKey] of [
    ['guard-drill', /Guard Timing/i, 'guardDrill'],
    ['combo-drill', /Combo Sequence/i, 'comboDrill']
  ]) {
    await cdp.eval(`document.getElementById('dockBtnTrain').click()`);
    await sleep(200);
    await cdp.eval(`(() => {
      const btn = [...document.querySelectorAll('#hudPanelDrawer button')].find(b => ${regex}.test(b.textContent));
      btn?.click();
    })()`);
    await sleep(300);
    const dr = await measureChrome();
    const box = dr.layoutBoxes?.[boxKey];
    if (box) {
      const target = box.bar || box.panel;
      check(!boxOverlaps(target, dr.topBar), `${vp.name} [${label}]: controls overlap topBar`);
      check(!boxOverlaps(target, dr.bottomBar), `${vp.name} [${label}]: controls overlap bottomBar`);
    }
    await cdp.eval(`document.getElementById('dockBtnStatus').click(); document.getElementById('dockBtnStatus').click();`);
    await sleep(150);
  }
}

async function auditPopouts(cdp, baseUrl) {
  const cases = [
    { name: 'mode_konfab', url: `${baseUrl}/?mode=konfab`, width: 1280, height: 800, mobile: false, sel: '#konfabWidgetRoot' },
    { name: 'mode_bubble', url: `${baseUrl}/?mode=bubble`, width: 390, height: 844, mobile: true, sel: '#mobileBubbleRoot' },
    { name: 'mode_minimal', url: `${baseUrl}/?mode=minimal`, width: 420, height: 520, mobile: false, sel: '#lcdCanvas' }
  ];
  for (const c of cases) {
    console.error(`\n[Audit] ${c.name}`);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: c.width, height: c.height, deviceScaleFactor: 1, mobile: c.mobile });
    await cdp.send('Page.navigate', { url: c.url });
    await sleep(600);
    const res = await cdp.eval(`(() => {
      const el = document.querySelector('${c.sel}');
      const r = el?.getBoundingClientRect();
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        found: Boolean(r && r.width > 0 && r.height > 0),
        rect: r ? { x: r.left, y: r.top, width: r.width, height: r.height } : null
      };
    })()`);
    check(res.found, `${c.name}: primary element ${c.sel} missing or zero-size`);
    check(res.scrollWidth <= c.width + 2, `${c.name}: horizontal overflow (${res.scrollWidth} > ${c.width})`);
    if (res.rect) {
      check(boxInside(res.rect, { x: 0, y: 0, width: c.width, height: c.height }, 4), `${c.name}: ${c.sel} clipped outside viewport (${JSON.stringify(res.rect)})`);
    }
  }
}

async function auditFirstPetFlow(cdp, baseUrl) {
  console.error('\n[Audit] first_pet_guided_flow (390×844)');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp.send('Page.navigate', { url: `${baseUrl}/?debug=1` });
  await sleep(500);
  await cdp.eval(`localStorage.clear()`);
  await cdp.send('Page.navigate', { url: `${baseUrl}/?debug=1` });
  await sleep(700);

  // Skip prologue & dismiss arrival card
  await cdp.eval(`document.getElementById('btnTutorialSkip')?.click()`);
  await sleep(300);
  await cdp.eval(`document.getElementById('btnTutorialSkip')?.click()`);
  await sleep(350);

  // Warm shell 3x via coach action button
  for (let i = 0; i < 3; i++) {
    await cdp.eval(`document.querySelector('#coachCaption button[data-coach="warm"]')?.click()`);
    await sleep(150);
  }
  await sleep(700);
  // Name companion via rename modal
  const nameBtnExists = await cdp.eval(`Boolean(document.querySelector('#coachCaption button[data-coach="name"]'))`);
  check(nameBtnExists, 'first_pet: coach should offer Name it button after 3 warmth taps');
  await cdp.eval(`document.querySelector('#coachCaption button[data-coach="name"]')?.click()`);
  await sleep(250);
  await cdp.eval(`(() => {
    const input = document.getElementById('renamePetInput');
    if (input) { input.value = 'Nova'; input.dispatchEvent(new Event('input', { bubbles: true })); }
    document.getElementById('btnRenameSave')?.click();
  })()`);
  await sleep(750);

  // First Light hatch via coach button
  const hatchBtnExists = await cdp.eval(`Boolean(document.querySelector('#coachCaption button[data-coach="hatch"]'))`);
  check(hatchBtnExists, 'first_pet: coach should offer First Light button after naming');
  await cdp.eval(`document.querySelector('#coachCaption button[data-coach="hatch"]')?.click()`);
  await sleep(350);
  // Dismiss evolution ceremony
  await cdp.eval(`document.getElementById('btn-b')?.click()`);
  await sleep(800);

  // First Meal: coach opens CARE drawer, spotlights PROTEIN MEAT, and fresh hatchling has appetite (< 100 satiety)
  const feedStep = await cdp.eval(`(() => {
    const cap = document.getElementById('coachCaption');
    const txt = cap?.textContent || '';
    const sat = window.__AETHERIA_DEBUG__?.pet?.satiety;
    document.querySelector('#coachCaption button[data-coach="feed"]')?.click();
    return { txt, sat };
  })()`);
  check(/First meal/i.test(feedStep.txt), `first_pet: expected First meal coach step, got: ${feedStep.txt}`);
  check(feedStep.sat < 100, `first_pet: fresh hatchling should have appetite (<100 satiety) so First Meal works, got ${feedStep.sat}`);
  await sleep(250);

  const careSpotlight = await cdp.eval(`(() => {
    const banner = Boolean(document.querySelector('.drawer-guide-banner'));
    const spotlight = document.querySelector('.coach-spotlight-card .dom-card-title')?.textContent || '';
    const coachHiddenInDrawer = document.getElementById('coachCaption')?.hidden === true;
    document.querySelector('.coach-spotlight-card')?.click();
    return { banner, spotlight, coachHiddenInDrawer };
  })()`);
  check(careSpotlight.banner, 'first_pet: CARE drawer should show guided banner');
  check(/PROTEIN MEAT/i.test(careSpotlight.spotlight), `first_pet: expected PROTEIN MEAT spotlighted, got: ${careSpotlight.spotlight}`);
  check(careSpotlight.coachHiddenInDrawer, 'first_pet: floating coach caption should hide while inside target CARE drawer');
  await sleep(750);

  const fedDiet = await cdp.eval(`window.__AETHERIA_DEBUG__?.pet?.dietMeat || 0`);
  check(fedDiet >= 1, 'first_pet: clicking spotlighted PROTEIN MEAT should immediately feed companion');

  // Complete remaining Chapter I steps (play, clean, sleep) -> Chapter II opens -> wake up -> starter sill find arrives!
  await cdp.eval(`(() => {
    const p = window.__AETHERIA_DEBUG__.pet;
    p.playNurseryGame();
  })()`);
  await sleep(750);
  await cdp.eval(`(() => {
    const p = window.__AETHERIA_DEBUG__.pet;
    p.cleanPoop();
  })()`);
  await sleep(750);
  await cdp.eval(`(() => {
    const p = window.__AETHERIA_DEBUG__.pet;
    p.toggleSleep();
  })()`);
  await sleep(800);
  // Dismiss Chapter II card if shown
  await cdp.eval(`document.getElementById('btnTutorialSkip')?.click()`);
  await sleep(400);
  // Coach should prompt waking up so starter sill find can arrive
  const wakeBtn = await cdp.eval(`Boolean(document.querySelector('#coachCaption button[data-coach="wake"]'))`);
  check(wakeBtn, 'first_pet: Chapter II should offer one-tap Wake up when pet is sleeping from Chapter I');
  await cdp.eval(`document.querySelector('#coachCaption button[data-coach="wake"]')?.click()`);
  await sleep(900);
  const sillPending = await cdp.eval(`Boolean(window.__AETHERIA_DEBUG__?.pet?.sill?.pending)`);
  check(sillPending, 'first_pet: waking up into Chapter II should promptly deliver starter sill find');
}

async function main() {
  const chromeBin = findChrome();
  if (!chromeBin) throw new Error('Chrome/Chromium not found in PATH');
  buildApp();
  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const { child, userDataDir, wsUrl } = await launchChrome(chromeBin);
  const cdp = new CDP(wsUrl);
  try {
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    for (const vp of VIEWPORTS) await auditViewport(cdp, baseUrl, vp);
    await auditPopouts(cdp, baseUrl);
    await auditFirstPetFlow(cdp, baseUrl);
    check(cdp.errors.length === 0, `Page runtime exceptions: ${cdp.errors.join(' | ')}`);
  } finally {
    cdp.close();
    try { child.kill('SIGKILL'); } catch {}
    server.close();
    await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }

  console.log(JSON.stringify({ ok: failures.length === 0, failures }, null, 2));
  if (failures.length > 0) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(1); });
