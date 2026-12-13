// Retain legacy bodies while separating pairs that shared a sprite.
export function drawSpeciesMarks(ctx, id, frame) {
  const ink = '#110f2b';
  const pixel = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const bob = frame === 1 ? 1 : 0;
  for (const side of [-1, 1]) {
    const stripe = (dx, y, w, h, color) => pixel(side < 0 ? 16 - dx - w : 16 + dx, y, w, h, color);
    if (id === 'shellic') {
      for (let i = 0; i < 4; i++) {
        stripe(2 * i, 6 + i + bob, 2, 6 - i, ink);
        stripe(2 * i, 7 + i + bob, 2, 4 - i, i % 2 ? '#ffcfa7' : '#fff0d9');
      }
      stripe(1, 20 + bob, 5, 2, '#ffcfa7');
    } else if (id === 'abysswalker') {
      for (let i = 0; i < 6; i++) {
        stripe(7 + i, 14 - i + bob, 2, 7, ink);
        stripe(7 + i, 15 - i + bob, 1, 4, i % 2 ? '#0ea5bf' : '#92ffff');
      }
      stripe(2, 15 + bob, 2, 2, ink);
    } else if (id === 'solarwyvern') {
      for (let i = 0; i < 6; i++) {
        stripe(9 + i, 13 - i + bob, 1, 10 - i, '#f6792c');
        stripe(9 + i, 12 - i + bob, 1, 2, '#ffe78b');
      }
      stripe(2, 11 + bob, 3, 2, ink);
    } else if (id === 'apex_phoenix') {
      for (let i = 0; i < 4; i++) {
        stripe(7 + 2 * i, 9 - i * 2 + bob, 2, 13 - i, i % 2 ? '#ff6833' : '#ffae27');
        stripe(7 + 2 * i, 8 - i * 2 + bob, 2, 3, '#fff89a');
      }
      stripe(1, 10 + bob, 4, 2, '#9f193a');
      stripe(0, 12 + bob, 2, 3, '#ff952a');
    } else if (id === 'apex_kraken') {
      for (let i = 0; i < 3; i++) {
        stripe(3 + 4 * i, 17, 3, 10 - i, '#135b94');
        stripe(4 + 4 * i, 25 - i, 4, 2, '#68f9ec');
        stripe(6 + 4 * i, 22 - i + bob, 2, 3, '#68f9ec');
      }
      stripe(1, 9 + bob, 5, 2, '#ffeca2');
    } else if (id === 'apex_yggdrasil') {
      for (let i = 0; i < 9; i++) stripe(4 + i, 11 - i, 2, 4, '#714330');
      for (const [x, y] of [[5,4],[9,2],[12,6],[7,9]]) {
        stripe(x, y + bob, 4, 4, '#248451');
        stripe(x, y + bob, 3, 2, '#bfed75');
      }
      stripe(2, 12 + bob, 3, 2, '#faffc7');
    }
  }
}
