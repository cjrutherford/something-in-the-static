// Stage 3 Rookies, part 4: astral, poison and prism lines.
import { bigEye, blush, smile, sparkle, flame, leaf } from '../parts.js';
import { PRISM_PALETTE } from '../palettes.js';
import { sides, polyS, rectS, lineS, ellS, eyes, dots, star, slitEye } from './b_parts.js';

function luminor(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { leaf(g, 32 + s * 6, 38, 32 + s * 28, 16 - w, 11, 'wing'); leaf(g, 32 + s * 6, 42, 32 + s * 27, 34 - w, 9, 'wing'); leaf(g, 32 + s * 6, 46, 32 + s * 22, 52, 8, 'wing');
    lineS(g, s, 8, 38, 26, 18 - w, 'glow', 1, 'wing'); lineS(g, s, 8, 42, 25, 35 - w, 'glow', 1, 'wing'); });
  g.fillPolygon([[32, 30], [44, 46], [42, 56], [22, 56], [20, 46]], 'body'); g.fillEllipse(32, 48, 8, 9, 'belly');
  sides((s) => { ellS(g, s, 8, 57, 5, 2.5, 'accent'); leaf(g, 32 + s * 9, 46, 32 + s * 17, 50, 6, 'accent'); });
  g.fillCircle(32, 28, 12.5, 'body'); g.fillEllipse(32, 33, 7, 4, 'belly');
  g.fillEllipse(32, 10, 14, 4, 'accent2'); g.fillEllipse(32, 10, 11, 2, 0);
  sides((s) => { leaf(g, 32 + s * 3, 17, 32 + s * 11, 8, 5, 'accent'); });
  eyes(g, 5, 28, 3, 4, false); blush(g, 22, 33, 3); blush(g, 42, 33, 3); smile(g, 32, 34, 4);
  g.fillCircle(32, 49, 3, 'glow'); g.set(31, 48, 'spark');
  sparkle(g, 6, 8, 1, 'glow'); sparkle(g, 57, 6 + w, 0, 'spark'); sparkle(g, 4, 52 - w, 0, 'spark');
  return { palette: { wing: '#fff3d0', glow: '#fff3a8' } };
}

function stellafish(g, { frame }) {
  const w = frame ? 1 : 0;
  for (const k of [0, 1, 2]) { g.line(4, 12 + k * 4, 24, 26 + k * 3, 'accent2', 2 - (k % 2 ? 1 : 0)); }
  g.fillPolygon([[44, 38], [60, 28 - w], [58, 38], [62, 46], [46, 44]], 'accent');
  star(g, 31, 34, 27, 14, 'body'); star(g, 31, 34, 22, 11, 'belly', 5, -90);
  star(g, 31, 34, 15, 8, 'body');
  for (const a of [-90, -18, 54, 126, 198]) { const r = a * Math.PI / 180; g.fillCircle(31 + Math.cos(r) * 22, 34 + Math.sin(r) * 22, 2, 'glow'); g.set(31 + Math.cos(r) * 22 - 1, 34 + Math.sin(r) * 22 - 1, 'spark'); }
  eyes(g, 5.5, 33, 3, 4, true); blush(g, 21, 39, 3); blush(g, 41, 39, 3); smile(g, 31, 40, 4);
  for (const [x, y] of [[8, 46], [6, 24], [56, 12], [52, 54]]) g.fillCircle(x, y, 1.6, 'belly');
  sparkle(g, 10, 6 + w, 1, 'spark'); sparkle(g, 58, 56, 0, 'glow');
}

