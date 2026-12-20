// Stage 2 In-Training, part 1: fire, water, earth.
import { bigEye, blush, smile, sparkle, leaf, flame } from '../parts.js';
import { sides, polyS, rectS, lineS, ellS, eyes, dots, star } from './b_parts.js';

function emberpup(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(24, 56, 4.5, 2.5, 'accent'); g.fillEllipse(40, 56, 4.5, 2.5, 'accent');
  g.line(42, 51, 51, 47 - w, 'body', 4); g.line(51, 47 - w, 53, 40 - w, 'body', 4);
  flame(g, 53, 40 - w, 10, 7, 1, 'accent'); flame(g, 53, 39 - w, 7, 4, 1, 'accent2');
  g.fillEllipse(32, 48, 12, 9.5, 'body'); g.fillEllipse(32, 51, 7, 6, 'belly');
  sides((s) => polyS(g, s, [[12, 24], [16, 22], [19, 31], [16, 40], [11, 37]], 'accent'));
  g.fillEllipse(32, 31, 16, 13.5, 'body');
  g.fillEllipse(32, 38, 8, 6, 'belly'); g.fillRect(31, 34, 2, 2, 'dark');
  flame(g, 32, 19, 9, 7, w ? 1 : -1, 'accent'); flame(g, 32, 18, 6, 4, w ? 1 : -1, 'accent2');
  eyes(g, 8, 29, 3, 4); blush(g, 18, 35, 3); blush(g, 46, 35, 3);
  smile(g, 32, 39, 4);
  dots(g, [[8, 26 - w], [56, 28 + w]], 'glow');
}

function scaleling(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(25, 57, 5, 2.5, 'accent'); g.fillEllipse(39, 57, 5, 2.5, 'accent');
  g.line(44, 50, 54, 50, 'body', 5); g.line(54, 50, 57, 41 - w, 'body', 4);
  flame(g, 57, 42 - w, 8, 6, 0, 'accent2');
  for (let k = 0; k < 4; k++) g.fillRect(48 + k * 2, 46 - (k > 1 ? k - 1 : 0) * 0, 2, 2, 'accent', 'body');
  g.fillEllipse(32, 44, 13.5, 13, 'body'); g.fillEllipse(32, 47, 8, 10, 'belly');
  for (const y of [41, 45, 49, 53]) g.fillRect(27, y, 10, 1, 'accent2', 'belly');
  g.fillEllipse(32, 27, 12.5, 10.5, 'body'); g.fillEllipse(32, 31, 7, 5, 'belly');
  sides((s, X) => { polyS(g, s, [[9, 18], [13, 11], [14, 21]], 'horn'); polyS(g, s, [[3, 38], [8, 35], [9, 41]], 'body'); ellS(g, s, 14, 40, 3, 3, 'accent');
    g.fillRect(X(s > 0 ? 4 : -4) - 1, 21, 2, 2, 'accent', 'body'); });
  for (const [dy, r] of [[14, 2], [17, 2.5], [20, 3]]) g.fillEllipse(32, dy, r + 1, 2, 'accent');
  eyes(g, 6, 26, 3, 4); blush(g, 21, 31, 3); blush(g, 43, 31, 3);
  g.fillRect(29, 32, 6, 1, 'mouth'); dots(g, [[29, 31], [34, 31]], 'mouth');
  dots(g, [[10, 12 - w], [54, 26 - w]], 'glow');
}

function sparkit(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[43, 54], [50, 45], [46, 44], [56, 30 - w], [54, 41], [59, 41], [47, 57]], 'accent2');
  g.fillEllipse(24, 57, 4.5, 2.5, 'accent'); g.fillEllipse(40, 57, 4.5, 2.5, 'accent');
  g.fillEllipse(32, 49, 10, 9, 'body'); g.fillEllipse(32, 51, 5, 6, 'belly');
  sides((s) => { polyS(g, s, [[17, 26], [18, 8], [7, 20]], 'body'); polyS(g, s, [[15, 24], [16, 14], [11, 21]], 'accent'); lineS(g, s, 18, 8, 18, 5, 'accent2', 1); });
  g.fillEllipse(32, 32, 15, 12.5, 'body'); g.fillEllipse(32, 38, 8, 5, 'belly');
  g.fillPolygon([[32, 18], [36, 24], [32, 23], [30, 27], [28, 23], [32, 23]], 'accent2');
  eyes(g, 8, 31, 3, 4); blush(g, 19, 36, 3); blush(g, 45, 36, 3);
  g.fillRect(31, 35, 2, 1, 'dark'); smile(g, 32, 38, 4);
  sides((s) => { lineS(g, s, 16, 36, 22, 35, 'spark', 1); lineS(g, s, 16, 39, 22, 38, 'spark', 1); });
  sparkle(g, 8, 22 - w, 1, 'glow'); sparkle(g, 56, 18 + w, 0, 'glow');
}

