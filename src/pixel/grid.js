// Pure 64x64 region grid with crisp integer rasterizing primitives (no DOM).
// Coordinates are in pixel-edge space: a pixel (x, y) covers [x, x+1) x [y, y+1),
// so cx = 32 is the exact vertical centre line between columns 31 and 32.
export const SIZE = 64;

export const REGIONS = [
  'empty', 'body', 'belly', 'accent', 'accent2', 'horn', 'wing',
  'glow', 'eye', 'eyeWhite', 'mouth', 'blush', 'dark', 'spark'
];
export const R = Object.fromEntries(REGIONS.map((name, i) => [name, i]));

export function regionId(region) {
  if (typeof region === 'number') return region;
  if (region === null || region === undefined || region === false) return 0;
  const id = R[region];
  if (id === undefined) throw new Error(`Unknown pixel region "${region}"`);
  return id;
}

export class Grid {
  constructor(w = SIZE, h = SIZE) {
    this.w = w;
    this.h = h;
    this.cells = new Uint8Array(w * h);
  }

  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { return this.inBounds(x, y) ? this.cells[y * this.w + x] : 0; }

  // `on` optionally restricts painting to cells currently holding those regions.
  set(x, y, region, on) {
    if (!this.inBounds(x, y)) return;
    const i = y * this.w + x;
    if (on !== undefined && on !== null) {
      const cur = this.cells[i];
      const list = Array.isArray(on) ? on : [on];
      if (!list.some(r => regionId(r) === cur)) return;
    }
    this.cells[i] = regionId(region);
  }

  clone() {
    const g = new Grid(this.w, this.h);
    g.cells.set(this.cells);
    return g;
  }

  fillRect(x, y, w, h, region, on) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, region, on);
  }

  fillEllipse(cx, cy, rx, ry, region, on) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, region, on);
      }
    }
  }

  fillCircle(cx, cy, r, region, on) { this.fillEllipse(cx, cy, r, r, region, on); }

  // Scanline even-odd polygon fill sampled at pixel centres. points: [[x, y], ...]
  fillPolygon(points, region, on) {
    let minY = Infinity, maxY = -Infinity;
    for (const p of points) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let y = Math.max(0, Math.floor(minY)); y < Math.min(this.h, Math.ceil(maxY)); y++) {
      const sy = y + 0.5;
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) {
          xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) this.set(x, y, region, on);
      }
    }
  }

  // Bresenham line on pixel coordinates with a square brush of `thickness`.
  line(x0, y0, x1, y1, region, thickness = 1, on) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    const off = -Math.floor((thickness - 1) / 2);
    for (;;) {
      this.fillRect(x0 + off, y0 + off, thickness, thickness, region, on);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // stamp(['..aa', '.aaa'], x, y, { a: 'body' }). Unmapped chars are skipped; map to 0 to erase.
  stamp(rows, x, y, legend, on) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (Object.prototype.hasOwnProperty.call(legend, ch)) this.set(x + i, y + j, legend[ch], on);
      }
    });
  }

  // Copies the left half onto the right half about the centre column (x -> w-1-x).
  // Only non-empty left cells overwrite. mirrorX('right') copies right onto left.
  mirrorX(from = 'left') {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w / 2; x++) {
        const a = y * this.w + x, b = y * this.w + (this.w - 1 - x);
        if (from === 'left') { if (this.cells[a]) this.cells[b] = this.cells[a]; }
        else if (this.cells[b]) this.cells[a] = this.cells[b];
      }
    }
  }

  eraseEllipse(cx, cy, rx, ry, on) { this.fillEllipse(cx, cy, rx, ry, 0, on); }
  eraseRect(x, y, w, h, on) { this.fillRect(x, y, w, h, 0, on); }
  erasePolygon(points, on) { this.fillPolygon(points, 0, on); }

  // Bounding box of non-empty cells, or null.
  bounds() {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.cells[y * this.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    return x1 < 0 ? null : { x0, y0, x1, y1 };
  }
}