function clockraven(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { for (const [a, b, c, d] of [[8, 24, 28, 8], [10, 30, 30, 20], [10, 36, 29, 32], [10, 42, 26, 44]]) leaf(g, 32 + s * a, b, 32 + s * c, d - (a === 8 ? w : 0), 8, 'wing'); g.fillCircle(32 + s * 21, 30, 4, 'horn'); g.fillCircle(32 + s * 21, 30, 2, 'accent'); g.set(32 + s * 21, 30, 'dark'); });
  leaf(g, 32, 48, 26, 62, 6, 'wing'); leaf(g, 32, 48, 38, 62, 6, 'wing'); leaf(g, 32, 48, 32, 62, 6, 'accent');
  g.fillEllipse(32, 42, 12, 14, 'body');
  g.fillCircle(32, 43, 9, 'accent2'); g.fillCircle(32, 43, 7.5, 'belly');
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.set(32 + Math.round(Math.cos(a) * 6.2) - 0, 43 + Math.round(Math.sin(a) * 6.2), 'dark'); }
  g.line(32, 43, 32, 38, 'dark', 1); g.line(32, 43, 36 - w, 45 + w, 'dark', 1); g.set(32, 43, 'accent2');
  sides((s) => { rectS(g, s, 4, 54, 2, 5, 'accent2'); rectS(g, s, 6, 58, 3, 1, 'accent2'); });
  g.fillEllipse(32, 22, 11, 10, 'body');
  sides((s) => polyS(g, s, [[4, 14], [8, 5 - w], [10, 14]], 'wing'));
  g.fillPolygon([[28, 24], [36, 24], [32, 33]], 'accent2'); g.fillRect(30, 24, 4, 1, 'accent');
  sides((s, X) => { g.fillEllipse(X(5.5), 20, 3, 3.5, 'glow'); g.fillRect(X(5.5) - 1, 18, 2, 5, 'eye'); });
  dots(g, [[6, 8], [58, 10 + w], [56, 52]], 'accent2');
  return { palette: { body: '#4a4682', belly: '#f1e6c0', wing: '#5b57a0', accent2: '#ffd27a' } };
}

function eclipser(g, { frame }) {
  const w = frame ? 1 : 0;
  const R = 27;
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + (w ? Math.PI / 32 : 0), c = Math.cos(a), sn = Math.sin(a);
    g.fillPolygon([[32 + c * 18 - sn * 3.5, 30 + sn * 18 + c * 3.5], [32 + c * (k % 2 ? 24 : R), 30 + sn * (k % 2 ? 24 : R)], [32 + c * 18 + sn * 3.5, 30 + sn * 18 - c * 3.5]], k % 2 ? 'glow' : 'accent2'); }
  g.fillCircle(32, 30, 19, 'accent2'); g.fillCircle(32, 30, 17, 'glow');
  g.fillCircle(32, 30, 15.5, 'body');
  g.fillEllipse(28, 28, 11, 10, 'wing');
  sides((s) => { polyS(g, s, [[10, 40], [4, 46], [8, 50], [12, 44]], 'accent2'); ellS(g, s, 8, 55, 5, 2.5, 'accent'); });
  g.fillEllipse(32, 55, 8, 3, 'accent');
  g.fillEllipse(32, 40, 8, 5, 'belly', 'body');
  sides((s, X) => { g.fillEllipse(X(7), 28, 4, 4.5, 'glow'); g.fillEllipse(X(7), 28, 2.4, 3.4, 'eye'); g.fillRect(X(7) - 4, 22, 8, 3, 'body', 'glow'); g.set(X(7) - 2, 28, 'spark'); });
  g.fillRect(28, 38, 8, 1, 'mouth'); g.set(27, 37, 'mouth'); g.set(36, 37, 'mouth');
  dots(g, [[6, 6], [58, 56 - w]], 'spark');
  return { palette: { body: '#3a2a6e', wing: '#2a1d50', belly: '#7a62c0', accent2: '#ffd27a', glow: '#fff0b0', accent: '#1d1440' } };
}

