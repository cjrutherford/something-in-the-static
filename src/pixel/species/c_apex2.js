// Stage 5 Ascendants, group 2: earth and cyber sovereigns.
import { sym, poly, ring, rays, motes, eye, slit, teeth, limb, spikes } from './c_kit.js';
import { flame, sparkle, leaf } from '../parts.js';

function apex_valkyrie(g, { frame: f }) {
  const w = f ? 2 : 0;
  ring(g, 32, 8, 10, 3, 2, 'glow'); rays(g, 32, 34, 22, 27, 16, f * .2, 'glow', 1);
  sym(g, h => {
    for (let k = 0; k < 5; k++) { h.line(26, 26 + k * 3, 3 + k * 2, 8 + k * 7 - w, 'wing', 4); h.line(26, 26 + k * 3, 4 + k * 2, 9 + k * 7 - w, 'horn', 1); }
    poly(h, [[28, 32], [18, 44], [22, 58], [30, 52]], 'accent');
  });
  limb(g, 25, 46, 58, 6, 'body', 2); limb(g, 33, 46, 58, 6, 'body', 2);
  g.fillRect(24, 26, 16, 22, 'horn'); g.fillRect(26, 30, 12, 12, 'body'); g.fillCircle(32, 35, 3, 'glow'); g.fillRect(24, 44, 16, 3, 'accent2');
  g.fillCircle(32, 17, 7, 'belly'); g.fillRect(25, 12, 14, 5, 'horn'); g.fillRect(26, 12, 12, 2, 'accent2'); sym(g, h => { poly(h, [[25, 12], [14, 4], [20, 14]], 'wing'); poly(h, [[24, 9], [17, 5], [21, 11]], 'horn'); eye(h, 29, 19, 1.4, 1.6); });
  g.line(53, 58, 53, 10, 'horn', 2); poly(g, [[53, 4], [56, 12], [50, 12]], 'glow'); g.line(53, 40, 53, 20, 'accent2', 1);
  g.fillRect(48, 30, 12, 3, 'accent2');
  motes(g, [[4, 54], [58, 54], [6, 6]], f, 'spark');
}

function apex_yggdrasil(g, { frame: f }) {
  // canopy and branches
  sym(g, h => { for (const [x, y, r] of [[10, 12, 8], [20, 8, 8], [8, 24, 7], [14, 18, 8]]) h.fillCircle(x, y, r, 'accent'); for (const [x, y, r] of [[12, 12, 5], [21, 8, 5], [10, 23, 4], [15, 18, 5]]) h.fillCircle(x, y, r, 'body'); h.line(24, 34, 8, 26, 'accent2', 3); h.line(26, 40, 6, 40, 'accent2', 3); h.line(6, 40, 4, 30 + f, 'accent2', 2); });
  g.fillCircle(32, 12, 11, 'accent'); g.fillCircle(32, 12, 8, 'body');
  g.fillCircle(32, 14, 5, 'glow'); ring(g, 32, 14, 7, 7, 1, 'spark'); g.set(32, 14, 'spark');
  g.fillRect(24, 22, 16, 30, 'accent2'); g.fillEllipse(32, 38, 10, 16, 'accent2'); g.fillEllipse(32, 42, 6, 9, 'body');
  sym(g, h => { eye(h, 28, 32, 2, 2); h.line(25, 29, 30, 30, 'accent', 1); });
  g.fillRect(29, 38, 6, 2, 'mouth'); g.fillRect(30, 40, 4, 1, 'mouth');
  sym(g, h => { for (const [x, y] of [[26, 54], [20, 56], [14, 58], [8, 58]]) h.line(30, 50, x, y, 'accent2', 3); h.line(14, 58, 6, 54, 'accent2', 2); });
  for (const [x, y] of [[6, 6], [58, 6], [4, 20], [60, 20], [8, 48], [56, 48], [32, 4]]) { g.fillCircle(x, y + f, 2, 'glow'); g.set(x, y + f, 'spark'); }
  sym(g, h => { leaf(h, 6, 36, 3, 46, 4, 'body'); });
}

