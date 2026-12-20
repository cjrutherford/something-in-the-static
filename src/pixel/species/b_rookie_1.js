// Stage 3 Rookies, part 1: fire and water lines.
import { bigEye, blush, smile, sparkle, flame, leaf } from '../parts.js';
import { sides, polyS, rectS, lineS, ellS, eyes, dots, star, slitEye } from './b_parts.js';

function pyrodrake(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { polyS(g, s, [[10, 36], [30, 8 - w], [24, 22], [31, 27], [23, 35], [28, 44], [10, 46]], 'wing'); lineS(g, s, 12, 38, 28, 10 - w, 'accent', 1, 'wing'); lineS(g, s, 12, 42, 26, 40, 'accent', 1, 'wing'); });
  g.line(42, 54, 54, 52, 'body', 5); g.line(54, 52, 58, 44 - w, 'body', 4); flame(g, 58, 45 - w, 9, 6, 0, 'accent'); flame(g, 58, 44 - w, 6, 3, 0, 'accent2');
  g.fillEllipse(32, 45, 14, 13, 'body'); g.fillEllipse(32, 48, 8, 11, 'belly');
  for (const y of [40, 44, 48, 52]) g.fillRect(27, y, 10, 1, 'accent2', 'belly');
  sides((s) => { ellS(g, s, 13, 54, 5.5, 4, 'body'); for (const d of [-2, 1, 4]) rectS(g, s, 13 + d, 57, 2, 2, 'horn'); lineS(g, s, 13, 40, 17, 48, 'body', 3); });
  g.fillEllipse(32, 24, 12, 10, 'body'); g.fillEllipse(32, 31, 8, 6, 'belly', 'body');
  sides((s) => { polyS(g, s, [[8, 16], [14, 6], [24, 2], [18, 10], [12, 20]], 'horn'); polyS(g, s, [[11, 25], [20, 22], [18, 28]], 'accent'); });
  for (const y of [12, 15, 18]) g.fillRect(30, y - 3, 4, 3, 'accent');
  g.fillRect(29, 33, 2, 1, 'dark'); g.fillRect(33, 33, 2, 1, 'dark');
  sides((s, X) => slitEye(g, X(6), 23, 3, 3, 'accent'));
  g.fillRect(26, 36, 12, 1, 'mouth'); dots(g, [[27, 37], [36, 37]], 'spark');
  dots(g, [[8, 8], [56, 14 + w]], 'glow');
}

function manekit(g, { frame }) {
  const w = frame ? 1 : 0;
  g.line(44, 54, 54, 50, 'body', 4); g.line(54, 50, 56, 42 - w, 'body', 4); flame(g, 56, 43 - w, 9, 7, 1, 'accent2'); flame(g, 56, 42 - w, 5, 3, 1, 'glow');
  g.fillEllipse(32, 51, 13, 9, 'body'); g.fillEllipse(32, 54, 7, 5, 'belly');
  sides((s) => { ellS(g, s, 8, 57, 5, 3, 'accent'); lineS(g, s, 12, 46, 12, 54, 'body', 4); });
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a);
    g.fillPolygon([[32 + c * 15 - sn * 5, 30 + sn * 15 + c * 5], [32 + c * (27 + (k % 2) * 3 + w), 30 + sn * (24 + (k % 2) * 3 + w)], [32 + c * 15 + sn * 5, 30 + sn * 15 - c * 5]], k % 2 ? 'accent2' : 'accent'); }
  g.fillCircle(32, 30, 18, 'accent'); g.fillCircle(32, 30, 16, 'accent2');
  sides((s) => { ellS(g, s, 12, 17, 4.5, 4.5, 'body'); ellS(g, s, 12, 17, 2.5, 2.5, 'accent'); });
  g.fillEllipse(32, 31, 13, 12, 'body'); g.fillEllipse(32, 37, 8, 5.5, 'belly'); g.fillRect(31, 34, 2, 2, 'dark');
  star(g, 32, 20, 3.5, 1.6, 'glow');
  eyes(g, 7, 30, 3, 4); blush(g, 19, 36, 3); blush(g, 45, 36, 3); smile(g, 32, 38, 5);
  dots(g, [[7, 10 + w], [57, 14]], 'glow');
}