function tidefin(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillPolygon([[32, 48], [16, 56], [24, 60], [32, 55], [40, 60], [48, 56]], 'accent');
  g.fillPolygon([[32, 12], [47 + w, 20], [41, 29], [32, 24]], 'accent'); g.fillPolygon([[32, 13], [41 + w, 19], [36, 23], [32, 21]], 'accent2');
  g.fillEllipse(32, 34, 16, 18, 'body');
  g.fillEllipse(32, 42, 10, 11, 'belly');
  sides((s) => polyS(g, s, [[14, 34], [3, 38 + w * 2], [4, 50], [15, 46]], 'accent'));
  g.fillEllipse(32, 26, 11, 7, 'body', 'body');
  g.fillRect(29, 34, 6, 1, 'accent2', 'belly');
  eyes(g, 8, 31, 3.5, 4.5, true); blush(g, 19, 38, 3); blush(g, 45, 38, 3);
  smile(g, 32, 39, 4);
  g.fillCircle(52, 12 + w, 3, 'belly'); g.set(51, 11 + w, 'spark'); dots(g, [[10, 20 - w], [56, 54]], 'glow');
}

function shellic(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(26, 56, 5, 2.5, 'accent2'); g.fillEllipse(46, 56, 5, 2.5, 'accent2');
  g.fillEllipse(34, 49, 20, 9, 'body'); g.fillEllipse(30, 51, 11, 5, 'belly');
  g.fillCircle(38, 31, 17, 'accent');
  g.fillCircle(38, 31, 12, 'accent2'); g.fillCircle(38, 31, 7, 'accent'); g.fillCircle(38, 31, 3, 'accent2');
  g.line(41, 31, 47, 31, 'accent', 1); g.line(26, 26, 22, 24, 'accent2', 1);
  g.fillRect(32, 20, 2, 2, 'spark'); g.set(31, 19, 'spark');
  g.fillEllipse(17, 40 + w * 0, 11, 10, 'body'); g.fillEllipse(17, 44, 6, 5, 'belly');
  g.fillEllipse(10, 48, 3.5, 4, 'body');
  bigEye(g, 12, 37, 3, 4); bigEye(g, 22, 37, 3, 4);
  blush(g, 9, 43, 3); blush(g, 22, 44, 3); smile(g, 16, 44, 3);
  dots(g, [[8, 24 - w], [56, 16]], 'glow');
}

function coralin(g, { frame }) {
  const w = frame ? 1 : 0;
  sides((s) => {
    lineS(g, s, 8, 22, 14, 10, 'accent2', 3); lineS(g, s, 12, 17, 5, 11, 'accent2', 2); lineS(g, s, 14, 10, 16, 5, 'accent2', 2); lineS(g, s, 13, 14, 20, 11, 'accent2', 2);
    for (const [dx, y] of [[5, 10], [16, 4], [20, 10], [12, 9]]) ellS(g, s, dx, y, 2, 2, 'glow');
    for (const k of [0, 1, 2]) lineS(g, s, 15, 34 + k * 4, 24, 37 + k * 4 - w, 'accent2', 2);
  });
  g.fillEllipse(24, 56, 5, 2.5, 'accent'); g.fillEllipse(40, 56, 5, 2.5, 'accent');
  g.fillEllipse(32, 40, 16, 15, 'body'); g.fillEllipse(32, 47, 10, 8, 'belly');
  g.fillEllipse(32, 30, 13, 11, 'body', 'body');
  eyes(g, 8, 37, 3.5, 4.5); blush(g, 18, 42, 3); blush(g, 46, 42, 3); smile(g, 32, 43, 4);
  dots(g, [[28, 52], [36, 51], [32, 55]], 'accent2', 'belly');
  return { palette: { accent2: '#ff7f9f', glow: '#ffd2dc' } };
}

