// Stage 5 Ascendants, group 3: void, poison, astral sovereigns and the prism crown.
import { sym, poly, ring, rays, motes, eye, slit, teeth, limb, spikes } from './c_kit.js';
import { flame, sparkle, bigEye } from '../parts.js';
import { PRISM_PALETTE } from '../palettes.js';

function apex_voidharbinger(g, { frame: f }) {
  // eclipse: dark disc ringed in fire
  g.fillCircle(32, 26, 23, 'accent2'); rays(g, 32, 26, 22, 29, 24, f * .13, 'glow', 2); g.fillCircle(32, 26, 19, 'glow'); g.fillCircle(32, 26, 17, 'dark'); g.fillCircle(30, 25, 16, 'accent');
  sym(g, h => { poly(h, [[26, 30], [8, 40], [4, 56], [14, 52], [20, 58], [28, 50]], 'wing'); poly(h, [[26, 32], [12, 42], [10, 52], [18, 48], [26, 48]], 'dark'); h.line(24, 34, 6, 54, 'accent2', 1); });
  limb(g, 26, 48, 58, 5, 'body', 2); limb(g, 33, 48, 58, 5, 'body', 2);
  g.fillEllipse(32, 40, 8, 12, 'body'); g.fillEllipse(32, 40, 4, 8, 'dark'); g.fillCircle(32, 38, 3, 'glow');
  g.fillCircle(32, 22, 8, 'body'); g.fillEllipse(32, 25, 6, 4, 'dark'); sym(g, h => { poly(h, [[27, 17], [18, 8], [12, 6], [20, 14], [24, 22]], 'horn'); slit(h, 27, 20, 4, 1); });
  g.fillRect(29, 27, 6, 1, 'mouth'); teeth(g, 29, 34, 27, 1, 2);
  motes(g, [[4, 10], [58, 10], [4, 50], [60, 52]], f, 'glow');
}

function apex_cthulhu(g, { frame: f }) {
  const t = f ? 1 : 0;
  for (const [x, y] of [[8, 8], [56, 12], [50, 6], [12, 20], [58, 28], [5, 36]]) sparkle(g, x, y, 0, 'spark');
  sym(g, h => { poly(h, [[26, 22], [6, 6 - t], [3, 22], [8, 34], [10, 46], [20, 40], [26, 48]], 'wing'); poly(h, [[26, 24], [8, 12 - t], [7, 22], [12, 32], [16, 40], [26, 42]], 'accent'); h.line(26, 22, 6, 7 - t, 'horn', 1); h.line(26, 24, 3, 22, 'horn', 1); });
  g.fillEllipse(32, 46, 16, 13, 'body'); g.fillEllipse(32, 48, 9, 8, 'belly');
  sym(g, h => { limb(h, 18, 50, 58, 10, 'body', 3); h.line(20, 46, 12, 58, 'accent', 2); });
  g.fillCircle(32, 19, 12, 'body'); g.fillEllipse(32, 15, 10, 5, 'accent');
  sym(g, h => { eye(h, 26, 18, 3, 3); h.fillCircle(26, 18, 1, 'glow'); });
  g.fillCircle(32, 9, 3, 'accent2'); g.fillCircle(32, 9, 1, 'spark');
  // tentacle beard
  sym(g, h => { for (const [x, ex, ey] of [[26, 15, 46], [28, 22, 50], [30, 28, 44]]) { h.line(x, 26, ex, ey, 'accent2', 3); h.line(ex, ey, ex + 2 - t, ey + 5, 'accent2', 2); h.set(ex + 2 - t, ey + 5, 'glow'); } });
  g.fillRect(28, 26, 8, 3, 'accent2'); g.line(32, 28, 32, 40 + t, 'accent2', 3);
  g.fillCircle(32, 38, 2, 'glow'); motes(g, [[10, 54], [54, 54]], f, 'glow');
}

