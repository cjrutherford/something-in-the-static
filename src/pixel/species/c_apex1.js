// Stage 5 Ascendants, group 1: fire and water sovereigns.
import { sym, poly, ring, rays, motes, eye, slit, teeth, limb, spikes } from './c_kit.js';
import { flame, sparkle } from '../parts.js';

function apex_solemperor(g, { frame: f }) {
  rays(g, 32, 24, 18, 28, 20, f * .15, 'accent2', 3); ring(g, 32, 24, 22, 21, 3, 'glow'); ring(g, 32, 24, 17, 16, 1, 'accent');
  sym(g, h => { poly(h, [[24, 36], [4, 24 - f], [4, 40], [8, 50], [14, 46], [16, 56], [26, 50]], 'wing'); poly(h, [[24, 38], [8, 30], [8, 40], [16, 44], [26, 46]], 'accent'); h.line(24, 36, 5, 26, 'horn', 1); h.line(24, 38, 7, 42, 'horn', 1); });
  g.fillEllipse(32, 44, 12, 14, 'body'); g.fillEllipse(32, 48, 7, 10, 'belly'); g.fillCircle(32, 40, 4, 'glow');
  limb(g, 20, 52, 58, 7, 'accent', 2); limb(g, 37, 52, 58, 7, 'accent', 2);
  g.fillEllipse(32, 22, 10, 9, 'body'); poly(g, [[25, 26], [39, 26], [37, 34], [27, 34]], 'accent'); g.fillRect(28, 30, 8, 2, 'mouth'); teeth(g, 28, 36, 31, 1, 3);
  sym(g, h => { poly(h, [[24, 18], [14, 8], [18, 20]], 'horn'); poly(h, [[27, 14], [22, 4], [29, 12]], 'horn'); slit(h, 25, 22, 5, 1); });
  poly(g, [[26, 12], [29, 5], [32, 10], [35, 5], [38, 12]], 'glow'); g.fillCircle(32, 8, 2, 'spark');
  sparkle(g, 6, 8, 1, 'spark'); sparkle(g, 58, 8, 1, 'spark'); motes(g, [[6, 54], [58, 54], [4, 30], [60, 30]], f, 'glow');
}

function apex_phoenix(g, { frame: f }) {
  const w = f ? 2 : 0;
  g.fillCircle(32, 26, 21, 'accent'); g.fillCircle(32, 26, 18, 'accent2'); g.fillCircle(32, 26, 15, 'glow');
  sym(g, h => {
    poly(h, [[27, 26], [4, 4 - w], [4, 20], [10, 30], [6, 40], [20, 38], [26, 42]], 'wing'); poly(h, [[27, 28], [8, 12 - w], [9, 24], [14, 32], [12, 38], [24, 38]], 'accent');
    for (let i = 0; i < 4; i++) flame(h, 8 + i * 4, 18 + i * 3, 8, 4, -0.4, 'accent2');
    h.line(30, 50, 14, 58, 'accent', 3); h.line(30, 48, 8, 52 + w, 'wing', 2); h.line(30, 44, 6, 44, 'accent2', 2);
  });
  g.fillEllipse(32, 40, 8, 13, 'body'); g.fillEllipse(32, 42, 5, 9, 'belly');
  poly(g, [[26, 50], [32, 59], [38, 50]], 'accent2'); poly(g, [[30, 52], [32, 60], [34, 52]], 'glow');
  g.fillCircle(32, 22, 7, 'body'); poly(g, [[31, 24], [33, 24], [32, 31]], 'horn'); g.fillRect(29, 28, 6, 1, 'horn');
  sym(g, h => { eye(h, 29, 21, 1.5, 1.8); });
  for (let k = 0; k < 5; k++) flame(g, 25 + k * 3.5, 15, 8 + (k % 2 ? 0 : 3) + (f ? 1 : 0), 4, (k - 2) * 0.3, k % 2 ? 'accent2' : 'glow');
  g.fillCircle(32, 6, 2, 'spark'); motes(g, [[4, 50], [60, 50], [10, 8], [54, 8]], f, 'glow');
}

function apex_volcano(g, { frame: f }) {
  poly(g, [[14, 42], [20, 20], [26, 8], [38, 8], [44, 20], [50, 42]], 'accent2'); poly(g, [[22, 40], [26, 14], [38, 14], [42, 40]], 'body');
  g.fillRect(26, 6, 12, 4, 'glow'); for (let k = 0; k < 4; k++) flame(g, 26 + k * 4, 6, 7 + (k % 2) * 4 + f, 4, (k - 1.5) * .3, k % 2 ? 'glow' : 'accent');
  g.fillCircle(32, 4, 2, 'spark');
  sym(g, h => { h.fillEllipse(10, 36, 8, 14, 'body'); h.fillEllipse(8, 52, 7, 7, 'accent'); h.fillRect(5, 54, 8, 4, 'horn'); h.fillRect(3, 46, 6, 2, 'glow'); limb(h, 18, 48, 58, 12, 'accent', 2); h.fillRect(16, 56, 14, 3, 'dark'); });
  g.fillEllipse(32, 40, 18, 14, 'body'); g.fillEllipse(32, 46, 10, 8, 'belly');
  for (const [x1, y1, x2, y2] of [[22, 28, 28, 36], [42, 30, 38, 38], [18, 44, 24, 48], [46, 44, 40, 48], [32, 28, 32, 34]]) g.line(x1, y1, x2, y2, 'glow', 2);
  g.fillEllipse(32, 26, 8, 6, 'dark'); sym(g, h => { slit(h, 26, 25, 4, 1); }); g.fillRect(29, 29, 6, 1, 'glow');
  motes(g, [[8, 12], [54, 10], [12, 22], [52, 24]], f, 'glow');
}

