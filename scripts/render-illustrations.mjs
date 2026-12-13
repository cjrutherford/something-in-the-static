#!/usr/bin/env node
// Render the editable SVG illustration masters to transparent 2048x2048 PNGs.
//
//   npm run illustrations:build
//
// Chrome is used as the SVG rasteriser so the repo stays dependency-free and
// the master remains editable. A missing Chrome is a hard failure: silently
// keeping a stale PNG would be worse than stopping.

import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const REGISTRY = path.join(ROOT, 'art-source/illustrations.json');
const SIZE = 2048;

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
  for (const candidate of candidates) {
    const check = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
    if (!check.error && check.status === 0) return candidate;
  }
  return null;
}

const chrome = findChrome();
if (!chrome) {
  console.error('✗ No Chrome/Chromium found. Set CHROME_BIN or install one.');
  process.exit(1);
}

const registry = JSON.parse(readFileSync(REGISTRY, 'utf8'));
const entries = Object.entries(registry.illustrations || {});
if (!entries.length) {
  console.error('✗ art-source/illustrations.json has no illustrations.');
  process.exit(1);
}

let rendered = 0;
for (const [speciesId, meta] of entries) {
  const master = meta.master;
  const svg = path.join(ROOT, master.replace(/\.png$/i, '.svg'));
  if (!existsSync(svg)) {
    console.warn(`  · skip ${speciesId}: ${path.relative(ROOT, svg)} not found`);
    continue;
  }

  const out = path.join(ROOT, master);
  const result = spawnSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--default-background-color=00000000',
    '--force-device-scale-factor=1',
    `--window-size=${SIZE},${SIZE}`,
    `--screenshot=${out}`,
    pathToFileURL(svg).href
  ], { stdio: 'ignore', timeout: 60_000 });

  if (result.status !== 0 || !existsSync(out)) {
    console.error(`✗ failed to render ${speciesId}`);
    process.exit(1);
  }

  const bytes = statSync(out).size;
  if (bytes < 10_000) {
    console.error(`✗ ${speciesId} output looks empty (${bytes} bytes)`);
    process.exit(1);
  }
  meta.width = SIZE;
  meta.height = SIZE;
  console.log(`  ✓ ${speciesId} → ${master} (${(bytes / 1024).toFixed(0)} KiB)`);
  rendered += 1;
}

writeFileSync(REGISTRY, `${JSON.stringify(registry, null, 2)}\n`);
console.log(`rendered ${rendered} illustration master(s) at ${SIZE}×${SIZE}`);
