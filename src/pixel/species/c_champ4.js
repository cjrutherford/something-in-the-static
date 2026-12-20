// Stage 4 Champions, group 4: astral, poison and the prism line.
import { sym, poly, ring, rays, motes, eye, slit, teeth, limb, spikes } from './c_kit.js';
import { flame, sparkle, leaf, bigEye } from '../parts.js';
import { PRISM_PALETTE } from '../palettes.js';

function aurapaladin(g, { frame: f }) {
  ring(g, 32, 34, 25, 24, 1, 'glow'); ring(g, 32, 34, 22, 21, 1, 'accent2');
  poly(g, [[16, 26], [10, 52], [20, 58], [32, 54], [44, 58], [54, 52], [48, 26]], 'accent');
  limb(g, 22, 46, 58, 8, 'horn', 3); limb(g, 34, 46, 58, 8, 'horn', 3);
  g.fillRect(20, 28, 24, 20, 'body'); g.fillRect(24, 30, 16, 14, 'horn'); g.fillCircle(32, 36, 4, 'glow'); g.set(31, 35, 'spark');
  g.fillRect(20, 44, 24, 3, 'accent2');
  sym(g, h => { h.fillEllipse(17, 29, 6, 5, 'horn'); h.fillRect(12, 31, 6, 12, 'body'); h.fillRect(11, 42, 8, 4, 'horn'); });
  // aegis shield
  poly(g, [[4, 34], [16, 30], [16, 46], [10, 54], [4, 46]], 'accent2'); poly(g, [[6, 36], [14, 33], [14, 45], [10, 50], [6, 45]], 'glow'); g.line(10, 36, 10, 46, 'spark', 1); g.line(7, 41, 13, 41, 'spark', 1);
  // sword
  g.line(54, 42, 54, 10, 'horn', 2); g.fillRect(50, 42, 8, 2, 'accent2'); g.line(54, 11, 54, 38, 'glow', 1);
  g.fillCircle(32, 18, 8, 'horn'); g.fillRect(26, 16, 12, 4, 'dark'); g.fillRect(27, 17, 10, 2, 'glow'); g.fillRect(31, 20, 2, 5, 'body', 'horn');
  sym(g, h => { poly(h, [[26, 12], [18, 4], [18, 14]], 'wing'); });
  g.fillRect(31, 4, 2, 5, 'glow'); motes(g, [[8, 8], [58, 6], [6, 58]], f, 'glow');
}

function bioabomination(g, { frame: f }) {
  const t = f ? 1 : 0;
  g.fillEllipse(32, 54, 25, 5, 'accent', 'empty');
  g.fillEllipse(30, 40, 22, 17, 'body'); g.fillEllipse(44, 36, 12, 12, 'body'); g.fillEllipse(14, 42, 9, 9, 'body'); g.fillEllipse(32, 24, 10, 9, 'body');
  g.fillEllipse(30, 46, 13, 8, 'belly'); g.fillEllipse(28, 48, 6, 4, 'glow');
  for (const [x, y, r] of [[40, 28, 3], [20, 30, 2.5], [48, 44, 3], [10, 38, 2], [34, 52, 2]]) { g.fillCircle(x, y, r, 'accent'); g.fillCircle(x - 1, y - 1, r * 0.4, 'glow'); }
  // too many eyes
  eye(g, 28, 22, 3, 3); eye(g, 38, 20, 2, 2, 1); eye(g, 44, 34, 3, 3); eye(g, 14, 40, 2, 2, -1); eye(g, 22, 34, 1.5, 1.5); eye(g, 48, 46, 1.5, 1.5);
  g.fillRect(24, 30, 16, 3, 'mouth'); teeth(g, 25, 38, 30, 1, 2); teeth(g, 26, 38, 33, -1, 3);
  g.line(8, 34, 5, 22 - t * 2, 'accent', 3); g.fillCircle(5, 20 - t * 2, 3, 'accent2'); g.line(52, 30, 58, 20 + t, 'accent', 3); g.fillCircle(58, 18 + t, 2.5, 'accent2');
  g.line(14, 52, 10, 58, 'body', 3); g.line(50, 50, 54, 57, 'body', 3);
  for (const [x, y] of [[14, 8], [46, 10], [56, 40], [6, 52]]) { g.fillCircle(x, y + (f && x > 20 ? 1 : 0), 2, 'glow'); }
  motes(g, [[24, 8], [34, 4]], f, 'spark');
}

function nuclearslag(g, { frame: f }) {
  // rising ash plume
  for (const [x, y, r] of [[30, 12, 5], [38, 8, 6], [26, 6, 4], [34, 4, 4]]) g.fillCircle(x + (f && y < 9 ? 1 : 0), y, r, 'accent');
  g.fillEllipse(32, 48, 27, 11, 'body'); poly(g, [[8, 50], [14, 28], [24, 20], [40, 20], [50, 28], [56, 50]], 'body');
  g.fillRect(6, 48, 52, 10, 'body');
  poly(g, [[24, 20], [26, 12], [38, 12], [40, 20]], 'accent');
  g.fillCircle(32, 36, 11, 'accent'); g.fillCircle(32, 36, 8, 'glow');
  // trefoil of radiation
  for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 3; g.line(32, 36, 32 + Math.cos(a) * 7, 36 + Math.sin(a) * 7, 'dark', 3); }
  g.fillCircle(32, 36, 2, 'spark');
  for (const [x1, y1, x2, y2] of [[14, 36, 20, 44], [48, 34, 44, 44], [16, 24, 20, 30], [50, 26, 46, 22]]) g.line(x1, y1, x2, y2, 'glow', 1);
  sym(g, h => { h.fillRect(12, 52, 6, 6 + (f ? 1 : 0), 'glow'); h.fillRect(20, 54, 4, 4, 'accent'); h.fillRect(6, 54, 5, 4, 'accent'); });
  eye(g, 22, 44, 2, 2); eye(g, 42, 44, 2, 2); g.fillRect(28, 49, 8, 2, 'mouth'); teeth(g, 28, 36, 49, 1, 3);
  motes(g, [[8, 12], [56, 14], [4, 30]], f, 'glow');
}

