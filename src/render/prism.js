// Native 32px grid. Shared crystal, gold chevrons and violet mantle follow
// the six Astral studies. Only the upper body rises, keeping feet anchored.
const forms = ['egg_prism', 'glintling', 'chimelet', 'sonari', 'prismarch', 'apex_harmonic'];
const ink = '#221641', violet = '#8752cf', lilac = '#c28bf9', light = '#f4dcff';
const shade = '#503096', gold = '#ffd97e', ice = '#83edfa';

export function drawPrism(ctx, id, frame) {
  const stage = forms.indexOf(id);
  if (stage < 0) return false;
  const bob = frame === 1 ? 1 : 0;
  function bar(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function oval(x, y, rx, ry, color, shadow, shine) {
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.35)) ** 2));
      bar(x - span, y + dy, 2 * span + 1, 1, ink);
      if (Math.abs(dy) === ry) continue;
      bar(x - span + 1, y + dy, 2 * span - 1, 1,
        dy > ry * 0.55 ? shadow : dy < -ry * 0.55 ? shine : color);
      if (span > 3) bar(x + span - 2, y + dy, 2, 1, shadow);
    }
  }
  function gem(x, y, size, color) {
    for (let i = -size; i <= size; i++) {
      const w = Math.floor((size - Math.abs(i)) * 0.7);
      bar(x - w, y + i, 2 * w + 1, 1, color);
      bar(x - w, y + i, w, 1, light);
    }
    bar(x, y - 1, 1, 2, '#ffffff');
  }
  function mark(y) {
    for (const side of [-1, 1]) {
      for (let n = 0; n < 3; n++) bar(16 + side * n, y - n, 1, 2, gold);
    }
  }
  if (!stage) {
    for (let y = 4; y <= 27; y++) {
      const w = [2,4,5,6,6,7,7,8,8,9,9,9,10,10,10,10,10,9,9,8,7,6,4,2][y - 4];
      bar(16 - w, y, 2 * w + 1, 1, ink);
      if (y === 4 || y === 27) continue;
      bar(17 - w, y, 2 * w - 1, 1, y < 12 ? light : y < 22 ? lilac : violet);
      bar(15 + w, y, 2, 1, violet);
      if (w > 6) bar(18 - w, y, 1, 1, light);
    }
    mark(10);
    oval(16, 18, 5, 6, violet, shade, lilac);
    gem(16, 18, 3 + bob, gold);
    return true;
  }
  const y = [0,18,16,14,12,11][stage] + bob;
  if (stage >= 3) {
    for (const side of [-1, 1]) {
      // A folded cape opens into separate floating panels at ascension.
      for (let i = 0; i < 12; i++) {
        const x = 16 + side * (6 + Math.floor(i / 2));
        bar(x - 2, 15 + i, 5, 1, ink);
        bar(x - 1, 15 + i, 3, 1, i === 9 ? gold : stage === 5 ? shade : violet);
      }
      if (stage === 5) gem(16 + side * 13, 11 - bob, 3, ice);
    }
  }
  for (const side of [-1, 1]) {
    oval(16 + side * 5, 26, 3, 2, lilac, violet, light);
  }
  if (stage > 1) {
    oval(16, 21 + bob, stage === 2 ? 8 : 7, 7, stage >= 4 ? shade : violet, shade, lilac);
    if (stage === 3) oval(16, 23, 4, 4, light, lilac, light);
    for (const side of [-1, 1]) {
      oval(16 + side * 7, 21 + bob, 2, 3, lilac, violet, light);
      gem(16 + side * 9, y - 5, 3, ice);
    }
  }
  if (stage === 4) {
    bar(26, 10, 1, 18, gold);
    gem(26, 8 - bob, 4, lilac);
  }
  const r = stage <= 2 ? 9 : 8;
  oval(16, y, r, 7, stage >= 4 ? violet : lilac, violet, stage >= 4 ? lilac : light);
  if (stage === 1) oval(16, y + 2, 7, 5, light, lilac, light);
  for (const side of [-1, 1]) {
    const x = 16 + side * 4;
    if (stage >= 3 && bob) {
      bar(x - 1, y, 3, 1, ink);
      bar(x - 2, y + 1, 1, 1, ink);
      bar(x + 2, y + 1, 1, 1, ink);
    } else {
      bar(x - 1, y - 1, 3, 4, ink);
      bar(x - 1, y - 1, 1, 2, '#ffffff');
      bar(x + 1, y + 2, 1, 1, ice);
    }
    bar(x - 1, y + 3, 2, 1, '#ff94be');
    if (stage === 5) gem(16 + side * 5, y - 7, 2, gold);
  }
  bar(15, y + 2, 3, 1, ink);
  gem(16, y - 6, stage === 5 ? 4 : 3, stage >= 3 ? ice : violet);
  mark(stage === 1 ? 25 : 23);
  if (stage > 3) mark(26);
  if (stage < 4) {
    const note = 7 - bob * 2;
    bar(28, note, 1, 5, gold);
    bar(28, note, 3, 1, gold);
    bar(26, note + 4, 3, 2, gold);
  }
  return true;
}