function toxicgunk(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(32, 56, 24, 3, 'accent');
  g.fillEllipse(32, 43, 22, 16, 'body'); g.fillRect(10, 44, 44, 11, 'body');
  for (const x of [11, 22, 35, 48]) g.fillRect(x, 54, 5, 3 + ((x * 3) % 3), 'body');
  g.fillEllipse(32, 24, 15, 11, 'body');
  sides((s) => { lineS(g, s, 22, 36, 26, 49 + w, 'body', 7); ellS(g, s, 26, 52 + w, 4, 4, 'body'); for (const d of [-2, 0, 2]) rectS(g, s, 26 + d - 1, 55 + w, 2, 3, 'body'); });
  g.fillEllipse(32, 51, 10, 5, 'belly', 'body');
  g.fillRect(40, 8, 10, 12, 'accent'); g.fillRect(40, 8, 10, 2, 'horn'); g.fillRect(42, 13, 6, 4, 'glow'); g.set(45, 11, 'spark'); g.line(48, 20, 52, 28, 'glow', 2); g.fillCircle(53, 30, 2, 'glow');
  sides((s, X) => { g.fillCircle(X(8), 22, s > 0 ? 5 : 6.5, 'eyeWhite'); g.fillEllipse(X(8) - s * 0.5, 23, s > 0 ? 2.2 : 3, s > 0 ? 3 : 4, 'eye'); });
  g.fillRect(22, 31, 20, 4, 'mouth'); for (const x of [23, 26, 29, 33, 36, 39]) g.fillRect(x, 31, 2, 2, 'spark'); g.fillRect(31, 34, 2, 3 + w, 'accent2');
  for (const [x, y, r] of [[14, 36, 3], [50, 44, 3.5], [20, 46, 2]]) { g.fillCircle(x, y, r, 'accent', 'body'); g.set(x - 1, y - 1, 'spark'); }
  for (const [x, y] of [[20, 10], [56, 12 - w], [8, 20]]) g.fillCircle(x, y, 2, 'accent');
  g.line(24, 14, 22, 8, 'accent2', 1); leaf(g, 22, 9, 18, 3, 4, 'accent2'); leaf(g, 22, 9, 28, 4, 4, 'accent2');
  return { palette: { accent2: '#5aa83c' } };
}

function corrosivejaw(g, { frame }) {
  const w = frame ? 2 : 0;
  g.fillPolygon([[44, 38], [60, 44], [60, 48], [44, 52]], 'body'); g.fillPolygon([[56, 40], [58, 36], [60, 41]], 'accent');
  g.fillEllipse(36, 44, 19, 11, 'body'); g.fillEllipse(34, 51, 12, 4, 'belly');
  for (const [x, y] of [[30, 34], [36, 33], [42, 35], [47, 38]]) g.fillPolygon([[x - 2, y + 3], [x, y - 3], [x + 2, y + 3]], 'accent');
  for (const x of [26, 44]) { g.fillRect(x, 50, 7, 7, 'body'); g.fillRect(x - 1, 56, 9, 2, 'accent'); }
  g.fillPolygon([[4, 30], [24, 22], [30, 40], [24, 44], [6, 40]], 'body'); g.fillPolygon([[4, 44 + w], [24, 42], [34, 50], [12, 54 + w]], 'body');
  g.fillEllipse(14, 38, 8, 3, 'mouth'); g.fillPolygon([[6, 38 + 1], [28, 38 + 3], [24, 44], [10, 45]], 'mouth');
  for (const x of [6, 10, 14, 18, 22]) g.fillPolygon([[x - 1, 36], [x + 1, 36], [x, 41]], 'spark');
  for (const x of [8, 13, 18, 23]) g.fillPolygon([[x - 1, 46 + w], [x + 1, 46 + w], [x, 42 + 1]], 'spark');
  g.fillCircle(21, 28, 4.5, 'eyeWhite'); g.fillEllipse(20, 29, 2.3, 3, 'eye'); g.fillRect(16, 23, 10, 2, 'accent'); g.set(17, 26, 'spark');
  g.fillCircle(7, 52 + w, 2, 'accent2'); g.fillRect(6, 46 + w, 2, 3, 'accent2'); g.fillCircle(14, 58, 1.5, 'accent2'); g.fillCircle(52, 24, 2, 'accent2'); g.fillCircle(8, 14 - w, 2, 'glow');
  g.fillRect(34, 40, 8, 1, 'glow', 'body'); g.line(32, 42, 38, 46, 'glow', 1, 'body');
  return { palette: { accent: '#6a3fa0', accent2: '#caff45' } };
}

