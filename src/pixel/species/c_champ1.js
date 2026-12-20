// Stage 4 Champions, group 1: fire and water lines.
import { sym, poly, ring, rays, motes, eye, slit, teeth, limb, spikes } from './c_kit.js';
import { flame, sparkle } from '../parts.js';

function ignisrex(g, { frame: f }) {
  poly(g, [[44, 36], [58, 22 - f], [59, 29], [47, 47]], 'body');
  poly(g, [[51, 31], [58, 24 - f], [58, 28]], 'accent');
  limb(g, 25, 46, 58, 8, 'accent', 2);
  g.fillEllipse(36, 38, 17, 13, 'body');
  g.fillEllipse(31, 45, 10, 7, 'belly');
  g.fillEllipse(40, 49, 8, 8, 'body'); g.fillRect(36, 55, 11, 4, 'body');
  g.fillRect(36, 58, 2, 1, 'horn'); g.fillRect(40, 58, 2, 1, 'horn'); g.fillRect(44, 58, 2, 1, 'horn');
  poly(g, [[24, 32], [30, 28], [34, 36], [26, 38]], 'body');
  g.fillEllipse(17, 26, 11, 9, 'body');
  poly(g, [[7, 26], [18, 29], [16, 36], [6, 33]], 'accent');
  g.fillEllipse(15, 32, 8, 3, 'mouth'); g.fillRect(9, 30, 12, 3, 'glow'); teeth(g, 9, 20, 30, 1, 3); teeth(g, 10, 19, 34, -1, 3);
  poly(g, [[16, 31], [8, 31], [5, 35], [14, 37]], 'body');
  g.fillRect(8, 28, 3, 1, 'mouth');
  eye(g, 17, 23, 2, 2, -1);
  spikes(g, [[18, 18, 14, 9, 5], [24, 19, 24, 9, 5]], 'horn');
  g.fillRect(27, 40, 3, 2, 'accent', 'body');
  for (let i = 0; i < 6; i++) flame(g, 25 + i * 4, 29 + (i > 3 ? i - 3 : 0) * 2, 8 + (i % 2) * 3 + f, 5, 0.6, i % 2 ? 'accent2' : 'accent');
  poly(g, [[30, 40], [38, 34], [44, 40], [36, 46]], 'accent', 'body');
  sparkle(g, 8, 18 - f, 0, 'glow'); sparkle(g, 52, 14 + f, 0, 'glow');
}

function solleon(g, { frame: f }) {
  rays(g, 32, 24, 14, 22, 16, f * 0.2, 'accent2', 3);
  rays(g, 32, 24, 13, 19, 16, 0.2 + f * 0.2, 'glow', 2);
  g.fillCircle(32, 24, 15, 'accent');
  g.fillCircle(32, 24, 12, 'body');
  sym(g, h => { limb(h, 20, 40, 58, 9, 'body', 2); h.fillRect(19, 56, 11, 3, 'horn'); });
  g.fillEllipse(32, 45, 13, 10, 'body'); g.fillEllipse(32, 48, 7, 6, 'belly');
  sym(g, h => { h.fillCircle(24, 15, 3, 'body'); h.fillCircle(24, 15, 1.5, 'belly'); });
  g.fillEllipse(32, 27, 8, 3, 'belly');
  g.fillPolygon([[30, 24], [34, 24], [32, 28]], 'mouth');
  g.fillRect(32, 28, 1, 2, 'mouth'); g.fillRect(29, 30, 7, 1, 'mouth');
  sym(g, h => { eye(h, 27, 22, 2, 2); });
  g.fillCircle(32, 8, 3, 'glow');
  g.fillPolygon([[32, 4], [35, 8], [32, 12], [29, 8]], 'spark');
  poly(g, [[44, 52], [58, 44 + f * 2], [59, 49], [46, 56]], 'body'); flame(g, 57, 46 + f * 2, 7, 6, 0.3, 'accent2');
  sparkle(g, 8, 9, 1, 'glow'); sparkle(g, 56, 10, 0, 'glow');
}

