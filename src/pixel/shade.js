// Converts a region grid + palette into crisp RGBA pixels: hue-shifted 4-tone ramps,
// top-left lighting from a distance-field dome, Bayer dither, selective outline.
import { R, REGIONS } from './grid.js';
import { FIXED } from './palettes.js';

export const MAX_COLORS = 24;
const FLAT = new Set([R.eyeWhite, R.mouth, R.blush, R.dark, R.spark]);
const LAYERED = [R.wing, R.horn, R.belly, R.accent, R.accent2]; // drawn over body, get bevel + seam lines

// ---------- colour helpers ----------
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function rgb2hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl2rgb([h, s, l]) {
  h = ((h % 360) + 360) % 360 / 360;
  const f = (p, q, t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(v => Math.round(Math.max(0, Math.min(1, v)) * 255));
}
function shiftHue(h, target, amt) {
  const diff = ((target - h + 540) % 360) - 180;
  return h + Math.max(-amt, Math.min(amt, diff));
}
const clamp01 = v => Math.max(0, Math.min(1, v));

export function makeRamp(baseHex) {
  const [h, s, l] = rgb2hsl(hex(baseHex));
  return {
    shadow: hsl2rgb([shiftHue(h, 265, 28), clamp01(s * 1.05 + 0.03), clamp01(l * 0.68 - 0.02)]),
    base: hex(baseHex),
    light: hsl2rgb([shiftHue(h, 52, 12), clamp01(s * 0.98), clamp01(l + (1 - l) * 0.28)]),
    highlight: hsl2rgb([shiftHue(h, 55, 18), clamp01(s * 0.8), clamp01(l + (1 - l) * 0.58)])
  };
}
export function outlineOf(baseHex) {
  const [h, s, l] = rgb2hsl(hex(baseHex));
  return hsl2rgb([shiftHue(h, 270, 38), clamp01(Math.min(0.55, s * 0.85)), Math.max(0.065, Math.min(0.17, l * 0.3))]);
}
const seamOf = rgb => { const [h, s, l] = rgb2hsl(rgb); return hsl2rgb([shiftHue(h, 270, 20), clamp01(s), l * 0.62]); };
export const luma = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

// ---------- distance field ----------
function chamfer(w, h, inside) {
  const d = new Float32Array(w * h);
  const BIG = 1e3;
  for (let i = 0; i < d.length; i++) d[i] = inside(i) ? BIG : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!d[i]) continue;
    d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!d[i]) continue;
    d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414);
  }
  return d;
}

function components(cells, w, h, test) {
  const comp = new Int32Array(w * h).fill(-1);
  let n = 0;
  for (let s = 0; s < comp.length; s++) {
    if (comp[s] >= 0 || !test(cells[s])) continue;
    const stack = [s]; comp[s] = n;
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (comp[j] < 0 && test(cells[j])) { comp[j] = n; stack.push(j); }
      }
    }
    n++;
  }
  return { comp, n };
}

const LIGHT = (() => { const v = [-0.5, -0.6, 0.62]; const m = Math.hypot(...v); return v.map(c => c / m); })();
const BAYER = [[0, 2], [3, 1]];