function apex_cerberus(g, { frame: f }) {
  ring(g, 32, 30, 28, 24, 1, 'glow');
  poly(g, [[14, 36], [10, 54], [54, 54], [50, 36]], 'body'); g.fillEllipse(32, 44, 20, 12, 'body'); g.fillEllipse(32, 50, 12, 6, 'belly');
  sym(g, h => { limb(h, 12, 50, 58, 10, 'accent', 3); });
  g.fillCircle(32, 46, 5, 'dark'); g.fillCircle(32, 46, 3, 'glow');
  // three heads: left, right smaller; centre huge with railgun maw
  for (const [x, y, r] of [[12, 28, 8], [52, 28, 8]]) { g.fillCircle(x, y, r, 'body'); poly(g, [[x - 5, y + 3], [x + 5, y + 3], [x, y + 11]], 'accent'); slit(g, x - 5, y - 2, 9, 0); poly(g, [[x - 6, y - 5], [x - 8, y - 12], [x - 1, y - 7]], 'horn'); poly(g, [[x + 6, y - 5], [x + 8, y - 12], [x + 1, y - 7]], 'horn'); teeth(g, x - 3, x + 3, y + 4, 1, 3); }
  g.fillEllipse(32, 22, 13, 12, 'body'); poly(g, [[22, 26], [42, 26], [38, 40], [26, 40]], 'accent'); g.fillRect(25, 29, 14, 7, 'dark'); g.fillRect(26, 31, 12, 3, 'glow'); g.fillRect(29, 30, 6, 1, 'spark'); teeth(g, 25, 38, 28, 1, 3);
  sym(g, h => { slit(h, 24, 17, 6, 1); poly(h, [[22, 12], [17, 3], [27, 9]], 'horn'); poly(h, [[26, 10], [24, 3], [30, 8]], 'accent2'); });
  g.line(32, 8, 32, 4 - f, 'glow', 2); motes(g, [[4, 12], [58, 12], [4, 50], [60, 50]], f, 'glow');
}

function apex_leviathan(g, { frame: f }) {
  const y = f ? 1 : 0;
  ring(g, 32, 32, 28, 27, 2, 'accent'); ring(g, 32, 32, 22, 21, 1, 'glow');
  // serpent coil forming an S around the vortex
  g.line(10, 50, 8, 34, 'body', 9); g.line(8, 34, 20, 20, 'body', 9); g.line(20, 20, 40, 22 + y, 'body', 9); g.line(40, 22 + y, 52, 36, 'body', 9); g.line(52, 36, 44, 52, 'body', 9);
  g.line(10, 50, 8, 34, 'belly', 2); g.line(20, 20, 40, 22 + y, 'belly', 2);
  for (let k = 0; k < 8; k++) { const t = k / 7; g.fillRect(Math.round(10 + t * 36), Math.round(10 + Math.sin(t * 6) * 3), 3, 6, 'accent'); }
  poly(g, [[44, 52], [58, 56], [52, 44]], 'accent'); poly(g, [[44, 52], [56, 46], [50, 58]], 'wing');
  g.fillEllipse(38, 45, 8, 7, 'dark'); g.fillCircle(32, 32, 6, 'accent2'); g.fillCircle(32, 32, 3, 'glow');
  // head upper left
  g.fillEllipse(16, 12, 9, 7, 'body'); poly(g, [[8, 14], [20, 14], [14, 22]], 'accent'); slit(g, 12, 10, 8, 0); teeth(g, 9, 19, 15, 1, 3);
  poly(g, [[10, 7], [5, 3], [14, 8]], 'horn'); poly(g, [[22, 7], [26, 3], [20, 9]], 'horn'); poly(g, [[14, 6], [30, 4], [28, 8]], 'accent2');
  motes(g, [[4, 56], [58, 8], [58, 56]], f, 'glow');
}

