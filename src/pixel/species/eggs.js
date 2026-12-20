// Stage 0 eggs. Shell via eggShell(); each element gets its own surface pattern.
import { eggShell, sparkle, leaf } from '../parts.js';
import { PRISM_PALETTE } from '../palettes.js';

const TOP = 8, W = 38, H = 48; // shell spans y 8..55, x 13..50

function solar(g, { frame }) {
  eggShell(g, 32, TOP, W, H);
  // cooled-lava band at the base with a ragged top edge
  for (let x = 12; x < 52; x++) {
    const y0 = 40 + ((x * 7) % 5 === 0 ? -2 : x % 3 === 0 ? -1 : (x % 4 === 0 ? 1 : 0));
    g.fillRect(x, y0, 1, 20, 'accent', 'body');
  }
  // glowing cracks in the base
  g.line(29, 44, 33, 49, 'glow', 1, 'accent');
  g.line(33, 49, 31, 54, 'glow', 1, 'accent');
  g.line(33, 49, 38, 51, 'glow', 1, 'accent');
  if (frame) { g.set(30, 45, 'glow', 'accent'); g.set(34, 50, 'glow', 'accent'); g.set(38, 52, 'glow', 'accent'); }
  // ember flecks
  for (const [x, y] of [[22, 16], [30, 13], [40, 20], [26, 26], [36, 30], [19, 34], [44, 35], [31, 21], [23, 38]]) {
    g.fillRect(x, y, 2, 1, 'accent2', 'body');
    g.set(x + 1, y + 1, 'accent', 'body');
  }
  for (const [x, y] of [[18, 46], [41, 45], [24, 51], [45, 50], [34, 42]]) g.fillRect(x, y, 2, 1, 'accent2', 'accent');
  sparkle(g, frame ? 51 : 52, frame ? 22 : 24, 0, 'glow');
  sparkle(g, 12, frame ? 30 : 28, 0, 'glow');
}

function abyssal(g, { frame }) {
  eggShell(g, 32, TOP, W, H);
  // carved ridges
  for (const y of [17, 23]) for (let x = 20; x < 45; x += 4) g.fillRect(x, y + ((x / 4) % 2), 2, 1, 'belly', 'body');
  // coral fans (left half, mirrored)
  g.line(21, 53, 21, 40, 'accent', 2, 'body');
  g.line(21, 46, 16, 40, 'accent', 1, 'body');
  g.line(21, 43, 26, 36, 'accent', 1, 'body');
  g.line(16, 40, 16, 36, 'accent', 1, 'body');
  g.mirrorX();
  // central staghorn
  g.line(32, 54, 32, 30, 'accent', 2, 'body');
  g.line(32, 44, 27, 37, 'accent', 1, 'body');
  g.line(32, 38, 37, 32, 'accent', 1, 'body');
  g.line(27, 37, 27, 32, 'accent', 1, 'body');
  g.line(32, 33, 28, 28, 'accent', 1, 'body');
  const tip = frame ? 'glow' : 'accent2';
  for (const [x, y] of [[27, 31], [28, 27], [37, 31], [16, 35], [47, 35], [26, 35], [32, 29]]) g.fillRect(x, y, 2, 2, tip, 'body');
  for (const [x, y] of [[24, 14], [37, 12], [41, 16]]) g.fillRect(x, y, 2, 2, 'belly', 'body');
}

function terra(g, { frame }) {
  eggShell(g, 32, TOP, W, H);
  // bark grooves
  for (const [x, y, len] of [[19, 24, 14], [25, 14, 12], [26, 32, 14], [38, 18, 14], [44, 28, 12], [37, 38, 12]]) {
    for (let j = 0; j < len; j++) g.set(x + ((j * 5) % 7 > 3 ? 1 : 0), y + j, 'dark', 'body');
  }
  // moss crown and skirt
  g.fillEllipse(30, 14, 11, 5, 'accent', 'body');
  g.fillEllipse(42, 44, 10, 6, 'accent', 'body');
  g.fillEllipse(19, 48, 7, 4, 'accent', 'body');
  g.fillRect(24, 19, 3, 2, 'accent', 'body'); g.fillRect(34, 20, 2, 3, 'accent', 'body'); g.fillRect(14, 40, 3, 2, 'accent', 'body');
  // lichen dots
  for (const [x, y] of [[36, 12], [24, 11], [41, 42], [46, 47], [18, 46], [44, 30], [21, 34]]) { g.fillRect(x, y, 2, 2, 'accent2', ['accent', 'body']); }
  // sprout tip, swaying
  g.line(32, 8, 32, 6, 'accent', 1);
  leaf(g, 32, 7, frame ? 39 : 38, 4, 3, 'accent');
  leaf(g, 32, 7, frame ? 25 : 26, 4 + frame, 3, 'accent');
  return { palette: { body: '#8c6a47', belly: '#b89c6e', accent: '#4fa23c', accent2: '#cfd876', horn: '#d9c9a0' } };
}

