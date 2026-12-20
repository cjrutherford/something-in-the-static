// Stage 2 In-Training, part 2: cyber, void, astral, poison, prism.
import { bigEye, blush, smile, sparkle, leaf, dropShape } from '../parts.js';
import { PRISM_PALETTE } from '../palettes.js';
import { sides, polyS, rectS, lineS, ellS, eyes, dots, star, slitEye } from './b_parts.js';

function bytebug(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => { for (const [y, dx] of [[38, 22], [44, 23], [50, 21]]) { lineS(g, s, 14, y, dx, y + 5 - (y > 40 ? 0 : 2), 'horn', 2); } });
  g.fillEllipse(32, 43, 17, 14.5, 'body'); g.fillRect(31, 30, 2, 28, 'dark', 'body');
  g.fillEllipse(32, 51, 9, 5, 'belly');
  for (const [x, y] of [[24, 40], [39, 42], [22, 50], [41, 51]]) g.fillRect(x, y, 3, 3, 'accent', 'body');
  dots(g, [[25, 41], [40, 43]], 'glow');
  g.fillRect(18, 13, 28, 18, 'accent'); g.fillRect(17, 15, 30, 14, 'accent');
  g.fillRect(21, 17, 22, 10, 'dark');
  g.fillRect(23, 18, 5, 7, 'glow'); g.fillRect(36, 18, 5, 7, 'glow'); g.set(24, 19, 'spark'); g.set(37, 19, 'spark');
  g.fillRect(30, 26, 4, 1, 'accent2'); g.fillRect(24, 24, 2, 1, 'blush'); 
  sides((s) => { lineS(g, s, 8, 13, 13, 6 - w, 'horn', 1); g.fillCircle(32 + s * 13.5, 6 - w, 2.2, 'glow'); });
  dots(g, [[8, 24], [56, 34 - w]], 'accent2');
}

function robopup(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillRect(14, 54, 36, 3, 'accent');
  sides((s) => { rectS(g, s, 6, 49, 8, 8, 'body'); rectS(g, s, 7, 55, 9, 3, 'accent'); rectS(g, s, 18, 38, 4, 12, 'horn'); });
  g.fillRect(20, 36, 24, 20, 'body'); g.fillRect(25, 44, 14, 10, 'belly'); g.fillRect(28, 46, 8, 2, 'accent2'); g.fillRect(28, 50, 8, 2, 'accent2');
  g.line(44, 47, 52, 44 - w, 'horn', 2); g.line(52, 44 - w, 50, 38 - w, 'horn', 2); g.fillCircle(50, 36 - w, 2.5, 'accent2');
  sides((s) => polyS(g, s, [[12, 21], [20, 20], [19, 40], [13, 41], [9, 34]], 'accent'));
  g.fillRect(16, 16, 32, 22, 'body'); g.fillRect(17, 15, 30, 24, 'body'); g.fillRect(25, 29, 14, 9, 'belly'); g.fillRect(29, 29, 6, 3, 'dark');
  g.fillRect(30, 6, 4, 4, 'accent2'); g.line(32, 15, 32, 9, 'horn', 1);
  g.fillRect(20, 19, 24, 8, 'dark', 'body');
  g.fillRect(22, 20, 7, 6, 'glow'); g.fillRect(35, 20, 7, 6, 'glow'); g.fillRect(23, 21, 2, 2, 'spark'); g.fillRect(36, 21, 2, 2, 'spark');
  g.fillRect(21, 31, 2, 2, 'blush', 'body'); g.fillRect(41, 31, 2, 2, 'blush', 'body');
  g.fillRect(27, 35, 10, 1, 'mouth'); dots(g, [[26, 34], [37, 34]], 'mouth');
  dots(g, [[10, 12], [55, 20 - w]], 'accent2');
}

function voltkin(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(25, 57, 5, 2.5, 'accent'); g.fillEllipse(39, 57, 5, 2.5, 'accent');
  g.fillEllipse(32, 49, 10, 9, 'body'); g.fillEllipse(32, 52, 5, 5, 'belly'); g.fillPolygon([[28, 46], [36, 46], [32, 53]], 'accent2');
  sides((s) => { lineS(g, s, 10, 46, 18, 38 - w * 3, 'body', 3); ellS(g, s, 19, 37 - w * 3, 3, 3, 'accent2'); });
  g.fillEllipse(32, 30, 15, 13, 'body'); g.fillEllipse(32, 35, 8, 5, 'belly');
  sides((s) => polyS(g, s, [[8, 24], [15, 13], [12, 16], [18, 2], [16, 12], [21, 12], [14, 25]], 'accent2'));
  g.fillPolygon([[27, 18], [32, 11], [37, 18]], 'accent');
  eyes(g, 7, 29, 3, 4); blush(g, 19, 34, 3); blush(g, 45, 34, 3); smile(g, 32, 36, 4);
  sparkle(g, 8, 30 + w * 2, 1, 'glow'); sparkle(g, 56, 40 - w * 2, 0, 'glow'); dots(g, [[52, 14]], 'spark');
  return { palette: { accent2: '#37e6ff' } };
}

