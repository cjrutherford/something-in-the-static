// Stage 3 Rookies, part 2: earth and cyber lines.
import { bigEye, blush, smile, sparkle, flame, leaf } from '../parts.js';
import { sides, polyS, rectS, lineS, ellS, eyes, dots, star, slitEye } from './b_parts.js';

function mossback(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(32, 53, 22, 6, 'body'); sides((s) => ellS(g, s, 18, 57, 7, 3.5, 'body'));
  g.fillEllipse(32, 34, 27, 20, 'accent'); g.fillRect(5, 36, 54, 10, 'accent'); g.fillEllipse(32, 46, 27, 4, 'accent');
  g.fillEllipse(32, 46, 26, 3, 'accent2');
  for (const [x, y] of [[32, 24], [20, 30], [44, 30], [14, 38], [32, 36], [50, 38]]) { g.fillPolygon([[x - 5, y], [x - 3, y - 4], [x + 3, y - 4], [x + 5, y], [x + 3, y + 4], [x - 3, y + 4]], 'accent2'); g.fillPolygon([[x - 4, y], [x - 2, y - 3], [x + 2, y - 3], [x + 4, y], [x + 2, y + 3], [x - 2, y + 3]], 'accent'); }
  g.fillEllipse(22, 19, 8, 4, 'body', 'accent'); g.fillEllipse(44, 23, 7, 3, 'body', 'accent'); g.fillEllipse(32, 14, 6, 2, 'body', 'accent');
  g.line(22, 18, 22, 8, 'accent2', 2); leaf(g, 23, 10, 31 + w, 2, 6, 'body'); leaf(g, 21, 10, 14 - w, 3, 6, 'body'); g.line(44, 21, 44, 14, 'accent2', 2); leaf(g, 45, 15, 52, 9 - w, 5, 'body'); leaf(g, 43, 15, 37, 10, 5, 'body');
  g.line(53, 28, 54, 40, 'glow', 1, 'accent'); g.set(53, 41, 'glow');
  g.fillEllipse(32, 49, 10, 8, 'body'); g.fillEllipse(32, 52, 6, 4, 'belly');
  eyes(g, 5.5, 47, 2.5, 3.5); g.fillRect(31, 51, 2, 1, 'dark'); smile(g, 32, 52, 4);
  dots(g, [[8, 12], [57, 14 + w]], 'glow');
  return { palette: { accent2: '#a9c25a', glow: '#a2f7ff' } };
}

function grizzlestone(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { ellS(g, s, 11, 57, 7, 3.5, 'body'); lineS(g, s, 18, 38, 20, 52, 'body', 4); });
  g.fillEllipse(32, 46, 19, 14, 'body'); g.fillEllipse(32, 50, 10, 9, 'belly');
  sides((s) => { lineS(g, s, 22, 33, 25, 48, 'body', 7); ellS(g, s, 25, 51, 5, 5, 'body'); for (const d of [-3, 0, 3]) rectS(g, s, 25 + d - 1, 54, 2, 4, 'spark'); });
  sides((s) => { ellS(g, s, 19, 30, 8, 7, 'horn'); polyS(g, s, [[14, 26], [18, 20], [22, 26]], 'horn'); ellS(g, s, 19, 30, 5, 4, 'accent'); g.line(32 + s * 16, 27, 32 + s * 20, 33, 'dark', 1); });
  g.fillEllipse(32, 22, 13, 11, 'body'); g.fillEllipse(32, 27, 8, 6, 'belly');
  sides((s) => { ellS(g, s, 11, 12, 5, 5, 'body'); ellS(g, s, 11, 12, 2.5, 2.5, 'accent'); });
  for (const [x, y, r] of [[32, 8, 3], [26, 10, 2], [38, 10, 2]]) g.fillCircle(x, y, r, 'horn');
  g.fillRect(30, 24, 4, 3, 'dark');
  sides((s, X) => slitEye(g, X(6), 20, 3, 3, 'accent'));
  g.fillRect(27, 30, 10, 1, 'mouth'); dots(g, [[28, 31], [35, 31]], 'spark');
  g.line(24, 44, 28, 48, 'glow', 1, 'body'); g.line(38, 40, 36, 46, 'glow', 1, 'belly'); g.line(40, 46, 43, 50, 'glow', 1, 'body');
  dots(g, [[8, 10], [56, 12 + w]], 'glow');
  return { palette: { horn: '#bdb4a2', accent: '#d95c35', glow: '#ffb347' } };
}

