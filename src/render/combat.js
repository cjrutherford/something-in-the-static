// Battle and guard-drill rendering extracted from the main canvas renderer.
// All vertical layout derives from `renderer.getStageRect()` so nothing overlaps HUD chrome.
import { spriteEngine } from '../highres_sprites.js';
import { SPRITES } from '../sprites.js';

export function computeBattleLayout(stage, viewportWidth) {
  const w = Math.max(1, viewportWidth || stage.width + stage.x * 2);
  const compact = stage.compact;
  const short = stage.short;
  const marginX = compact ? 12 : Math.min(40, Math.floor(w * 0.04));
  const barW = Math.min(240, Math.floor((w - marginX * 2 - 16) / 2));
  const barH = short ? 18 : 22;
  const barY = stage.top + 4;

  const p1Bar = { x: marginX, y: barY, width: barW, height: barH };
  const p2Bar = { x: w - marginX - barW, y: barY, width: barW, height: barH };
  const focusY = barY + barH + (short ? 12 : 16);

  const intentH = short ? 20 : 24;
  const intentW = Math.min(420, w - marginX * 2);
  const intentBar = {
    x: Math.floor((w - intentW) / 2),
    y: focusY + (short ? 6 : 10),
    width: intentW,
    height: intentH
  };

  const hintHeight = short ? 12 : 16;
  const hintY = stage.bottom - 2;
  const actionH = short ? 40 : 48;
  const actionW = Math.min(760, w - marginX * 2);
  const actionBar = {
    x: Math.floor((w - actionW) / 2),
    y: hintY - hintHeight - actionH,
    width: actionW,
    height: actionH
  };

  const midTop = intentBar.y + intentBar.height + 6;
  const midBottom = actionBar.y - 6;
  const midH = Math.max(48, midBottom - midTop);
  const spriteSize = Math.max(48, Math.min(148, Math.floor(midH * 0.88), Math.floor(w * 0.30)));
  const spriteY = Math.floor(midTop + (midH - spriteSize) / 2);

  return { p1Bar, p2Bar, focusY, intentBar, actionBar, hintY, spriteSize, spriteY };
}

