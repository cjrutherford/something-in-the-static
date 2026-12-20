// Battle and guard-drill rendering extracted from the main canvas renderer.
import { spriteEngine } from '../highres_sprites.js';
import { SPRITES } from '../sprites.js';

export function renderBattleScene(renderer, p1, p2, p1Action = 'idle', p2Action = 'idle', effect = null, zoneElement = null, engine = null) {
    renderer.clear();
    renderer.renderElementBackground(zoneElement || p2.element || 'CYBER');

    const animFrame = renderer.animationTick % 2;
    const p1Sprite = spriteEngine.getSprite(p1.speciesKey, animFrame, p1.element);
    const p2Sprite = spriteEngine.getSprite(p2.speciesKey, animFrame, p2.element);

    const size = Math.min(150, Math.floor(renderer.height * 0.32));
    const baseY = Math.floor(renderer.height * 0.5) - Math.floor(size / 2);

    const p1X = Math.floor(renderer.width * 0.22) + (p1Action === 'lunge' ? 40 : 0);
    const p2X = Math.floor(renderer.width * 0.78) - size - (p2Action === 'lunge' ? 40 : 0);

    renderer.hitboxes.battleP1 = { x: p1X, y: baseY, width: size, height: size };
    renderer.hitboxes.battleP2 = { x: p2X, y: baseY, width: size, height: size };

    // P1 (Left)
    renderer.ctx.drawImage(p1Sprite, 0, 0, p1Sprite.width, p1Sprite.height, p1X, baseY, size, size);

    // P2 (Right, flipped)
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
    const barW = Math.min(220, renderer.width * 0.32);
    renderer.ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    renderer.ctx.fillRect(40, 118, barW, 22);
    renderer.ctx.fillStyle = '#10b981';
    renderer.ctx.fillRect(40, 118, (barW * p1.hp) / p1.maxHp, 22);
    renderer.ctx.fillStyle = '#ffffff';
    renderer.ctx.font = 'bold 12px Courier New, monospace';
    renderer.ctx.textAlign = 'left';
    renderer.ctx.fillText(`${p1.name}: ${p1.hp} HP`, 45, 134);

    const p2BarX = renderer.width - barW - 40;
    renderer.ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    renderer.ctx.fillRect(p2BarX, 118, barW, 22);
    renderer.ctx.fillStyle = '#ef4444';
    renderer.ctx.fillRect(p2BarX, 118, (barW * p2.hp) / p2.maxHp, 22);
    renderer.ctx.fillStyle = '#ffffff';
    renderer.ctx.textAlign = 'right';
    renderer.ctx.fillText(`${p2.name}: ${p2.hp} HP`, p2BarX + barW - 8, 134);

    // Focus pips under the player bar.
    const charge = Math.max(0, Math.min(3, engine?.p1Charge ?? 0));
    renderer.ctx.textAlign = 'left';
    renderer.ctx.fillStyle = '#94a3b8';
    renderer.ctx.font = 'bold 9px Courier New, monospace';
    renderer.ctx.fillText('FOCUS', 40, 158);
    for (let i = 0; i < 3; i++) {
      const px = 92 + i * 18;
      renderer.ctx.fillStyle = i < charge ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)';
      renderer.ctx.fillRect(px, 149, 12, 12);
      renderer.ctx.strokeStyle = i < charge ? '#bae6fd' : 'rgba(148, 163, 184, 0.4)';
      renderer.ctx.lineWidth = 1;
      renderer.ctx.strokeRect(px, 149, 12, 12);
    }
    renderer.ctx.fillStyle = charge >= 3 ? '#4ade80' : '#64748b';
    renderer.ctx.fillText(charge >= 3 ? 'SPECIAL READY [A]' : `${charge}/3`, 150, 158);

    // Status and enemy telegraph.
    const burn = engine?.p1Status?.burn || 0;
    if (burn > 0) {
      renderer.ctx.fillStyle = '#f97316';
      renderer.ctx.font = 'bold 9px Courier New, monospace';
      renderer.ctx.textAlign = 'left';
      renderer.ctx.fillText(`🔥 BURN ${burn}`, 250, 158);
    }
    const p2Tags = [];
    if (engine?.p2Enraged) p2Tags.push('🔥 ENRAGED');
    if (engine?.p2Brace) p2Tags.push('🛡️ BRACED');
    if (p2Tags.length) {
      renderer.ctx.fillStyle = engine?.p2Enraged ? '#f87171' : '#38bdf8';
      renderer.ctx.font = 'bold 9px Courier New, monospace';
      renderer.ctx.textAlign = 'left';
      renderer.ctx.fillText(p2Tags.join(' · '), p2BarX + 8, 158);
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
    const intentColor = intent === 'heavy'
      ? '#f87171'
      : intent === 'charge' || intent === 'hex'
        ? '#fbbf24'
        : intent === 'brace'
          ? '#38bdf8'
          : '#94a3b8';
    const intentW = Math.min(420, renderer.width * 0.62);
    const intentX = (renderer.width - intentW) / 2;
    renderer.ctx.fillStyle = 'rgba(7, 10, 18, 0.9)';
    renderer.ctx.fillRect(intentX, 174, intentW, 26);
    renderer.ctx.strokeStyle = intentColor;
    renderer.ctx.lineWidth = 1.5;
    renderer.ctx.strokeRect(intentX, 174, intentW, 26);
    renderer.ctx.fillStyle = intentColor;
    renderer.ctx.font = 'bold 11px Courier New, monospace';
    renderer.ctx.textAlign = 'center';
    renderer.ctx.fillText(intentText, renderer.width / 2, 191);

    // Guard / charge auras.
    if (p1Action === 'guard') {
      const pulse = 0.65 + 0.2 * Math.sin((renderer.animationTick || 0) * 0.12);
      renderer.ctx.save();
      renderer.ctx.globalAlpha = pulse;
      renderer.ctx.strokeStyle = '#38bdf8';
      renderer.ctx.lineWidth = 4;
      renderer.ctx.beginPath();
      renderer.ctx.arc(p1X + size / 2, baseY + size / 2, size * 0.62, 0, Math.PI * 2);
      renderer.ctx.stroke();
      renderer.ctx.restore();
    }
    if (intent === 'heavy' || intent === 'charge' || intent === 'hex' || intent === 'brace' || engine?.p2Enraged) {
      const pulse = 0.55 + 0.25 * Math.sin((renderer.animationTick || 0) * 0.14);
      renderer.ctx.save();
      renderer.ctx.globalAlpha = pulse;
      renderer.ctx.strokeStyle = engine?.p2Enraged
        ? '#f87171'
        : intent === 'heavy'
          ? '#f87171'
          : intent === 'brace'
            ? '#38bdf8'
            : '#fbbf24';
      renderer.ctx.lineWidth = 3;
      renderer.ctx.beginPath();
      renderer.ctx.arc(p2X + size / 2, baseY + size / 2, size * 0.62, 0, Math.PI * 2);
      renderer.ctx.stroke();
      renderer.ctx.restore();
    }

    // Action chips. These are real hitboxes for mouse/touch as well as the
    // keyboard shortcuts shown in each label.
    const canSpecial = charge >= 3;
    const actionPanelW = Math.min(760, renderer.width - 40);
    const actionPanelX = (renderer.width - actionPanelW) / 2;
    const actionY = Math.min(renderer.height * 0.72, renderer.height - 200);
    const actionH = 52;
    renderer.ctx.fillStyle = 'rgba(7, 10, 18, 0.9)';
    renderer.ctx.fillRect(actionPanelX, actionY, actionPanelW, actionH);
    renderer.ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    renderer.ctx.lineWidth = 1.5;
    renderer.ctx.strokeRect(actionPanelX, actionY, actionPanelW, actionH);

    const chips = [
      { id: 'battleAttackBtn', key: 'B', label: 'ATTACK', color: '#f97316', enabled: true },
      { id: 'battleSpecialBtn', key: 'A', label: `SPECIAL ${charge}/3`, color: canSpecial ? '#38bdf8' : '#475569', enabled: canSpecial },
      { id: 'battleGuardBtn', key: 'G', label: 'GUARD', color: '#4ade80', enabled: true },
      { id: 'battleFleeBtn', key: 'C', label: 'FLEE', color: '#f87171', enabled: true }
    ];
    const gap = 8;
    const chipW = (actionPanelW - 24 - gap * 3) / 4;
    chips.forEach((chip, index) => {
      const chipX = actionPanelX + 12 + index * (chipW + gap);
      const chipY = actionY + 8;
      const chipH = actionH - 16;
      renderer.ctx.fillStyle = chip.enabled ? `${chip.color}22` : 'rgba(30, 41, 59, 0.45)';
      renderer.ctx.fillRect(chipX, chipY, chipW, chipH);
      renderer.ctx.strokeStyle = chip.enabled ? chip.color : 'rgba(100, 116, 139, 0.5)';
      renderer.ctx.lineWidth = 1;
      renderer.ctx.strokeRect(chipX, chipY, chipW, chipH);
      renderer.ctx.fillStyle = chip.enabled ? chip.color : '#64748b';
      renderer.ctx.font = 'bold 10px Courier New, monospace';
      renderer.ctx.textAlign = 'center';
      renderer.ctx.fillText(`[${chip.key}] ${chip.label}`, chipX + chipW / 2, chipY + 21);
      renderer.ctx.font = '8px Courier New, monospace';
      renderer.ctx.fillText(chip.id === 'battleSpecialBtn' ? '3 FOCUS' : '', chipX + chipW / 2, chipY + 33);
      renderer.hitboxes[chip.id] = { x: chipX, y: chipY, width: chipW, height: chipH };
    });
    renderer.ctx.fillStyle = '#94a3b8';
    renderer.ctx.font = '9px Courier New, monospace';
    renderer.ctx.textAlign = 'center';
    renderer.ctx.fillText('ATTACK +1 FOCUS · GUARD +2 & BLOCKS 65% · SPECIAL SPENDS 3', renderer.width / 2, actionY + actionH + 16);
}