function sylvanoc(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { for (const [x0, y0, x1, y1] of [[8, 20, 14, 8], [11, 14, 5, 6], [13, 10, 19, 2], [10, 17, 3, 18], [16, 22, 20, 12]]) lineS(g, s, x0, y0, x1, y1, 'accent', x0 === 8 ? 3 : 2); for (const [x, y] of [[14, 8], [5, 6], [19, 2], [3, 18]]) polyS(g, s, [[x - 1, y + 1], [x, y - 3], [x + 1, y + 1]], 'accent2'); });
  sides((s) => { lineS(g, s, 9, 38, 11, 52, 'body', 4); ellS(g, s, 11, 55, 5, 3, 'accent'); });
  g.fillEllipse(32, 47, 16, 13, 'body'); g.fillEllipse(32, 51, 8, 8, 'belly');
  for (let k = 0; k < 7; k++) { const a = Math.PI * (0.05 + k * 0.15); leaf(g, 32, 34, 32 - Math.cos(a) * 17, 34 + Math.sin(a) * 9 + 1, 6, 'accent2'); leaf(g, 32, 34, 32 + Math.cos(a) * 17, 34 + Math.sin(a) * 9 + 1, 6, 'accent2'); }
  g.fillEllipse(32, 22, 11, 12, 'body'); g.fillEllipse(32, 33, 6, 6, 'body'); g.fillEllipse(32, 29, 7, 6, 'belly');
  sides((s) => polyS(g, s, [[8, 20], [18, 14], [12, 26]], 'body'));
  sides((s, X) => { g.fillEllipse(X(5.5), 19, 3, 3.5, 'glow'); g.fillRect(X(5.5) - 1, 17, 2, 5, 'eye'); lineS(g, s, 9, 14, 3, 16, 'dark', 2); });
  g.fillRect(30, 27, 4, 3, 'dark'); g.fillRect(29, 31, 6, 1, 'mouth');
  g.fillPolygon([[30, 3], [32, 8], [34, 3], [32, 6]], 'accent2');
  dots(g, [[6, 42 + w], [58, 38], [50, 58 - w]], 'accent2');
  return { palette: { accent: '#6a3f9c', accent2: '#a35ae0', glow: '#e8a5ff' } };
}

function zephyrwing(g, { frame }) {
  const w = frame ? 2 : 0;
  sides((s) => { const f = [[10, 34, 28, 14], [12, 30, 30, 6], [14, 26, 29, -1], [10, 38, 30, 24], [8, 42, 28, 34]];
    for (const [a, b, c, d] of f) { leaf(g, 32 + s * a, 30 + (b - 30), 32 + s * c, d + (d < 20 ? w * 0 : 0) - (s > 0 ? 0 : 0) + (c > 28 ? -w : 0), 8, 'accent'); } });
  sides((s) => { leaf(g, 32 + s * 6, 32, 32 + s * 26, 14 - w, 10, 'wing'); leaf(g, 32 + s * 6, 36, 32 + s * 27, 28 - w, 9, 'wing'); leaf(g, 32 + s * 6, 40, 32 + s * 22, 42 - w, 8, 'wing'); lineS(g, s, 8, 33, 22, 18 - w, 'accent2', 1, 'wing'); });
  leaf(g, 32, 46, 24, 61, 7, 'accent'); leaf(g, 32, 46, 40, 61, 7, 'accent'); leaf(g, 32, 46, 32, 62, 7, 'accent2');
  g.fillEllipse(32, 41, 9, 11, 'body'); g.fillEllipse(32, 46, 5.5, 7, 'belly');
  sides((s) => { lineS(g, s, 4, 52, 5, 57, 'accent2', 2); });
  g.fillEllipse(32, 25, 11, 10, 'body');
  leaf(g, 32, 17, 26, 5, 5, 'accent'); leaf(g, 32, 17, 38, 4, 5, 'accent'); leaf(g, 32, 17, 32, 3, 5, 'accent2');
  star(g, 32, 17, 3, 1.4, 'glow');
  g.fillPolygon([[29, 29], [35, 29], [32, 36]], 'horn');
  eyes(g, 6, 25, 3, 4); blush(g, 21, 30, 3); blush(g, 43, 30, 3);
  dots(g, [[6, 6], [57, 8 + w], [4, 56]], 'glow');
}

