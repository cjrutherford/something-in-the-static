// Stage 4 Champions, group 3: cyber, void and astral wardens.
import { sym, poly, ring, rays, motes, eye, slit, teeth, limb, spikes } from './c_kit.js';
import { flame, sparkle } from '../parts.js';

function synthstalker(g, { frame: f }) {
  poly(g, [[44, 40], [58, 34 - f], [60, 40], [48, 50]], 'accent'); g.line(58, 35 - f, 60, 40, 'glow', 2);
  poly(g, [[10, 52], [30, 24], [52, 46], [50, 56], [14, 56]], 'dark', 'empty');
  limb(g, 12, 46, 58, 6, 'accent', 3); limb(g, 22, 48, 58, 6, 'accent', 3);
  g.fillEllipse(32, 42, 20, 9, 'body'); poly(g, [[14, 40], [26, 30], [44, 34], [50, 44], [40, 50], [18, 50]], 'body');
  limb(g, 36, 48, 58, 6, 'body', 3); limb(g, 46, 46, 58, 6, 'body', 3);
  g.line(20, 40, 44, 38, 'glow', 1); g.line(26, 46, 40, 44, 'glow', 1); g.set(30, 40 + f, 'spark');
  g.fillEllipse(14, 34, 9, 8, 'body'); poly(g, [[4, 36], [12, 34], [12, 42], [6, 42]], 'accent');
  poly(g, [[10, 28], [10, 18], [16, 27]], 'accent'); poly(g, [[18, 28], [22, 19], [24, 30]], 'accent');
  slit(g, 8, 32, 8, 1); g.set(5, 41, 'eyeWhite'); g.set(7, 41, 'eyeWhite');
  for (const x of [10, 14, 18]) g.fillRect(x, 56, 4, 3, 'dark', 'empty');
  motes(g, [[4, 22], [56, 24], [30, 20]], f, 'glow');
}

function mechagora(g, { frame: f }) {
  poly(g, [[40, 50], [60, 48 + f], [60, 56], [38, 56]], 'body'); g.fillRect(52, 50, 5, 2, 'glow');
  sym(g, h => {
    limb(h, 18, 46, 58, 10, 'accent', 3); h.fillRect(15, 56, 14, 3, 'dark');
    h.fillRect(8, 26, 5, 18, 'body'); h.fillRect(6, 40, 8, 5, 'horn'); h.fillCircle(11, 26, 5, 'accent');
  });
  g.fillEllipse(32, 38, 15, 14, 'body'); g.fillRect(20, 28, 24, 22, 'body'); g.fillEllipse(32, 40, 8, 9, 'dark'); g.fillCircle(32, 40, 5, 'glow'); g.set(31, 38, 'spark');
  sym(g, h => { poly(h, [[24, 24], [20, 10], [27, 20]], 'glow'); poly(h, [[22, 32], [17, 20], [25, 28]], 'glow'); poly(h, [[22, 40], [14, 30], [24, 36]], 'glow'); });
  g.fillEllipse(32, 16, 10, 9, 'body'); g.fillRect(26, 18, 12, 8, 'accent'); g.fillRect(27, 21, 10, 3, 'glow'); teeth(g, 27, 36, 25, -1, 3);
  sym(g, h => { slit(h, 27, 13, 4, 1); poly(h, [[25, 9], [22, 3], [28, 8]], 'horn'); });
  g.fillRect(31, 4, 2, 5, 'glow'); sparkle(g, 8, 10 + f, 0, 'glow'); sparkle(g, 56, 12, 0, 'glow');
}

function reaperghoullion(g, { frame: f }) {
  // scythe
  g.line(50, 56, 46, 8, 'horn', 2); poly(g, [[46, 8], [34, 6], [26, 14], [34, 11], [44, 14]], 'glow'); g.line(34, 7, 44, 10, 'spark', 1);
  poly(g, [[16, 24], [10, 44], [8, 56 + f], [16, 52], [20, 58], [26, 52], [32, 59], [38, 52], [44, 58], [48, 52], [56, 56], [52, 44], [48, 24]], 'accent');
  poly(g, [[22, 22], [42, 22], [48, 40], [44, 56], [20, 56], [16, 40]], 'body');
  g.fillEllipse(32, 40, 8, 10, 'accent'); g.fillCircle(32, 40, 3, 'glow');
  g.fillEllipse(32, 18, 12, 11, 'accent'); g.fillEllipse(32, 21, 8, 8, 'dark');
  sym(g, h => { slit(h, 26, 20, 3, 1); poly(h, [[22, 12], [16, 3], [26, 9]], 'horn'); });
  g.fillRect(28, 25, 8, 1, 'eyeWhite'); for (let x = 28; x < 36; x += 2) g.set(x, 26, 'eyeWhite');
  g.fillRect(44, 30, 5, 5, 'dark'); g.fillRect(43, 29, 7, 2, 'horn');
  g.fillCircle(12, 30, 3, 'glow'); motes(g, [[8, 14], [56, 20], [10, 48]], f, 'glow');
}

