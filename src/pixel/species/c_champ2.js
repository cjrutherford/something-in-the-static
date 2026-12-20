// Stage 4 Champions, group 2: water/earth/cyber wardens.
import { sym, poly, ring, rays, motes, eye, slit, teeth, limb, spikes } from './c_kit.js';
import { flame, sparkle, leaf } from '../parts.js';

function glacierdrake(g, { frame: f }) {
  poly(g, [[16, 40], [4, 46 + f], [3, 52], [20, 48]], 'body');
  limb(g, 18, 46, 58, 7, 'accent', 2); limb(g, 28, 46, 58, 7, 'accent', 2);
  g.fillEllipse(30, 40, 19, 11, 'body'); g.fillEllipse(32, 46, 12, 5, 'belly');
  limb(g, 38, 46, 58, 8, 'body', 2); limb(g, 47, 44, 58, 7, 'body', 2);
  poly(g, [[42, 34], [52, 20], [57, 22], [50, 38]], 'body');
  g.fillEllipse(54, 18, 7, 6, 'body'); poly(g, [[55, 20], [62, 20], [60, 27], [54, 25]], 'belly');
  eye(g, 53, 16, 1.5, 1.5, 1); spikes(g, [[51, 13, 44, 6, 4], [55, 12, 52, 3, 4]], 'horn');
  for (const [x, y, h] of [[18, 32, 8], [24, 29, 11], [31, 28, 12], [38, 30, 10], [44, 33, 8]]) spikes(g, [[x, y + 3, x + 1, y - h + 6, 5]], 'glow');
  sym(g, h => {}); poly(g, [[25, 34], [32, 18], [38, 34]], 'wing');
  poly(g, [[27, 33], [32, 21], [36, 33]], 'horn');
  g.set(58, 28, 'spark'); g.set(60, 31 + f, 'spark'); g.set(59, 34, 'glow'); g.set(61, 26 - f, 'glow');
  motes(g, [[8, 20], [14, 12], [24, 8]], f, 'glow');
}

function reefgargantua(g, { frame: f }) {
  limb(g, 12, 46, 58, 8, 'accent', 3); limb(g, 44, 46, 58, 8, 'accent', 3); limb(g, 24, 48, 58, 6, 'body', 2); limb(g, 36, 48, 58, 6, 'body', 2);
  g.fillEllipse(34, 38, 25, 16, 'body'); g.fillRect(9, 38, 50, 12, 'body');
  g.fillEllipse(34, 46, 22, 5, 'belly');
  g.fillEllipse(8, 40, 7, 6, 'body'); g.fillEllipse(6, 43, 5, 3, 'belly'); eye(g, 7, 38, 1.5, 1.5, -1);
  g.set(5, 45, 'mouth'); g.set(6, 45, 'mouth'); g.fillRect(4, 44, 2, 1, 'mouth');
  // reef garden
  for (const [x, h, r] of [[18, 12, 'accent'], [26, 16, 'accent2'], [34, 19, 'accent'], [42, 14, 'accent2'], [49, 9, 'accent']]) {
    g.fillRect(x, 32 - h, 3, h + 2, r);
    g.fillRect(x - 3, 28 - h + 4, 3, 2, r); g.fillRect(x + 3, 24 - h + 6, 3, 2, r);
    g.fillCircle(x + 1, 31 - h, 2.2, 'glow');
  }
  g.fillEllipse(34, 22, 16, 3, 'accent', 'empty'); 
  for (const x of [14, 22, 30, 38, 46, 54]) g.fillCircle(x, 36 + (x % 3), 1.6, 'belly', 'body');
  g.fillCircle(28, 16 - f, 2, 'glow'); motes(g, [[10, 24], [56, 22], [20, 8]], f, 'glow');
}

function titancrag(g, { frame: f }) {
  g.fillRect(4, 58, 56, 2, 'accent2');
  // planted foot pillar (right) and lifted foot (left) leaving a roof over little travellers
  g.fillRect(36, 46, 14, 12, 'body'); g.fillRect(34, 56, 18, 4, 'accent2');
  g.fillRect(10, 44, 14, 6, 'body'); g.fillRect(8, 49, 18, 4, 'accent2');
  g.fillRect(12, 44, 10, 5, 'body');
  g.fillEllipse(30, 32, 22, 17, 'body');
  sym(g, h => { poly(h, [[12, 22], [3, 28], [2, 42], [8, 50], [14, 40], [14, 28]], 'body'); h.fillRect(4, 40, 8, 5, 'accent2'); });
  g.fillRect(14, 22, 32, 20, 'body'); g.fillRect(20, 18, 24, 6, 'body');
  poly(g, [[22, 10], [32, 6], [42, 10], [44, 22], [20, 22]], 'accent2'); g.fillEllipse(32, 15, 10, 8, 'body');
  sym(g, h => { slit(h, 24, 14, 6, -1); });
  g.fillRect(28, 20, 8, 2, 'mouth');
  for (const [x, y, x2, y2] of [[22, 30, 28, 38], [36, 28, 34, 34], [18, 38, 22, 44], [44, 36, 40, 44], [30, 44, 34, 56]]) g.line(x, y, x2, y2, 'glow', 1);
  g.fillEllipse(32, 34, 8, 6, 'belly', 'body');
  // sheltered small travellers
  for (const [x, c] of [[13, 'glow'], [18, 'belly'], [22, 'glow']]) { const y = 54 + (f && x === 18 ? 0 : 1); g.fillRect(x, y, 3, 4 - (y - 54), c); g.set(x, y + 1, 'eye'); g.set(x + 2, y + 1, 'eye'); }
  motes(g, [[8, 10], [54, 14], [56, 30]], f, 'glow');
}