function bramblefang(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(32, 49, 17, 11, 'body'); g.fillEllipse(32, 53, 9, 7, 'belly');
  sides((s) => { rectS(g, s, 13, 50, 7, 8, 'body'); ellS(g, s, 16, 58, 6, 2.5, 'accent2'); for (const d of [-3, 0, 3]) rectS(g, s, 16 + d, 59, 1, 2, 'spark'); });
  g.line(46, 52, 56, 48, 'body', 3); g.line(56, 48, 58, 40 - w, 'accent', 3); polyS(g, 1, [[26, 38], [27, 33], [29, 38]], 'accent2');
  for (let k = 0; k < 9; k++) { const a = Math.PI * (1 + k / 8); const x = 32 + Math.cos(a) * 21, y = 29 + Math.sin(a) * 18; g.fillPolygon([[x - 3, y + 3], [32 + Math.cos(a) * 28, 29 + Math.sin(a) * 25], [x + 3, y - 3]], k % 2 ? 'accent' : 'accent2'); }
  g.fillEllipse(32, 30, 17, 14, 'accent'); g.fillEllipse(32, 31, 15, 12, 'body');
  sides((s) => polyS(g, s, [[8, 24], [10, 8], [19, 20]], 'body'));
  g.fillEllipse(32, 38, 10, 7, 'belly'); g.fillRect(30, 33, 4, 3, 'dark');
  g.fillRect(24, 40, 16, 4, 'mouth'); g.fillPolygon([[25, 40], [28, 40], [26, 46]], 'spark'); g.fillPolygon([[39, 40], [36, 40], [38, 46]], 'spark');
  for (const x of [30, 32, 34]) g.fillRect(x, 40, 1, 2, 'spark');
  sides((s, X) => { g.fillEllipse(X(7), 27, 3.5, 3, 'glow'); g.fillRect(X(7) - 1, 25, 2, 5, 'eye'); lineS(g, s, 11, 22, 4, 25, 'dark', 2); });
  lineS(g, 1, 13, 44, 20, 54, 'accent', 1, 'body');
  dots(g, [[8, 8], [56, 12 + w]], 'accent2');
  return { palette: { accent: '#7c3fa9', accent2: '#c78bff', glow: '#dcff45' } };
}

function voltstrike(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[24, 26], [8, 30], [3, 38], [10, 36], [8, 44], [22, 34]], 'accent');
  sides((s) => { rectS(g, s, 3, 47, 7, 10, 'body'); rectS(g, s, 2, 56, 10, 3, 'accent'); });
  g.fillPolygon([[22, 28], [42, 28], [38, 48], [26, 48]], 'body'); g.fillRect(26, 31, 12, 9, 'belly'); g.fillRect(28, 33, 8, 2, 'glow'); g.fillRect(28, 37, 8, 1, 'accent');
  g.fillRect(24, 44, 16, 3, 'accent');
  g.line(22, 31, 18, 42, 'body', 4); g.fillCircle(18, 44, 3, 'accent');
  g.line(42, 31, 48, 24 - w, 'body', 4); g.fillCircle(49, 22 - w, 3.5, 'accent');
  g.fillPolygon([[47, 20 - w], [58, 3 - w], [60, 6 - w], [52, 22 - w]], 'glow'); g.fillPolygon([[48, 20 - w], [58, 4 - w], [54, 21 - w]], 'spark'); g.fillRect(46, 20 - w, 6, 3, 'horn');
  g.fillRect(22, 5, 20, 20, 'body'); g.fillEllipse(32, 14, 11, 10, 'body');
  g.fillPolygon([[24, 6], [30, -0 + 1], [34, 1], [40, 6]], 'accent2'); sides((s) => polyS(g, s, [[9, 8], [14, 0 + 2], [16, 8]], 'accent'));
  g.fillRect(22, 11, 20, 7, 'dark'); g.fillRect(23, 12, 18, 5, 'glow'); g.fillRect(23, 12, 18, 1, 'spark'); g.fillRect(31, 12, 2, 5, 'dark');
  g.fillRect(26, 21, 12, 1, 'mouth');
  dots(g, [[10, 12], [56, 36 + w]], 'accent2');
  return { palette: { accent: '#c8452e', accent2: '#37e6ff', glow: '#7ef6ff' } };
}

