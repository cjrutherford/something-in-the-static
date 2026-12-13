import { drawSpeciesMarks } from './render/species_marks.js';
// 32x32 High-Detail Pixel Art Sprites with Dynamic Aura Shaders & Limited Palette Matrix
import { drawPrism } from './render/prism.js';
import { ALL_SPECIES, ELEMENTS } from './creatures.js';

export function createPixelCanvas(width, height, drawFn) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx);
  return c;
}

export class HighResSpriteEngine {
  constructor() {
    this.cache = {};
  }

  getSprite(speciesId, frame = 0, element = 'FIRE') {
    const key = `${speciesId}_${frame}_${element}`;
    if (this.cache[key]) return this.cache[key];

    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');

    this.drawMonsterWithAura(ctx, speciesId, frame, element);
    drawSpeciesMarks(ctx, speciesId, frame);
    this.cache[key] = canvas;
    return canvas;
  }

  drawMonsterWithAura(ctx, speciesId, frame, element) {
    if (drawPrism(ctx, speciesId, frame)) return;
    const bob = frame === 1 ? 1 : 0;
    const isApex = speciesId.startsWith('apex_');
    const isEgg = speciesId.startsWith('egg_');
    const sp = ALL_SPECIES[speciesId];
    const secElem = sp?.secondaryElement || null;

    // 1. Draw Elemental Aura Glow (Backing)
    if (!isEgg) {
      this.drawElementalAura(ctx, element, secElem, frame);
    }

    // 2. Specialized sprite rendering per category
    if (isEgg) {
      this.drawDetailedEgg(ctx, speciesId, frame);
    } else if (sp?.stageLevel === 1) {
      this.drawBabySprout(ctx, speciesId, bob);
    } else if (sp?.stageLevel === 2) {
      this.drawInTraining(ctx, speciesId, bob);
    } else if (isApex) {
      this.drawApexGod(ctx, speciesId, bob);
    } else if (sp?.stageLevel === 4) {
      this.drawChampion(ctx, speciesId, bob);
    } else {
      this.drawRookie(ctx, speciesId, bob);
    }
  }

