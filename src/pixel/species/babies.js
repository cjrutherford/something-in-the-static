// Stage 1 babies (Baby I). Big heads/eyes, chunky silhouettes, feet near y=56.
import { bigEye, blush, smile, sparkle, leaf, flame, dropShape } from '../parts.js';
import { PRISM_PALETTE } from '../palettes.js';

function puffil(g, { frame }) {
  for (const [x, y, r] of [[14, 34, 4], [50, 34, 4], [16, 47, 3], [48, 47, 3], [24, 22, 4], [40, 22, 4]]) g.fillCircle(x, y, r, 'body');
  g.fillEllipse(23, 55, 6, 3, 'accent'); g.fillEllipse(41, 55, 6, 3, 'accent');
  g.fillEllipse(32, 38, 19, 17, 'body');
  g.fillEllipse(32, 46, 11, 8, 'belly');
  g.fillEllipse(12, 44, 3, 4, 'accent'); g.fillEllipse(52, 44, 3, 4, 'accent');
  const lean = frame ? 1 : -1;
  flame(g, 32, 24, 17, 12, lean, 'accent');
  flame(g, 32, 23, 12, 8, lean, 'accent2');
  flame(g, 32, 22, 6, 4, lean, 'glow');
  bigEye(g, 24, 37, 4, 5); bigEye(g, 40, 37, 4, 5);
  blush(g, 17, 43, 4); blush(g, 47, 43, 4);
  smile(g, 32, 42, 4);
  sparkle(g, 10, frame ? 20 : 22, 0, 'glow'); sparkle(g, 54, frame ? 24 : 22, 0, 'glow');
}

function droplette(g, { frame }) {
  g.fillEllipse(32, 57, 21, 2, 'accent2');
  dropShape(g, 32, 8, 48, 18);
  g.fillEllipse(32, 47, 10, 8, 'belly');
  g.fillPolygon([[14, 40], [6, 35], [7, 47], [15, 47]], 'accent');
  g.fillPolygon([[50, 40], [58, 35], [57, 47], [49, 47]], 'accent');
  bigEye(g, 25, 38, 4, 5); bigEye(g, 39, 38, 4, 5);
  blush(g, 18, 43, 4); blush(g, 46, 43, 4);
  smile(g, 32, 43, 4);
  g.fillCircle(49, frame ? 14 : 16, 3, 'belly'); g.set(48, frame ? 13 : 15, 'spark');
  sparkle(g, 12, frame ? 22 : 24, 0, 'spark');
}

function sproutlet(g, { frame }) {
  g.fillEllipse(24, 56, 5, 3, 'accent2'); g.fillEllipse(40, 56, 5, 3, 'accent2');
  g.fillEllipse(32, 41, 18, 15, 'body');
  g.fillEllipse(32, 47, 10, 7, 'belly');
  g.fillEllipse(13, 44, 3, 4, 'accent'); g.fillEllipse(51, 44, 3, 4, 'accent');
  g.line(32, 28, 32, 17, 'accent2', 2);
  const s = frame ? 1 : 0;
  leaf(g, 33, 18, 47 + s, 8 - s, 8, 'accent');
  leaf(g, 31, 18, 17 - s, 8 - s, 8, 'accent');
  g.fillRect(25, 29, 3, 2, 'accent', 'body'); g.fillRect(37, 29, 3, 2, 'accent', 'body');
  bigEye(g, 24, 39, 4, 5); bigEye(g, 40, 39, 4, 5);
  blush(g, 17, 45, 4); blush(g, 47, 45, 4);
  smile(g, 32, 45, 4);
}

function bitling(g, { frame }) {
  g.fillRect(24, 51, 4, 5, 'horn'); g.fillRect(36, 51, 4, 5, 'horn');
  for (const y of [25, 31, 37, 43]) { g.fillRect(12, y, 5, 2, 'horn'); g.fillRect(47, y, 5, 2, 'horn'); }
  g.fillPolygon([[20, 18], [44, 18], [49, 23], [49, 47], [44, 52], [20, 52], [15, 47], [15, 23]], 'body');
  g.fillPolygon([[23, 24], [41, 24], [44, 27], [44, 43], [41, 46], [23, 46], [20, 43], [20, 27]], 'accent');
  g.fillRect(24, 29, 5, 8, 'glow'); g.fillRect(35, 29, 5, 8, 'glow');
  g.fillRect(25, 30, 1, 2, 'spark'); g.fillRect(36, 30, 1, 2, 'spark');
  g.fillRect(30, 40, 4, 1, 'accent2'); g.set(29, 39, 'accent2'); g.set(34, 39, 'accent2');
  g.fillRect(21, 39, 3, 2, 'blush', 'accent'); g.fillRect(40, 39, 3, 2, 'blush', 'accent');
  g.fillRect(17, 20, 3, 3, 'accent', 'body'); g.fillRect(44, 48, 3, 3, 'accent', 'body');
  g.line(32, 18, 32, 11, 'horn', 2);
  g.fillCircle(32, 8, 3, frame ? 'glow' : 'accent2');
  if (frame) { sparkle(g, 40, 6, 0, 'glow'); sparkle(g, 24, 8, 0, 'glow'); }
}

