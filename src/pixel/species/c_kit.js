// Shared helpers for batch C (champions and ascendants). Pure drawing on the region grid.
import { Grid } from '../grid.js';

// Draw the left half (x < 32) of a feature in `fn`, mirror it, and composite over g.
export function sym(g, fn) {
  const h = new Grid();
  fn(h);
  h.mirrorX('left');
  for (let i = 0; i < h.cells.length; i++) if (h.cells[i]) g.cells[i] = h.cells[i];
}
export const poly = (g, pts, r, on) => g.fillPolygon(pts, r, on);
// Ring (halo): outer radius r, thickness t, drawn as ellipse minus ellipse.
export function ring(g, cx, cy, rx, ry, t, region = 'glow') {
  const h = new Grid();
  h.fillEllipse(cx, cy, rx, ry, region);
  h.eraseEllipse(cx, cy, rx - t, ry - t);
  for (let i = 0; i < h.cells.length; i++) if (h.cells[i]) g.cells[i] = h.cells[i];
}
// Radial spikes from (cx,cy) between radii r0..r1.
export function rays(g, cx, cy, r0, r1, n, rot = 0, region = 'glow', th = 1) {
  for (let k = 0; k < n; k++) {
    const a = rot + (k * Math.PI * 2) / n;
    g.line(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, region, th);
  }
}
// Scatter of single-pixel sparks; `frame` shifts them for a twinkle.
export function motes(g, pts, frame, region = 'spark') {
  pts.forEach(([x, y], i) => g.set(x, y + ((i + frame) % 2), region));
}
// Round eye with white and a pupil; side eyes use looking direction dx.
export function eye(g, cx, cy, rx = 2, ry = 2, dx = 0) {
  g.fillEllipse(cx, cy, rx + 1, ry + 1, 'eyeWhite');
  g.fillEllipse(cx + dx, cy, rx - 0.2, ry, 'eye');
}
// Menacing glowing slit.
export function slit(g, x, y, w, tilt = 0) {
  g.line(x, y + tilt, x + w, y - tilt, 'glow', 2);
}
// Row of small triangular teeth along y from x0..x1 pointing down (dir=1) or up (-1).
export function teeth(g, x0, x1, y, dir = 1, step = 3, region = 'eyeWhite') {
  for (let x = x0; x <= x1; x += step) { g.set(x, y, region); g.set(x + 1, y, region); g.set(x, y + dir, region); }
}
// Pillar-like limb: tapered column from (x,y0) to (x+w,y1).
export function limb(g, x, y0, y1, w, region = 'body', foot = 0) {
  g.fillRect(x, y0, w, y1 - y0, region);
  if (foot) g.fillRect(x - foot, y1 - 2, w + foot * 2, 3, region);
}
export function spikes(g, pts, region = 'horn') { for (const [x, y, tx, ty, w = 4] of pts) { const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2; g.fillPolygon([[x + nx, y + ny], [tx, ty], [x - nx, y - ny]], region); } }

// Wraps a spec so its drawing always fits the safe box (x 3..60, y 4..60): nearest-neighbour shrink
// only when the art is bigger than the box, then a minimal shift to pull it fully inside.
export function fit(spec) {
  return (g, ctx) => {
    const t = new Grid();
    const result = spec(t, ctx);
    const b = t.bounds();
    if (!b) return result;
    const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1, s = Math.min(1, 58 / bw, 57 / bh);
    const nw = Math.max(1, Math.round(bw * s)), nh = Math.max(1, Math.round(bh * s));
    let ox = b.x0 + Math.round((bw - nw) / 2), oy = b.y0 + (bh - nh);
    ox = Math.min(Math.max(ox, 3), 61 - nw); oy = Math.min(Math.max(oy, 4), 61 - nh);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      const v = t.get(b.x0 + Math.min(bw - 1, Math.floor((x + 0.5) / s)), b.y0 + Math.min(bh - 1, Math.floor((y + 0.5) / s)));
      if (v) g.cells[(oy + y) * g.w + ox + x] = v;
    }
    return result;
  };
}
