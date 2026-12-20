// Stage 3 Rookies, part 3: aquatic tech, void, and astral beasts.
import { bigEye, blush, smile, sparkle, flame, leaf } from '../parts.js';
import { sides, polyS, rectS, lineS, ellS, eyes, dots, star, slitEye } from './b_parts.js';

function torpedon(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[50, 34], [60, 26], [60, 46], [50, 40]], 'accent'); g.fillPolygon([[44, 28], [54, 14], [56, 28]], 'accent'); g.fillPolygon([[44, 44], [54, 56], [56, 44]], 'accent');
  g.fillEllipse(31, 36, 26, 13, 'body'); g.fillRect(8, 30, 40, 12, 'body'); g.fillEllipse(30, 43, 20, 5, 'belly', 'body');
  for (const x of [40, 46]) g.fillRect(x, 24, 2, 25, 'accent', 'body');
  g.fillCircle(58, 36, 2, 'glow'); flame(g, 61, 37, 0, 0, 0, 'glow'); g.fillRect(58, 33 + w, 3, 6 - w * 2, 'accent2'); g.fillRect(60, 35, 2, 3, 'glow');
  g.fillCircle(20, 33, 8, 'accent'); g.fillCircle(20, 33, 6.5, 'eyeWhite'); g.fillEllipse(20, 34, 3, 4.5, 'eye'); g.set(15, 29, 'spark');
  g.fillRect(8, 41, 14, 1, 'mouth'); for (const x of [10, 13, 16, 19]) g.fillRect(x, 42, 1, 2, 'spark');
  blush(g, 27, 40, 3);
  for (const [x, y] of [[34, 30], [34, 40]]) g.set(x, y, 'glow', 'body');
  g.fillPolygon([[28, 24], [34, 24], [32, 18]], 'accent'); g.fillRect(31, 12, 2, 7, 'horn'); g.fillCircle(32, 11, 2, 'glow');
  for (const [x, y] of [[6, 22 - w], [10, 52], [4, 44 + w]]) { g.fillCircle(x, y, 1.5, 'belly'); g.set(x, y, 'spark'); }
}

function gearjaw(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { rectS(g, s, 12, 46, 9, 11, 'body'); rectS(g, s, 11, 55, 11, 3, 'accent'); lineS(g, s, 18, 38, 22, 48, 'body', 5); });
  g.fillPolygon([[18, 36], [46, 36], [42, 54], [22, 54]], 'body'); g.fillRect(25, 40, 14, 11, 'accent');
  const gear = (cx, cy, r, reg, rot) => { for (let k = 0; k < 8; k++) { const a = rot + k * Math.PI / 4; g.fillRect(Math.round(cx + Math.cos(a) * (r + 1)) - 1, Math.round(cy + Math.sin(a) * (r + 1)) - 1, 2, 2, reg); } g.fillCircle(cx, cy, r, reg); };
  gear(32, 45, 5, 'horn', w * 0.4); g.fillCircle(32, 45, 2, 'dark'); g.set(32, 45, 'glow');
  sides((s, X) => { gear(X(20), 36, 4, 'horn', w * 0.4); g.set(X(20), 36, 'dark'); });
  g.fillEllipse(32, 21, 19, 13, 'body'); g.fillRect(14, 20, 36, 8, 'body'); g.fillEllipse(32, 27, 17, 6, 'accent');
  g.fillRect(18, 27, 28, 8, 'dark'); g.fillRect(19, 28, 26, 6, 'mouth');
  for (let k = 0; k < 6; k++) { g.fillCircle(21.5 + k * 4.2, 31, 2, 'horn'); g.set(21 + k * 4.2, 31, 'dark'); }
  for (let k = 0; k < 7; k++) g.fillRect(19 + k * 4, 27, 2, 2, 'spark'); for (let k = 0; k < 6; k++) g.fillRect(21 + k * 4, 34, 2, 2, 'spark');
  sides((s, X) => { slitEye(g, X(8), 17, 4, 3.5, 'accent'); polyS(g, s, [[14, 11], [20, 2], [20, 11]], 'horn'); });
  g.fillRect(30, 11, 4, 6, 'accent2'); g.fillRect(31, 12, 2, 2, 'glow');
  dots(g, [[8, 12 - w], [56, 14]], 'accent2');
}

