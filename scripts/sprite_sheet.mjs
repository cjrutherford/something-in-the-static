#!/usr/bin/env node
// Contact sheet of pixel-art species. Usage: node scripts/sprite_sheet.mjs out.png [ids...]
// Renders both idle frames side by side at 3x on a dark background (no deps; minimal PNG encoder).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { renderSpecies, pixelSpeciesIds } from '../src/pixel/engine.js';

const SCALE = Number(process.env.SCALE) || 3, BG = [24, 20, 38], COLS = 4, CELL = 64 * (Number(process.env.SCALE) || 3), PAD = 8;

const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const t = Buffer.from(type), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
export function encodePng(width, height, rgb) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) { raw[y * (width * 3 + 1)] = 0; rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const [out, ...rest] = process.argv.slice(2);
if (!out) { console.error('usage: node scripts/sprite_sheet.mjs out.png [ids...]'); process.exit(1); }
const ids = rest.length ? rest : pixelSpeciesIds();
const rows = Math.ceil(ids.length / COLS);
const tile = CELL * 2 + PAD * 3;
const width = Math.min(COLS, ids.length) * tile, height = rows * (CELL + PAD * 2);
const rgb = Buffer.alloc(width * height * 3);
for (let i = 0; i < width * height; i++) { rgb[i * 3] = BG[0]; rgb[i * 3 + 1] = BG[1]; rgb[i * 3 + 2] = BG[2]; }
ids.forEach((id, n) => {
  for (let frame = 0; frame < 2; frame++) {
    const img = renderSpecies(id, frame);
    if (!img) { console.error(`no pixel spec for ${id}`); continue; }
    const ox = (n % COLS) * tile + PAD + frame * (CELL + PAD), oy = Math.floor(n / COLS) * (CELL + PAD * 2) + PAD;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const p = (y * 64 + x) * 4;
      if (!img.data[p + 3]) continue;
      for (let sy = 0; sy < SCALE; sy++) for (let sx = 0; sx < SCALE; sx++) {
        const q = ((oy + y * SCALE + sy) * width + ox + x * SCALE + sx) * 3;
        rgb[q] = img.data[p]; rgb[q + 1] = img.data[p + 1]; rgb[q + 2] = img.data[p + 2];
      }
    }
  }
});
writeFileSync(out, encodePng(width, height, rgb));
console.log(`wrote ${out} (${ids.length} species)`);