function chaoschimera(g, { frame: f }) {
  const b = f;
  g.fillEllipse(32, 48, 20, 10, 'body'); g.fillEllipse(32, 52, 12, 5, 'belly'); limb(g, 14, 50, 58, 7, 'accent', 2); limb(g, 43, 50, 58, 7, 'accent', 2);
  poly(g, [[48, 48], [58, 40 + b], [60, 50], [50, 54]], 'accent'); flame(g, 58, 42 + b, 8, 5, 0.4, 'glow');
  // five necks and five distinct heads
  const heads = [[9, 24], [20, 15], [32, 11], [44, 15], [55, 24]];
  for (const [x, y] of heads) g.line(x, y + 5, 32 + (x - 32) * 0.4, 44, 'body', 4);
  g.fillCircle(9, 23, 6, 'accent2'); g.fillCircle(9, 23, 4, 'body'); eye(g, 8, 21, 1, 1.4); g.fillRect(5, 27, 8, 2, 'mouth'); g.set(6, 29, 'eyeWhite'); g.set(11, 29, 'eyeWhite');
  g.fillEllipse(20, 15, 5.5, 6, 'belly'); poly(g, [[16, 10], [11, 2], [20, 8]], 'horn'); poly(g, [[24, 10], [29, 3], [24, 8]], 'horn'); eye(g, 18, 14, 1, 1.4); eye(g, 23, 14, 1, 1.4); g.fillRect(19, 20, 3, 4, 'belly'); g.fillRect(19, 24, 3, 1, 'mouth');
  g.fillEllipse(32, 11, 7, 6, 'accent'); poly(g, [[27, 12], [24, 18], [32, 19], [40, 18], [37, 12]], 'accent'); slit(g, 28, 8, 8, 0); poly(g, [[29, 6], [30, 0], [33, 6]], 'horn'); poly(g, [[35, 6], [34, 0], [32, 6]], 'horn'); teeth(g, 28, 37, 17, 1, 3);
  g.fillEllipse(44, 15, 6, 5, 'wing'); g.fillEllipse(46, 19, 6, 3, 'wing'); slit(g, 41, 13, 4, 0); g.line(46, 21, 44, 24, 'glow', 1); g.set(44, 25, 'glow'); g.fillRect(44, 7, 2, 4, 'accent'); g.set(41, 15, 'eyeWhite');
  g.fillEllipse(55, 24, 5.5, 6, 'dark'); poly(g, [[51, 19], [49, 10], [55, 18]], 'dark'); poly(g, [[58, 19], [60, 10], [56, 18]], 'dark'); slit(g, 51, 22, 4, 0); g.fillRect(52, 28, 6, 2, 'eyeWhite');
  g.fillCircle(32, 28, 1.5 + f, 'glow'); sparkle(g, 4, 6, 0, 'glow'); sparkle(g, 60, 6, 0, 'glow'); sparkle(g, 4, 40, 0, 'accent2');
}

function shadowhydra(g, { frame: f }) {
  g.fillEllipse(32, 54, 26, 5, 'accent'); g.fillEllipse(32, 55, 20, 3, 'glow', 'accent');
  g.fillEllipse(32, 48, 16, 9, 'body'); g.fillEllipse(32, 50, 9, 5, 'belly');
  const w = f ? 1 : -1;
  g.line(24, 46, 14 - w, 28, 'body', 5); g.line(14 - w, 28, 10, 18, 'body', 4);
  g.line(32, 44, 32 + w, 26, 'body', 5); g.line(32 + w, 26, 32, 14, 'body', 4);
  g.line(40, 46, 50 + w, 28, 'body', 5); g.line(50 + w, 28, 54, 18, 'body', 4);
  for (const [x, y, flip] of [[11, 14, -1], [32, 9, 0], [53, 14, 1]]) {
    g.fillEllipse(x, y, 9, 7, 'body'); poly(g, [[x - 5, y + 2], [x + 5, y + 2], [x, y + 10]], 'accent');
    slit(g, x - 5, y - 1, 9, 0); poly(g, [[x - 6, y - 3], [x - 8, y - 9], [x - 2, y - 5]], 'horn'); poly(g, [[x + 6, y - 3], [x + 8, y - 9], [x + 2, y - 5]], 'horn');
    teeth(g, x - 4, x + 3, y + 4, 1, 3);
  }
  for (const x of [6, 14, 50, 58]) g.fillRect(x, 58, 3, 1, 'glow');
  motes(g, [[20, 20], [44, 22], [32, 30]], f, 'glow');
}

