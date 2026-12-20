import { guest } from '../friends.js';
import { ALL_SPECIES } from '../creatures.js';
import { spriteEngine } from '../highres_sprites.js';
import { waitingFind, finds } from '../finds.js';

// Seven-pixel silhouettes, lit from the left by the sanctuary window.
const shapes = {
  seed: ['    aa ', '  aab  ', '  b    ', ' bcccb ', ' caccb ', ' bcacb ', '  bbb  '],
  coal: ['   a   ', '  aa b ', '  ac b ', ' bacbb ', ' bccab ', ' baccb ', '  bbb  '],
  shell: ['  aaa  ', ' acaca ', 'acacaca','bcccccb',' bacab ', '  bbb  ', '  aca  '],
  wire: ['  aaa  ', ' ac  a ', ' c  ba ', ' b aba ', '  bba  ', '   c   ', '  cc   '],
  plume: ['     aa','   aaca','  aaca ', ' acc aa',' aca   ', ' ca    ', 'b      '],
  bell: ['   a   ', '  aca  ', ' acccb ', ' acccb ', 'accccbb','bbbbbbb','   a   ']
};
const colors = ['#88d483','#f87f4d','#67dce5','#e69873','#aa88de','#ffcf60'];

export function drawKeepsakes(renderer, pet, floor, drawSize, animFrame) {
  const pending = waitingFind(pet);
  const ids = pet.sill?.shared.slice(-3) || [];
  if (!pending && !ids.length) return;
  const { ctx, width, height } = renderer;
  const unit = Math.max(2, Math.min(5, Math.floor(width / 175), Math.floor(height / 138)));
  const paint = (id, x, y, size) => {
    const palette = { a: '#fff2cb', b: '#513757', c: colors[finds.findIndex(f => f.id === id)] };
    ctx.fillStyle = '#130e2470';
    ctx.fillRect(x - size, y + 7 * size, 9 * size, size);
    shapes[id].forEach((line, row) => {
      for (let col = 0; col < line.length; col++) {
        if (line[col] === ' ') continue;
        ctx.fillStyle = palette[line[col]];
        ctx.fillRect(x + col * size, y + row * size, size, size);
      }
    });
  };
  ctx.save();
  const visitor = guest(pet);
  if (visitor) {
    const size = Math.round(drawSize * 0.44);
    const sprite = spriteEngine.getSprite(visitor.species, 1 - animFrame, ALL_SPECIES[visitor.species].element);
    ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, Math.round(width * 0.20 - size / 2), floor - size, size, size);
  }
  const small = Math.max(2, unit - 1);
  const left = Math.round(width / 2 - ids.length * 5 * small);
  ids.forEach((id, i) => paint(id, left + i * 10 * small, floor + 9, small));
  if (pending) {
    const x = Math.round(width * 0.76 - 3 * unit);
    const y = floor - 14 - unit * 7;
    paint(pending.id, x, y, unit);
    ctx.fillStyle = '#fff4ac';
    ctx.fillRect(x + unit * 3, y - unit * 6, unit, 5 * unit);
    ctx.fillRect(x + unit, y - unit * 4, 5 * unit, unit);
    renderer.hitboxes.find = { x: x - 13, y: y - 14, width: 7 * unit + 26, height: 7 * unit + 28 };
  }
  ctx.restore();
}