function spookat(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(32, 40, 17, 16, 'body');
  g.fillPolygon([[15, 42], [16, 52], [20, 58], [24, 52], [28, 58], [32, 52], [36, 58], [40, 52], [44, 58], [48, 52], [49, 42]], 'body');
  g.fillEllipse(32, 49, 8, 6, 'belly');
  g.line(48, 48, 56, 42 + w, 'body', 3); g.line(56, 42 + w, 55, 33 + w, 'body', 3); g.fillCircle(55, 31 + w, 2.5, 'accent2');
  g.line(15, 49, 8, 53 - w, 'body', 3); g.fillCircle(7, 53 - w, 2, 'accent2');
  sides((s) => { polyS(g, s, [[17, 26], [18, 6], [6, 18]], 'body'); polyS(g, s, [[15, 22], [16, 12], [10, 19]], 'accent2'); });
  g.fillEllipse(32, 31, 16, 13, 'body');
  g.fillEllipse(32, 37, 8, 5, 'belly');
  for (const dx of [-8, 8]) { g.fillEllipse(32 + dx, 30, 5, 6, 'glow'); g.fillRect(32 + dx - 1 - (dx < 0 ? 0 : 0), 27, 2, 7, 'eye'); }
  g.fillRect(31, 36, 2, 1, 'dark'); g.fillRect(25, 40, 14, 1, 'mouth'); dots(g, [[24, 39], [39, 39]], 'mouth');
  g.set(27, 41, 'spark'); g.set(36, 41, 'spark');
  dots(g, [[8, 24], [58, 22 - w]], 'accent2');
}

function grumbleimp(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(24, 57, 5, 2.5, 'accent'); g.fillEllipse(40, 57, 5, 2.5, 'accent');
  g.line(44, 52, 53, 52, 'body', 2); g.line(53, 52, 56, 44 - w, 'body', 2); g.fillPolygon([[53, 44 - w], [60, 40 - w], [58, 47 - w]], 'accent2');
  sides((s) => { polyS(g, s, [[12, 38], [3, 30 - w * 2], [6, 46], [12, 48]], 'wing'); });
  g.fillEllipse(32, 48, 13, 11, 'body'); g.fillEllipse(32, 51, 8, 7, 'belly');
  sides((s) => { lineS(g, s, 12, 41, 15, 52, 'body', 3); ellS(g, s, 15, 53, 3, 3, 'accent'); });
  g.fillEllipse(32, 29, 16, 12, 'body'); g.fillEllipse(32, 35, 9, 5, 'belly');
  sides((s) => { polyS(g, s, [[13, 21], [10, 7], [19, 17]], 'horn'); polyS(g, s, [[17, 12], [11, 9], [14, 14]], 'horn'); polyS(g, s, [[16, 27], [22, 27], [20, 32]], 'accent', 'body'); });
  sides((s, X) => { g.fillEllipse(X(7), 29, 3, 3.5, 'eyeWhite'); g.fillEllipse(X(7), 30, 1.6, 2.5, 'eye'); lineS(g, s, 11, 24, 3, 27, 'dark', 2); });
  g.fillRect(27, 37, 10, 1, 'mouth'); g.fillRect(26, 38, 2, 1, 'mouth'); g.fillRect(36, 38, 2, 1, 'mouth');
  g.fillRect(28, 38, 1, 2, 'spark'); g.fillRect(35, 38, 1, 2, 'spark'); g.fillRect(31, 33, 2, 1, 'dark');
  dots(g, [[8, 16], [56, 18 + w]], 'accent2');
}