function apex_continental(g, { frame: f }) {
  // floating slab continent with a forest on the golem's back
  poly(g, [[8, 20], [20, 10], [44, 10], [56, 20], [50, 26], [14, 26]], 'accent2'); g.fillRect(12, 8, 40, 5, 'accent'); for (const x of [14, 22, 30, 40, 48]) g.fillRect(x, 4 + (x % 3), 3, 6, 'body');
  g.fillCircle(52, 6, 2, 'glow');
  sym(g, h => { h.fillEllipse(8, 40, 7, 14, 'body'); h.fillRect(3, 46, 10, 10, 'accent2'); h.fillRect(4, 56, 4, 3, 'horn'); h.fillRect(8, 56, 4, 3, 'horn'); limb(h, 18, 46, 58, 12, 'body', 3); });
  g.fillEllipse(32, 38, 20, 15, 'body'); g.fillRect(14, 28, 36, 20, 'body'); g.fillRect(22, 26, 20, 4, 'accent2');
  g.fillEllipse(32, 24, 9, 7, 'accent2'); sym(g, h => { slit(h, 26, 23, 4, 0); }); g.fillRect(29, 27, 6, 2, 'mouth');
  for (const [x1, y1, x2, y2] of [[18, 32, 24, 42], [46, 32, 40, 42], [32, 32, 32, 46], [12, 44, 16, 52], [52, 44, 48, 52], [8, 36, 6, 44], [56, 36, 58, 44]]) g.line(x1, y1, x2, y2, 'glow', 1 + (x1 === 32));
  g.fillCircle(32, 40, 4, 'glow'); g.set(31, 39, 'spark');
  motes(g, [[4, 10], [60, 12], [4, 30]], f, 'glow');
}

function apex_thunderbird(g, { frame: f }) {
  const w = f ? 2 : 0;
  poly(g, [[32, 4], [37, 14], [34, 14], [40, 26], [31, 20], [34, 20]], 'glow', 'empty');
  sym(g, h => {
    poly(h, [[28, 24], [3, 10 - w], [3, 24], [8, 34], [6, 46], [18, 40], [26, 48]], 'wing'); poly(h, [[27, 26], [7, 16 - w], [7, 26], [12, 34], [12, 42], [24, 40]], 'accent2');
    for (let k = 0; k < 4; k++) h.line(24, 28 + k * 4, 5 + k * 2, 14 + k * 8 - w, 'horn', 1);
    poly(h, [[28, 44], [18, 56], [30, 58]], 'accent');
  });
  g.fillEllipse(32, 36, 9, 14, 'body'); g.fillEllipse(32, 40, 5, 9, 'belly'); poly(g, [[27, 48], [32, 59], [37, 48]], 'accent');
  g.fillCircle(32, 20, 8, 'body'); poly(g, [[29, 22], [35, 22], [32, 33]], 'accent2'); g.fillRect(24, 15, 16, 3, 'dark'); g.fillRect(25, 16, 14, 1, 'glow'); sym(g, h => { slit(h, 26, 18, 4, 0); });
  sym(g, h => { poly(h, [[25, 14], [20, 4], [28, 11]], 'accent'); poly(h, [[27, 12], [26, 4], [30, 10]], 'accent2'); });
  for (const [x, y] of [[6, 44], [58, 44], [4, 6], [60, 6]]) { poly(g, [[x, y - 5], [x + 3, y], [x + 1, y], [x + 3, y + 5], [x - 3, y + 1], [x - 1, y + 1]], 'glow'); }
  g.set(32, 17, 'spark'); sparkle(g, 14, 56, 0, 'glow'); sparkle(g, 50, 56, 0, 'glow');
}

function apex_omninexus(g, { frame: f }) {
  ring(g, 32, 32, 28, 28, 2, 'accent'); ring(g, 32, 32, 22, 22, 1, 'glow'); ring(g, 32, 32, 16, 16, 1, 'accent2');
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + f * 0.2; const x = 32 + Math.cos(a) * 25, y = 32 + Math.sin(a) * 25; g.fillCircle(x, y, 2.2, k % 2 ? 'glow' : 'accent2'); g.set(Math.round(x), Math.round(y), 'spark'); }
  poly(g, [[32, 12], [48, 24], [48, 42], [32, 54], [16, 42], [16, 24]], 'body'); poly(g, [[32, 12], [48, 24], [32, 32], [16, 24]], 'belly'); poly(g, [[16, 24], [32, 32], [32, 54], [16, 42]], 'accent'); poly(g, [[48, 24], [32, 32], [32, 54], [48, 42]], 'wing');
  g.fillCircle(32, 33, 7, 'dark'); g.fillCircle(32, 33, 5, 'glow'); g.fillRect(31, 28, 2, 10, 'spark'); g.fillRect(28, 32, 8, 2, 'spark');
  g.line(32, 12, 32, 6, 'glow', 2); g.line(16, 24, 8, 20, 'accent2', 2); g.line(48, 24, 56, 20, 'accent2', 2); g.line(16, 42, 8, 46, 'accent2', 2); g.line(48, 42, 56, 46, 'accent2', 2);
  g.fillRect(24, 56, 16, 3, 'accent2');
}