function apex_thanatos(g, { frame: f }) {
  // scythe
  g.line(52, 58, 48, 6, 'horn', 2); poly(g, [[48, 6], [30, 4], [14, 16], [30, 10], [46, 14]], 'glow'); g.line(30, 5, 46, 9, 'spark', 1);
  sym(g, h => { poly(h, [[24, 28], [12, 32], [6, 58], [16, 52], [26, 56]], 'accent'); poly(h, [[22, 22], [8, 24], [4, 34], [14, 32]], 'wing'); h.fillRect(5, 22, 6, 3, 'horn'); });
  g.fillRect(22, 28, 20, 24, 'body'); g.fillRect(24, 30, 16, 14, 'accent'); for (const y of [32, 36, 40]) g.fillRect(26, y, 12, 1, 'belly');
  g.fillRect(26, 46, 12, 3, 'accent2'); g.fillCircle(32, 40, 2.5, 'glow'); limb(g, 24, 48, 58, 6, 'dark', 2); limb(g, 34, 48, 58, 6, 'dark', 2);
  g.fillCircle(32, 20, 8, 'belly'); g.fillRect(26, 22, 12, 5, 'belly'); g.fillRect(28, 26, 8, 2, 'dark'); for (const x of [28, 30, 32, 34]) g.set(x, 27, 'eyeWhite');
  sym(g, h => { g.fillCircle(29, 19, 2.5, 'dark'); h.set(29, 19, 'glow'); });
  g.fillCircle(35, 19, 2.5, 'dark'); g.set(35, 19, 'glow');
  poly(g, [[22, 14], [24, 6], [28, 12], [32, 3], [36, 12], [40, 6], [42, 14]], 'glow'); g.fillRect(22, 13, 20, 3, 'accent2');
  g.fillCircle(14, 12, 4, 'accent2'); g.fillRect(12, 9, 5, 1, 'dark'); g.fillRect(12, 15, 5, 1, 'dark'); g.line(12, 10, 17, 14, 'glow', 1); g.line(17, 10, 12, 14, 'glow', 1);
  motes(g, [[6, 40], [8, 52], [58, 8]], f, 'glow');
}

function apex_aetherwyrm(g, { frame: f }) {
  // the Wyrm curls into a ring around the one note it has held for ages
  ring(g, 32, 32, 27, 27, 1, 'accent2'); ring(g, 32, 32, 14, 14, 1, 'accent');
  const bg = (cx, cy, r, a0, a1, w, c) => { for (let a = a0; a < a1; a += 0.05) g.fillCircle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w, c); };
  bg(32, 32, 22, 0.6, 5.7, 4.2, 'body'); bg(32, 32, 22, 0.8, 5.5, 1.6, 'belly');
  for (let a = 0.9; a < 5.6; a += 0.55) { const x = 32 + Math.cos(a) * 22, y = 32 + Math.sin(a) * 22; g.fillCircle(x, y, 1.4, a * 3 % 2 > 1 ? 'glow' : 'accent2'); }
  // head at upper right-hand end of ring
  const hx = 50, hy = 44; g.fillEllipse(hx, hy, 7, 6, 'body'); poly(g, [[hx - 2, hy + 3], [hx + 7, hy + 3], [hx + 4, hy + 8]], 'accent'); slit(g, hx - 3, hy - 1, 5, 0); poly(g, [[hx - 3, hy - 4], [hx - 8, hy - 9], [hx, hy - 6]], 'horn'); poly(g, [[hx + 3, hy - 4], [hx + 8, hy - 9], [hx + 1, hy - 6]], 'horn');
  g.line(53, 50, 56 + f, 56, 'glow', 1);
  poly(g, [[14, 24], [8, 14], [18, 20]], 'wing'); poly(g, [[48, 14], [54, 6], [52, 18]], 'wing');
  // the held note, a musical quaver
  g.fillEllipse(28, 40, 4, 3, 'glow'); g.fillRect(31, 22, 2, 18, 'glow'); poly(g, [[33, 22], [40, 26 + f], [40, 32], [33, 28]], 'glow'); g.set(28, 40, 'spark'); g.set(31, 24, 'spark');
  rays(g, 31, 32, 13, 16, 8, f * .3, 'spark', 1);
  sparkle(g, 6, 6, 1, 'spark'); sparkle(g, 58, 56, 0, 'spark');
}

