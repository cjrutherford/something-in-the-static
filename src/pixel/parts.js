// Reusable drawing parts for species specs. All take the Grid first; coordinates in pixel-edge space.

// Egg silhouette: wider at the bottom. w/h are full width/height; (cx, top) anchor.
export function eggShell(g, cx, top, w, h, region = 'body') {
  for (let y = 0; y < h; y++) {
    const t = ((y + 0.5) / h) * 2 - 1; // -1 top .. 1 bottom
    const hw = (w / 2) * Math.sqrt(Math.max(0, 1 - t * t)) * (1 + 0.14 * t);
    const x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
    g.fillRect(x0, top + y, x1 - x0, 1, region);
  }
}

// Teardrop: pointed apex at (cx, top), round belly of radius r centred at (cx, top + h - r).
export function dropShape(g, cx, top, h, r, region = 'body') {
  const cy = top + h - r;
  for (let y = top; y < cy; y++) {
    const t = (y - top + 0.5) / (cy - top);
    g.fillRect(Math.round(cx - r * Math.pow(t, 1.35)), y, Math.round(2 * r * Math.pow(t, 1.35)), 1, region);
  }
  g.fillCircle(cx, cy, r, region);
}

// Big glossy baby eye. shade.js adds the white speculars automatically.
export function bigEye(g, cx, cy, rx, ry, ring = false) {
  if (ring) g.fillEllipse(cx, cy, rx + 1, ry + 1, 'eyeWhite');
  g.fillEllipse(cx, cy, rx, ry, 'eye');
}

export function blush(g, cx, cy, w = 4) { g.fillRect(Math.round(cx - w / 2), cy, w, 2, 'blush', ['body', 'belly']); }

// Small smile centred on cx: w pixels wide with raised ends.
export function smile(g, cx, y, w = 4) {
  const x0 = Math.round(cx - w / 2);
  g.fillRect(x0 + 1, y + 1, w - 2, 1, 'mouth');
  g.set(x0, y, 'mouth'); g.set(x0 + w - 1, y, 'mouth');
}

// 4-point twinkle (plus shape), size 1 = 5px across, 0 = single dot.
export function sparkle(g, x, y, size = 1, region = 'spark') {
  g.set(x, y, region);
  for (let k = 1; k <= size; k++) { g.set(x - k, y, region); g.set(x + k, y, region); g.set(x, y - k, region); g.set(x, y + k, region); }
}

// Leaf: pointed blade from (x0,y0) to (x1,y1) with width w.
export function leaf(g, x0, y0, x1, y1, w, region = 'accent') {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  const nx = -dy / len * w / 2, ny = dx / len * w / 2;
  g.fillPolygon([[x0, y0], [mx + nx, my + ny], [x1, y1], [mx - nx, my - ny]], region);
}

// Tapered flame tuft pointing up from (cx, base) with height h; lean in -1..1 bends the tip.
export function flame(g, cx, base, h, w, lean, region = 'accent2') {
  for (let y = 0; y < h; y++) {
    const t = y / h, hw = Math.max(0.6, (w / 2) * (1 - t) * (1 - t * 0.2));
    const sh = Math.round(lean * t * t * 3);
    g.fillRect(Math.round(cx - hw + sh), base - y - 1, Math.max(1, Math.round(2 * hw)), 1, region);
  }
}
