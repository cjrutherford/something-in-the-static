import { renderZoneBackground } from './zone_background.js';

const wallpaper = {
  biome_starlight: 'prism_reach', biome_magma: 'ember_ridge', biome_abyssal: 'abyssal_reef'
};

const view = {
  FIRE: 'ember_ridge', EARTH: 'sunlit_plains', WATER: 'abyssal_reef',
  CYBER: 'cyber_grid', ASTRAL: 'prism_reach', VOID: 'void_nexus', POISON: 'sunlit_plains'
};

// A window onto the companion's home spectrum. The ledge and lamp stay put
// while the companion walks. A warm shell or praise lights the lamp.
export function drawSanctuary(renderer, pet, floor) {
  const { ctx, width: w, height: h } = renderer;
  const element = pet.species.element;
  renderZoneBackground(renderer, { id: wallpaper[renderer.biome] || view[element], element });
  ctx.save();
  const wood = ctx.createLinearGradient(0, floor, 0, h);
  wood.addColorStop(0, '#493345');
  wood.addColorStop(0.45, '#271e36');
  wood.addColorStop(1, '#100f21');
  ctx.fillStyle = wood;
  ctx.fillRect(0, floor, w, h - floor);
  ctx.fillStyle = '#181624';
  ctx.fillRect(0, floor - 12, w, 12);
  ctx.fillStyle = '#a98267';
  ctx.fillRect(0, floor - 12, w, 3);
  for (let i = 1; i < 5; i++) {
    ctx.fillStyle = '#16121e88';
    ctx.fillRect(0, floor + Math.floor((h - floor) * i * i / 20), w, 2);
  }
  const unit = Math.max(2, Math.min(5, Math.floor(w / 150), Math.floor(h / 160)));
  const inset = Math.floor(w * 0.12);
  const rect = (x, y, width, height, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * unit, y * unit, width * unit, height * unit);
  };
  ctx.translate(inset, floor - 12);
  for (const [x, height, dir] of [[0, 17, 1], [-2, 13, -1], [2, 10, 1]]) {
    rect(x, -height, 1, height, '#609583');
    for (let i = 0; i < 3; i++) {
      const offset = dir * (i % 2 ? -1 : 1);
      for (let j = 0; j < 4; j++) {
        rect(x + j * offset, -height + i * 4 - j, 2, 2, j > 1 ? '#91d6a7' : '#468772');
      }
    }
  }
  rect(-5, -7, 11, 7, '#a45244');
  rect(-4, -7, 7, 6, '#de8a61');
  rect(-6, -8, 13, 2, '#ffbd80');
  ctx.translate(w - inset * 2, 0);
  const bright = renderer.petHearts?.length > 0 || (pet.species.stageLevel === 0 && pet.eggWarmthTaps > 0);
  const light = ctx.createRadialGradient(0, -9 * unit, 0, 0, -9 * unit, unit * (bright ? 33 : 19));
  light.addColorStop(0, bright ? '#ffdf86fa' : '#ffb852aa');
  light.addColorStop(1, '#ff983000');
  rect(-34, -43, 68, 68, light);
  rect(-3, -18, 6, 4, '#302233');
  rect(-5, -15, 10, 14, '#442637');
  rect(-4, -13, 8, 10, bright ? '#fff4c0' : '#ffaf52');
  rect(-2, -10, 4, 6, '#fff3b6');
  rect(-6, -16, 12, 2, '#cf8955');
  rect(-6, -2, 12, 2, '#b16a4e');
  ctx.restore();
  if (pet.isSleeping) {
    ctx.fillStyle = '#0a133e88';
    ctx.fillRect(0, 0, w, h);
  }
}