export function renderBattleScene(renderer, p1, p2, p1Action = 'idle', p2Action = 'idle', effect = null, zoneElement = null, engine = null) {
  renderer.clear();
  renderer.renderElementBackground(zoneElement || p2.element || 'CYBER');

  const stage = renderer.getStageRect(6);
  const L = computeBattleLayout(stage, renderer.width);
  const animFrame = renderer.animationTick % 2;
  const p1Sprite = spriteEngine.getSprite(p1.speciesKey, animFrame, p1.element);
  const p2Sprite = spriteEngine.getSprite(p2.speciesKey, animFrame, p2.element);

  const size = L.spriteSize;
  const baseY = L.spriteY;
  const lunge = stage.compact ? 22 : 40;
  const p1X = Math.max(stage.x, Math.floor(renderer.width * 0.22) - Math.floor(size * 0.25)) + (p1Action === 'lunge' ? lunge : 0);
  const p2X = Math.min(renderer.width - stage.x - size, Math.floor(renderer.width * 0.78) - Math.floor(size * 0.75)) - (p2Action === 'lunge' ? lunge : 0);

  renderer.hitboxes.battleP1 = { x: p1X, y: baseY, width: size, height: size };
  renderer.hitboxes.battleP2 = { x: p2X, y: baseY, width: size, height: size };

  renderer.ctx.drawImage(p1Sprite, 0, 0, p1Sprite.width, p1Sprite.height, p1X, baseY, size, size);

  renderer.ctx.save();
  renderer.ctx.translate(p2X + size, baseY);
  renderer.ctx.scale(-1, 1);
  renderer.ctx.drawImage(p2Sprite, 0, 0, p2Sprite.width, p2Sprite.height, 0, 0, size, size);
  renderer.ctx.restore();

  if (effect && effect.active) {
    const bx = p1X + size + (p2X - p1X - size) * effect.progress;
    renderer.drawUtility16(SPRITES.energyBlast, bx, baseY + size * 0.3, 3, '#00f0ff');
  }

  // Health Bars
  const { p1Bar, p2Bar } = L;
  renderer.ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  renderer.ctx.fillRect(p1Bar.x, p1Bar.y, p1Bar.width, p1Bar.height);
  renderer.ctx.fillStyle = '#10b981';
  renderer.ctx.fillRect(p1Bar.x, p1Bar.y, (p1Bar.width * Math.max(0, p1.hp)) / Math.max(1, p1.maxHp), p1Bar.height);
  renderer.ctx.fillStyle = '#ffffff';
  renderer.ctx.font = `bold ${stage.compact ? 10 : 12}px Courier New, monospace`;
  renderer.ctx.textAlign = 'left';
  renderer.ctx.fillText(`${p1.name}: ${p1.hp} HP`, p1Bar.x + 6, p1Bar.y + p1Bar.height - 5, p1Bar.width - 12);

  renderer.ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  renderer.ctx.fillRect(p2Bar.x, p2Bar.y, p2Bar.width, p2Bar.height);
  renderer.ctx.fillStyle = '#ef4444';
  renderer.ctx.fillRect(p2Bar.x, p2Bar.y, (p2Bar.width * Math.max(0, p2.hp)) / Math.max(1, p2.maxHp), p2Bar.height);
  renderer.ctx.fillStyle = '#ffffff';
  renderer.ctx.textAlign = 'right';
  renderer.ctx.fillText(`${p2.name}: ${p2.hp} HP`, p2Bar.x + p2Bar.width - 6, p2Bar.y + p2Bar.height - 5, p2Bar.width - 12);

  // Focus pips
  const charge = Math.max(0, Math.min(3, engine?.p1Charge ?? 0));
  renderer.ctx.textAlign = 'left';
  renderer.ctx.fillStyle = '#94a3b8';
  renderer.ctx.font = 'bold 9px Courier New, monospace';
  renderer.ctx.fillText('FOCUS', p1Bar.x, L.focusY);
  for (let i = 0; i < 3; i++) {
    const px = p1Bar.x + 42 + i * 16;
    renderer.ctx.fillStyle = i < charge ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)';
    renderer.ctx.fillRect(px, L.focusY - 9, 10, 10);
    renderer.ctx.strokeStyle = i < charge ? '#bae6fd' : 'rgba(148, 163, 184, 0.4)';
    renderer.ctx.lineWidth = 1;
    renderer.ctx.strokeRect(px, L.focusY - 9, 10, 10);
  }
  renderer.ctx.fillStyle = charge >= 3 ? '#4ade80' : '#64748b';
  renderer.ctx.fillText(charge >= 3 ? 'SPECIAL [A]' : `${charge}/3`, p1Bar.x + 94, L.focusY);

  const burn = engine?.p1Status?.burn || 0;
  if (burn > 0) {
    renderer.ctx.fillStyle = '#f97316';
    renderer.ctx.fillText(`🔥 BURN ${burn}`, p1Bar.x + 170, L.focusY);
  }
  const p2Tags = [];
  if (engine?.p2Enraged) p2Tags.push('🔥 ENRAGED');
  if (engine?.p2Brace) p2Tags.push('🛡️ BRACED');
  if (p2Tags.length) {
    renderer.ctx.fillStyle = engine?.p2Enraged ? '#f87171' : '#38bdf8';
    renderer.ctx.textAlign = 'right';
    renderer.ctx.fillText(p2Tags.join(' · '), p2Bar.x + p2Bar.width, L.focusY);
  }

  const intent = engine?.p2Intent || 'attack';
  const intentText = intent === 'heavy'
    ? '⚠️ HEAVY STRIKE INCOMING — GUARD [G]!'
    : intent === 'charge'
      ? '⚠️ RIVAL CHARGING — FREE HIT'
      : intent === 'hex'
        ? '🔥 HEX INCOMING — GUARD TO RESIST BURN'
        : intent === 'brace'
          ? '🛡️ RIVAL WILL BRACE — NEXT HIT -50%'
          : 'RIVAL INTENT: ATTACK';
  const intentColor = intent === 'heavy' ? '#f87171'
    : intent === 'charge' || intent === 'hex' ? '#fbbf24'
      : intent === 'brace' ? '#38bdf8' : '#94a3b8';

  const { intentBar } = L;
  renderer.ctx.fillStyle = 'rgba(7, 10, 18, 0.9)';
  renderer.ctx.fillRect(intentBar.x, intentBar.y, intentBar.width, intentBar.height);
  renderer.ctx.strokeStyle = intentColor;
  renderer.ctx.lineWidth = 1.5;
  renderer.ctx.strokeRect(intentBar.x, intentBar.y, intentBar.width, intentBar.height);
  renderer.ctx.fillStyle = intentColor;
  renderer.ctx.font = `bold ${stage.compact ? 10 : 11}px Courier New, monospace`;
  renderer.ctx.textAlign = 'center';
  renderer.ctx.fillText(intentText, renderer.width / 2, intentBar.y + intentBar.height - 7, intentBar.width - 14);

  if (p1Action === 'guard') {
    const pulse = 0.65 + 0.2 * Math.sin((renderer.animationTick || 0) * 0.12);
    renderer.ctx.save();
    renderer.ctx.globalAlpha = pulse;
    renderer.ctx.strokeStyle = '#38bdf8';
    renderer.ctx.lineWidth = 4;
    renderer.ctx.beginPath();
    renderer.ctx.arc(p1X + size / 2, baseY + size / 2, size * 0.58, 0, Math.PI * 2);
    renderer.ctx.stroke();
    renderer.ctx.restore();
  }
  if (intent === 'heavy' || intent === 'charge' || intent === 'hex' || intent === 'brace' || engine?.p2Enraged) {
    const pulse = 0.55 + 0.25 * Math.sin((renderer.animationTick || 0) * 0.14);
    renderer.ctx.save();
    renderer.ctx.globalAlpha = pulse;
    renderer.ctx.strokeStyle = engine?.p2Enraged || intent === 'heavy' ? '#f87171' : intent === 'brace' ? '#38bdf8' : '#fbbf24';
    renderer.ctx.lineWidth = 3;
    renderer.ctx.beginPath();
    renderer.ctx.arc(p2X + size / 2, baseY + size / 2, size * 0.58, 0, Math.PI * 2);
    renderer.ctx.stroke();
    renderer.ctx.restore();
  }

  // Action chips
  const canSpecial = charge >= 3;
  const { actionBar } = L;
  renderer.ctx.fillStyle = 'rgba(7, 10, 18, 0.9)';
  renderer.ctx.fillRect(actionBar.x, actionBar.y, actionBar.width, actionBar.height);
  renderer.ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  renderer.ctx.lineWidth = 1.5;
  renderer.ctx.strokeRect(actionBar.x, actionBar.y, actionBar.width, actionBar.height);

  const chips = [
    { id: 'battleAttackBtn', key: 'B', label: 'ATTACK', color: '#f97316', enabled: true },
    { id: 'battleSpecialBtn', key: 'A', label: `SPECIAL ${charge}/3`, color: canSpecial ? '#38bdf8' : '#475569', enabled: canSpecial },
    { id: 'battleGuardBtn', key: 'G', label: 'GUARD', color: '#4ade80', enabled: true },
    { id: 'battleFleeBtn', key: 'C', label: 'FLEE', color: '#f87171', enabled: true }
  ];
  const gap = stage.compact ? 5 : 8;
  const chipW = (actionBar.width - 16 - gap * 3) / 4;
  chips.forEach((chip, index) => {
    const chipX = actionBar.x + 8 + index * (chipW + gap);
    const chipY = actionBar.y + 6;
    const chipH = actionBar.height - 12;
    renderer.ctx.fillStyle = chip.enabled ? `${chip.color}22` : 'rgba(30, 41, 59, 0.45)';
    renderer.ctx.fillRect(chipX, chipY, chipW, chipH);
    renderer.ctx.strokeStyle = chip.enabled ? chip.color : 'rgba(100, 116, 139, 0.5)';
    renderer.ctx.lineWidth = 1;
    renderer.ctx.strokeRect(chipX, chipY, chipW, chipH);
    renderer.ctx.fillStyle = chip.enabled ? chip.color : '#64748b';
    renderer.ctx.font = `bold ${stage.compact ? 9 : 10}px Courier New, monospace`;
    renderer.ctx.textAlign = 'center';
    renderer.ctx.fillText(`[${chip.key}] ${chip.label}`, chipX + chipW / 2, chipY + chipH * 0.58, chipW - 6);
    renderer.hitboxes[chip.id] = { x: chipX, y: chipY, width: chipW, height: chipH };
  });

  renderer.ctx.fillStyle = '#94a3b8';
  renderer.ctx.font = '9px Courier New, monospace';
  renderer.ctx.textAlign = 'center';
  renderer.ctx.fillText('ATTACK +1 FOCUS · GUARD +2 & BLOCKS 65% · SPECIAL SPENDS 3', renderer.width / 2, L.hintY, actionBar.width);

  if (renderer.layoutBoxes) {
    renderer.layoutBoxes.battle = {
      stage: { x: 0, y: stage.top, width: renderer.width, height: stage.height },
      p1Bar, p2Bar, intentBar, actionBar
    };
  }
}