function volcanobeast(g, { frame: f }) {
  // fissure with seam of fire under the beast
  g.fillRect(4, 52, 56, 6, 'accent');
  g.fillRect(4, 55, 56, 3, 'dark');
  poly(g, [[8, 55], [20, 53], [34, 56], [48, 53], [58, 55], [48, 57], [34, 58], [18, 57]], 'glow');
  g.fillEllipse(32, 40, 26, 12, 'body'); g.fillRect(6, 40, 52, 12, 'body');
  g.fillEllipse(32, 47, 24, 5, 'accent');
  for (let i = 0; i < 6; i++) g.line(20 + i * 5, 36, 18 + i * 5, 47, 'belly', 1);
  poly(g, [[22, 24], [30, 8], [38, 8], [46, 26], [40, 34], [28, 34]], 'accent2');
  poly(g, [[27, 24], [32, 10], [36, 10], [41, 26]], 'accent');
  g.fillRect(30, 9, 6, 2, 'glow'); flame(g, 33, 10, 5 + f, 5, 0.3, 'glow');
  g.fillEllipse(12, 42, 10, 8, 'body'); g.fillEllipse(8, 46, 7, 4, 'accent');
  g.fillRect(4, 49, 11, 3, 'horn'); g.fillRect(14, 48, 4, 3, 'accent2');
  g.fillRect(8, 38, 4, 1, 'mouth'); g.fillRect(8, 39, 4, 1, 'eyeWhite'); g.fillRect(9, 39, 2, 1, 'eye');
  poly(g, [[14, 34], [16, 29], [20, 35]], 'horn'); poly(g, [[48, 38], [60, 44 + f], [56, 50], [46, 48]], 'accent');
  motes(g, [[10, 30], [18, 22], [50, 20], [56, 30]], f, 'glow');
}

function solarwyvern(g, { frame: f }) {
  const w = f ? 2 : 0;
  sym(g, h => {
    poly(h, [[27, 34], [6, 12 - w], [4, 28], [10, 34], [8, 44 + w], [18, 40], [20, 49], [28, 44]], 'wing');
    poly(h, [[26, 34], [10, 18 - w], [8, 28], [14, 34], [14, 40], [22, 38], [26, 42]], 'accent2');
    h.line(27, 34, 6, 12 - w, 'horn', 1); h.line(27, 34, 4, 28, 'horn', 1); h.line(27, 34, 8, 44 + w, 'horn', 1);
  });
  g.fillCircle(32, 20, 12, 'glow'); rays(g, 32, 20, 13, 17, 12, f * .26, 'accent2', 2);
  g.fillEllipse(32, 42, 10, 14, 'body'); g.fillEllipse(32, 44, 6, 10, 'belly');
  poly(g, [[28, 54], [32, 59], [36, 54]], 'accent'); 
  g.fillEllipse(32, 24, 8, 8, 'body'); poly(g, [[27, 28], [37, 28], [32, 36]], 'body');
  poly(g, [[29, 31], [35, 31], [32, 35]], 'belly');
  sym(g, h => { poly(h, [[26, 20], [18, 10], [28, 16]], 'horn'); eye(h, 28, 23, 2, 2); h.set(31, 31, 'mouth'); });
  sparkle(g, 8, 8, 0, 'spark'); sparkle(g, 56, 10, 0, 'spark');
}

function sabrevolt(g, { frame: f }) {
  poly(g, [[44, 38], [58, 38 + f], [59, 44], [46, 46]], 'body');
  poly(g, [[52, 38], [60, 32 + f], [58, 42]], 'glow');
  limb(g, 14, 44, 58, 6, 'accent', 2); limb(g, 24, 46, 58, 6, 'accent', 2);
  g.fillEllipse(34, 40, 19, 11, 'body'); g.fillEllipse(32, 46, 11, 5, 'belly');
  limb(g, 36, 46, 58, 7, 'body', 2); limb(g, 46, 44, 58, 7, 'body', 2);
  for (const x of [28, 34, 40]) g.line(x, 32, x + 2, 43, 'glow', 1);
  g.fillCircle(16, 30, 9, 'body'); poly(g, [[6, 32], [14, 30], [16, 38], [8, 38]], 'belly');
  poly(g, [[11, 22], [13, 14], [18, 21]], 'accent'); poly(g, [[19, 22], [22, 15], [25, 24]], 'accent');
  poly(g, [[8, 36], [10, 36], [10, 50], [7, 40]], 'eyeWhite'); poly(g, [[14, 37], [16, 37], [15, 48], [13, 40]], 'eyeWhite');
  g.fillRect(6, 33, 3, 2, 'dark'); slit(g, 13, 28, 5, 1);
  poly(g, [[28, 30], [30, 22], [34, 30]], 'accent2'); poly(g, [[34, 30], [38, 21], [40, 31]], 'accent2');
  g.fillRect(36, 33, 6, 1, 'spark');
  motes(g, [[8, 18], [52, 28], [56, 52]], f, 'glow');
}

