// Prologue panels, drawn as true pixel art on a 320×200 buffer that is
// scaled ×2 with smoothing off. The egg sprite (64px) is drawn at ×2 too,
// so every pixel on screen has the same size.

export const PROLOGUE_W = 320;
export const PROLOGUE_H = 200;

export const PROLOGUE_PANELS = Object.freeze([
  { id: 'static', caption: 'There is a layer under everything, and it is never quiet. The sanctuary calls it the Static.' },
  { id: 'drift', caption: 'Currents run through it. The Drift carries weather, voices, old signals. Sometimes it carries shells.' },
  { id: 'window', caption: 'I keep a window open onto the Static, and a lamp lit beside it. I am not the first caretaker to do this.' },
  { id: 'driftfall', caption: null } // filled with the egg's own arrival line
]);

const rgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const INK = rgb('#07060f');
const NIGHT = rgb('#120f24');
const SNOW = [rgb('#2b2850'), rgb('#433d78'), rgb('#6d64b0'), rgb('#b9b2ff')];
const DRIFT = [rgb('#17384a'), rgb('#1f6b78'), rgb('#3fb6b0'), rgb('#9df2df')];
const WOOD = [rgb('#2a1a1f'), rgb('#4a2c2a'), rgb('#6e4436')];
const LAMP = [rgb('#3a2a1c'), rgb('#8a5a2a'), rgb('#e0a248'), rgb('#ffe7a8')];