function stormgryphon(g, { frame: f }) {
  poly(g, [[22, 30], [8, 10 - f], [2, 4 - f], [6, 20], [14, 28], [14, 40], [26, 42]], 'wing');
  poly(g, [[22, 30], [10, 14 - f], [8, 24], [16, 32], [24, 38]], 'accent2');
  for (const k of [0, 1, 2]) g.line(22, 32, 4 + k * 3, 6 + k * 7 - f, 'horn', 1);
  poly(g, [[44, 40], [58, 36 + f], [60, 46], [46, 48]], 'body'); g.fillRect(54, 40, 5, 4, 'accent');
  limb(g, 18, 46, 58, 6, 'body', 2); limb(g, 24, 48, 58, 6, 'accent', 2); limb(g, 36, 48, 58, 6, 'accent', 2); limb(g, 42, 46, 58, 6, 'body', 2);
  g.fillEllipse(32, 40, 17, 10, 'body'); g.fillEllipse(30, 45, 10, 4, 'belly');
  g.fillEllipse(24, 28, 8, 9, 'belly'); g.fillEllipse(20, 20, 8, 8, 'belly');
  g.fillCircle(18, 18, 7, 'belly'); poly(g, [[8, 16], [14, 18], [12, 26], [6, 22]], 'accent2'); poly(g, [[9, 21], [12, 22], [10, 25]], 'horn');
  eye(g, 17, 15, 1.5, 1.5, -1); g.line(14, 10, 20, 8, 'dark', 1);
  poly(g, [[22, 10], [26, 4], [28, 12]], 'accent'); poly(g, [[16, 10], [18, 5], [22, 10]], 'accent');
  poly(g, [[40, 14], [34, 24], [38, 24], [32, 36], [44, 22], [40, 22], [46, 14]], 'glow');
  sparkle(g, 52, 14 - f, 1, 'glow'); sparkle(g, 10, 36, 0, 'spark');
}

function ancienttreant(g, { frame: f }) {
  sym(g, h => { for (const [x, y] of [[26, 52], [20, 54], [14, 56]]) h.line(32, 48, x, y + 3, 'accent2', 3); });
  g.fillRect(24, 22, 16, 30, 'accent2'); g.fillEllipse(32, 36, 11, 16, 'accent2'); g.fillEllipse(32, 40, 6, 9, 'body');
  sym(g, h => { h.line(24, 32, 12, 40, 'accent2', 4); h.line(12, 40, 6, 32 + f, 'accent2', 3); h.line(24, 30, 10, 26, 'accent2', 3); });
  sym(g, h => { for (const [x, y, r] of [[18, 16, 9], [26, 8, 8], [10, 22, 6], [12, 12, 6]]) h.fillCircle(x, y, r, 'accent'); for (const [x, y, r] of [[20, 14, 5], [26, 9, 4], [12, 20, 3]]) h.fillCircle(x, y, r, 'body'); });
  g.fillCircle(32, 14, 11, 'accent'); g.fillCircle(32, 13, 8, 'body');
  sym(g, h => { eye(h, 28, 28, 2, 2); h.line(25, 25, 30, 26, 'accent2', 1); });
  g.fillRect(29, 34, 6, 2, 'mouth'); g.fillRect(30, 36, 4, 1, 'mouth');
  for (const [x, y] of [[8, 26], [56, 26], [14, 6], [50, 6], [32, 4], [4, 44], [60, 44]]) { g.fillCircle(x, y + f, 2, 'glow'); g.set(x, y + f, 'spark'); }
  sym(g, h => { leaf(h, 8, 36 + f, 3, 28, 4, 'body'); });
}