function starseraph(g, { frame: f }) {
  const w = f ? 1 : 0;
  ring(g, 32, 10, 9, 4, 1, 'glow');
  sym(g, h => {
    poly(h, [[27, 28], [6, 14 - w], [3, 24], [20, 32]], 'wing'); poly(h, [[27, 32], [4, 34], [8, 46 + w], [24, 40]], 'wing');
    poly(h, [[26, 36], [10, 52 + w], [20, 54], [28, 44]], 'accent2'); poly(h, [[26, 26], [10, 18 - w], [8, 24], [22, 28]], 'horn');
  });
  g.fillEllipse(32, 40, 8, 15, 'belly'); g.fillEllipse(32, 42, 5, 11, 'accent2');
  g.fillCircle(32, 36, 4, 'glow'); g.set(32, 35, 'spark');
  poly(g, [[26, 54], [32, 59], [38, 54], [32, 50]], 'accent');
  g.fillCircle(32, 22, 7, 'belly'); g.fillEllipse(32, 18, 8, 5, 'accent2');
  sym(g, h => { eye(h, 29, 22, 1.5, 1.8); });
  g.set(31, 26, 'mouth'); g.set(32, 26, 'mouth');
  rays(g, 32, 40, 17, 22, 12, f * .25, 'glow', 1);
  sparkle(g, 8, 8, 1, 'spark'); sparkle(g, 56, 8, 1, 'spark'); sparkle(g, 32, 4, 0, 'spark');
}

function chronosphinx(g, { frame: f }) {
  ring(g, 32, 25, 22, 21, 2, 'accent'); ring(g, 32, 25, 18, 17, 1, 'glow');
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.set(32 + Math.round(Math.cos(a) * 20), 25 + Math.round(Math.sin(a) * 19), 'spark'); }
  const a = f ? 0.5 : 0.2; g.line(32, 25, 32 + Math.cos(a - 1.6) * 16, 25 + Math.sin(a - 1.6) * 16, 'glow', 1); g.line(32, 25, 32 + Math.cos(a) * 12, 25 + Math.sin(a) * 12, 'glow', 1);
  poly(g, [[50, 46], [60, 40 + f], [60, 50], [52, 56]], 'accent2');
  g.fillEllipse(32, 48, 24, 10, 'body'); g.fillRect(10, 48, 44, 10, 'body');
  g.fillRect(16, 50, 10, 8, 'belly'); g.fillRect(38, 50, 10, 8, 'belly'); g.fillRect(17, 56, 8, 3, 'horn'); g.fillRect(39, 56, 8, 3, 'horn'); g.line(21, 56, 21, 58, 'dark', 1); g.line(43, 56, 43, 58, 'dark', 1);
  poly(g, [[20, 14], [24, 6], [40, 6], [44, 14], [46, 40], [38, 34], [26, 34], [18, 40]], 'accent');
  for (const x of [21, 24, 40, 43]) g.line(x, 14, x, 36, 'accent2', 1);
  g.fillEllipse(32, 22, 8, 10, 'belly'); g.fillRect(25, 13, 14, 3, 'accent2');
  sym(g, h => { eye(h, 29, 20, 1.6, 2); }); g.set(32, 17, 'glow'); g.fillRect(29, 27, 6, 1, 'mouth');
  g.fillCircle(32, 40, 3, 'glow'); g.set(32, 39, 'spark'); g.fillCircle(32, 9, 2, 'glow');
  motes(g, [[4, 10], [60, 12]], f, 'glow');
}

function cosmogargoyle(g, { frame: f }) {
  for (const [x, y, r] of [[8, 14, 3], [56, 12, 4], [52, 50, 3]]) { ring(g, x, y + f, r + 2, r + 2, 1, 'glow'); g.fillCircle(x, y + f, r - 1, 'accent'); }
  sym(g, h => { poly(h, [[24, 28], [6, 14], [2, 30], [8, 42], [20, 40], [26, 38]], 'wing'); poly(h, [[24, 30], [8, 20], [6, 30], [10, 38], [20, 36]], 'accent'); h.line(24, 28, 5, 18, 'horn', 1); });
  g.fillRect(14, 54, 36, 5, 'accent2'); sym(g, h => { limb(h, 20, 46, 55, 9, 'body', 2); h.fillRect(19, 53, 5, 3, 'horn'); h.fillRect(24, 53, 4, 3, 'horn'); });
  g.fillEllipse(32, 40, 13, 13, 'body'); g.fillEllipse(32, 45, 8, 7, 'belly'); g.fillCircle(32, 39, 4, 'glow'); g.set(31, 38, 'spark'); g.fillRect(31, 33, 2, 12, 'glow', 'empty');
  g.fillEllipse(32, 22, 10, 9, 'body'); g.fillRect(27, 26, 10, 3, 'belly'); teeth(g, 28, 36, 28, 1, 3);
  sym(g, h => { poly(h, [[26, 16], [18, 8], [14, 2], [22, 10]], 'horn'); poly(h, [[24, 20], [18, 18], [20, 22]], 'horn'); slit(h, 26, 20, 4, 1); });
  g.fillRect(31, 10, 2, 4, 'glow'); motes(g, [[14, 6], [48, 6], [6, 44]], f, 'spark');
}

export const champ3 = { synthstalker, mechagora, reaperghoullion, chaoschimera, shadowhydra, starseraph, chronosphinx, cosmogargoyle };