function barkub(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(23, 56, 5, 3, 'accent2'); g.fillEllipse(41, 56, 5, 3, 'accent2');
  g.fillEllipse(32, 47, 14, 11, 'body'); g.fillEllipse(32, 50, 8, 7, 'belly');
  sides((s) => { ellS(g, s, 15, 18, 5, 5, 'body'); ellS(g, s, 15, 18, 2.5, 2.5, 'accent'); ellS(g, s, 17, 46, 4, 6, 'body'); });
  g.fillEllipse(32, 30, 17, 14, 'body'); g.fillEllipse(32, 36, 8, 6, 'belly');
  g.fillRect(31, 33, 2, 2, 'dark');
  for (const [x, y, l] of [[20, 20, 6], [26, 17, 5], [40, 18, 6], [43, 24, 5], [14, 33, 5], [49, 31, 6]]) for (let j = 0; j < l; j++) g.set(x + (j % 3 === 0 ? 1 : 0), y + j, 'dark', 'body');
  g.fillEllipse(44, 49, 5, 3, 'accent', 'body'); g.fillEllipse(20, 43, 4, 2, 'accent', 'body');
  g.line(32, 18, 32, 11, 'accent2', 2); leaf(g, 33, 12, 44 + w, 4, 7, 'accent'); leaf(g, 31, 12, 21 - w, 4, 7, 'accent');
  eyes(g, 8, 29, 3, 4); blush(g, 17, 35, 3); blush(g, 47, 35, 3); smile(g, 32, 38, 4);
}

function floraling(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(26, 58, 4, 2, 'accent'); g.fillEllipse(38, 58, 4, 2, 'accent');
  g.fillEllipse(32, 49, 9, 9, 'body'); g.fillEllipse(32, 51, 5, 5, 'belly');
  sides((s) => { leaf(g, 32 + s * 7, 46, 32 + s * 21, 37 - w * 2 + 0, 8, 'accent'); leaf(g, 32 + s * 8, 51, 32 + s * 19, 57, 6, 'accent'); });
  const R = 15; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8 + (w ? 0.05 : 0); g.fillEllipse(32 + Math.cos(a) * 14, 26 + Math.sin(a) * 14, 6, 6, 'accent2'); }
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; g.fillEllipse(32 + Math.cos(a) * 14, 26 + Math.sin(a) * 14, 3, 3, 'glow'); }
  g.fillCircle(32, 26, 11, 'body'); g.fillEllipse(32, 31, 7, 4, 'belly');
  eyes(g, 5, 25, 2.5, 3.5); blush(g, 22, 30, 3); blush(g, 42, 30, 3); smile(g, 32, 31, 4);
  return { palette: { accent2: '#ff8fb8', glow: '#fff08a' } };
}

function shroomy(g, { frame }) {
  const w = frame ? 1 : 0;
  g.fillEllipse(24, 57, 5, 2.5, 'accent2'); g.fillEllipse(40, 57, 5, 2.5, 'accent2');
  g.fillPolygon([[22, 31], [42, 31], [45, 50], [41, 56], [23, 56], [19, 50]], 'body');
  g.fillEllipse(32, 50, 9, 6, 'belly');
  g.fillEllipse(32, 24, 25, 14, 'accent'); g.fillRect(8, 24, 48, 9, 'accent'); g.fillEllipse(32, 33, 24, 3, 'accent');
  for (const [x, y, r] of [[18, 22, 3], [32, 14 - w, 3.5], [45, 21, 3], [26, 27, 2], [38, 28, 2.5], [10, 29, 2]]) g.fillCircle(x, y, r, 'belly');
  g.fillEllipse(32, 34, 20, 2, 'belly', 'body');
  eyes(g, 7, 40, 3, 4); blush(g, 19, 45, 3); blush(g, 45, 45, 3); smile(g, 32, 45, 4);
  dots(g, [[8, 12 + w], [55, 14], [57, 46 - w]], 'glow');
  return { palette: { accent: '#8a4fc9' } };
}

export const trainSpecs1 = { emberpup, scaleling, sparkit, tidefin, shellic, coralin, barkub, floraling, shroomy };