function tempestfalcon(g, { frame: f }) {
  const w = f ? 2 : 0;
  sym(g, h => {
    poly(h, [[28, 22], [10, 16 - w], [3, 32 - w], [3, 54], [12, 44], [18, 52], [24, 40], [28, 44]], 'wing');
    poly(h, [[27, 24], [12, 20 - w], [8, 34], [8, 46], [16, 38], [22, 44], [27, 36]], 'accent2');
    h.line(10, 17 - w, 3, 52, 'accent', 1); h.line(16, 22, 8, 46, 'horn', 1); h.line(22, 24, 14, 42, 'horn', 1);
  });
  poly(g, [[26, 44], [32, 58], [38, 44]], 'accent'); poly(g, [[22, 40], [26, 55], [30, 44]], 'wing'); poly(g, [[42, 40], [38, 55], [34, 44]], 'wing');
  g.fillEllipse(32, 34, 9, 14, 'body'); g.fillEllipse(32, 38, 5, 9, 'belly');
  g.fillCircle(32, 18, 9, 'body'); poly(g, [[27, 22], [37, 22], [32, 34]], 'accent2'); poly(g, [[30, 24], [34, 24], [32, 30]], 'horn');
  g.fillRect(24, 14, 16, 5, 'dark'); g.fillRect(25, 15, 14, 3, 'glow');
  poly(g, [[28, 8], [26, 3], [32, 6]], 'accent'); poly(g, [[36, 8], [38, 3], [32, 6]], 'accent');
  g.line(8, 28, 20, 32, 'spark', 1); g.line(56, 28, 44, 32, 'spark', 1);
  sparkle(g, 8, 8, 1, 'glow'); sparkle(g, 56, 10, 0, 'glow');
}

function cyberronin(g, { frame: f }) {
  // flowing scarf
  poly(g, [[38, 28], [58, 24 + f * 2], [60, 30], [40, 34]], 'accent'); poly(g, [[42, 30], [58, 28 + f], [56, 32]], 'accent2');
  limb(g, 22, 44, 58, 7, 'accent', 3); limb(g, 35, 44, 58, 7, 'accent', 3);
  g.fillRect(20, 28, 24, 20, 'body'); g.fillRect(22, 46, 20, 4, 'accent2');
  g.fillRect(24, 30, 16, 14, 'accent'); g.fillRect(29, 31, 6, 12, 'glow'); g.line(24, 40, 40, 40, 'accent2', 1);
  sym(g, h => { h.fillEllipse(17, 29, 5, 4, 'body'); h.fillRect(12, 31, 5, 12, 'body'); });
  g.fillCircle(32, 20, 7, 'dark'); g.fillRect(26, 19, 12, 3, 'glow');
  poly(g, [[8, 20], [32, 6], [56, 20], [32, 22]], 'horn'); poly(g, [[14, 19], [32, 9], [50, 19]], 'wing'); g.line(32, 4, 32, 8, 'glow', 2);
  // katana
  g.line(46, 44, 56, 8, 'horn', 2); g.line(47, 40, 56, 9, 'glow', 1); g.fillRect(44, 42, 6, 2, 'accent2');
  g.line(12, 36, 8, 56, 'dark', 2);
  sparkle(g, 56, 6 - f, 1, 'glow'); motes(g, [[10, 12], [8, 24]], f, 'glow');
}

function dreadpanzer(g, { frame: f }) {
  poly(g, [[48, 38], [60, 40 + f], [60, 46], [48, 48]], 'accent');
  limb(g, 12, 48, 58, 9, 'accent', 3); limb(g, 24, 50, 58, 9, 'dark', 2); limb(g, 36, 50, 58, 9, 'dark', 2); limb(g, 46, 48, 58, 9, 'accent', 3);
  g.fillEllipse(32, 38, 26, 15, 'body'); g.fillRect(6, 38, 52, 12, 'body'); g.fillEllipse(32, 46, 22, 5, 'accent');
  // armour plates with a deliberate gap
  for (const x of [10, 21, 36, 47]) { g.fillRect(x, 26, 9, 18, 'accent', 'body'); g.fillRect(x + 1, 27, 7, 2, 'horn', 'accent'); g.fillRect(x + 3, 33, 3, 3, 'dark', 'accent'); }
  g.fillRect(30, 24, 4, 24, 'dark'); g.fillRect(31, 24, 2, 24, 'glow'); g.set(31, 30 + f * 3, 'spark'); g.set(32, 30 + f * 3, 'spark');
  g.fillRect(28, 12, 8, 3, 'accent'); g.fillRect(28, 12, 8, 14, 'accent'); g.fillRect(44, 18, 3, 3, 'dark');
  g.fillRect(8, 14, 28, 4, 'dark'); g.fillRect(2, 14, 8, 4, 'accent'); g.fillRect(1, 15, 2, 2, 'mouth');
  g.fillEllipse(32, 16, 11, 8, 'accent'); g.fillRect(24, 10, 16, 3, 'horn');
  g.fillRect(27, 13, 10, 2, 'glow');
  g.fillEllipse(8, 42, 7, 6, 'body'); g.fillRect(4, 40, 3, 2, 'mouth'); g.set(6, 41, 'eye');
  motes(g, [[10, 6], [54, 10]], f, 'glow');
}

export const champ2 = { glacierdrake, reefgargantua, titancrag, stormgryphon, ancienttreant, tempestfalcon, cyberronin, dreadpanzer };