function apex_kingsludge(g, { frame: f }) {
  const d = f ? 1 : 0;
  g.fillEllipse(32, 54, 28, 6, 'accent'); for (const x of [10, 20, 44, 54]) g.fillRect(x, 52, 3, 6 + (x % 2) * d, 'body');
  g.fillEllipse(32, 40, 25, 18, 'body'); g.fillRect(8, 40, 48, 14, 'body');
  g.fillEllipse(32, 46, 16, 9, 'belly'); g.fillEllipse(30, 48, 8, 4, 'glow');
  // pipes, bubbles
  sym(g, h => { h.fillRect(8, 28, 5, 14, 'accent'); h.fillRect(8, 26, 8, 3, 'horn'); h.fillCircle(7, 22 - d, 2, 'glow'); h.fillCircle(11, 14, 1.5, 'glow'); });
  for (const [x, y, r] of [[18, 34, 3], [46, 36, 2.5], [14, 44, 2], [50, 46, 3]]) { g.fillCircle(x, y, r, 'accent'); g.fillCircle(x - 1, y - 1, 1, 'glow'); }
  eye(g, 24, 30, 3.5, 3.5); eye(g, 40, 30, 3.5, 3.5); g.fillRect(24, 38, 16, 4, 'mouth'); teeth(g, 25, 38, 38, 1, 3); teeth(g, 26, 38, 41, -1, 4);
  // slimy crown
  poly(g, [[18, 20], [20, 8], [26, 16], [32, 4], [38, 16], [44, 8], [46, 20]], 'accent2'); g.fillRect(18, 18, 28, 4, 'accent'); for (const x of [20, 32, 44]) g.fillCircle(x, 8 + (x === 32 ? -2 : 0), 2, 'glow');
  motes(g, [[4, 30], [60, 30], [4, 10]], f, 'glow');
}

function apex_chernobyl(g, { frame: f }) {
  // hazard cooling-tower torso venting plumes
  for (const [x, y, r] of [[22, 6, 5], [32, 5, 6], [42, 6, 5], [27, 10, 4], [38, 10, 4]]) g.fillCircle(x + (f && x > 30 ? 1 : 0), y, r, 'accent');
  poly(g, [[18, 54], [22, 30], [26, 16], [38, 16], [42, 30], [46, 54]], 'body'); g.fillRect(20, 14, 24, 3, 'horn'); g.fillRect(22, 26, 20, 2, 'accent2'); g.fillRect(20, 40, 24, 2, 'accent2');
  sym(g, h => { h.fillEllipse(10, 36, 8, 14, 'body'); h.fillEllipse(8, 52, 7, 6, 'accent'); h.fillRect(4, 54, 8, 4, 'glow'); h.fillRect(3, 46, 5, 2, 'glow'); limb(h, 16, 50, 58, 9, 'accent', 3); });
  g.fillCircle(32, 34, 9, 'accent'); g.fillCircle(32, 34, 7, 'glow'); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 3; g.line(32, 34, 32 + Math.cos(a) * 6, 34 + Math.sin(a) * 6, 'dark', 3); } g.fillCircle(32, 34, 2, 'spark');
  g.fillRect(26, 18, 12, 6, 'dark'); sym(g, h => { slit(h, 27, 21, 3, 0); }); teeth(g, 28, 37, 23, -1, 3);
  for (const [x, y] of [[12, 28], [52, 28], [6, 10], [58, 10], [14, 58], [52, 58]]) g.fillCircle(x, y, 2, 'glow');
  motes(g, [[4, 20], [60, 20]], f, 'spark');
}