function biohazardbyte(g, { frame }) {
  const w = frame ? 1 : 0;
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + (w ? 0.13 : 0), c = Math.cos(a), sn = Math.sin(a);
    g.fillPolygon([[32 + c * 15 - sn * 3, 33 + sn * 15 + c * 3], [32 + c * 26, 33 + sn * 26], [32 + c * 15 + sn * 3, 33 + sn * 15 - c * 3]], 'accent'); g.fillCircle(32 + c * 26, 33 + sn * 26, 2.4, 'glow'); }
  g.fillEllipse(24, 57, 5, 2.5, 'accent'); g.fillEllipse(40, 57, 5, 2.5, 'accent');
  g.fillCircle(32, 33, 18, 'body');
  for (const a of [-90, 30, 150]) { const r = a * Math.PI / 180; g.fillCircle(32 + Math.cos(r) * 8, 36 + Math.sin(r) * 8, 4.5, 'accent2', 'body'); g.fillCircle(32 + Math.cos(r) * 8, 36 + Math.sin(r) * 8, 2, 'body'); }
  g.fillCircle(32, 36, 2.5, 'accent2');
  g.fillRect(19, 22, 9, 8, 'dark'); g.fillRect(36, 22, 9, 8, 'dark'); g.fillRect(21, 24, 5, 4, 'accent2'); g.fillRect(38, 24, 5, 4, 'accent2'); g.set(21, 24, 'spark'); g.set(38, 24, 'spark');
  g.fillRect(25, 29, 14, 1, 'mouth'); blush(g, 19, 31, 3); blush(g, 42, 31, 3);
  for (const [x, y] of [[6, 8 + w], [56, 6], [8, 54], [56, 52 - w]]) { g.fillRect(x, y, 3, 3, 'accent2'); g.set(x, y, 'spark'); }
  return { palette: { accent2: '#37e6ff', glow: '#dcff45' } };
}

function sonari(g, { frame }) {
  const w = frame ? 1 : 0;
  for (const [r, c] of [[27, 'accent2'], [31, 'accent']]) for (let t = -0.55; t <= 0.55; t += 0.04) { const dy = Math.round(38 + Math.sin(t) * r * 0.9); g.set(Math.round(32 + Math.cos(t) * r), dy, c); g.set(Math.round(31 - Math.cos(t) * r), dy, c); }
  g.fillEllipse(24, 57, 5, 2.2, 'accent2'); g.fillEllipse(40, 57, 5, 2.2, 'accent2');
  g.fillPolygon([[32, 24], [42, 28], [46, 40], [51, 52], [44, 56], [20, 56], [13, 52], [18, 40], [22, 28]], 'body');
  g.fillPolygon([[32, 24], [22, 28], [18, 40], [32, 40]], 'accent'); g.fillPolygon([[32, 24], [42, 28], [46, 40], [32, 40]], 'belly');
  g.fillPolygon([[18, 40], [13, 52], [26, 54], [32, 40]], 'wing'); g.fillPolygon([[46, 40], [51, 52], [38, 54], [32, 40]], 'horn');
  g.fillRect(15, 51, 34, 3, 'accent2');
  sides((s) => { polyS(g, s, [[6, 30], [14, 8 - w], [24, 24]], 'wing'); polyS(g, s, [[9, 28], [14, 14 - w], [20, 25]], 'accent'); polyS(g, s, [[12, 25], [14, 18], [17, 24]], 'accent2'); });
  g.fillPolygon([[32, 2 - w], [36, 20], [32, 26], [28, 20]], 'accent2'); g.fillPolygon([[32, 2 - w], [34, 14], [32, 20], [30, 14]], 'glow');
  g.fillEllipse(32, 30, 12, 7, 'body'); g.fillEllipse(32, 32, 9, 6, 'belly');
  bigEye(g, 26, 33, 3.5, 4.5); bigEye(g, 38, 33, 3.5, 4.5); blush(g, 21, 38, 3); blush(g, 43, 38, 3); smile(g, 32, 39, 4);
  g.fillPolygon([[32, 43], [36, 46], [32, 49], [28, 46]], 'accent2');
  sparkle(g, 6, 16 + w, 1, 'spark'); sparkle(g, 58, 14, 1 + w, 'glow'); sparkle(g, 56, 50, 0, 'spark');
  return { palette: PRISM_PALETTE };
}

export const rookieSpecs4 = { luminor, stellafish, clockraven, eclipser, toxicgunk, corrosivejaw, biohazardbyte, sonari };
