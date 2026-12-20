import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { renderSpecies, pixelSpeciesIds, hasPixelSpec, loadPixelSpecs } from '../src/pixel/engine.js';
import { Grid } from '../src/pixel/grid.js';
import { luma } from '../src/pixel/shade.js';
import { ALL_SPECIES } from '../src/creatures.js';

await loadPixelSpecs();
const ids = pixelSpeciesIds();

test('pixel specs cover the style-proof set (eggs + stage 1 babies)', () => {
  for (const id of Object.keys(ALL_SPECIES).filter(k => ALL_SPECIES[k].stageLevel <= 1)) {
    assert.ok(hasPixelSpec(id), `${id} should have a pixel spec`);
  }
});

for (const id of ids) {
  test(`pixel sprite ${id}: 64x64, crisp, outlined, limited palette`, () => {
    for (const frame of [0, 1]) {
      const img = renderSpecies(id, frame);
      assert.equal(img.width, 64);
      assert.equal(img.height, 64);
      assert.equal(img.data.length, 64 * 64 * 4);
      const colors = new Set();
      let opaque = 0;
      const solid = (x, y) => x >= 0 && y >= 0 && x < 64 && y < 64 && img.data[(y * 64 + x) * 4 + 3] === 255;
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
        const p = (y * 64 + x) * 4, a = img.data[p + 3];
        assert.ok(a === 0 || a === 255, `${id} f${frame}: semi-transparent pixel at ${x},${y}`);
        if (!a) continue;
        opaque++;
        colors.add((img.data[p] << 16) | (img.data[p + 1] << 8) | img.data[p + 2]);
        if (x === 0 || y === 0 || x === 63 || y === 63) assert.fail(`${id} f${frame}: touches canvas edge at ${x},${y}`);
        if (x === 1 || y === 1 || x === 62 || y === 62) assert.fail(`${id} f${frame}: silhouette lacks 1px margin at ${x},${y}`);
        const edge = !solid(x + 1, y) || !solid(x - 1, y) || !solid(x, y + 1) || !solid(x, y - 1);
        if (edge) {
          assert.ok(img.outline[y * 64 + x], `${id} f${frame}: edge pixel ${x},${y} is not an outline pixel`);
          assert.ok(luma([img.data[p], img.data[p + 1], img.data[p + 2]]) < 110, `${id} f${frame}: outline at ${x},${y} is not dark`);
        }
      }
      assert.ok(opaque > 300, `${id} f${frame}: sprite is nearly empty`);
      assert.ok(colors.size <= 24, `${id} f${frame}: ${colors.size} colours exceeds 24`);
    }
  });
}

test('every pixel species renders a unique image', () => {
  const seen = new Map();
  for (const id of ids) for (const frame of [0, 1]) {
    const hash = createHash('sha1').update(renderSpecies(id, frame).data).digest('hex');
    assert.ok(!seen.has(hash), `${id} f${frame} duplicates ${seen.get(hash)}`);
    seen.set(hash, `${id} f${frame}`);
  }
});

test('rendering is deterministic and element changes the palette', () => {
  const a = renderSpecies('puffil', 0, 'FIRE'), b = renderSpecies('puffil', 0, 'FIRE'), c = renderSpecies('puffil', 0, 'WATER');
  assert.deepEqual(a.data, b.data);
  assert.notDeepEqual(a.data, c.data);
});

test('the sprite cache serves pixel art once loaded, and an empty frame before or for unknown ids', async () => {
  assert.equal(hasPixelSpec('definitely_not_a_species'), false);
  assert.equal(renderSpecies('definitely_not_a_species'), null);
  globalThis.document = {
    createElement() {
      const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ data: new Uint8ClampedArray(64 * 64 * 4) })), set: (t, k, v) => { t[k] = v; return true; } });
      return { width: 0, height: 0, getContext: () => ctx };
    }
  };
  const { spriteEngine } = await import('../src/highres_sprites.js');
  const early = spriteEngine.getSprite('puffil', 0, 'FIRE');
  assert.equal(early.width, 64);
  await spriteEngine.loadAll();
  const fresh = spriteEngine.getSprite('puffil', 0, 'FIRE');
  assert.notEqual(fresh, early);
  assert.equal(fresh, spriteEngine.getSprite('puffil', 0, 'FIRE'), 'loaded art is cached');
  assert.equal(spriteEngine.getSprite('definitely_not_a_species').width, 64);
  delete globalThis.document;
});

test('grid primitives are crisp, deterministic and symmetric under mirrorX', () => {
  const g = new Grid();
  g.fillEllipse(32, 32, 10, 6, 'body');
  g.line(5, 5, 20, 12, 'accent', 2);
  g.fillPolygon([[40, 40], [50, 40], [45, 50]], 'belly');
  g.stamp(['ab', 'ba'], 2, 50, { a: 'eye', b: 'dark' });
  const copy = g.clone();
  assert.deepEqual(g.cells, copy.cells);
  const m = new Grid();
  m.fillEllipse(20, 30, 6, 6, 'body');
  m.mirrorX();
  for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) assert.equal(m.get(x, y), m.get(63 - x, y));
});
