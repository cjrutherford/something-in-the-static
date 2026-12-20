// Shared helpers for batch B species. Coordinates given as dx = distance from the centre line.
import { bigEye } from '../parts.js';

// Call fn(s, X) for s = -1 (left) and +1 (right); X(dx) maps an offset to an edge-space x.
export function sides(fn) { for (const s of [-1, 1]) fn(s, dx => 32 + s * dx); }

export function polyS(g, s, pts, region, on) { g.fillPolygon(pts.map(([dx, y]) => [32 + s * dx, y]), region, on); }
export function rectS(g, s, dx, y, w, h, region, on) { g.fillRect(s > 0 ? 32 + dx : 32 - dx - w, y, w, h, region, on); }
export function lineS(g, s, dx0, y0, dx1, y1, region, t = 1, on) {
  const m = dx => (s > 0 ? 32 + dx : (t % 2 ? 31 - dx : 30 - dx));
  g.line(m(dx0), y0, m(dx1), y1, region, t, on);
}
export function ellS(g, s, dx, cy, rx, ry, region, on) { g.fillEllipse(32 + s * dx, cy, rx, ry, region, on); }

export function eyes(g, dx, y, rx, ry, ring = false) { bigEye(g, 32 - dx, y, rx, ry, ring); bigEye(g, 32 + dx, y, rx, ry, ring); }
// Fierce slit eye: white almond with a tall pupil and a heavy lid.
export function slitEye(g, cx, cy, rx, ry, lidRegion = 'body', tilt = 0) {
  g.fillEllipse(cx, cy, rx, ry, 'eyeWhite');
  g.fillEllipse(cx, cy + 0.5, Math.max(1, rx * 0.5), ry * 0.85, 'eye');
  g.fillRect(Math.round(cx - rx), Math.round(cy - ry) - 1, Math.round(2 * rx), 2 + (tilt ? 1 : 0), lidRegion, ['eyeWhite', 'eye']);
}
export function dots(g, list, region, on) { for (const [x, y] of list) g.set(x, y, region, on); }
export function star(g, cx, cy, R, r, region, n = 5, rot = -90) {
  const pts = Array.from({ length: n * 2 }, (_, k) => {
    const a = (rot + k * 180 / n) * Math.PI / 180, rad = k % 2 ? r : R;
    return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
  });
  g.fillPolygon(pts, region);
}