function torchhound(g, { frame }) {
  const w = frame ? 1 : 0;
  g.line(50, 38, 56, 28, 'body', 4); g.line(56, 28, 54, 20 - w, 'body', 3); flame(g, 54, 21 - w, 11, 8, -1, 'accent'); flame(g, 54, 20 - w, 8, 5, -1, 'accent2'); flame(g, 54, 19 - w, 4, 2, -1, 'glow');
  g.fillEllipse(35, 40, 18, 10, 'body'); g.fillEllipse(30, 46, 10, 5, 'belly');
  for (const [x, o] of [[44, 0], [24, 0]]) { g.fillRect(x, 44, 6, 12, 'body'); g.fillRect(x - 1, 55, 8, 3, 'accent'); }
  for (const x of [48, 28]) { g.fillRect(x + (x > 40 ? 0 : 0) - 8, 46, 5, 10, 'body'); g.fillRect(x - 9, 55, 7, 3, 'accent'); }
  g.fillRect(22, 30, 11, 10, 'body');
  g.fillEllipse(16, 29, 11, 9, 'body'); g.fillEllipse(8, 34, 7, 4.5, 'body'); g.fillEllipse(8, 36, 6, 3, 'belly');
  g.fillRect(2, 32, 2, 2, 'dark');
  g.fillPolygon([[18, 22], [24, 22], [28, 12 - w], [20, 16]], 'accent'); flame(g, 25, 22, 10, 6, -1, 'accent2');
  g.fillEllipse(17, 28, 3, 3.5, 'eyeWhite'); g.fillEllipse(17, 29, 1.6, 2.5, 'eye'); g.fillRect(12, 25, 8, 1, 'accent');
  g.fillRect(10, 37, 8, 1, 'mouth'); g.set(11, 38, 'spark'); g.set(16, 38, 'spark');
  g.fillCircle(31, 39, 3, 'accent2'); g.fillCircle(31, 39, 1.5, 'glow'); g.line(28, 39, 20, 41, 'glow', 1);
  dots(g, [[58, 10], [6, 14 + w]], 'glow');
  return { palette: { accent2: '#ffc23d', glow: '#9dfff0' } };
}

function magmasaur(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[46, 38], [60, 44], [58, 47], [46, 48]], 'body'); g.fillPolygon([[60, 44], [62, 40 - w], [58, 41]], 'horn');
  g.fillEllipse(33, 42, 19, 12, 'body'); g.fillEllipse(30, 49, 11, 4.5, 'belly');
  for (const x of [38, 20]) { g.fillRect(x, 46, 8, 11, 'body'); g.fillRect(x - 1, 55, 10, 3, 'accent'); }
  for (let k = 0; k < 5; k++) { const x = 20 + k * 6, hh = 8 + (k === 2 ? 3 : k % 2 ? 0 : 1); g.fillPolygon([[x, 34], [x + 3, 34 - hh - w], [x + 7, 36]], 'accent'); g.fillRect(x + 3, 32 - hh + 1 - w, 1, 3, 'glow', 'accent'); }
  g.line(22, 40, 28, 44, 'glow', 1, ['body', 'accent']); g.line(28, 44, 26, 49, 'glow', 1, 'body'); g.line(38, 40, 42, 46, 'glow', 1, 'body'); g.line(33, 37, 35, 41, 'glow', 1, 'body');
  g.fillRect(14, 28, 10, 12, 'body'); g.fillEllipse(12, 34, 11, 8.5, 'body'); g.fillEllipse(8, 38, 7, 4, 'belly');
  sides(() => {}); g.fillPolygon([[8, 28], [4, 22], [12, 26]], 'horn'); g.fillPolygon([[16, 27], [16, 20], [20, 26]], 'horn');
  g.fillEllipse(13, 31, 3, 3.5, 'eyeWhite'); g.fillEllipse(12, 32, 1.6, 2.5, 'eye'); g.fillRect(9, 28, 8, 1, 'accent');
  g.fillRect(5, 38, 8, 1, 'mouth'); g.fillRect(4, 33, 2, 1, 'dark'); g.set(6, 39, 'spark'); g.set(10, 39, 'spark');
  g.fillEllipse(44, 38, 4, 3, 'accent2', 'body'); g.fillEllipse(26, 52, 3, 2, 'accent2', 'belly');
  dots(g, [[8, 14 - w], [30, 12], [54, 28]], 'glow');
  return { palette: { accent: '#7a3b2e', accent2: '#ffb347', glow: '#ffe56e' } };
}