function apex_glitchender(g, { frame: f }) {
  const s = f ? 2 : 0;
  // fragmenting blocks of a corrupted world-ender
  const block = (x, y, w, h, c) => g.fillRect(x, y, w, h, c);
  block(14, 8, 36, 30, 'accent'); block(16, 10, 32, 26, 'dark'); block(16 + s, 10, 32, 3, 'glow'); block(18, 14, 28, 18, 'body');
  // X eyes
  for (const x of [22, 38]) { g.line(x, 18, x + 5, 25, 'dark', 2); g.line(x + 5, 18, x, 25, 'dark', 2); }
  g.fillRect(24, 28, 16, 3, 'dark'); for (const x of [26, 30, 34, 38]) g.fillRect(x, 28, 2, 3, 'glow');
  // torn pixel arms and shattered limbs
  block(4 + s, 20, 8, 6, 'body'); block(2, 28 - s, 6, 6, 'accent2'); block(8, 36, 5, 5, 'accent'); block(52 - s, 18, 8, 6, 'body'); block(56, 26 + s, 5, 5, 'accent2'); block(50, 34, 6, 6, 'accent');
  block(18, 40, 12, 8, 'body'); block(34 + s, 42, 12, 8, 'body'); block(14 - s, 50, 8, 6, 'accent'); block(26, 52, 8, 6, 'accent2'); block(40, 54, 10, 4, 'glow');
  block(6, 8, 4, 4, 'glow'); block(54, 6, 4, 4, 'glow'); block(20, 4, 6, 3, 'accent2'); block(40 + s, 4, 5, 3, 'accent2'); block(30, 38, 3, 3, 'spark'); block(58, 44, 3, 3, 'glow'); block(4, 48, 3, 3, 'spark');
  // BSOD fragment
  block(8, 14, 5, 3, 'glow');
}

function apex_harmonic(g, { frame: f }) {
  // a full choir of echoes around a great chord
  ring(g, 32, 30, 28, 27, 1, 'glow'); ring(g, 32, 30, 24, 23, 1, 'accent');
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6 + f * 0.1, x = 32 + Math.cos(a) * 25, y = 30 + Math.sin(a) * 24; poly(g, [[x, y - 5], [x + 3, y], [x, y + 5], [x - 3, y]], k % 2 ? 'accent2' : 'accent'); g.set(Math.round(x), Math.round(y), 'spark'); }
  for (const s of [-1, 1]) { const x = 32 + s * 17, y = 40 + (f ? 1 : -1) * s; poly(g, [[x, y - 12], [x + 6, y - 5], [x + 7, y + 4], [x, y + 12], [x - 7, y + 4], [x - 6, y - 5]], s < 0 ? 'wing' : 'accent'); poly(g, [[x, y - 12], [x + 6, y - 5], [x, y - 1]], 'belly'); }
  g.fillRect(24, 54, 6, 4, 'accent2'); g.fillRect(35, 54, 6, 4, 'accent2');
  poly(g, [[32, 12], [44, 20], [50, 34], [45, 49], [32, 57], [19, 49], [14, 34], [20, 20]], 'body');
  poly(g, [[32, 12], [20, 20], [32, 28]], 'accent'); poly(g, [[32, 12], [44, 20], [32, 28]], 'belly'); poly(g, [[14, 34], [32, 57], [32, 44]], 'wing'); poly(g, [[50, 34], [32, 57], [32, 44]], 'horn'); poly(g, [[20, 20], [14, 34], [32, 28]], 'wing', 'body');
  poly(g, [[22, 18], [16, 6], [27, 14]], 'accent2'); poly(g, [[42, 18], [48, 6], [37, 14]], 'accent2'); poly(g, [[27, 13], [32, 3], [37, 13]], 'accent'); poly(g, [[28, 9], [32, 4], [36, 9]], 'glow'); g.set(32, 6, 'spark');
  bigEye(g, 26, 35, 3.5, 4.5); bigEye(g, 38, 35, 3.5, 4.5); g.fillRect(30, 42, 4, 1, 'mouth'); g.set(29, 41, 'mouth'); g.set(34, 41, 'mouth');
  sparkle(g, 6, 8, f ? 2 : 1); sparkle(g, 58, 10, f ? 1 : 2); sparkle(g, 6, 56, 1); sparkle(g, 58, 54, f ? 2 : 1);
  return { palette: PRISM_PALETTE };
}

export const apex3 = { apex_voidharbinger, apex_cthulhu, apex_thanatos, apex_aetherwyrm, apex_kingsludge, apex_chernobyl, apex_glitchender, apex_harmonic };
