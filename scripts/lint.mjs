#!/usr/bin/env node
// Dependency-free release policy checks.
// Run with `node scripts/lint.mjs` or `npm run lint`.
import { readdir, readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const failures = [];
const notes = [];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else files.push(full);
  }
  return files;
}

function rel(file) {
  return path.relative(root, file);
}

function fail(message) {
  failures.push(message);
}

async function main() {
  const srcDir = path.join(root, 'src');
  const srcFiles = (await walk(srcDir)).filter(file => /\.(js|mjs|css|html)$/.test(file));

  for (const file of srcFiles) {
    const text = await readFile(file, 'utf8');
    const name = rel(file);

    if (/\balert\s*\(/.test(text) || /\bconfirm\s*\(/.test(text)) {
      fail(`${name}: native alert/confirm is forbidden; use in-game modals or toasts`);
    }
    if (/(?<!\.)\bprompt\s*\(/.test(text)) {
      fail(`${name}: native prompt is forbidden; use an in-game input`);
    }
    if (/\beval\s*\(/.test(text) || /\bnew\s+Function\s*\(/.test(text)) {
      fail(`${name}: eval/new Function are forbidden`);
    }
  }

  const budgets = [
    ['src/main.js', 3000],
    ['src/renderer.js', 1900],
    ['src/style.css', 2400],
    ['src/adventure.js', 1000],
    ['src/evolution.js', 1300]
  ];
  for (const [file, max] of budgets) {
    const full = path.join(root, file);
    const text = await readFile(full, 'utf8');
    const lines = text.split('\n').length;
    if (lines > max) fail(`${file}: ${lines} lines exceeds the ${max}-line budget`);
  }

  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  for (const script of ['build', 'test', 'lint', 'verify']) {
    if (!pkg.scripts?.[script]) fail(`package.json: missing "${script}" script`);
  }

  const requiredFiles = [
    'README.md',
    '.github/workflows/ci.yml',
    'scripts/e2e.mjs',
    'scripts/pwa-check.mjs',
    'scripts/soak.mjs',
    'scripts/visual.mjs',
    'scripts/canvas-visual.mjs',
    'scripts/device-matrix.mjs',
    'scripts/save-cycle.mjs'
  ];
  for (const file of requiredFiles) {
    if (!existsSync(path.join(root, file))) fail(`missing release artifact: ${file}`);
  }

  if (existsSync(path.join(root, 'dist'))) {
    const assets = await walk(path.join(root, 'dist', 'assets')).catch(() => []);
    const js = assets.filter(file => file.endsWith('.js'));
    const css = assets.filter(file => file.endsWith('.css'));
    for (const file of js) {
      const size = (await stat(file)).size;
      if (size > 600 * 1024) fail(`${rel(file)}: ${(size / 1024).toFixed(0)} KiB exceeds the 600 KiB bundle budget`);
    }
    for (const file of css) {
      const size = (await stat(file)).size;
      if (size > 80 * 1024) fail(`${rel(file)}: ${(size / 1024).toFixed(0)} KiB exceeds the 80 KiB CSS budget`);
    }
    notes.push(`bundle: ${js.length} JS / ${css.length} CSS assets within budget`);
  } else {
    notes.push('bundle budgets skipped (dist/ not built)');
  }

  notes.push(`scanned ${srcFiles.length} source files`);
  if (failures.length) {
    console.error('✗ Release policy checks failed:');
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }
  console.log('✓ Release policy checks passed.');
  for (const note of notes) console.log(`  · ${note}`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