function apex_deusex(g, { frame: f }) {
  const r = f * 0.14;
  ring(g, 32, 28, 26, 26, 3, 'accent'); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + r; g.fillCircle(32 + Math.cos(a) * 27, 28 + Math.sin(a) * 27, 1.6, k % 2 ? 'accent2' : 'glow'); }
  ring(g, 32, 28, 20, 20, 1, 'glow');
  sym(g, h => {
    for (const [x, y, ex, ey] of [[26, 26, 10, 20], [26, 32, 6, 34], [26, 38, 8, 48], [26, 22, 12, 10]]) { h.line(x, y, ex, ey, 'horn', 3); h.fillCircle(ex, ey, 2.5, 'accent2'); }
    poly(h, [[27, 40], [20, 56], [30, 58]], 'accent');
  });
  g.fillEllipse(32, 38, 9, 14, 'body'); g.fillRect(26, 28, 12, 18, 'horn'); g.fillRect(28, 32, 8, 10, 'dark'); g.fillRect(29, 34, 6, 4, 'glow'); g.line(32, 28, 32, 46, 'accent2', 1);
  g.fillEllipse(32, 18, 8, 8, 'horn'); g.fillRect(25, 17, 14, 4, 'dark'); g.fillCircle(32, 19, 3, 'glow'); g.set(32, 19, 'spark'); g.fillCircle(32, 19, 1, 'spark');
  poly(g, [[28, 10], [32, 4], [36, 10]], 'accent2'); g.set(32, 7, 'glow');
  motes(g, [[4, 6], [60, 6], [4, 54], [60, 54]], f, 'spark');
}

function apex_dreadfortress(g, { frame: f }) {
  sym(g, h => { limb(h, 6, 46, 58, 14, 'accent', 3); limb(h, 22, 48, 58, 8, 'dark', 2); });
  g.fillRect(8, 36, 48, 14, 'body'); g.fillRect(10, 24, 44, 14, 'accent');
  for (const x of [10, 20, 40, 50]) { g.fillRect(x, 16, 6, 12, 'body'); g.fillRect(x - 1, 12, 8, 4, 'accent'); g.fillRect(x + 1, 10, 1, 3, 'horn'); g.fillRect(x + 4, 10, 1, 3, 'horn'); }
  g.fillRect(26, 8, 12, 24, 'body'); g.fillRect(24, 6, 16, 4, 'accent'); g.fillRect(29, 12, 6, 3, 'glow');
  g.fillRect(4, 28, 12, 4, 'dark'); g.fillRect(2, 28, 4, 4, 'horn'); g.fillRect(48, 28, 12, 4, 'dark'); g.fillRect(58, 28, 2, 4, 'horn');
  g.fillRect(24, 26, 16, 14, 'dark'); g.fillRect(26, 28, 12, 3, 'glow'); sym(g, h => { h.fillRect(12, 40, 6, 4, 'dark'); h.fillRect(13, 41, 4, 2, 'glow'); });
  g.fillRect(26, 36, 12, 4, 'accent2'); poly(g, [[28, 8], [32, 2], [36, 8]], 'accent2'); g.fillRect(31, 3, 1, 5, 'glow');
  g.fillRect(42, 4 + f, 1, 4, 'spark'); motes(g, [[8, 6], [56, 6]], f, 'glow');
}

function apex_warpinfiltrator(g, { frame: f }) {
  const j = f ? 2 : 0;
  ring(g, 32, 34, 24, 26, 2, 'accent2'); ring(g, 32, 34, 20, 22, 1, 'glow');
  for (let k = 0; k < 10; k++) { const a = k * 0.628 + f * 0.3; g.fillRect(32 + Math.round(Math.cos(a) * 26) - 1, 34 + Math.round(Math.sin(a) * 28) - 1, 2, 2, k % 2 ? 'glow' : 'accent'); }
  // slim ninja, upper half crisp and lower half sheared by the warp
  g.fillRect(26, 28, 12, 14, 'body'); g.fillRect(26, 28, 12, 3, 'accent');
  g.fillEllipse(32, 20, 6, 7, 'dark'); g.fillRect(27, 18, 10, 4, 'accent'); sym(g, h => { slit(h, 28, 20, 3, 0); });
  g.line(38, 24, 56, 14 - j, 'accent2', 3); poly(g, [[56, 12 - j], [60, 8], [58, 16 - j]], 'glow'); poly(g, [[22, 26], [8, 22 + j], [20, 32]], 'accent');
  g.fillRect(24 + j, 42, 6, 10, 'accent'); g.fillRect(34 - j, 42, 6, 10, 'accent'); g.fillRect(20 + j, 52, 10, 4, 'body'); g.fillRect(34 - j, 52, 10, 4, 'body');
  g.fillRect(14, 36, 8, 3, 'glow'); g.fillRect(44, 44, 10, 3, 'glow'); g.fillRect(12, 48, 6, 2, 'accent2'); g.fillRect(48, 34, 6, 2, 'accent2');
  g.fillRect(28, 40, 8, 2, 'accent2'); g.fillRect(30 + j, 46, 6, 1, 'spark');
  sparkle(g, 6, 8, 1, 'glow'); sparkle(g, 58, 56, 0, 'glow');
}

export const apex2 = { apex_valkyrie, apex_yggdrasil, apex_continental, apex_thunderbird, apex_omninexus, apex_deusex, apex_dreadfortress, apex_warpinfiltrator };