function amphibot(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { polyS(g, s, [[15, 50], [27, 46], [26, 57], [10, 57]], 'body'); for (const d of [-8, -4, 0]) rectS(g, s, 18 + d + 8, 57, 2, 2, 'accent2'); lineS(g, s, 20, 44, 28, 50, 'body', 4); });
  g.fillEllipse(32, 42, 21, 14, 'body'); g.fillEllipse(32, 49, 15, 7, 'belly');
  for (const x of [24, 32, 40]) g.fillRect(x, 50, 2, 3, 'accent', 'belly');
  g.fillRect(25, 18, 14, 12, 'accent'); g.fillPolygon([[27, 18], [29, 5 - w], [35, 5 - w], [37, 18]], 'horn'); g.fillRect(29, 2 - w, 6, 4, 'accent'); g.fillRect(30, 1 - w, 4, 3, 'dark'); g.fillRect(31, 4 - w, 2, 2, 'glow');
  g.fillRect(28, 26, 8, 4, 'accent2'); g.fillRect(29, 27, 6, 2, 'glow');
  sides((s, X) => { g.fillCircle(X(12), 33, 8.5, 'accent'); g.fillCircle(X(12), 33, 7, 'glow'); g.fillCircle(X(12), 33, 6, 'eyeWhite'); g.fillEllipse(X(12) - s * 0.5, 34, 3, 4.5, 'eye'); g.set(X(12) - 4, 30, 'spark'); });
  g.fillRect(14, 43, 36, 2, 'mouth'); g.set(13, 42, 'mouth'); g.set(50, 42, 'mouth'); g.fillRect(24, 45, 16, 1, 'accent', 'body');
  g.fillRect(16, 40, 2, 2, 'accent2', 'body'); g.fillRect(46, 40, 2, 2, 'accent2', 'body');
  for (const [x, y] of [[8, 14], [54, 12 + w], [56, 52]]) { g.fillCircle(x, y, 2, 'accent2'); g.set(x - 1, y - 1, 'spark'); }
}

function specterling(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[32, 3], [44, 14], [46, 30], [52, 48], [48, 58], [40, 52], [32, 59], [24, 52], [16, 58], [12, 48], [18, 30], [20, 14]], 'body');
  g.fillPolygon([[44, 50], [56, 50 - w], [60, 42 - w], [58, 54], [50, 58]], 'body');
  g.fillEllipse(32, 24, 14, 13, 'accent'); g.fillEllipse(32, 26, 11.5, 10.5, 'belly');
  g.fillEllipse(32, 50, 9, 6, 'belly', 'body');
  sides((s) => { lineS(g, s, 14, 40, 20, 46 + w, 'body', 3); ellS(g, s, 21, 47 + w, 3, 3, 'belly'); });
  eyes(g, 5.5, 25, 3, 4, false);
  g.fillRect(30, 31, 4, 1, 'mouth'); g.set(29, 30, 'mouth'); g.set(34, 30, 'mouth');
  g.fillCircle(32, 14, 4, 'glow'); g.fillCircle(34, 13, 3.4, 'accent'); g.set(30, 14, 'spark');
  for (const [x, y] of [[22, 38], [40, 42], [26, 52 - w], [38, 36], [18, 46]]) g.set(x, y, 'spark', 'body');
  blush(g, 20, 29, 3); blush(g, 41, 29, 3);
  star(g, 8, 20 + w, 4, 1.8, 'accent2'); sparkle(g, 57, 22, 1, 'glow'); sparkle(g, 6, 50, 0, 'spark');
  return { palette: { glow: '#ffe27a' } };
}

