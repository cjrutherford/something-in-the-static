import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const REGISTRY = path.join(ROOT, 'art-source/illustrations.json');
const EXPECTED = ['egg_prism', 'glintling', 'chimelet', 'sonari', 'prismarch', 'apex_harmonic'];

function pngSize(file) {
  const header = readFileSync(file).subarray(0, 24);
  assert.equal(header.toString('ascii', 1, 4), 'PNG', `${file} is not a PNG`);
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}

test('Season 1 illustration registry covers the six Astral forms', () => {
  const registry = JSON.parse(readFileSync(REGISTRY, 'utf8'));
  assert.ok(registry.illustrations);
  assert.deepEqual(Object.keys(registry.illustrations).sort(), [...EXPECTED].sort());
  for (const id of EXPECTED) {
    const meta = registry.illustrations[id];
    assert.equal(meta.status, 'draft', `${id} should remain draft until owner review`);
    assert.ok(meta.artist && meta.license && meta.provenance, `${id} is missing provenance`);
  }
});

test('every registered illustration has an editable SVG and a 2048 PNG', () => {
  const registry = JSON.parse(readFileSync(REGISTRY, 'utf8'));
  for (const [id, meta] of Object.entries(registry.illustrations)) {
    const svg = path.join(ROOT, meta.source || meta.master.replace(/\.png$/, '.svg'));
    const png = path.join(ROOT, meta.master);
    assert.ok(existsSync(svg), `${id}: missing SVG master ${meta.source}`);
    assert.ok(existsSync(png), `${id}: missing PNG render ${meta.master}`);
    assert.ok(statSync(png).size > 10_000, `${id}: PNG render looks empty`);
    assert.match(readFileSync(svg, 'utf8'), /<svg\b/, `${id}: source is not SVG`);
    assert.deepEqual(pngSize(png), { width: 2048, height: 2048 }, `${id}: PNG should be 2048×2048`);
  }
});

test('64 px previews and review artifacts exist', () => {
  const registry = JSON.parse(readFileSync(REGISTRY, 'utf8'));
  for (const [id, meta] of Object.entries(registry.illustrations)) {
    const preview = path.join(ROOT, meta.preview64);
    assert.ok(existsSync(preview), `${id}: missing 64 px preview`);
    assert.deepEqual(pngSize(preview), { width: 64, height: 64 }, `${id}: preview should be 64×64`);
  }
  for (const artifact of Object.values(registry.reviewArtifacts || {})) {
    assert.ok(existsSync(path.join(ROOT, artifact)), `missing review artifact ${artifact}`);
  }
});

test('the design-sheet generator understands illustration metadata', () => {
  const generator = readFileSync(path.join(ROOT, 'scripts/build-design-sheets.mjs'), 'utf8');
  assert.match(generator, /illustrationRegistry/);
  assert.match(generator, /Illustration status/);
  assert.doesNotMatch(generator, /rmSync\(outDir/, 'sheet generation must not delete illustration masters');
});

import { approvedPortraits } from '../scripts/approved-portraits.mjs';
import { codexDetailMarkup } from '../src/ui/codex_view.js';
import { ALL_SPECIES } from '../src/creatures.js';

test('only reviewed art enters discovered cards and no draft PNG is read', () => {
  const registry = JSON.parse(readFileSync(REGISTRY, 'utf8'));
  const sample = registry.illustrations.glintling;
  const sp = ALL_SPECIES.glintling;
  sample.status = 'draft';
  assert.deepEqual(approvedPortraits({ illustrations: { glintling: sample } }, () => assert.fail()), {});
  sample.status = 'approved';
  sample.approvedAt = '2026-12-13';
  const archive = approvedPortraits({ illustrations: { glintling: sample } });
  assert.match(codexDetailMarkup({ sp, isDisc: true }, archive), /data:image\/png;base64/);
  assert.doesNotMatch(codexDetailMarkup({ sp, isDisc: false }, archive), /data:image/);
});