export function renderGuardDrillScene(renderer, pet, state) {
    renderer.clear();
    renderer.renderElementBackground('CYBER');

    const ctx = renderer.ctx;
    const w = renderer.width;
    const h = renderer.height;
    const animFrame = (renderer.animationTick || 0) % 2;
    const petSprite = spriteEngine.getSprite(pet.speciesId, animFrame, pet.species.element);
    const size = Math.min(150, Math.floor(h * 0.28));
    const petX = Math.floor(w * 0.28) - size / 2;
    const petY = Math.floor(h * 0.42) - size / 2;
    ctx.drawImage(petSprite, 0, 0, petSprite.width, petSprite.height, petX, petY, size, size);

    // Shield target.
    const shieldX = Math.floor(w * 0.68);
    const shieldY = petY + size * 0.18;
    const shieldSize = size * 0.62;
    ctx.save();
    ctx.strokeStyle = state?.lastResult === 'perfect' ? '#4ade80' : '#38bdf8';
    ctx.lineWidth = 4;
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
    ctx.font = 'bold 22px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🛡️', shieldX + shieldSize / 2, shieldY + shieldSize * 0.62);

    // Header.
    ctx.fillStyle = '#00f2fe';
    ctx.font = 'bold 18px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🛡️ GUARD TIMING DRILL', w / 2, 118);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px Courier New, monospace';
    ctx.fillText(`ROUND ${state?.round || 1}/${state?.maxRounds || 3} · READ THE TELEGRAPH`, w / 2, 142);
    const guardMastery = pet.drillMastery?.guard || { best: 0, rank: 'NONE' };
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Courier New, monospace';
    ctx.fillText(`MASTERY ${guardMastery.rank === 'NONE' ? 'UNRANKED' : guardMastery.rank} · BEST ${guardMastery.best}/3`, w / 2, 164);

    // Timing bar.
    const barW = Math.min(520, w * 0.78);
    const barH = 26;
    const barX = (w - barW) / 2;
    const barY = Math.min(Math.floor(h * 0.62), h - 250);
    const windowStart = state?.windowStart ?? 0.55;
    const windowEnd = state?.windowEnd ?? 0.78;
    const progress = Math.max(0, Math.min(1, state?.progress ?? 0));

    ctx.fillStyle = 'rgba(7, 10, 18, 0.92)';
    ctx.fillRect(barX - 6, barY - 6, barW + 12, barH + 12);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX - 6, barY - 6, barW + 12, barH + 12);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.55)';
    ctx.fillRect(barX + barW * windowStart, barY, barW * (windowEnd - windowStart), barH);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(barX + barW * progress - 2, barY - 5, 5, barH + 10);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px Courier New, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('GUARD WINDOW', barX + barW * windowStart, barY - 12);
    ctx.textAlign = 'right';
    ctx.fillText('STRIKE', barX + barW, barY - 12);

    // Result / prompt.
    if (state?.phase === 'result') {
      const perfect = state.lastResult === 'perfect';
      ctx.fillStyle = perfect ? '#4ade80' : '#f87171';
      ctx.font = 'bold 24px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(perfect ? 'PERFECT GUARD!' : 'HIT TAKEN', w / 2, barY + barH + 54);
      if (state.done) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px Courier New, monospace';
        ctx.fillText('DRILL COMPLETE — REWARDS INCOMING', w / 2, barY + barH + 78);
      }
    } else {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 14px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PRESS [A] OR [B] / TAP IN THE GREEN WINDOW', w / 2, barY + barH + 50);
    }

    // Score.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px Courier New, monospace';
    ctx.fillText(`PERFECT ${state?.perfects || 0} · MISSED ${state?.misses || 0}`, w / 2, barY + barH + 100);
}