function apex_kraken(g, { frame: f }) {
  const t = f ? 2 : 0;
  sym(g, h => {
    h.line(24, 44, 12, 52, 'accent', 6); h.line(12, 52, 6 + t, 40, 'accent', 5); h.line(6 + t, 40, 8, 28, 'accent', 3); h.fillCircle(7, 26, 2, 'accent2');
    h.line(26, 48, 20, 58, 'body', 5); h.line(20, 58, 10, 58, 'body', 4); h.fillRect(5, 57, 5, 2, 'body');
    h.line(22, 38, 5, 32, 'body', 5); h.line(5, 32, 4 - 0, 20 - t, 'body', 4);
    for (let i = 0; i < 4; i++) h.set(10 + i * 3, 54 - i, 'belly');
  });
  poly(g, [[16, 38], [18, 18], [24, 8], [40, 8], [46, 18], [48, 38], [40, 50], [24, 50]], 'body');
  g.fillEllipse(32, 20, 12, 13, 'body'); poly(g, [[22, 8], [32, 3], [42, 8], [40, 14], [24, 14]], 'accent');
  eye(g, 25, 24, 3, 3); eye(g, 39, 24, 3, 3); eye(g, 32, 17, 2, 2); eye(g, 20, 34, 1.5, 1.5); eye(g, 44, 34, 1.5, 1.5);
  g.fillRect(24, 32, 16, 6, 'dark'); teeth(g, 25, 38, 32, 1, 3); g.fillRect(28, 36, 8, 2, 'glow');
  for (const x of [26, 30, 34, 38]) g.line(x, 40, x + (x - 32) / 3, 50 + f, 'accent', 3);
  ring(g, 32, 16, 20, 11, 1, 'glow'); motes(g, [[6, 6], [58, 6], [4, 14], [60, 14]], f, 'glow');
}

function apex_poseidon(g, { frame: f }) {
  const w = f ? 1 : 0;
  ring(g, 32, 10, 12, 4, 2, 'glow'); ring(g, 32, 34, 27, 26, 1, 'accent2');
  sym(g, h => {
    poly(h, [[27, 26], [4, 14 - w], [4, 24], [20, 32]], 'wing'); poly(h, [[27, 34], [3, 34], [6, 46 + w], [24, 42]], 'wing'); poly(h, [[27, 28], [8, 18 - w], [8, 24], [22, 30]], 'accent2');
    poly(h, [[26, 44], [10, 56 + w], [22, 58], [30, 52]], 'accent');
  });
  // fish tail lower body
  poly(g, [[24, 36], [40, 36], [38, 50], [32, 56], [26, 50]], 'body'); poly(g, [[28, 54], [22, 60], [32, 58], [42, 60], [36, 54]], 'accent2'); g.fillEllipse(32, 42, 5, 8, 'belly');
  g.fillRect(22, 26, 20, 12, 'horn'); g.fillRect(25, 28, 14, 8, 'belly'); g.fillCircle(32, 32, 3, 'glow');
  g.fillCircle(32, 20, 7, 'belly'); g.fillEllipse(32, 15, 8, 4, 'accent'); sym(g, h => { eye(h, 29, 20, 1.5, 1.8); });
  poly(g, [[26, 10], [28, 4], [30, 9]], 'accent2'); poly(g, [[34, 9], [36, 4], [38, 10]], 'accent2'); g.set(32, 6, 'spark');
  // trident
  g.line(54, 54, 54, 12, 'horn', 2); poly(g, [[48, 14], [51, 14], [51, 20], [57, 20], [57, 14], [60, 14], [60, 24], [48, 24]], 'glow');
  g.line(54, 7, 54, 14, 'glow', 2);
  motes(g, [[6, 6], [58, 6], [4, 50]], f, 'spark');
}

function apex_glacier(g, { frame: f }) {
  for (let k = 0; k < 4; k++) { g.line(4 + k * 3, 14 - k, 20 + k * 6, 4 + k * 2 + f, k % 2 ? 'accent2' : 'glow', 2); g.line(56 - k * 3, 14 - k, 44 - k * 6, 4 + k * 2 + f, k % 2 ? 'glow' : 'accent2', 2); }
  limb(g, 8, 44, 58, 12, 'accent', 3); limb(g, 44, 44, 58, 12, 'accent', 3); limb(g, 22, 46, 58, 8, 'body', 2); limb(g, 34, 46, 58, 8, 'body', 2);
  g.fillEllipse(32, 36, 26, 17, 'body'); g.fillEllipse(32, 44, 16, 8, 'belly');
  for (const [x, h] of [[12, 10], [20, 16], [28, 20], [36, 20], [44, 16], [52, 10]]) spikes(g, [[x, 28, x, 28 - h, 7]], 'horn');
  for (const x of [12, 28, 44]) spikes(g, [[x, 34, x, 20, 5]], 'glow', 'horn');
  g.fillEllipse(32, 34, 10, 9, 'accent'); g.fillRect(26, 28, 12, 3, 'dark'); sym(g, h => { slit(h, 26, 30, 3, 0); });
  g.fillRect(28, 36, 8, 5, 'belly'); g.fillRect(30, 40, 4, 8, 'belly'); g.line(26, 42, 22, 56, 'horn', 2); g.line(38, 42, 42, 56, 'horn', 2);
  motes(g, [[4, 28], [60, 28], [14, 4], [50, 4]], f, 'spark');
}

export const apex1 = { apex_solemperor, apex_phoenix, apex_volcano, apex_cerberus, apex_leviathan, apex_kraken, apex_poseidon, apex_glacier };
