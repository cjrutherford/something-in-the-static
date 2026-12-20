// Scales a spec's drawing calls so the whole sprite fits a target size (about 62% of the canvas for
// In-Training, 74% for Rookies) while staying crisp: shapes are re-rasterized, never resampled.
import { Grid } from '../grid.js';

const FEET_Y = 58;

function proxy(g, k, tx, ty) {
  const ex = x => 32 + (x - 32) * k + tx;                  // edge-space x
  const ey = y => FEET_Y + (y - FEET_Y) * k + ty;           // edge-space y
  const px = p => Math.floor(ex(p + 0.5 - 0.0));           // pixel -> pixel (uses pixel centre)
  const py = p => Math.floor(ey(p + 0.5));
  const brush = t => Math.max(1, Math.round(t * k));
  return {
    set: (x, y, r, on) => g.set(px(x), py(y), r, on),
    fillRect(x, y, w, h, r, on) {
      const x0 = Math.round(ex(x)), x1 = Math.round(ex(x + w)), y0 = Math.round(ey(y)), y1 = Math.round(ey(y + h));
      g.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0), r, on);
    },
    fillEllipse: (cx, cy, rx, ry, r, on) => g.fillEllipse(ex(cx), ey(cy), Math.max(0.6, rx * k), Math.max(0.6, ry * k), r, on),
    fillCircle(cx, cy, rad, r, on) { this.fillEllipse(cx, cy, rad, rad, r, on); },
    fillPolygon: (pts, r, on) => g.fillPolygon(pts.map(([x, y]) => [ex(x), ey(y)]), r, on),
    line(x0, y0, x1, y1, r, t = 1, on) {
      const tb = brush(t), off = Math.floor((tb - 1) / 2), half = tb / 2;
      const m = (p, e) => Math.round(e(p + 0.5) - half) + off;
      g.line(m(x0, ex), m(y0, ey), m(x1, ex), m(y1, ey), r, tb, on);
    }
  };
}

function measure(spec, ctx) {
  let u = null;
  for (const frame of [0, 1]) {
    const g = new Grid();
    spec(g, { ...ctx, frame });
    const b = g.bounds();
    if (b) u = u ? { x0: Math.min(u.x0, b.x0), y0: Math.min(u.y0, b.y0), x1: Math.max(u.x1, b.x1), y1: Math.max(u.y1, b.y1) } : b;
  }
  return u;
}

// target = desired max(width, height) in pixels (outline excluded).
export function fit(spec, target) {
  const cache = new Map();
  return (g, ctx) => {
    let t = cache.get(ctx.id);
    if (!t) {
      const b = measure(spec, ctx), size = Math.max(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1);
      const k = Math.min(1, target / size);
      const cx = 32 + ((b.x0 + b.x1 + 1) / 2 - 32) * k;
      t = { k, tx: Math.round(32 - cx), ty: Math.min(0, 0) };
      cache.set(ctx.id, t);
    }
    return spec(proxy(g, t.k, t.tx, t.ty), ctx);
  };
}

export function fitAll(specs, target) {
  return Object.fromEntries(Object.entries(specs).map(([id, fn]) => [id, fit(fn, target)]));
}