function hydrakith(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(32, 50, 17, 9, 'body'); g.fillEllipse(32, 53, 10, 5, 'belly');
  sides((s) => { g.fillEllipse(32 + s * 12, 58, 6, 3, 'accent'); polyS(g, s, [[18, 50], [29, 44 + w], [27, 56], [16, 56]], 'accent'); });
  g.line(32, 46, 32, 24, 'body', 8); g.line(25, 46, 15, 36, 'body', 6); g.line(15, 36, 13, 28, 'body', 6); g.line(39, 46, 49, 36, 'body', 6); g.line(49, 36, 51, 28, 'body', 6);
  for (const y of [28, 32, 36, 40, 44]) g.fillRect(29, y, 6, 2, 'belly', 'body');
  const head = (cx, cy, rx, ry, e) => { g.fillEllipse(cx, cy, rx, ry, 'body'); g.fillEllipse(cx, cy + ry * 0.5, rx * 0.7, ry * 0.5, 'belly', 'body');
    g.fillPolygon([[cx - rx + 1, cy - ry + 2], [cx - rx - 2, cy - ry - 5], [cx - 2, cy - ry]], 'accent'); g.fillPolygon([[cx + rx - 1, cy - ry + 2], [cx + rx + 2, cy - ry - 5], [cx + 2, cy - ry]], 'accent');
    sides(() => {}); bigEye(g, cx - rx * 0.5, cy - 1, e, e + 1); bigEye(g, cx + rx * 0.5, cy - 1, e, e + 1); g.fillRect(cx - 3, cy + ry * 0.55, 6, 1, 'mouth'); };
  head(32, 16, 9, 8, 2.5); head(13, 23, 7, 6.5, 2); head(51, 23, 7, 6.5, 2);
  dots(g, [[8, 10], [56, 10 + w], [5, 44]], 'glow');
}

function aerofin(g, { frame }) {
  const w = frame ? 2 : 0;
  g.fillPolygon([[40, 36], [58, 26], [60, 34], [56, 38], [60, 46], [44, 42]], 'accent');
  leaf(g, 30, 34, 52, 6 - w, 13, 'wing'); leaf(g, 32, 35, 58, 18 - w, 10, 'wing'); leaf(g, 30, 36, 56, 30, 8, 'wing');
  g.fillEllipse(28, 38, 21, 11, 'body'); g.fillEllipse(24, 44, 14, 5, 'belly');
  g.line(30, 33, 49, 9 - w, 'accent2', 1, 'wing'); g.line(33, 34, 55, 19 - w, 'accent2', 1, 'wing'); g.line(31, 35, 53, 30, 'accent2', 1, 'wing');
  dots(g, [[44, 14 - w], [50, 22], [46, 26]], 'spark', 'wing');
  g.fillPolygon([[14, 30], [18, 22], [24, 30]], 'accent');
  g.fillCircle(11, 36, 4.2, 'eyeWhite'); g.fillEllipse(11, 37, 2.4, 3.2, 'eye'); g.fillRect(4, 41, 6, 1, 'mouth'); g.fillRect(8, 40, 1, 1, 'mouth');
  blush(g, 12, 41, 3);
  for (const [x, y] of [[12, 12 + w], [8, 22], [52, 54], [20, 54]]) { g.fillCircle(x, y, 2, 'belly'); g.set(x - 1, y - 1, 'spark'); }
}