function plaguetitan(g, { frame: f }) {
  sym(g, h => {
    limb(h, 18, 46, 58, 11, 'body', 3); h.fillRect(15, 56, 14, 3, 'accent2');
    h.fillEllipse(11, 36, 8, 14, 'body'); h.fillEllipse(9, 48, 7, 8, 'accent'); h.fillRect(6, 52, 8, 3, 'horn');
  });
  g.fillEllipse(32, 38, 19, 16, 'body'); g.fillEllipse(32, 42, 11, 10, 'belly');
  g.fillCircle(32, 14, 9, 'body'); g.fillEllipse(32, 20, 6, 3, 'dark'); g.fillRect(26, 18, 12, 3, 'dark'); sym(g, h => { h.fillRect(26, 22, 3, 5, 'dark'); });
  g.fillRect(30, 20, 4, 8, 'accent'); g.fillRect(29, 26, 6, 3, 'accent2'); g.fillRect(31, 22, 2, 1, 'glow');
  eye(g, 28, 13, 2, 2); eye(g, 37, 12, 1.5, 1.5);
  // mushroom and boil growths
  for (const [x, y, r, c] of [[22, 30, 5, 'accent'], [44, 34, 4, 'accent'], [14, 26, 4, 'accent2'], [48, 22, 5, 'accent2'], [32, 4, 4, 'accent'], [24, 5, 3, 'accent2']]) { g.fillEllipse(x, y, r, r * 0.7, c); g.fillRect(x - 1, y, 2, 4, 'belly', 'body'); g.fillCircle(x - 1, y - 1, 1, 'glow'); }
  g.fillCircle(20, 44, 3, 'glow'); g.fillCircle(46, 46, 2, 'glow'); g.fillCircle(30, 50, 2, 'accent', 'belly');
  motes(g, [[6, 12], [58, 14], [8, 30], [56, 36]], f, 'glow');
}

function prismarch(g, { frame: f }) {
  // echoes of itself, smaller and dimmer, drifting beside the chord
  for (const s of [-1, 1]) {
    const x = 32 + s * 22, y = 40 + (f ? 1 : -1) * s;
    poly(g, [[x, y - 14], [x + 7, y - 6], [x + 8, y + 4], [x, y + 14], [x - 8, y + 4], [x - 7, y - 6]], s < 0 ? 'wing' : 'accent');
    poly(g, [[x, y - 14], [x + 7, y - 6], [x, y - 2]], 'belly'); g.line(x, y - 6, x, y + 10, 'glow', 1);
  }
  g.fillRect(24, 53, 5, 5, 'accent2'); g.fillRect(36, 53, 5, 5, 'accent2'); g.fillRect(23, 57, 7, 2, 'horn'); g.fillRect(35, 57, 7, 2, 'horn');
  poly(g, [[32, 12], [43, 20], [48, 34], [44, 48], [32, 56], [20, 48], [16, 34], [21, 20]], 'body');
  poly(g, [[32, 12], [21, 20], [32, 28]], 'accent'); poly(g, [[32, 12], [43, 20], [32, 28]], 'belly');
  poly(g, [[16, 34], [32, 56], [32, 44]], 'wing'); poly(g, [[48, 34], [32, 56], [32, 44]], 'horn');
  poly(g, [[21, 20], [16, 34], [32, 28]], 'wing', 'body');
  // chord crown
  poly(g, [[22, 18], [18, 6], [27, 14]], 'accent2'); poly(g, [[42, 18], [46, 6], [37, 14]], 'accent2'); poly(g, [[28, 14], [32, 2], [36, 14]], 'accent');
  g.fillCircle(32, 6, 1.5, 'glow');
  bigEye(g, 26, 34, 3.5, 4.5); bigEye(g, 38, 34, 3.5, 4.5);
  g.fillRect(31, 41, 2, 1, 'mouth'); g.fillRect(30, 40, 1, 1, 'mouth'); g.fillRect(33, 40, 1, 1, 'mouth');
  g.line(14, 22, 20, 28, 'accent', 1);
  poly(g, [[56, f ? 12 : 15], [59, f ? 16 : 19], [56, f ? 22 : 25], [53, f ? 16 : 19]], 'accent2');
  sparkle(g, 8, 10, f ? 2 : 1); sparkle(g, 9, 54, f ? 1 : 2);
  return { palette: PRISM_PALETTE };
}

export const champ4 = { aurapaladin, bioabomination, nuclearslag, plaguetitan, prismarch };