function cyber(g, { frame }) {
  eggShell(g, 32, TOP, W, H);
  const traces = [[[26, 54], [26, 44], [20, 44], [20, 34]], [[30, 48], [30, 38], [24, 38], [24, 28], [28, 28], [28, 18]], [[22, 26], [17, 26], [17, 31]], [[26, 16], [20, 16]]];
  for (const path of traces) {
    for (let i = 0; i + 1 < path.length; i++) g.line(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], 'accent2', 1, 'body');
    const e = path[path.length - 1];
    g.fillRect(e[0] - 1, e[1] - 1, 2, 2, (e[0] + e[1] + frame) % 2 ? 'glow' : 'accent2', 'body');
  }
  g.mirrorX();
  // central chip
  g.fillRect(28, 30, 8, 8, 'accent', 'body');
  g.fillRect(30, 32, 4, 4, frame ? 'glow' : 'accent2');
  for (const x of [29, 31, 33, 35]) { g.set(x - 1, 29, 'accent2', 'body'); g.set(x - 1, 38, 'accent2', 'body'); }
  return { palette: { body: '#2c3562', belly: '#4a5aa0', accent: '#475596', accent2: '#37e6ff', glow: '#b6fff4' } };
}

function voidEgg(g, { frame }) {
  eggShell(g, 32, TOP, W, H);
  // eclipse: bright crescent corona over a dark disc, ringed by faint halo
  g.fillCircle(32, 30, 13 + frame, 'accent', 'body');
  g.fillCircle(32, 30, 11, 'body');
  g.fillCircle(32, 30, 10, 'glow');
  g.fillCircle(33, 31, 9, 'dark');
  g.fillCircle(33, 31, 8, 'belly');
  g.fillCircle(33, 31, 7, 'dark');
  for (const [x, y] of [[19, 16], [44, 14], [46, 40], [18, 44], [30, 49], [38, 50], [24, 12], [41, 21]]) g.set(x, y, 'spark', 'body');
  sparkle(g, 22, 22, 1, 'accent2');
  sparkle(g, 44, frame ? 47 : 46, 1, 'accent2');
  // faint ground fissure
  g.line(24, 52, 30, 50, 'accent', 1, 'body');
  g.line(30, 50, 33, 53, 'accent', 1, 'body');
  return { palette: { body: '#2b2248', belly: '#4a3a7a', accent: '#6b45b8', accent2: '#d27bff', glow: '#ffeaff' } };
}

function astral(g, { frame }) {
  eggShell(g, 32, TOP, W, H);
  g.fillEllipse(26, 30, 11, 7, 'accent', 'body');
  g.fillEllipse(37, 40, 12, 8, 'accent', 'body');
  g.fillEllipse(24, 25, 6, 3, 'belly', 'accent');
  g.fillEllipse(39, 38, 7, 4, 'belly', 'accent');
  // swirl arm
  for (let t = 0; t < 22; t++) {
    const a = t / 3.2, r = 3 + t * 0.55;
    g.set(Math.round(32 + Math.cos(a) * r * 1.1), Math.round(34 + Math.sin(a) * r * 0.9), 'accent2', ['body', 'accent', 'belly']);
  }
  const stars = [[20, 14], [42, 12], [48, 28], [16, 38], [44, 50], [28, 50], [33, 17], [22, 44], [47, 38], [38, 24], [26, 19]];
  stars.forEach(([x, y], i) => g.set(x, y, (i + frame) % 3 ? 'spark' : 'glow', ['body', 'accent']));
  sparkle(g, 38, 19, 1, 'glow');
  sparkle(g, 21, 32, frame ? 1 : 0, 'spark');
  sparkle(g, 45, 44, frame ? 0 : 1, 'glow');
  return { palette: { body: '#3b2f93', belly: '#8d6cf0', accent: '#c350c4', accent2: '#69d6ff', glow: '#fff3a8' } };
}

function prism(g, { frame }) {
  eggShell(g, 32, TOP, W, H);
  g.fillPolygon([[32, 6], [10, 34], [32, 31]], 'accent', 'body');
  g.fillPolygon([[32, 6], [54, 34], [32, 31]], 'belly', 'body');
  g.fillPolygon([[10, 34], [32, 60], [32, 31]], 'wing', 'body');
  g.fillPolygon([[54, 34], [32, 60], [32, 31]], 'horn', 'body');
  g.fillPolygon([[18, 22], [32, 31], [24, 38]], 'accent2', ['body', 'accent']);
  g.fillPolygon([[44, 44], [32, 31], [40, 52]], 'accent', ['body', 'horn']);
  sparkle(g, 26, 16, frame ? 2 : 1, 'spark');
  sparkle(g, 43, 24, frame ? 1 : 2, 'spark');
  g.set(32, 31, 'spark');
  return { palette: PRISM_PALETTE };
}

export const eggSpecs = {
  egg_solar: solar,
  egg_abyssal: abyssal,
  egg_terra: terra,
  egg_cyber: cyber,
  egg_void: voidEgg,
  egg_astral: astral,
  egg_prism: prism
};