function nebulord(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[32, 18], [46, 28], [52, 46], [50, 54], [46, 58], [40, 54], [36, 59], [32, 54], [28, 59], [24, 54], [18, 58], [14, 54], [12, 46], [18, 28]], 'body');
  g.fillEllipse(32, 49, 12, 8, 'accent'); g.fillEllipse(32, 49, 8, 5, 'accent2'); g.fillEllipse(32, 49, 4, 2.5, 'accent');
  g.fillPolygon([[32, 3], [44, 14], [42, 36], [22, 36], [20, 14]], 'wing'); g.fillEllipse(32, 31, 13, 10, 'body');
  g.fillEllipse(32, 31, 10.5, 8, 'dark');
  sides((s) => { slitEye(g, 32 + s * 5, 31, 3, 3.5, 'wing'); ellS(g, s, 18, 48, 3.5, 3.5, 'belly'); });
  g.fillRect(28, 37, 8, 1, 'mouth');
  g.fillRect(24, 8, 16, 3, 'accent2'); for (const dx of [-8, 0, 8]) g.fillPolygon([[32 + dx - 2, 8], [32 + dx, 3 - (dx ? 0 : 2)], [32 + dx + 2, 8]], 'accent2');
  g.set(32, 6, 'spark');
  dots(g, [[26, 22], [38, 24], [34, 15], [20, 44], [44, 40], [26, 55 - w], [38, 55]], 'spark', ['body', 'accent', 'wing']);
  g.fillCircle(56, 28 - w, 3, 'glow'); sparkle(g, 8, 20 + w, 1, 'spark');
}

function astramoth(g, { frame }) {
  const w = frame ? 2 : 0;
  sides((s) => {
    polyS(g, s, [[6, 34], [20, 12 - w], [30, 22], [12, 44 + w * 0]], 'wing'); polyS(g, s, [[9, 40], [25, 32], [27, 52], [13, 56 - w]], 'accent');
    star(g, 32 + s * 16, 28 - w * 0.5, 5, 2.3, 'accent2'); g.fillCircle(32 + s * 13, 47, 2, 'accent2');
    lineS(g, s, 4, 36, 15, 33, 'spark', 1, 'wing');
    lineS(g, s, 6, 11, 11, 18, 'accent2', 1); lineS(g, s, 6, 11, 4, 5, 'accent2', 1); g.fillCircle(32 + s * 4, 4, 1.6, 'glow');
  });
  g.fillEllipse(32, 42, 8, 14, 'body'); g.fillEllipse(32, 46, 5, 8, 'belly');
  for (const y of [40, 44, 48, 52]) g.fillRect(28, y, 8, 1, 'accent', 'body');
  sides((s) => { lineS(g, s, 3, 12, 6, 4, 'accent2', 1); lineS(g, s, 5, 8, 9, 6, 'accent2', 1); });
  g.fillEllipse(32, 27, 11, 9.5, 'body'); g.fillEllipse(32, 21, 8, 4, 'belly', 'body');
  eyes(g, 5.5, 27, 3, 4); blush(g, 22, 31, 3); blush(g, 42, 31, 3); smile(g, 32, 32, 4);
  sparkle(g, 6, 60 - 8, 0, 'spark');
}

function cometslug(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[44, 42], [62, 28 - w], [58, 36], [62, 38], [58, 46], [54, 54], [44, 56]], 'accent');
  g.fillPolygon([[44, 46], [58, 36], [56, 44], [44, 54]], 'accent2');
  for (const [x, y] of [[50, 33], [56, 30], [58, 42], [53, 48], [60, 33]]) g.set(x, y, 'spark');
  g.fillEllipse(30, 46, 22, 11, 'body'); g.fillEllipse(24, 51, 14, 5, 'belly');
  g.fillEllipse(24, 56, 14, 3, 'accent', 'body');
  g.fillEllipse(23, 33, 13, 12, 'body');
  sides((s) => {});
  g.line(15, 24, 12, 14 - w, 'body', 2); g.line(31, 24, 34, 14 - w, 'body', 2);
  g.fillCircle(12, 11 - w, 5, 'eyeWhite'); g.fillCircle(34, 11 - w, 5, 'eyeWhite');
  g.fillEllipse(12, 12 - w, 2.5, 3.5, 'eye'); g.fillEllipse(34, 12 - w, 2.5, 3.5, 'eye');
  star(g, 23, 21, 5, 2.4, 'accent2'); g.fillCircle(23, 21, 1.5, 'glow');
  bigEye(g, 17, 34, 2.5, 3.5); bigEye(g, 29, 34, 2.5, 3.5); blush(g, 11, 38, 3); blush(g, 33, 38, 3); smile(g, 23, 40, 4);
  star(g, 8, 12, 3, 1.4, 'spark'); sparkle(g, 48, 14 - w, 1, 'spark');
}