// Returns { data, regions, outline } - regions holds the final region per pixel, outline marks outline pixels.
export function shadeGrid(grid, palette) {
  const { w, h, cells } = grid;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : cells[y * w + x]);
  const ramps = {};
  for (const name of ['body', 'belly', 'accent', 'accent2', 'horn', 'wing', 'glow', 'eye']) ramps[R[name]] = makeRamp(palette[name]);
  ramps[R.eyeWhite] = makeRamp(FIXED.eyeWhite);
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const flat = {
    [R.mouth]: outlineOf(palette.body),
    [R.blush]: mix(hex(palette.belly), hex(FIXED.blushTint), 0.6),
    [R.dark]: hex(FIXED.dark),
    [R.spark]: hex(FIXED.spark)
  };

  // Dome height over the whole silhouette (per connected component).
  const dAll = chamfer(w, h, i => cells[i] !== 0);
  const { comp, n } = components(cells, w, h, v => v !== 0);
  const dmax = new Float32Array(n);
  for (let i = 0; i < cells.length; i++) if (comp[i] >= 0) dmax[comp[i]] = Math.max(dmax[comp[i]], dAll[i]);
  const z = new Float32Array(w * h);
  for (let i = 0; i < z.length; i++) {
    if (comp[i] < 0) continue;
    const r = Math.max(1, dmax[comp[i]] - 0.5);
    const s = Math.min(1, Math.max(0, (dAll[i] - 0.5) / r));
    z[i] = r * Math.sqrt(1 - (1 - s) * (1 - s));
  }
  const zAt = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : z[y * w + x]);
  const dGlow = chamfer(w, h, i => cells[i] === R.glow);

  const out = new Uint8ClampedArray(w * h * 4);
  const regions = new Uint8Array(w * h);
  const outline = new Uint8Array(w * h);
  const put = (i, rgb, region) => { out[i * 4] = rgb[0]; out[i * 4 + 1] = rgb[1]; out[i * 4 + 2] = rgb[2]; out[i * 4 + 3] = 255; regions[i] = region; };
  const sameDeep = (x, y, r) => { // true when a same-region neighbour is not itself on the region edge
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (at(nx, ny) !== r) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([ex, ey]) => at(nx + ex, ny + ey) === r)) return true;
    }
    return false;
  };

  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, r = cells[i];
    if (!r) continue;
    if (FLAT.has(r)) {
      if (r === R.eyeWhite && at(x, y - 1) !== R.eyeWhite) put(i, ramps[R.eyeWhite].shadow, r);
      else put(i, r === R.eyeWhite ? ramps[r].base : flat[r], r);
      continue;
    }
    if (r === R.glow) {
      const d = dGlow[i];
      put(i, d <= 1 ? ramps[r].base : d <= 2 ? ramps[r].light : ramps[r].highlight, r);
      continue;
    }
    if (r === R.eye) {
      const ramp = ramps[r];
      const bottom = at(x, y + 1) !== R.eye;
      put(i, bottom && at(x, y - 2) === R.eye ? ramp.light : ramp.base, r);
      continue;
    }
    // Solid surface lighting
    const gx = (zAt(x + 1, y) - zAt(x - 1, y)) / 2, gy = (zAt(x, y + 1) - zAt(x, y - 1)) / 2;
    const nl = Math.hypot(gx, gy, 1);
    let t = (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / nl;
    if (r !== R.body) {
      const upLeftOther = at(x, y - 1) !== r && at(x, y - 1) !== 0 || at(x - 1, y) !== r && at(x - 1, y) !== 0;
      const downRightOther = at(x, y + 1) !== r && at(x, y + 1) !== 0 || at(x + 1, y) !== r && at(x + 1, y) !== 0;
      if (upLeftOther) t += 0.16;
      if (downRightOther) t -= 0.18;
    }
    if (r === R.belly) t += 0.22;
    const ramp = ramps[r];
    let shadowT = 0.30;
    if (dmax[comp[i]] >= 6) shadowT += (BAYER[y & 1][x & 1] / 4 - 0.375) * 0.1;
    const tone = t < shadowT ? 'shadow' : t < 0.86 ? 'base' : t < 0.97 ? 'light' : 'highlight';
    let rgb = ramp[tone];
    // seam line where this layer meets an earlier layer (skip sliver-thin parts)
    if (LAYERED.includes(r)) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nb = at(x + dx, y + dy);
        if (nb && nb !== r && (nb === R.body || LAYERED.includes(nb)) && LAYERED.indexOf(nb) < LAYERED.indexOf(r) && sameDeep(x, y, r)) {
          rgb = seamOf(ramps[nb].shadow); break;
        }
      }
    }
    put(i, rgb, r);
  }

  // Eye speculars: 1-2px white glints on the upper-left of each pupil.
  const eyeComp = components(cells, w, h, v => v === R.eye);
  const seen = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c = eyeComp.comp[i];
    if (c < 0 || seen.has(c)) continue;
    seen.add(c);
    let x1 = x, x2 = x, y2 = y;
    for (let j = 0; j < w * h; j++) if (eyeComp.comp[j] === c) { x1 = Math.min(x1, j % w); x2 = Math.max(x2, j % w); y2 = Math.max(y2, (j / w) | 0); }
    const bw = x2 - x1 + 1, bh = y2 - y + 1;
    if (bw < 2 || bh < 2) continue;
    const spec = hex(FIXED.eyeWhite);
    const sx = x1 + (bw >= 4 ? 1 : 0), sy = y + (bh >= 4 ? 1 : 0);
    const mark = (px, py) => { const k = py * w + px; if (eyeComp.comp[k] === c) put(k, spec, R.eyeWhite); };
    mark(sx, sy);
    if (bw >= 4) mark(sx + 1, sy);
    if (bh >= 5) mark(sx, sy + 1);
    if (bw >= 6 && bh >= 6) { mark(sx + 1, sy + 1); mark(x2 - 1, y2 - 1); }
  }

  // Selective 1px outline (4-neighbour) tinted from the touching region.
  const outlineCache = {};
  const outlineFor = r => {
    if (!outlineCache[r]) {
      const baseHex = r === R.glow ? palette.glow : r === R.spark ? palette.glow : r === R.dark || r === R.mouth || r === R.eye || r === R.eyeWhite || r === R.blush ? palette.body : palette[REGIONS[r]] || palette.body;
      outlineCache[r] = outlineOf(baseHex);
    }
    return outlineCache[r];
  };
  const edge = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (cells[y * w + x]) continue;
    let pick = 0;
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const nb = at(x + dx, y + dy); if (nb) { pick = nb; break; } }
    if (pick) edge.push([y * w + x, pick]);
  }
  for (const [i, nb] of edge) { put(i, outlineFor(nb), 0); outline[i] = 1; }

  quantize(out, MAX_COLORS);
  return { data: out, regions, outline };
}

