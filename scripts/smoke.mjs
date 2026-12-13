#!/usr/bin/env node
// Dependency-free startup smoke test.
// Builds the app, serves dist/ locally, opens it in headless Chrome, and
// verifies that the HUD mounted (data-booted + live vitals content) instead of
// showing the fatal boot overlay. Exits non-zero on failure.
import { createServer } from 'node:http';
import { localStartFixture } from './local-start.mjs';
import { readFile, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = path.join(root, 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.aether': 'application/json; charset=utf-8'
};

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.CHROME_PATH,
    'google-chrome',
    'google-chrome-stable',
    'chromium',
    'chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);

  for (const candidate of candidates) {
    const check = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
    if (!check.error && check.status === 0) return candidate;
  }
  return null;
}

function buildApp() {
  const viteBin = path.join(root, 'node_modules/vite/bin/vite.js');
  if (!existsSync(viteBin)) {
    console.error('✗ Vite is not installed. Run npm install first.');
    process.exit(1);
  }
  const result = spawnSync(process.execPath, [viteBin, 'build'], {
    cwd: root,
    encoding: 'utf8'
  });
  if (result.status !== 0) {
    console.error('✗ Build failed:\n', result.stdout, result.stderr);
    process.exit(1);
  }
  return true;
}

function startServer() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      try {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        const requested = urlPath === '/' ? '/index.html' : urlPath;
        let filePath = path.normalize(path.join(dist, requested));
        if (!filePath.startsWith(dist)) {
          res.writeHead(403).end('Forbidden');
          return;
        }

        let fileStat = await stat(filePath).catch(() => null);
        if (!fileStat || fileStat.isDirectory()) {
          filePath = path.join(dist, 'index.html');
          fileStat = await stat(filePath).catch(() => null);
        }
        if (!fileStat) {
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

    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function runChrome(chrome, args) {
  return new Promise((resolve) => {
    const child = spawn(chrome, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => finish({ status: null, signal: null, stdout, stderr, error }));
    child.on('close', (status, signal) => finish({ status, signal, stdout, stderr, error: null }));

    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      finish({ status: null, signal: 'SIGKILL', stdout, stderr, error: new Error('Chrome smoke timeout') });
    }, 40000);
  });
}

async function main() {
  const chrome = findChrome();
  if (!chrome) {
    console.error('✗ No Chrome/Chromium binary found. Set CHROME_BIN to run the smoke test.');
    process.exit(1);
  }

  buildApp();
  const server = await startServer();
  const port = server.address().port;
  const userDataDir = path.join(tmpdir(), `aetheria-smoke-${process.pid}`);

  try {
    const result = await runChrome(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--disable-sync',
      '--no-first-run',
      '--no-default-browser-check',
      '--mute-audio',
      '--dump-dom',
      '--virtual-time-budget=8000',
      `--user-data-dir=${userDataDir}`,
      `http://127.0.0.1:${port}/`
    ]);

    const dom = result.stdout || '';
    const booted = dom.includes('data-booted="true"');
    const hasVitals = dom.includes('WARMTH') || dom.includes('HATCH') || dom.includes('FOOD');
    const a11y = {
      firstVisit: dom.includes('data-start-choice="local"'),
      viewportZoomable: !/maximum-scale|user-scalable=no/.test(dom),
      canvasLabel: dom.includes('id="lcdCanvas"') && dom.includes('aria-label="Something in the Static habitat canvas"'),
      drawerNoLive: !/id="hudPanelDrawer"[^>]*aria-live/.test(dom),
      toastLive: dom.includes('id="toastLive"'),
      gameStatus: dom.includes('id="gameStatus"'),
      prongButton: /<button[^>]*id="prongPort"/.test(dom)
    };
    const a11yOk = Object.values(a11y).every(Boolean);

    if (booted && hasVitals && a11yOk) {
      console.log('✓ Startup smoke passed: HUD mounted with live vitals and accessibility contract.');
      if (result.stderr) {
        const noise = result.stderr.split('\n').filter(line => /error|exception/i.test(line)).slice(0, 3);
        if (noise.length) console.log('  Chrome diagnostics:', noise.join(' | '));
      }
      process.exitCode = 0;
    } else {
      console.error('✗ Startup smoke failed.');
      console.error(`  booted=${booted} vitals=${hasVitals} a11y=${JSON.stringify(a11y)}`);
      console.error(`  chromeStatus=${result.status} signal=${result.signal} stdout=${dom.length} stderr=${(result.stderr || '').length}`);
      if (result.error) console.error(result.error);
      if (result.stderr) console.error(result.stderr.slice(0, 2500));
      if (dom) console.error(dom.slice(0, 1500));
      process.exitCode = 1;
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
    await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