function cyberspecter(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[32, 7], [44, 12], [49, 28], [51, 46], [49, 55], [44, 58], [41, 53], [36, 59], [32, 53], [28, 59], [23, 53], [20, 58], [15, 55], [13, 46], [15, 28], [20, 12]], 'body');
  for (const [y, h, d] of [[34, 2, 3], [42, 2, -3], [49, 1, 2]]) { g.fillRect(14, y, 36, h, 0, 'body'); g.fillRect(14 + d, y, 36, h, 'accent2', 'body'); }
  sides((s) => { lineS(g, s, 16, 36, 22, 46 + w, 'body', 3); });
  g.fillEllipse(32, 22, 15, 12, 'accent'); g.fillRect(19, 14, 26, 16, 'dark'); g.fillRect(20, 15, 24, 14, 'dark');
  g.fillRect(22, 18, 6, 7, 'glow'); g.fillRect(36, 18, 6, 7, 'glow'); g.fillRect(23, 19, 2, 2, 'spark'); g.fillRect(37, 19, 2, 2, 'spark');
  g.fillRect(28, 27, 8, 1, 'accent2');
  g.fillPolygon([[44, 38], [44, 52], [48, 48], [51, 54], [53, 53], [50, 47], [55, 46]], 'spark'); g.fillPolygon([[45, 41], [45, 49], [47, 47]], 'glow');
  g.fillRect(8, 20 + w, 4, 2, 'accent2'); g.fillRect(52, 24, 5, 2, 'accent2'); g.fillRect(10, 52, 4, 2, 'glow');
  for (const y of [14, 17, 20]) g.fillRect(25 - y / 2 + 8, y - 6, 2, 1, 'accent', 'body');
  lineS(g, -1, 8, 8, 12, 2, 'horn', 1); lineS(g, 1, 8, 8, 12, 2, 'horn', 1); g.fillCircle(32 - 13, 2, 1.5, 'glow'); g.fillCircle(32 + 13, 2, 1.5, 'glow');
  return { palette: { accent: '#4d5788', body: '#d9b02e' } };
}

function photonwasp(g, { frame }) {
  const w = frame ? 2 : 0;
  sides((s) => { polyS(g, s, [[5, 30], [24, 8 - w], [28, 22], [12, 38]], 'wing'); polyS(g, s, [[6, 38], [22, 32], [20, 48 - w], [8, 48]], 'wing'); lineS(g, s, 8, 32, 22, 12 - w, 'glow', 1, 'wing'); lineS(g, s, 8, 40, 19, 38, 'glow', 1, 'wing'); });
  g.fillEllipse(32, 49, 11, 12, 'body');
  for (const y of [42, 47, 52]) g.fillRect(22, y, 20, 2, 'accent', 'body');
  g.fillPolygon([[28, 58], [36, 58], [32, 63]], 'glow'); g.fillRect(30, 58, 4, 2, 'accent2'); g.fillPolygon([[29, 58], [35, 58], [32, 61]], 'glow');
  g.fillEllipse(32, 33, 9, 7, 'body'); g.fillRect(25, 32, 14, 2, 'accent', 'body');
  sides((s) => { lineS(g, s, 7, 38, 12, 46, 'dark', 1); lineS(g, s, 8, 34, 15, 38, 'dark', 1); });
  g.fillEllipse(32, 20, 13, 11, 'body'); g.fillEllipse(32, 25, 6, 4, 'belly');
  sides((s, X) => { g.fillEllipse(X(7), 19, 5, 6, 'accent2'); g.fillEllipse(X(7), 19, 3.5, 4.5, 'glow'); g.fillRect(X(7) - 1, 19, 2, 5, 'eye'); g.set(X(7) - 2, 16, 'spark'); lineS(g, s, 4, 11, 10, 4 - w, 'dark', 1); g.fillCircle(32 + s * 10.5, 4 - w, 1.6, 'accent2'); });
  g.fillRect(29, 27, 6, 1, 'mouth');
  dots(g, [[6, 56], [58, 52 + w], [58, 12]], 'accent2');
  return { palette: { accent: '#2a3050', accent2: '#8df4ff', glow: '#cbfdff', wing: '#8fb8ff' } };
}

export const rookieSpecs2 = { mossback, grizzlestone, sylvanoc, zephyrwing, bramblefang, voltstrike, cyberspecter, photonwasp };