function solaling(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(25, 57, 5, 2.5, 'accent'); g.fillEllipse(39, 57, 5, 2.5, 'accent');
  const rays = 12;
  for (let k = 0; k < rays; k++) { const a = (k / rays) * Math.PI * 2 + (w ? 0.1 : 0), c = Math.cos(a), s = Math.sin(a), p = [-s, c];
    g.fillPolygon([[32 + c * 17 + p[0] * 4, 31 + s * 17 + p[1] * 4], [32 + c * 28, 31 + s * 28], [32 + c * 17 - p[0] * 4, 31 + s * 17 - p[1] * 4]], 'accent2'); }
  g.fillCircle(32, 31, 18, 'accent2'); g.fillCircle(32, 31, 16, 'body');
  g.fillEllipse(32, 37, 10, 6, 'belly');
  g.fillEllipse(32, 50, 8, 7, 'belly'); g.fillEllipse(32, 50, 6, 5, 'glow');
  eyes(g, 8, 29, 3.5, 4.5); blush(g, 19, 36, 3); blush(g, 45, 36, 3); smile(g, 32, 38, 4);
  dots(g, [[8, 8], [56, 8 + w]], 'spark');
}

function slimesludge(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(32, 56, 24, 3, 'accent2');
  g.fillEllipse(32, 40, 23, 18, 'body'); g.fillRect(9, 42, 46, 14, 'body');
  for (const [x, y, h] of [[12, 55, 6], [24, 56, 5], [40, 56, 6]]) g.fillRect(x, y - 1, 5, h, 'body'); 
  g.fillRect(14, 58, 3, 3, 'body'); g.fillRect(26, 58, 4, 3 + w, 'body'); g.fillRect(44, 58, 3, 2, 'body');
  g.fillEllipse(32, 49, 12, 6, 'belly', 'body');
  for (const [x, y, r, rg] of [[14, 38, 3, 'accent'], [48, 34, 3.5, 'accent'], [22, 50, 2, 'accent'], [44, 50, 2.5, 'accent'], [36, 28, 2, 'accent']]) { g.fillCircle(x, y, r, rg, 'body'); g.set(x - 1, y - 1, 'spark'); }
  g.fillCircle(24, 36, 6, 'eyeWhite'); g.fillCircle(41, 38, 4.5, 'eyeWhite');
  g.fillEllipse(25, 37, 3, 4, 'eye'); g.fillEllipse(41, 39, 2.2, 3, 'eye');
  g.fillRect(28, 46, 9, 1, 'mouth'); g.set(27, 45, 'mouth'); g.set(37, 45, 'mouth');
  g.fillCircle(51, 20 - w, 3, 'accent'); g.fillCircle(56, 12, 2, 'accent'); g.fillCircle(8, 20, 2, 'accent');
}

function chimelet(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(24, 57, 5, 2.2, 'accent2'); g.fillEllipse(40, 57, 5, 2.2, 'accent2');
  g.fillPolygon([[32, 10], [41, 15], [46, 32], [53, 49], [47, 55], [17, 55], [11, 49], [18, 32], [23, 15]], 'body');
  g.fillPolygon([[32, 10], [23, 15], [18, 32], [32, 30]], 'accent'); g.fillPolygon([[32, 10], [41, 15], [46, 32], [32, 30]], 'belly');
  g.fillPolygon([[18, 32], [11, 49], [24, 52], [32, 30]], 'wing'); g.fillPolygon([[46, 32], [53, 49], [40, 52], [32, 30]], 'horn');
  g.fillRect(14, 51, 36, 3, 'accent2');
  g.fillEllipse(32, 6, 4, 3, 'accent2'); g.fillEllipse(32, 6, 2, 1.5, 0);
  g.fillCircle(32, 56 - 1, 0.1, 'accent2');
  bigEye(g, 25, 40, 3.5, 5); bigEye(g, 39, 40, 3.5, 5); blush(g, 19, 46, 3); blush(g, 45, 46, 3); smile(g, 32, 46, 4);
  g.fillPolygon([[56, 20 + w], [58, 24 + w], [56, 28 + w], [54, 24 + w]], 'accent2'); g.fillPolygon([[8, 22 - w], [10, 26 - w], [8, 30 - w], [6, 26 - w]], 'accent2');
  sparkle(g, 8, 44, 1 + w, 'spark'); sparkle(g, 57, 44, 2 - w, 'glow');
  return { palette: PRISM_PALETTE };
}

export const trainSpecs2 = { bytebug, robopup, voltkin, spookat, grumbleimp, nebulord, astramoth, cometslug, solaling, slimesludge, chimelet };