// Merge the rarest colours into their nearest neighbour until <= max remain.
// Dark (outline-class) colours only merge with other dark colours.
function quantize(data, max) {
  const counts = new Map();
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { const k = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]; counts.set(k, (counts.get(k) || 0) + 1); }
  const rgbOf = k => [k >> 16, (k >> 8) & 255, k & 255];
  const map = new Map();
  while (counts.size > max) {
    let rare = null;
    for (const [k, c] of counts) if (!rare || c < counts.get(rare)) rare = k;
    const ra = rgbOf(rare), dark = luma(ra) < 80;
    let best = null, bd = Infinity;
    for (const k of counts.keys()) {
      if (k === rare) continue;
      const rb = rgbOf(k);
      if ((luma(rb) < 80) !== dark) continue;
      const dd = (ra[0] - rb[0]) ** 2 + (ra[1] - rb[1]) ** 2 + (ra[2] - rb[2]) ** 2;
      if (dd < bd) { bd = dd; best = k; }
    }
    if (best === null) { // no same-class colour: fall back to any
      for (const k of counts.keys()) if (k !== rare) { const rb = rgbOf(k); const dd = (ra[0] - rb[0]) ** 2 + (ra[1] - rb[1]) ** 2 + (ra[2] - rb[2]) ** 2; if (dd < bd) { bd = dd; best = k; } }
    }
    counts.set(best, counts.get(best) + counts.get(rare));
    counts.delete(rare);
    for (const [from, to] of map) if (to === rare) map.set(from, best);
    map.set(rare, best);
  }
  if (!map.size) return;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const to = map.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    if (to !== undefined) { data[i] = to >> 16; data[i + 1] = (to >> 8) & 255; data[i + 2] = to & 255; }
  }
}
