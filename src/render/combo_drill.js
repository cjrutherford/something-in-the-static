// Combo Sequence Drill canvas scene.
import { spriteEngine } from '../highres_sprites.js';
import { COMBO_SYMBOLS } from '../combo_drill.js';

export function renderComboDrillScene(renderer, pet, state) {
  renderer.clear();
  renderer.renderElementBackground('ASTRAL');

  const ctx = renderer.ctx;
  const w = renderer.width;
  const h = renderer.height;
  const tick = renderer.animationTick || 0;
  const animFrame = tick % 2;

  // Companion on the left.
  const size = Math.min(145, Math.floor(h * 0.27));
  const petX = Math.floor(w * 0.24) - size / 2;
  const petY = Math.floor(h * 0.42) - size / 2;
  const petSprite = spriteEngine.getSprite(pet.speciesId, animFrame, pet.species.element);
  ctx.drawImage(petSprite, 0, 0, petSprite.width, petSprite.height, petX, petY, size, size);

  // Title.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c084fc';
  ctx.font = 'bold 18px Courier New, monospace';
  ctx.fillText('🧠 COMBO SEQUENCE DRILL', w / 2, 118);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px Courier New, monospace';
  ctx.fillText(`ROUND ${state?.round || 1}/${state?.maxRounds || 3} · WATCH · RECALL · REPEAT`, w / 2, 142);
  const comboMastery = pet.drillMastery?.combo || { best: 0, rank: 'NONE' };
  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px Courier New, monospace';
  ctx.fillText(`MASTERY ${comboMastery.rank === 'NONE' ? 'UNRANKED' : comboMastery.rank} · BEST ${comboMastery.best}/3`, w / 2, 164);

  // Memory core.
  const coreX = Math.floor(w * 0.63);
  const coreY = Math.floor(h * 0.36);
  const coreR = Math.min(105, h * 0.15);
  const pulse = 0.55 + 0.12 * Math.sin(tick * 0.08);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = state?.phase === 'result'
    ? (state?.lastResult === 'wrong' ? '#f87171' : '#4ade80')
    : '#c084fc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(coreX, coreY, coreR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
  ctx.restore();

  if (state?.phase === 'show') {
    const symbol = COMBO_SYMBOLS.find((entry) => entry.id === state.showingSymbol);
    if (symbol) {
      ctx.font = `${Math.floor(coreR * 0.7)}px Courier New, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = symbol.color;
      ctx.fillText(symbol.icon, coreX, coreY + 8);
      ctx.font = 'bold 12px Courier New, monospace';
      ctx.fillText(symbol.label, coreX, coreY + coreR * 0.72);
    }
  } else if (state?.phase === 'input') {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px Courier New, monospace';
    ctx.fillText('REPEAT THE', coreX, coreY - 8);
    ctx.fillText('SEQUENCE', coreX, coreY + 16);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Courier New, monospace';
    ctx.fillText(`${state.inputIndex}/${state.sequence.length}`, coreX, coreY + 44);
  } else if (state?.phase === 'result') {
    const broken = state.lastResult === 'wrong';
    ctx.fillStyle = broken ? '#f87171' : '#4ade80';
    ctx.font = 'bold 16px Courier New, monospace';
    ctx.fillText(broken ? 'SEQUENCE BROKEN' : 'SEQUENCE CLEARED!', coreX, coreY - 4);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Courier New, monospace';
    ctx.fillText(`CLEARED ${state.cleared}/${state.maxRounds}`, coreX, coreY + 24);
    if (state.finished) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('DRILL COMPLETE', coreX, coreY + 44);
    }
  }

  // Progress dots.
  const sequenceLength = state?.sequence?.length || 3;
  const dotY = coreY + coreR + 30;
  const dotGap = 18;
  const dotStart = coreX - ((sequenceLength - 1) * dotGap) / 2;
  for (let i = 0; i < sequenceLength; i++) {
    let fill = 'rgba(148, 163, 184, 0.28)';
    if (state?.phase === 'show' && i <= state.showIndex) fill = '#c084fc';
    if (state?.phase === 'input' && i < state.inputIndex) fill = '#4ade80';
    if (state?.phase === 'result') fill = state.lastResult === 'wrong' ? '#f87171' : '#4ade80';
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(dotStart + i * dotGap, dotY, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rune buttons.
  const panelW = Math.min(680, w - 40);
  const panelX = (w - panelW) / 2;
  const panelY = Math.min(h * 0.72, h - 190);
  const panelH = 58;
  const active = state?.phase === 'input';
  ctx.fillStyle = 'rgba(7, 10, 18, 0.9)';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  const gap = 8;
  const chipW = (panelW - 24 - gap * 3) / 4;
  COMBO_SYMBOLS.forEach((symbol, index) => {
    const chipX = panelX + 12 + index * (chipW + gap);
    const chipY = panelY + 8;
    const chipH = panelH - 16;
    ctx.fillStyle = active ? `${symbol.color}22` : 'rgba(30, 41, 59, 0.35)';
    ctx.fillRect(chipX, chipY, chipW, chipH);
    ctx.strokeStyle = active ? symbol.color : 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(chipX, chipY, chipW, chipH);
    ctx.fillStyle = active ? symbol.color : '#64748b';
    ctx.font = 'bold 10px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`[${symbol.key}] ${symbol.icon} ${symbol.label}`, chipX + chipW / 2, chipY + 21);
    ctx.font = '8px Courier New, monospace';
    ctx.fillText('RUNE', chipX + chipW / 2, chipY + 34);
    renderer.hitboxes[`comboRune${index + 1}`] = { x: chipX, y: chipY, width: chipW, height: chipH };
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px Courier New, monospace';
  ctx.textAlign = 'center';
  const hint = active
    ? 'REPEAT THE SEQUENCE WITH [1-4] OR TAP A RUNE'
    : state?.phase === 'result'
      ? (state.finished ? 'DRILL COMPLETE — REWARDS INCOMING' : 'NEXT SEQUENCE INCOMING...')
      : 'WATCH THE SEQUENCE...';
  ctx.fillText(hint, w / 2, panelY + panelH + 18);
}