function fangclaw(g, { frame }) {
  const w = frame ? 1 : 0;
  g.line(46, 52, 57, 48, 'body', 4); g.line(57, 48, 58, 40 - w, 'body', 3); g.fillEllipse(58, 38 - w, 2.5, 3, 'accent');
  g.fillEllipse(32, 50, 17, 9, 'body'); g.fillEllipse(32, 53, 9, 5, 'belly');
  sides((s) => { lineS(g, s, 18, 38, 14, 52, 'body', 7); ellS(g, s, 14, 54, 7, 4, 'body'); for (const d of [-4, 0, 4]) { polyS(g, s, [[14 + d - 1, 55], [14 + d + 1, 55], [14 + d + 2 * (s > 0 ? 1 : -1) * 0, 60]], 'spark'); } });
  sides((s) => { polyS(g, s, [[10, 21], [8, 5], [20, 16]], 'body'); polyS(g, s, [[11, 18], [10, 9], [16, 16]], 'accent'); });
  g.fillEllipse(32, 29, 18, 13, 'body'); g.fillEllipse(32, 36, 11, 7, 'belly');
  sides((s) => { for (const k of [0, 1, 2]) polyS(g, s, [[17, 26 + k * 4], [24, 28 + k * 4], [18, 31 + k * 4]], 'accent', 'body'); });
  g.fillRect(30, 30, 4, 3, 'dark');
  g.fillRect(25, 38, 14, 3, 'mouth'); g.fillPolygon([[25, 38], [29, 38], [27, 47]], 'spark'); g.fillPolygon([[39, 38], [35, 38], [37, 47]], 'spark');
  for (const x of [31, 33]) g.fillRect(x, 38, 1, 2, 'spark');
  sides((s, X) => { g.fillEllipse(X(8), 26, 4, 3, 'glow'); g.fillRect(X(8) - 1, 24, 2, 5, 'eye'); lineS(g, s, 13, 21, 4, 25, 'dark', 2); });
  dots(g, [[7, 8], [57, 10 + w]], 'accent');
  return { palette: { accent: '#4a8a3a', glow: '#ffe45a' } };
}

function glitchphantom(g, { frame }) {
  const f = frame;
  const rows = [[4, 9], [6, 6], [10, 2], [13, -3], [15, 3]];
  for (let y = 6; y < 58; y++) {
    const band = Math.floor(y / 5), sh = ((band * 7 + (f ? 3 : 0)) % 5 === 0) ? (f ? -4 : 4) : (band % 4 === 1 ? (f ? 2 : -2) : 0);
    const half = y < 18 ? 8 + (y - 6) * 1.1 : y < 46 ? 21 : 21 - (y - 46) * 0.4;
    g.fillRect(Math.round(32 - half + sh), y, Math.round(2 * half), 1, 'body');
  }
  for (let k = 0; k < 6; k++) g.fillRect(12 + k * 8 + (k % 2) * f * 2, 50 + (k % 3) * 2 + (f ? 1 : 0), 6, 6, 'body');
  for (let k = 0; k < 6; k++) g.fillRect(12 + k * 8, 57, 6, 6, 0);
  g.fillRect(14, 30, 36, 1, 'accent', 'body'); g.fillRect(14, 40, 36, 1, 'accent', 'body');
  g.fillRect(20, 16, 24, 16, 'dark');
  g.fillRect(22, 19, 8, 8, 'accent2'); g.fillRect(34, 19, 8, 8, 'accent2'); g.fillRect(25, 21, 3, 5, 'dark'); g.fillRect(37, 21, 3, 5, 'dark'); g.set(23, 20, 'spark'); g.set(35, 20, 'spark');
  g.fillRect(24, 29, 16, 3, 'dark'); for (const x of [26, 30, 34, 38]) g.fillRect(x, 29, 1, 3, 'accent2');
  g.fillRect(20, 7, 5, 4, 'accent2', 'body'); g.fillRect(40, 10, 4, 4, 'glow', 'body');
  for (const [x, y, c] of [[8, 14, 'accent2'], [52, 22, 'glow'], [10, 36, 'accent2'], [54, 44, 'accent2'], [6, 24, 'glow']]) g.fillRect(x + (f ? 2 : 0), y, 3, 3, c);
  g.fillRect(25, 42, 14, 3, 'accent2', 'body'); g.fillRect(27, 47, 10, 2, 'glow', 'body');
  return { palette: { body: '#5a3fa8', accent: '#2b1f50', accent2: '#37e6ff', glow: '#c452ff' } };
}