  drawElementalAura(ctx, element, secElement, frame) {
    const glowRad = frame === 1 ? 14 : 12;
    ctx.save();
    let glow = 'rgba(249, 115, 22, 0.25)';
    if (element === 'WATER') glow = 'rgba(6, 182, 212, 0.25)';
    if (element === 'EARTH') glow = 'rgba(16, 185, 129, 0.25)';
    if (element === 'CYBER') glow = 'rgba(234, 179, 8, 0.25)';
    if (element === 'VOID') glow = 'rgba(139, 92, 246, 0.3)';
    if (element === 'ASTRAL') glow = 'rgba(236, 72, 153, 0.3)';
    if (element === 'POISON') glow = 'rgba(132, 204, 22, 0.3)';

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(16, 18, glowRad, 0, Math.PI * 2);
    ctx.fill();

    // Dual-type outer aura ring
    if (secElement) {
      let secGlow = '#00f2fe';
      if (secElement === 'FIRE') secGlow = '#f97316';
      if (secElement === 'EARTH') secGlow = '#10b981';
      if (secElement === 'CYBER') secGlow = '#eab308';
      if (secElement === 'VOID') secGlow = '#8b5cf6';
      if (secElement === 'ASTRAL') secGlow = '#ec4899';
      if (secElement === 'DRAGON') secGlow = '#ef4444';
      ctx.strokeStyle = secGlow;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawDetailedEgg(ctx, eggId, frame) {
    const wobble = frame === 1 ? -1 : 1;
    let mainColor = '#f59e0b';
    let spotColor = '#ef4444';

    if (eggId.includes('abyssal')) { mainColor = '#06b6d4'; spotColor = '#0284c7'; }
    if (eggId.includes('terra')) { mainColor = '#10b981'; spotColor = '#047857'; }
    if (eggId.includes('cyber')) { mainColor = '#eab308'; spotColor = '#00f2fe'; }
    if (eggId.includes('void')) { mainColor = '#8b5cf6'; spotColor = '#4c1d95'; }
    if (eggId.includes('astral')) { mainColor = '#ec4899'; spotColor = '#fbbf24'; }

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(16 + wobble, 17, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.ellipse(16 + wobble, 17, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Directional highlight (top-left)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.ellipse(13 + wobble, 12, 3, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = spotColor;
    ctx.beginPath();
    ctx.arc(14 + wobble, 18, 2.5, 0, Math.PI * 2);
    ctx.arc(19 + wobble, 15, 2, 0, Math.PI * 2);
    ctx.arc(17 + wobble, 22, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(16 + wobble, 25, 6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBabySprout(ctx, id, bob) {
    let base = '#fb923c';
    let light = '#fed7aa';
    let shadow = '#c2410c';

    if (id === 'droplette') { base = '#38bdf8'; light = '#bae6fd'; shadow = '#0284c7'; }
    if (id === 'sproutlet') { base = '#34d399'; light = '#a7f3d0'; shadow = '#059669'; }
    if (id === 'bitling') { base = '#facc15'; light = '#fef08a'; shadow = '#ca8a04'; }
    if (id === 'gloomkin') { base = '#c084fc'; light = '#e9d5ff'; shadow = '#7e22ce'; }
    if (id === 'starlet') { base = '#f472b6'; light = '#fbcfe8'; shadow = '#db2777'; }

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(16, 17 + bob, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(16, 17 + bob, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(14, 14 + bob, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(18, 20 + bob, 3, 0, Math.PI * 2);
    ctx.fill();

    // Large anime baby eyes with 1x1 glint
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(13, 15 + bob, 2, 4);
    ctx.fillRect(17, 15 + bob, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(13, 15 + bob, 1, 2);
    ctx.fillRect(17, 15 + bob, 1, 2);

    ctx.fillStyle = 'rgba(255, 100, 120, 0.6)';
    ctx.fillRect(11, 18 + bob, 2, 1.5);
    ctx.fillRect(19, 18 + bob, 2, 1.5);
  }

  drawInTraining(ctx, id, bob) {
    const sp = ALL_SPECIES[id];
    const elem = sp?.element || 'FIRE';
    const sec = sp?.secondaryElement || null;

    let col1 = '#ea580c', col2 = '#f97316', colShadow = '#9a3412';
    if (elem === 'WATER') { col1 = '#0284c7'; col2 = '#38bdf8'; colShadow = '#0c4a6e'; }
    if (elem === 'EARTH') { col1 = '#059669'; col2 = '#34d399'; colShadow = '#064e3b'; }
    if (elem === 'CYBER') { col1 = '#d97706'; col2 = '#fbbf24'; colShadow = '#78350f'; }
    if (elem === 'VOID') { col1 = '#7c3aed'; col2 = '#a78bfa'; colShadow = '#4c1d95'; }
    if (elem === 'ASTRAL') { col1 = '#c026d3'; col2 = '#e879f9'; colShadow = '#701a75'; }
    if (elem === 'POISON') { col1 = '#65a30d'; col2 = '#a3e635'; colShadow = '#365314'; }

    // Silhouette Archetypes: Quadruped vs Avian/Winged vs Shell/Aquatic vs Biped/Sprout
    const isQuad = id.includes('pup') || id.includes('bark') || id.includes('saur') || id.includes('cat');
    const isWinged = id.includes('moth') || id.includes('bug') || id.includes('imp');
    const isShell = id.includes('shell') || id.includes('coral') || id.includes('slug') || id.includes('fin');

    ctx.fillStyle = '#0f172a';
    if (isQuad) {
      ctx.fillRect(7, 12 + bob, 18, 12);
      ctx.fillRect(10, 8 + bob, 12, 8);
    } else if (isWinged) {
      ctx.fillRect(9, 11 + bob, 14, 14);
      ctx.fillRect(4, 9 + bob, 24, 6); // Wings
    } else if (isShell) {
      ctx.fillRect(8, 11 + bob, 16, 14);
    } else {
      ctx.beginPath();
      ctx.arc(16, 17 + bob, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Core Body
    ctx.fillStyle = col1;
    ctx.beginPath();
    ctx.arc(16, 17 + bob, 9, 0, Math.PI * 2);
    ctx.fill();

    // Highlight
    ctx.fillStyle = col2;
    ctx.beginPath();
    ctx.arc(13, 14 + bob, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Secondary Element Features
    if (sec) {
      let secCol = '#ffffff';
      if (sec === 'CYBER') secCol = '#00f2fe';
      if (sec === 'EARTH') secCol = '#4ade80';
      if (sec === 'FIRE') secCol = '#f97316';
      if (sec === 'VOID') secCol = '#a855f7';
      if (sec === 'ASTRAL') secCol = '#fbbf24';
      ctx.fillStyle = secCol;
      ctx.fillRect(15, 11 + bob, 2, 6);
    }

    // Horns / Ears
    ctx.fillStyle = colShadow;
    if (isQuad) {
      ctx.fillRect(9, 6 + bob, 3, 4);
      ctx.fillRect(20, 6 + bob, 3, 4);
    } else {
      ctx.beginPath();
      ctx.moveTo(10, 11 + bob);
      ctx.lineTo(8, 5 + bob);
      ctx.lineTo(13, 9 + bob);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(22, 11 + bob);
      ctx.lineTo(24, 5 + bob);
      ctx.lineTo(19, 9 + bob);
      ctx.fill();
    }

    // Sharp eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(12, 15 + bob, 3, 3);
    ctx.fillRect(17, 15 + bob, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(12, 15 + bob, 1.5, 1.5);
    ctx.fillRect(17, 15 + bob, 1.5, 1.5);
    return;
  }

  _drawLegacyInTraining(ctx, id, bob) {
    let col1 = '#ea580c';
    let col2 = '#f97316';
    let colShadow = '#9a3412';

    if (id.includes('fin') || id.includes('shellic') || id.includes('coral')) { col1 = '#0284c7'; col2 = '#38bdf8'; colShadow = '#075985'; }
    if (id.includes('bark') || id.includes('flora') || id.includes('shroom')) { col1 = '#059669'; col2 = '#34d399'; colShadow = '#064e3b'; }
    if (id.includes('byte') || id.includes('robo') || id.includes('volt')) { col1 = '#ca8a04'; col2 = '#fde047'; colShadow = '#854d0e'; }
    if (id.includes('spook') || id.includes('grumble') || id.includes('nebula')) { col1 = '#7e22ce'; col2 = '#c084fc'; colShadow = '#581c87'; }
    if (id.includes('astra') || id.includes('comet') || id.includes('sola')) { col1 = '#db2777'; col2 = '#f472b6'; colShadow = '#9d174d'; }
    if (id.includes('slime')) { col1 = '#65a30d'; col2 = '#a3e635'; colShadow = '#365314'; }

    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(16, 17 + bob, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col1;
    ctx.beginPath();
    ctx.arc(16, 17 + bob, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col2;
    ctx.beginPath();
    ctx.arc(13, 14 + bob, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Horns / Ears
    ctx.fillStyle = colShadow;
    ctx.beginPath();
    ctx.moveTo(10, 11 + bob);
    ctx.lineTo(8, 5 + bob);
    ctx.lineTo(13, 9 + bob);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, 11 + bob);
    ctx.lineTo(24, 5 + bob);
    ctx.lineTo(19, 9 + bob);
    ctx.fill();

    // Sharp eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(12, 15 + bob, 3, 3);
    ctx.fillRect(17, 15 + bob, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(12, 15 + bob, 1.5, 1.5);
    ctx.fillRect(17, 15 + bob, 1.5, 1.5);

    ctx.fillStyle = '#fff';
    ctx.fillRect(15, 19 + bob, 2, 2);
  }

  drawRookie(ctx, id, bob) {
    const sp = ALL_SPECIES[id];
    const elem = sp?.element || 'FIRE';
    const sec = sp?.secondaryElement || null;

    // Palette derivation
    let main = '#dc2626', light = '#f87171', shadow = '#7f1d1d', eye = '#fef08a';
    if (elem === 'WATER') { main = '#0284c7'; light = '#38bdf8'; shadow = '#0c4a6e'; eye = '#e0f2fe'; }
    if (elem === 'EARTH') { main = '#059669'; light = '#34d399'; shadow = '#064e3b'; eye = '#fef08a'; }
    if (elem === 'CYBER') { main = '#d97706'; light = '#fbbf24'; shadow = '#78350f'; eye = '#00f2fe'; }
    if (elem === 'VOID') { main = '#7c3aed'; light = '#a78bfa'; shadow = '#4c1d95'; eye = '#f43f5e'; }
    if (elem === 'ASTRAL') { main = '#c026d3'; light = '#e879f9'; shadow = '#701a75'; eye = '#38bdf8'; }
    if (elem === 'POISON') { main = '#65a30d'; light = '#a3e635'; shadow = '#365314'; eye = '#f87171'; }

    // Secondary trim accent
    let secColor = '#ffffff';
    if (sec === 'FIRE') secColor = '#f97316';
    if (sec === 'WATER') secColor = '#06b6d4';
    if (sec === 'EARTH') secColor = '#10b981';
    if (sec === 'CYBER') secColor = '#eab308';
    if (sec === 'VOID') secColor = '#8b5cf6';
    if (sec === 'ASTRAL') secColor = '#ec4899';
    if (sec === 'POISON') secColor = '#84cc16';

    // Silhouette Archetypes: Serpent/Dragon vs Quadruped/Beast vs Avian/Insect vs Mech/Biped
    const isAvian = id.includes('wing') || id.includes('wasp') || id.includes('raven') || id.includes('fin');
    const isQuad = id.includes('hound') || id.includes('saur') || id.includes('back') || id.includes('pup') || id.includes('lynx');
    const isMech = id.includes('jaw') || id.includes('bot') || id.includes('byte') || id.includes('strike');

    // 1. Base Outline & Torso
    ctx.fillStyle = '#05070e';
    if (isAvian) {
      // Winged silhouette
      ctx.fillRect(8, 12 + bob, 16, 12);
      ctx.fillRect(4, 10 + bob, 24, 7); // Extended wingspan
    } else if (isQuad) {
      // Elongated quadruped body
      ctx.fillRect(7, 13 + bob, 18, 12);
      ctx.fillRect(9, 8 + bob, 10, 8); // Head
    } else {
      // Sturdy upright biped
      ctx.fillRect(10, 9 + bob, 12, 17);
      ctx.fillRect(8, 13 + bob, 16, 11);
    }

    // 2. Core Body Fill
    ctx.fillStyle = main;
    ctx.fillRect(11, 11 + bob, 10, 13);

    // 3. Highlight Armor / Chest Plate
    ctx.fillStyle = light;
    ctx.fillRect(12, 13 + bob, 8, 4);

    // 4. Secondary Element Markings / Fins / Wings
    if (sec) {
      ctx.fillStyle = secColor;
      if (isAvian) {
        ctx.fillRect(5, 11 + bob, 3, 4);
        ctx.fillRect(24, 11 + bob, 3, 4);
      } else {
        ctx.fillRect(14, 11 + bob, 4, 2); // Crest
        ctx.fillRect(15, 17 + bob, 2, 5); // Rune stripe
      }
    }

    // 5. Shadow Limbs
    ctx.fillStyle = shadow;
    ctx.fillRect(8, 15 + bob, 3, 7);
    ctx.fillRect(21, 15 + bob, 3, 7);

    // 6. Feet / Claws
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(9, 23 + bob, 4, 3);
    ctx.fillRect(19, 23 + bob, 4, 3);

    // 7. Expressive Glowing Eyes
    ctx.fillStyle = eye;
    ctx.fillRect(12, 12 + bob, 3, 2.5);
    ctx.fillRect(17, 12 + bob, 3, 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(12, 12 + bob, 1, 1);
    ctx.fillRect(17, 12 + bob, 1, 1);
    return;
  }

  _drawLegacyRookie(ctx, id, bob) {
    let main = '#dc2626';
    let light = '#f87171';
    let shadow = '#7f1d1d';

    if (id.includes('hydra') || id.includes('crab') || id.includes('torp') || id.includes('aero') || id.includes('abyss')) { main = '#0284c7'; light = '#38bdf8'; shadow = '#0c4a6e'; }
    if (id.includes('moss') || id.includes('zephyr') || id.includes('grizz') || id.includes('sylv') || id.includes('bramble')) { main = '#059669'; light = '#34d399'; shadow = '#064e3b'; }
    if (id.includes('volt') || id.includes('gear') || id.includes('amphi') || id.includes('photon') || id.includes('specter') && id.includes('cyber')) { main = '#d97706'; light = '#fbbf24'; shadow = '#78350f'; }
    if (id.includes('specter') || id.includes('fang') || id.includes('glitch') || id.includes('hell')) { main = '#7c3aed'; light = '#a78bfa'; shadow = '#4c1d95'; }
    if (id.includes('astro') || id.includes('clock') || id.includes('lumi') || id.includes('stella') || id.includes('eclip')) { main = '#c026d3'; light = '#e879f9'; shadow = '#701a75'; }
    if (id.includes('toxic') || id.includes('corrosive') || id.includes('biohazard')) { main = '#65a30d'; light = '#a3e635'; shadow = '#365314'; }

    ctx.fillStyle = '#05070e';
    ctx.fillRect(10, 10 + bob, 12, 16);
    ctx.fillRect(7, 13 + bob, 18, 10);

    ctx.fillStyle = main;
    ctx.fillRect(11, 11 + bob, 10, 14);

    ctx.fillStyle = light;
    ctx.fillRect(12, 13 + bob, 8, 4);

    ctx.fillStyle = shadow;
    ctx.fillRect(8, 14 + bob, 3, 8);
    ctx.fillRect(21, 14 + bob, 3, 8);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(9, 24 + bob, 4, 3);
    ctx.fillRect(19, 24 + bob, 4, 3);

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(12, 13 + bob, 2.5, 2);
    ctx.fillRect(17.5, 13 + bob, 2.5, 2);
  }

  drawChampion(ctx, id, bob) {
    const sp = ALL_SPECIES[id];
    const elem = sp?.element || 'FIRE';
    const sec = sp?.secondaryElement || null;

    let armor = '#b91c1c', glow = '#f87171', core = '#fef08a';
    if (elem === 'WATER') { armor = '#0369a1'; glow = '#38bdf8'; core = '#bae6fd'; }
    if (elem === 'EARTH') { armor = '#047857'; glow = '#34d399'; core = '#fde047'; }
    if (elem === 'CYBER') { armor = '#b45309'; glow = '#fbbf24'; core = '#00f2fe'; }
    if (elem === 'VOID') { armor = '#6d28d9'; glow = '#a78bfa'; core = '#ff0055'; }
    if (elem === 'ASTRAL') { armor = '#a21caf'; glow = '#e879f9'; core = '#fff'; }
    if (elem === 'POISON') { armor = '#4d7c0f'; glow = '#bef264'; core = '#facc15'; }

    // Secondary trim
    let secColor = '#ffffff';
    if (sec === 'FIRE') secColor = '#f97316';
    if (sec === 'WATER') secColor = '#06b6d4';
    if (sec === 'EARTH') secColor = '#10b981';
    if (sec === 'CYBER') secColor = '#eab308';
    if (sec === 'VOID') secColor = '#8b5cf6';
    if (sec === 'ASTRAL') secColor = '#ec4899';
    if (sec === 'POISON') secColor = '#84cc16';

    const isDragon = id.includes('drake') || id.includes('wyrm') || id.includes('rex') || id.includes('hydra');
    const isColossus = id.includes('titan') || id.includes('golem') || id.includes('fortress') || id.includes('crag');
    const isWinged = id.includes('gryphon') || id.includes('seraph') || id.includes('tempest') || id.includes('moth');

    // 1. Shadow Box & Silhouette
    ctx.fillStyle = '#020408';
    if (isWinged) {
      ctx.fillRect(6, 7 + bob, 20, 20);
      ctx.fillRect(2, 6 + bob, 28, 8); // Grand wingspan
    } else if (isDragon) {
      ctx.fillRect(5, 7 + bob, 22, 19);
      ctx.fillRect(8, 3 + bob, 16, 7); // Extended horns
    } else if (isColossus) {
      ctx.fillRect(4, 5 + bob, 24, 23); // Massive broad bulk
    } else {
      ctx.fillRect(6, 6 + bob, 20, 22);
    }

    // 2. Armor Main Plate
    ctx.fillStyle = armor;
    ctx.fillRect(7, 7 + bob, 18, 20);

    // 3. Secondary Elemental Carapace / Highlights
    ctx.fillStyle = sec ? secColor : glow;
    ctx.fillRect(9, 9 + bob, 14, 5);
    ctx.fillRect(10, 16 + bob, 12, 4);

    // 4. Glowing Power Core
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(16, 17 + bob, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 5. Shoulder Pauldrons / Horns
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(7, 4 + bob, 4, 5);
    ctx.fillRect(21, 4 + bob, 4, 5);
    return;
  }

  _drawLegacyChampion(ctx, id, bob) {
    let armor = '#b91c1c';
    let glow = '#f87171';
    let core = '#fef08a';

    if (id.includes('abyssal') || id.includes('siege') || id.includes('tide') || id.includes('glacier') || id.includes('reef')) { armor = '#0369a1'; glow = '#38bdf8'; core = '#bae6fd'; }
    if (id.includes('titan') || id.includes('gryphon') || id.includes('ancient') || id.includes('tempest')) { armor = '#047857'; glow = '#34d399'; core = '#fde047'; }
    if (id.includes('cyber') || id.includes('panzer') || id.includes('synth') || id.includes('mecha')) { armor = '#b45309'; glow = '#fbbf24'; core = '#00f2fe'; }
    if (id.includes('reaper') || id.includes('chaos') || id.includes('shadow')) { armor = '#6d28d9'; glow = '#a78bfa'; core = '#ff0055'; }
    if (id.includes('seraph') || id.includes('sphinx') || id.includes('cosmo') || id.includes('aura')) { armor = '#a21caf'; glow = '#e879f9'; core = '#fff'; }
    if (id.includes('bio') || id.includes('nuclear') || id.includes('plague')) { armor = '#4d7c0f'; glow = '#bef264'; core = '#facc15'; }

    ctx.fillStyle = '#020408';
    ctx.fillRect(6, 6 + bob, 20, 22);

    ctx.fillStyle = armor;
    ctx.fillRect(7, 7 + bob, 18, 20);

    ctx.fillStyle = glow;
    ctx.fillRect(9, 9 + bob, 14, 5);
    ctx.fillRect(10, 16 + bob, 12, 4);

    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(16, 17 + bob, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(8, 4 + bob, 3, 5);
    ctx.fillRect(21, 4 + bob, 3, 5);
  }

  drawApexGod(ctx, id, bob) {
    // 1. Toxic Chaos Godheads (Intentional Failures)
    if (id === 'apex_kingsludge') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, 8 + bob, 24, 22);

      ctx.fillStyle = '#65a30d';
      ctx.fillRect(5, 9 + bob, 22, 20);
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(8, 12 + bob, 16, 8);

      // Rusty Iron Crown
      ctx.fillStyle = '#b45309';
      ctx.fillRect(11, 4 + bob, 10, 4);
      ctx.fillRect(11, 2 + bob, 2, 2);
      ctx.fillRect(15, 2 + bob, 2, 2);
      ctx.fillRect(19, 2 + bob, 2, 2);

      // Sunken yellow eyes
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(10, 14 + bob, 3, 3);
      ctx.fillRect(19, 14 + bob, 3, 3);
      ctx.fillStyle = '#000';
      ctx.fillRect(11, 15 + bob, 1, 1);
      ctx.fillRect(20, 15 + bob, 1, 1);

      // Discarded tin cans & radioactive bubbles
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(6, 20 + bob, 3, 4);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(21, 22 + bob, 4, 3);
      return;
    }

    if (id === 'apex_chernobyl') {
      // Nuclear furnace slag monster with 3 smoking cooling towers
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(5, 8 + bob, 22, 22);

      ctx.fillStyle = '#475569';
      ctx.fillRect(6, 9 + bob, 20, 20);

      // 3 Cooling Towers
      ctx.fillStyle = '#334155';
      ctx.fillRect(8, 3 + bob, 4, 6);
      ctx.fillRect(14, 2 + bob, 4, 7);
      ctx.fillRect(20, 3 + bob, 4, 6);

      // Radioactive green smoke
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(9, 1 + bob, 2, 2);
      ctx.fillRect(15, 0 + bob, 2, 2);
      ctx.fillRect(21, 1 + bob, 2, 2);

      // Molten core
      ctx.fillStyle = '#facc15';
      ctx.fillRect(10, 16 + bob, 12, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(12, 18 + bob, 8, 4);
      return;
    }

    if (id === 'apex_glitchender') {
      // Corrupted glitch error beast
      ctx.fillStyle = '#000000';
      ctx.fillRect(4, 4 + bob, 24, 24);

      // Broken inverted matrix chunks
      ctx.fillStyle = '#00f2fe';
      ctx.fillRect(6, 6 + bob, 8, 10);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(16, 8 + bob, 10, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(10, 18 + bob, 12, 6);

      // Screaming binary maw
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px Courier New';
      ctx.fillText('01', 8, 14 + bob);
      ctx.fillText('10', 18, 14 + bob);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(12, 19 + bob, 8, 3);
      return;
    }

    // Grand divine silhouette with cosmic radiant wings for Ascendant Titans
    ctx.fillStyle = '#000000';
    ctx.fillRect(3, 4 + bob, 26, 24);

    let wingCol = '#fbbf24';
    let bodyCol = '#f8fafc';
    let haloCol = '#fef08a';

    if (id.includes('leviathan') || id.includes('kraken') || id.includes('poseidon') || id.includes('glacier')) {
      wingCol = '#06b6d4'; bodyCol = '#0284c7'; haloCol = '#38bdf8';
    } else if (id.includes('valkyrie') || id.includes('yggdrasil') || id.includes('continental') || id.includes('thunderbird')) {
      wingCol = '#10b981'; bodyCol = '#047857'; haloCol = '#4ade80';
    } else if (id.includes('omninexus') || id.includes('deusex') || id.includes('dreadfortress') || id.includes('warpinfiltrator')) {
      wingCol = '#eab308'; bodyCol = '#713f12'; haloCol = '#00f2fe';
    } else if (id.includes('voidharbinger') || id.includes('cthulhu') || id.includes('thanatos')) {
      wingCol = '#8b5cf6'; bodyCol = '#4c1d95'; haloCol = '#c084fc';
    } else if (id.includes('aetherwyrm')) {
      wingCol = '#ec4899'; bodyCol = '#831843'; haloCol = '#fbbf24';
    }

    // Wings
    ctx.fillStyle = wingCol;
    ctx.fillRect(4, 5 + bob, 8, 12);
    ctx.fillRect(20, 5 + bob, 8, 12);

    // Deity body armor
    ctx.fillStyle = bodyCol;
    ctx.fillRect(10, 7 + bob, 12, 20);

    // Prismatic cosmic core
    const grad = ctx.createLinearGradient(12, 10, 20, 22);
    grad.addColorStop(0, '#00f2fe');
    grad.addColorStop(0.5, '#f43f5e');
    grad.addColorStop(1, '#ffb703');
    ctx.fillStyle = grad;
    ctx.fillRect(12, 12 + bob, 8, 10);

    // Divine Halo
    ctx.strokeStyle = haloCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(16, 4 + bob, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export const spriteEngine = new HighResSpriteEngine();