function abysswalker(g, { frame }) {
  const w = frame ? 1 : 0;
  g.line(32, 20, 30, 10, 'accent', 2); g.line(30, 10, 22, 6, 'accent', 2); g.line(22, 6, 18, 9 + w, 'accent', 2);
  g.fillCircle(17, 12 + w, 5, 'glow'); g.fillCircle(17, 12 + w, 2.5, 'spark'); g.set(14, 9 + w, 'spark');
  sides((s) => { rectS(g, s, 12, 48, 8, 9, 'body'); ellS(g, s, 16, 57, 6, 3, 'accent'); for (const d of [-3, 0, 3]) rectS(g, s, 16 + d, 58, 1, 2, 'horn'); lineS(g, s, 18, 38, 24, 46, 'body', 5); ellS(g, s, 25, 47, 4, 4, 'accent'); });
  g.fillEllipse(32, 36, 21, 18, 'body'); g.fillEllipse(32, 52, 14, 5, 'belly');
  sides((s) => polyS(g, s, [[19, 22], [26, 18], [24, 26]], 'accent'));
  g.fillEllipse(32, 40, 17, 9, 'dark'); g.fillEllipse(32, 40, 13, 6, 'mouth');
  for (let k = -6; k <= 6; k += 3) { g.fillPolygon([[32 + k - 1, 33], [32 + k + 1, 33], [32 + k, 38]], 'spark'); }
  for (let k = -5; k <= 5; k += 3) { g.fillPolygon([[32 + k - 1, 47], [32 + k + 1, 47], [32 + k, 42]], 'spark'); }
  g.fillRect(28, 42, 8, 3, 'accent2', 'mouth');
  sides((s, X) => { g.fillCircle(X(9), 27, 4.5, 'eyeWhite'); g.fillEllipse(X(9) + s * -0.5, 28, 2.4, 3.2, 'eye'); });
  dots(g, [[8, 24 - w], [56, 20], [54, 52 + w]], 'accent2');
  return { palette: { body: '#2f6fb8', accent: '#4a2e8f' } };
}

function craboroc(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { for (const k of [0, 1, 2]) lineS(g, s, 14, 46 + k * 3, 22 - k * 2 + 6 - k, 55 + k, 'accent', 2); ellS(g, s, 22, 51, 3, 3, 'accent');
    lineS(g, s, 15, 38, 22, 24 - w, 'body', 4); lineS(g, s, 22, 24 - w, 20, 17 - w, 'body', 4);
    polyS(g, s, [[12, 21 - w], [20, 3 - w], [26, 14 - w], [22, 20 - w], [30, 22 - w], [26, 30 - w], [16, 28 - w]], 'accent'); polyS(g, s, [[15, 22 - w], [20, 8 - w], [22, 15 - w], [20, 22 - w]], 'horn');
    lineS(g, s, 22, 22 - w, 26, 28 - w, 'dark', 1); });
  g.fillEllipse(32, 44, 18, 11, 'body'); g.fillEllipse(32, 50, 11, 5, 'belly');
  for (const [x, y, r] of [[22, 40, 2.5], [40, 39, 3], [32, 36, 2.5]]) { g.fillCircle(x, y, r, 'accent2', 'body'); }
  sides((s) => { lineS(g, s, 6, 36, 7, 28, 'body', 2); ellS(g, s, 7, 27, 4, 4.5, 'eyeWhite'); ellS(g, s, 7, 28, 2, 3, 'eye'); });
  blush(g, 20, 46, 3); blush(g, 42, 46, 3); g.fillRect(28, 45, 8, 1, 'mouth'); g.set(27, 44, 'mouth'); g.set(36, 44, 'mouth');
  for (const [x, y] of [[26, 54], [38, 54]]) g.set(x, y, 'spark');
  dots(g, [[8, 8], [56, 10 + w]], 'accent2');
}

export const rookieSpecs1 = { pyrodrake, manekit, torchhound, magmasaur, hydrakith, aerofin, abysswalker, craboroc };