export function renderGuardDrillScene(renderer, pet, state) {
  renderer.clear();
  renderer.renderElementBackground('CYBER');

  const ctx = renderer.ctx;
  const w = renderer.width;
  const stage = renderer.getStageRect(6);
  const short = stage.short;
  const animFrame = (renderer.animationTick || 0) % 2;

  // Header anchored to stage.top
  const titleY = stage.top + 16;
  ctx.fillStyle = '#00f2fe';
  ctx.font = `bold ${short ? 14 : 17}px Courier New, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('🛡️ GUARD TIMING DRILL', w / 2, titleY, stage.width);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `${short ? 10 : 12}px Courier New, monospace`;
  ctx.fillText(`ROUND ${state?.round || 1}/${state?.maxRounds || 3} · READ THE TELEGRAPH`, w / 2, titleY + (short ? 14 : 20), stage.width);
  const guardMastery = pet.drillMastery?.guard || { best: 0, rank: 'NONE' };
  ctx.font = '10px Courier New, monospace';
  const masteryY = titleY + (short ? 26 : 36);
  ctx.fillText(`MASTERY ${guardMastery.rank === 'NONE' ? 'UNRANKED' : guardMastery.rank} · BEST ${guardMastery.best}/3`, w / 2, masteryY, stage.width);

  // Bottom timing bar + result + score anchored inside stage.bottom
  const scoreY = stage.bottom - 4;
  const promptY = scoreY - (short ? 16 : 24);
  const barH = short ? 20 : 24;
  const barW = Math.min(520, stage.width * 0.88);
  const barX = (w - barW) / 2;
  const barY = promptY - (short ? 26 : 36) - barH;

  // Middle sprite & shield strictly between mastery header and timing bar
  const midTop = masteryY + 8;
  const midBottom = barY - 18;
  const midH = Math.max(44, midBottom - midTop);
  const size = Math.max(44, Math.min(138, Math.floor(midH * 0.88), Math.floor(w * 0.28)));
  const petX = Math.floor(w * 0.28) - size / 2;
  const petY = Math.floor(midTop + (midH - size) / 2);
  const petSprite = spriteEngine.getSprite(pet.speciesId, animFrame, pet.species.element);
  ctx.drawImage(petSprite, 0, 0, petSprite.width, petSprite.height, petX, petY, size, size);

  const shieldX = Math.floor(w * 0.64);
  const shieldSize = size * 0.66;
  const shieldY = petY + (size - shieldSize) / 2;
  ctx.save();
  ctx.strokeStyle = state?.lastResult === 'perfect' ? '#4ade80' : '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shieldX, shieldY);
  ctx.lineTo(shieldX + shieldSize, shieldY + shieldSize * 0.18);
  ctx.lineTo(shieldX + shieldSize * 0.82, shieldY + shieldSize * 0.78);
  ctx.lineTo(shieldX, shieldY + shieldSize);
  ctx.lineTo(shieldX + shieldSize * 0.18, shieldY + shieldSize * 0.78);
  ctx.lineTo(shieldX, shieldY + shieldSize * 0.18);
  ctx.stroke();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `bold ${Math.max(16, Math.floor(shieldSize * 0.34))}px Courier New, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('🛡️', shieldX + shieldSize / 2, shieldY + shieldSize * 0.62);

  // Timing bar
  const windowStart = state?.windowStart ?? 0.55;
  const windowEnd = state?.windowEnd ?? 0.78;
  const progress = Math.max(0, Math.min(1, state?.progress ?? 0));
  ctx.fillStyle = 'rgba(7, 10, 18, 0.92)';
  ctx.fillRect(barX - 5, barY - 5, barW + 10, barH + 10);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX - 5, barY - 5, barW + 10, barH + 10);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = 'rgba(74, 222, 128, 0.55)';
  ctx.fillRect(barX + barW * windowStart, barY, barW * (windowEnd - windowStart), barH);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(barX + barW * progress - 2, barY - 4, 5, barH + 8);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 9px Courier New, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('GUARD WINDOW', barX + barW * windowStart, barY - 8);
  ctx.textAlign = 'right';
  ctx.fillText('STRIKE', barX + barW, barY - 8);

  ctx.textAlign = 'center';
  if (state?.phase === 'result') {
    const perfect = state.lastResult === 'perfect';
    ctx.fillStyle = perfect ? '#4ade80' : '#f87171';
    ctx.font = `bold ${short ? 15 : 20}px Courier New, monospace`;
    ctx.fillText(perfect ? 'PERFECT GUARD!' : 'HIT TAKEN', w / 2, promptY, stage.width);
  } else {
    ctx.fillStyle = '#fde047';
    ctx.font = `bold ${short ? 11 : 13}px Courier New, monospace`;
    ctx.fillText('PRESS [A] OR [B] / TAP IN THE GREEN WINDOW', w / 2, promptY, stage.width);
  }

  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px Courier New, monospace';
  ctx.fillText(`PERFECT ${state?.perfects || 0} · MISSED ${state?.misses || 0}`, w / 2, scoreY, stage.width);

  if (renderer.layoutBoxes) {
    renderer.layoutBoxes.guardDrill = {
      stage: { x: 0, y: stage.top, width: w, height: stage.height },
      bar: { x: barX - 5, y: barY - 5, width: barW + 10, height: barH + 10 }
    };
  }
}