function abyssalnaga(g, { frame: f }) {
  // spiral coil base
  g.fillEllipse(32, 52, 22, 7, 'body'); g.fillEllipse(32, 50, 15, 5, 'accent'); g.fillEllipse(32, 49, 9, 3, 'body');
  g.fillEllipse(32, 51, 6, 2, 'glow');
  g.fillRect(24, 28, 16, 22, 'body'); g.fillEllipse(32, 42, 9, 8, 'belly');
  for (let y = 31; y < 48; y += 4) g.fillRect(27, y, 10, 1, 'accent', 'belly');
  sym(g, h => { poly(h, [[24, 28], [5, 18 + f], [4, 32], [10, 40], [24, 40]], 'wing'); poly(h, [[24, 28], [10, 22], [9, 32], [24, 36]], 'accent'); h.line(24, 28, 5, 18 + f, 'accent2', 1); });
  g.fillEllipse(32, 22, 9, 10, 'body'); poly(g, [[26, 26], [38, 26], [32, 36]], 'belly');
  sym(g, h => { eye(h, 28, 20, 2, 2); poly(h, [[27, 13], [22, 4], [29, 11]], 'horn'); });
  g.set(31, 32, 'mouth'); g.line(32, 33, 32, 37 + f, 'mouth', 1);
  ring(g, 32, 16, 16, 12, 1, 'glow');
  motes(g, [[10, 8], [54, 10], [6, 50], [58, 48]], f, 'glow');
}

function siegekarkinos(g, { frame: f }) {
  sym(g, h => {
    for (let k = 0; k < 3; k++) h.line(18, 46 + k * 3, 6, 52 + k * 2 + f % 2, 'accent', 2);
    h.line(16, 36, 7, 28, 'accent', 3); h.fillEllipse(8, 22, 6, 7, 'accent2'); poly(h, [[3, 18], [8, 10], [11, 18]], 'accent2'); poly(h, [[7, 22], [3, 28], [11, 28]], 'body'); h.fillRect(8, 20, 2, 5, 'dark');
  });
  g.fillEllipse(32, 42, 22, 13, 'body'); g.fillEllipse(32, 40, 18, 8, 'accent');
  g.fillEllipse(32, 48, 13, 5, 'belly');
  for (const x of [24, 40]) { g.fillRect(x, 28, 2, 5, 'body'); g.fillCircle(x + 1, 27, 3, 'eyeWhite'); g.fillCircle(x + 1, 27, 1.5, 'eye'); }
  g.fillRect(28, 20, 8, 14, 'accent2'); g.fillRect(29, 6, 6, 18, 'body'); g.fillRect(28, 4, 8, 4, 'dark'); g.fillRect(30, 4, 4, 2, 'glow'); g.fillRect(24, 34, 16, 2, 'accent2');
  for (let x = 20; x <= 42; x += 6) g.fillRect(x, 40 + (x % 12 ? 0 : 1), 2, 2, 'glow');
  g.fillRect(29, 24, 6, 1, 'glow');
  motes(g, [[32, 2 + 2], [14, 12], [50, 14]], f, 'glow');
}

function tideleviathan(g, { frame: f }) {
  // sail fin
  poly(g, [[30, 12], [33, 4 - f], [48, 18], [38, 20]], 'wing'); g.line(33, 5 - f, 33, 16, 'accent2', 1);
  g.fillEllipse(32, 34, 27, 22, 'body');
  sym(g, h => { poly(h, [[6, 40], [3, 32], [6, 22], [10, 28]], 'accent'); eye(h, 14, 18, 3, 3); poly(h, [[8, 12], [12, 6], [16, 12]], 'horn'); });
  g.fillEllipse(32, 40, 19, 14, 'dark');
  g.fillEllipse(32, 40, 17, 12, 'accent'); g.fillEllipse(32, 41, 14, 9, 'glow');
  // ring of teeth
  for (let k = 0; k < 20; k++) { const a = k * Math.PI / 10, x = 32 + Math.cos(a) * 18, y = 40 + Math.sin(a) * 13; g.fillCircle(x, y, 1.6, 'eyeWhite'); }
  // sheltered little fish
  for (const [x, y, s] of [[26, 40, 1], [34, 43, -1], [31, 37, 1]]) { g.fillEllipse(x, y + (f ? 1 : 0), 2, 1.2, 'accent2'); g.set(x - 2 * s, y, 'accent2'); g.set(x + s, y - 1 + (f ? 1 : 0), 'eye'); }
  g.fillEllipse(32, 55, 14, 3, 'belly');
  motes(g, [[8, 8], [56, 8], [4, 44], [60, 40]], f, 'glow');
}

export const champ1 = { ignisrex, solleon, volcanobeast, solarwyvern, sabrevolt, abyssalnaga, siegekarkinos, tideleviathan };