// Deterministic hash noise so frames are stable for tests and reduced motion.
function noise(x, y, t) {
  let h = (x * 374761393 + y * 668265263 + t * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function put(buf, x, y, c) {
  if (x < 0 || y < 0 || x >= PROLOGUE_W || y >= PROLOGUE_H) return;
  const i = (y * PROLOGUE_W + x) * 4;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
}

function rect(buf, x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(buf, i, j, c);
}

function fill(buf, c) { rect(buf, 0, 0, PROLOGUE_W, PROLOGUE_H, c); }

function staticSnow(buf, t, density = 0.09, x0 = 0, y0 = 0, w = PROLOGUE_W, h = PROLOGUE_H) {
  const slow = Math.floor(t / 3);
  // A slow rolling band: the rhythm under the noise.
  const band = (slow * 2) % (h + 40) - 20;
  for (let y = y0; y < y0 + h; y++) {
    const near = Math.abs(y - y0 - band) < 6;
    for (let x = x0; x < x0 + w; x++) {
      const n = noise(x, y, slow);
      if (n < density * (near ? 2.2 : 1)) put(buf, x, y, SNOW[Math.min(3, Math.floor(n / density * 2) + (near ? 1 : 0))]);
    }
  }
}

function drawStatic(buf, t) {
  fill(buf, INK);
  staticSnow(buf, t);
  // A faint heartbeat of a pulse in the centre.
  const beat = Math.floor(t / 20) % 4 === 0;
  if (beat) for (let x = 120; x < 200; x++) put(buf, x, 100 + Math.round(Math.sin(x / 4) * 3), SNOW[3]);
}

function drawDrift(buf, t) {
  fill(buf, NIGHT);
  staticSnow(buf, t, 0.03);
  for (let k = 0; k < 4; k++) {
    const base = 50 + k * 34;
    for (let x = 0; x < PROLOGUE_W; x++) {
      const y = base + Math.round(Math.sin((x + t * (1 + k * 0.3)) / (18 + k * 4)) * (6 + k));
      put(buf, x, y, DRIFT[1]);
      if ((x + k * 7) % 3 === 0) put(buf, x, y - 1, DRIFT[0]);
    }
    // Glints riding the current.
    for (let g = 0; g < 3; g++) {
      const gx = Math.floor((t * (1.5 + k * 0.4) + g * 110 + k * 40) % (PROLOGUE_W + 20)) - 10;
      const gy = base + Math.round(Math.sin((gx + t * (1 + k * 0.3)) / (18 + k * 4)) * (6 + k));
      rect(buf, gx - 1, gy - 1, 3, 3, DRIFT[2]);
      put(buf, gx, gy, DRIFT[3]);
    }
  }
  // One glint is shell-shaped.
  const ex = Math.floor((t * 1.2) % (PROLOGUE_W + 40)) - 20;
  const ey = 118 + Math.round(Math.sin((ex + t) / 22) * 7);
  for (let j = -4; j <= 4; j++) {
    const half = Math.round(Math.sqrt(1 - (j / 5) ** 2) * (j < 0 ? 2.5 : 3.2));
    for (let i = -half; i <= half; i++) put(buf, ex + i, ey + j, i < 0 && j < 0 ? DRIFT[3] : DRIFT[2]);
  }
}

function drawWindow(buf, t, lampOn = true) {
  fill(buf, INK);
  // The glass: the Static seen from inside.
  rect(buf, 92, 30, 136, 120, NIGHT);
  staticSnow(buf, t, 0.07, 92, 30, 136, 120);
  // Frame and mullions.
  rect(buf, 86, 24, 148, 6, WOOD[1]); rect(buf, 86, 150, 148, 6, WOOD[1]);
  rect(buf, 86, 24, 6, 132, WOOD[1]); rect(buf, 228, 24, 6, 132, WOOD[1]);
  rect(buf, 157, 30, 6, 120, WOOD[1]); rect(buf, 92, 87, 136, 5, WOOD[1]);
  rect(buf, 86, 24, 148, 1, WOOD[2]); rect(buf, 86, 24, 1, 132, WOOD[2]);
  // The sill.
  rect(buf, 70, 156, 180, 8, WOOD[2]); rect(buf, 70, 164, 180, 3, WOOD[0]);
  // The lamp, with a dithered pool of light.
  const flicker = lampOn ? (Math.floor(t / 7) % 5 === 0 ? 1 : 0) : 0;
  if (lampOn) {
    for (let y = 120; y < 200; y++) for (let x = 230; x < 320; x++) {
      const d = Math.hypot(x - 268, y - 140);
      if (d < 46 - flicker * 2 && (x + y) % 2 === 0) put(buf, x, y, LAMP[0]);
      if (d < 26 - flicker && (x + y) % 2 === 1) put(buf, x, y, LAMP[1]);
    }
  }
  rect(buf, 262, 150, 12, 14, WOOD[1]); rect(buf, 258, 162, 20, 3, WOOD[2]);
  rect(buf, 256, 128, 24, 4, LAMP[1]); rect(buf, 260, 132, 16, 18, lampOn ? LAMP[2] : WOOD[0]);
  if (lampOn) rect(buf, 263, 135, 4, 10, LAMP[3]);
}

export function drawPrologueFrame(buf, panel, t) {
  if (panel === 'static') drawStatic(buf, t);
  else if (panel === 'drift') drawDrift(buf, t);
  else drawWindow(buf, t);
}

// The egg settles against the glass over the first ~60 frames.
export function eggPosition(t) {
  const p = Math.min(1, t / 60);
  const ease = 1 - (1 - p) ** 3;
  return { x: 128, y: Math.round(-80 + ease * 172), landed: p >= 1 };
}

export function paintPrologue(ctx, panel, t, eggSprite) {
  const off = paintPrologue.buffer || (paintPrologue.buffer = document.createElement('canvas'));
  off.width = PROLOGUE_W;
  off.height = PROLOGUE_H;
  const octx = off.getContext('2d');
  const img = octx.createImageData(PROLOGUE_W, PROLOGUE_H);
  drawPrologueFrame(img.data, panel, t);
  octx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, 0, 0, PROLOGUE_W * 2, PROLOGUE_H * 2);
  if (panel === 'driftfall' && eggSprite) {
    const { x, y, landed } = eggPosition(t);
    const wobble = landed && Math.floor(t / 18) % 6 === 0 ? 2 : 0;
    // The egg rests on the sill (buffer y≈156) in front of the glass.
    const w = eggSprite.width || 64;
    ctx.drawImage(eggSprite, 0, 0, w, w, (x + 2) * 2 - w + wobble, y * 2 - w, w * 2, w * 2);
  }
}