function hellpup(g, { frame }) {
  const w = frame ? 1 : 0;
  g.line(46, 52, 56, 50, 'body', 3); g.line(56, 50, 57, 42 - w, 'body', 3); flame(g, 57, 43 - w, 9, 7, 1, 'accent'); flame(g, 57, 42 - w, 6, 4, 1, 'accent2');
  sides((s) => polyS(g, s, [[12, 38], [3, 26 - w * 2], [5, 34], [2, 38], [8, 46]], 'wing'));
  g.fillEllipse(32, 47, 13, 10, 'body'); g.fillEllipse(32, 50, 7, 7, 'belly');
  sides((s) => { rectS(g, s, 10, 50, 6, 7, 'body'); ellS(g, s, 13, 57, 5, 2.5, 'accent'); });
  g.fillEllipse(32, 29, 16, 13, 'body'); g.fillEllipse(32, 35, 8, 6, 'belly');
  sides((s) => { polyS(g, s, [[14, 22], [18, 4 - w], [24, 18]], 'accent'); flame(g, 32 + s * 17, 24, 11, 6, s * 0.6, 'accent'); flame(g, 32 + s * 17, 24, 7, 3, s * 0.6, 'accent2'); polyS(g, s, [[8, 16], [11, 6], [13, 18]], 'horn'); });
  g.fillRect(31, 33, 2, 2, 'dark');
  g.fillRect(25, 37, 14, 2, 'mouth'); g.fillPolygon([[26, 37], [29, 37], [27, 42]], 'spark'); g.fillPolygon([[38, 37], [35, 37], [37, 42]], 'spark');
  g.fillRect(19, 44, 26, 3, 'accent'); for (let k = 0; k < 5; k++) g.fillPolygon([[20 + k * 5, 44], [23 + k * 5, 44], [22 + k * 5, 41]], 'horn');
  g.fillCircle(32, 48, 2, 'accent2');
  sides((s, X) => { g.fillEllipse(X(7), 27, 3.5, 3, 'glow'); g.fillRect(X(7) - 1, 25, 2, 5, 'eye'); lineS(g, s, 11, 22, 4, 24, 'dark', 2); });
  dots(g, [[8, 10], [10, 52 - w], [55, 22]], 'accent2');
  return { palette: { body: '#5b3e9a', belly: '#d9b8ff', accent: '#e0452e', accent2: '#ffb347', glow: '#ffd04a' } };
}

function astrolynx(g, { frame }) {
  const w = frame ? 1 : 0;
  g.line(22, 55, 8, 52, 'body', 4); g.line(8, 52, 6, 40, 'body', 4); g.line(6, 40, 11, 31 - w, 'body', 4); star(g, 12, 28 - w, 5, 2.2, 'accent2'); g.fillCircle(12, 28 - w, 1.5, 'glow');
  for (const y of [49, 44, 38]) g.fillRect(7, y, 4, 1, 'accent', 'body');
  g.fillEllipse(32, 48, 12, 10, 'body'); g.fillEllipse(32, 50, 6, 7, 'belly');
  sides((s) => { rectS(g, s, 6, 50, 7, 8, 'body'); ellS(g, s, 10, 58, 5, 2.5, 'accent'); });
  for (const [x, y] of [[26, 46], [38, 48], [28, 54], [37, 41]]) g.set(x, y, 'accent', 'body');
  sides((s) => polyS(g, s, [[10, 30], [18, 22], [16, 38]], 'body'));
  sides((s) => { polyS(g, s, [[13, 20], [12, 5], [22, 14]], 'body'); polyS(g, s, [[13, 14], [13, 2 - w], [15, 14]], 'dark'); polyS(g, s, [[14, 18], [14, 10], [19, 15]], 'accent'); });
  g.fillEllipse(32, 27, 15, 12, 'body'); g.fillEllipse(32, 33, 9, 6, 'belly');
  sides((s) => polyS(g, s, [[14, 28], [20, 24], [16, 34], [18, 36]], 'accent', 'body'));
  star(g, 32, 17, 3.5, 1.6, 'glow');
  g.fillRect(30, 29, 4, 2, 'dark'); smile(g, 32, 33, 4);
  sides((s, X) => { g.fillEllipse(X(6.5), 25, 3.5, 3.5, 'glow'); g.fillEllipse(X(6.5), 25, 3.3, 3.3, 'glow'); g.fillRect(X(6.5) - 1, 23, 2, 5, 'eye'); lineS(g, s, 10, 20, 4, 22, 'dark', 1); });
  sparkle(g, 8, 10, 1, 'spark'); sparkle(g, 57, 36 + w, 0, 'spark'); sparkle(g, 54, 14, 1, 'glow');
  return { palette: { accent2: '#ffd27a', glow: '#ffe27a' } };
}

export const rookieSpecs3 = { torpedon, gearjaw, amphibot, specterling, fangclaw, glitchphantom, hellpup, astrolynx };
