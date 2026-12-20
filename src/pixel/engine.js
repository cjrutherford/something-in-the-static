// 64x64 pixel-art engine. renderSpecies() is pure (node-testable); paintSprite() is the DOM wrapper.
import { Grid, SIZE } from './grid.js';
import { shadeGrid } from './shade.js';
import { buildPalette } from './palettes.js';
import { SPECS } from './species/index.js';
export { loadLaterSpecs as loadPixelSpecs } from './species/index.js';
import { ALL_SPECIES } from '../creatures.js';

export function hasPixelSpec(speciesId) {
  return Object.prototype.hasOwnProperty.call(SPECS, speciesId);
}
export function pixelSpeciesIds() { return Object.keys(SPECS); }

// Frame 1 idle: creatures stretch 1px upward above a seam near the feet (feet stay anchored);
// eggs lean 1px (wobble). Specs add their own wiggle/pulse via ctx.frame.
function animate(grid, frame, isEgg) {
  if (frame !== 1) return grid;
  const b = grid.bounds();
  if (!b) return grid;
  const out = new Grid();
  const seam = isEgg ? Math.round((b.y0 + b.y1) / 2) : Math.round(b.y1 - (b.y1 - b.y0) * 0.3);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (isEgg) {
        const sx = y < seam ? x - 1 : x;
        if (sx >= 0) out.cells[y * SIZE + x] = grid.cells[y * SIZE + sx];
      } else {
        const sy = y < seam ? y + 1 : y;
        out.cells[y * SIZE + x] = sy < SIZE ? grid.cells[sy * SIZE + x] : 0;
      }
    }
  }
  return out;
}

export function renderSpecies(speciesId, frame = 0, element) {
  if (!hasPixelSpec(speciesId)) return null;
  const meta = ALL_SPECIES[speciesId] || {};
  const elem = element || meta.element || 'FIRE';
  const secondary = meta.secondaryElement || null;
  const isEgg = speciesId.startsWith('egg_');
  const f = frame === 1 ? 1 : 0;
  const grid = new Grid();
  const result = SPECS[speciesId](grid, { id: speciesId, frame: f, element: elem, secondary, isEgg });
  const palette = buildPalette(elem, secondary, result && result.palette);
  const shaded = shadeGrid(animate(grid, f, isEgg), palette);
  return { width: SIZE, height: SIZE, data: shaded.data, regions: shaded.regions, outline: shaded.outline };
}

// DOM wrapper: paints a pixel spec onto a fresh 64x64 canvas, or returns null when no spec exists.
export function createPixelCanvas64(speciesId, frame = 0, element) {
  const img = renderSpecies(speciesId, frame, element);
  if (!img) return null;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx && ctx.putImageData && typeof ImageData !== 'undefined') ctx.putImageData(new ImageData(img.data, SIZE, SIZE), 0, 0);
  return canvas;
}