function gloomkin(g, { frame }) {
  g.fillEllipse(32, 35, 18, 16, 'body');
  g.fillPolygon([[14, 38], [15, 46], [17, 52], [21, 48], [25, 56], [29, 50], [32, 57], [36, 50], [40, 56], [43, 48], [47, 52], [49, 46], [50, 38]], 'body');
  g.fillPolygon([[16, 28], [14, 12], [27, 21]], 'body'); g.fillPolygon([[48, 28], [50, 12], [37, 21]], 'body');
  g.fillPolygon([[17, 25], [16, 17], [23, 22]], 'accent2'); g.fillPolygon([[47, 25], [48, 17], [41, 22]], 'accent2');
  g.fillEllipse(32, 46, 9, 6, 'belly', 'body');
  g.fillCircle(32, 24, 3, 'accent2'); g.fillCircle(33, 23, 2.4, 'body');
  for (const cx of [24, 40]) {
    g.fillEllipse(cx, 36, 6, 6, 'eyeWhite');
    g.fillEllipse(cx, 37, 3, 4, 'eye');
    g.fillRect(cx - 6, 30, 12, 3, 'body', ['eyeWhite', 'eye']);
    g.fillRect(cx - 6, 33, 12, 1, 'accent', ['eyeWhite']);
  }
  blush(g, 16, 41, 4); blush(g, 48, 41, 4);
  g.fillRect(31, 42, 2, 2, 'mouth');
  const zy = frame ? 12 : 14;
  g.stamp(['###', '..#', '.#.', '#..', '###'], 53, zy, { '#': 'spark' });
  g.set(8, frame ? 34 : 36, 'accent2'); g.set(57, frame ? 40 : 38, 'accent2');
}

function starlet(g, { frame }) {
  const star = (R, r, cy) => Array.from({ length: 10 }, (_, k) => {
    const a = (-90 + k * 36) * Math.PI / 180, rad = k % 2 ? r : R;
    return [32 + Math.cos(a) * rad, cy + Math.sin(a) * rad];
  });
  g.fillPolygon(star(27, 14, 34), 'accent2');
  g.fillPolygon(star(23, 12, 34.6), 'body');
  bigEye(g, 26, 36, 3.5, 5); bigEye(g, 38, 36, 3.5, 5);
  blush(g, 20, 42, 3); blush(g, 41, 42, 3);
  smile(g, 32, 42, 4);
  sparkle(g, 8, 10, frame ? 2 : 1); sparkle(g, 56, 12, frame ? 1 : 2); sparkle(g, 55, 54, frame ? 2 : 1, 'glow');
}

function glintling(g, { frame }) {
  g.fillPolygon([[22, 52], [29, 52], [25, 58]], 'accent2'); g.fillPolygon([[35, 52], [42, 52], [38, 58]], 'accent2');
  g.fillPolygon([[32, 8], [46, 19], [49, 38], [32, 56], [15, 38], [18, 19]], 'body');
  g.fillPolygon([[32, 8], [18, 19], [32, 25]], 'accent'); g.fillPolygon([[32, 8], [46, 19], [32, 25]], 'belly');
  g.fillPolygon([[15, 38], [32, 56], [32, 46]], 'wing'); g.fillPolygon([[49, 38], [32, 56], [32, 46]], 'horn');
  g.line(29, 17, 32, 14, 'accent2', 1); g.line(35, 17, 32, 14, 'accent2', 1);
  bigEye(g, 25, 34, 3.5, 5); bigEye(g, 39, 34, 3.5, 5);
  blush(g, 20, 40, 3); blush(g, 41, 40, 3);
  smile(g, 32, 40, 4);
  g.fillPolygon([[53, frame ? 17 : 20], [56, frame ? 21 : 24], [53, frame ? 27 : 30], [50, frame ? 21 : 24]], 'accent2');
  sparkle(g, 9, 16, frame ? 2 : 1); sparkle(g, 10, 48, frame ? 1 : 2);
  return { palette: PRISM_PALETTE };
}

export const babySpecs = { puffil, droplette, sproutlet, bitling, gloomkin, starlet, glintling };
