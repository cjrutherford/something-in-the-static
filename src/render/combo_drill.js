// Combo Sequence Drill canvas scene — strictly bounded inside `renderer.getStageRect()`.
import { spriteEngine } from '../highres_sprites.js';
import { COMBO_SYMBOLS } from '../combo_drill.js';

export function renderComboDrillScene(renderer, pet, state) {
  renderer.clear();
  renderer.renderElementBackground('ASTRAL');

  const ctx = renderer.ctx;
  const w = renderer.width;
  const stage = renderer.getStageRect(6);
  const short = stage.short;
  const tick = renderer.animationTick || 0;
  const animFrame = tick % 2;

  // Title anchored to stage.top
  const titleY = stage.top + 16;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c084fc';
  ctx.font = `bold ${short ? 14 : 17}px Courier New, monospace`;
  ctx.fillText('🧠 COMBO SEQUENCE DRILL', w / 2, titleY, stage.width);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `${short ? 10 : 12}px Courier New, monospace`;
  ctx.fillText(`ROUND ${state?.round || 1}/${state?.maxRounds || 3} · WATCH · RECALL · REPEAT`, w / 2, titleY + (short ? 14 : 20), stage.width);
  const comboMastery = pet.drillMastery?.combo || { best: 0, rank: 'NONE' };
  ctx.font = '10px Courier New, monospace';
  const masteryY = titleY + (short ? 26 : 36);
  ctx.fillText(`MASTERY ${comboMastery.rank === 'NONE' ? 'UNRANKED' : comboMastery.rank} · BEST ${comboMastery.best}/3`, w / 2, masteryY, stage.width);

  // Rune panel + hint anchored inside stage.bottom
  const hintY = stage.bottom - 3;
  const panelH = short ? 44 : 54;
  const panelW = Math.min(680, stage.width);
  const panelX = (w - panelW) / 2;
  const panelY = hintY - 14 - panelH;

  // Middle area strictly between mastery header and rune panel
  const midTop = masteryY + 10;
  const midBottom = panelY - 14;
  const midH = Math.max(48, midBottom - midTop);

  const size = Math.max(44, Math.min(138, Math.floor(midH * 0.82), Math.floor(w * 0.28)));
  const petX = Math.floor(w * 0.24) - size / 2;
  const petY = Math.floor(midTop + (midH - size) / 2);
  const petSprite = spriteEngine.getSprite(pet.speciesId, animFrame, pet.species.element);
  ctx.drawImage(petSprite, 0, 0, petSprite.width, petSprite.height, petX, petY, size, size);

  // Memory core
  const coreX = Math.floor(w * 0.64);
  const coreR = Math.max(24, Math.min(92, Math.floor((midH - 22) * 0.45), Math.floor(w * 0.16)));
  const coreY = Math.floor(midTop + (midH - 14) / 2);
  const pulse = 0.55 + 0.12 * Math.sin(tick * 0.08);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = state?.phase === 'result'
    ? (state?.lastResult === 'wrong' ? '#f87171' : '#4ade80')
    : '#c084fc';
  ctx.lineWidth = 3;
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
      ctx.font = `${Math.max(16, Math.floor(coreR * 0.65))}px Courier New, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = symbol.color;
      ctx.fillText(symbol.icon, coreX, coreY + 4);
      ctx.font = 'bold 10px Courier New, monospace';
      ctx.fillText(`${symbol.label} · ${(state.showIndex || 0) + 1}/${state.sequence?.length || 3}`, coreX, coreY + coreR * 0.72);
    }
  } else if (state?.phase === 'input') {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `bold ${short ? 11 : 14}px Courier New, monospace`;
    ctx.fillText('REPEAT THE', coreX, coreY - 4);
    ctx.fillText('SEQUENCE', coreX, coreY + 12);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Courier New, monospace';
    ctx.fillText(`${state.inputIndex}/${state.sequence.length}`, coreX, coreY + Math.min(34, coreR * 0.72));
  } else if (state?.phase === 'result') {
    const broken = state.lastResult === 'wrong';
    ctx.fillStyle = broken ? '#f87171' : '#4ade80';
    ctx.font = `bold ${short ? 11 : 15}px Courier New, monospace`;
    ctx.fillText(broken ? 'BROKEN' : 'CLEARED!', coreX, coreY - 2);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Courier New, monospace';
    ctx.fillText(`${state.cleared}/${state.maxRounds}`, coreX, coreY + 16);
  }

  // Progress dots cleanly below core inside midBottom
  const sequenceLength = state?.sequence?.length || 3;
  const dotY = Math.min(midBottom + 4, coreY + coreR + 12);
  const dotGap = 16;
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

  // Rune buttons
  const active = state?.phase === 'input';
  ctx.fillStyle = 'rgba(7, 10, 18, 0.9)';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  const gap = stage.compact ? 5 : 8;
  const chipW = (panelW - 16 - gap * 3) / 4;
  COMBO_SYMBOLS.forEach((symbol, index) => {
    const chipX = panelX + 8 + index * (chipW + gap);
    const chipY = panelY + 6;
    const chipH = panelH - 12;
    ctx.fillStyle = active ? `${symbol.color}22` : 'rgba(30, 41, 59, 0.35)';
    ctx.fillRect(chipX, chipY, chipW, chipH);
    ctx.strokeStyle = active ? symbol.color : 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(chipX, chipY, chipW, chipH);
    ctx.fillStyle = active ? symbol.color : '#64748b';
    ctx.font = `bold ${stage.compact ? 9 : 10}px Courier New, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`[${symbol.key}] ${symbol.icon} ${symbol.label}`, chipX + chipW / 2, chipY + chipH * 0.58, chipW - 6);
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
  ctx.fillText(hint, w / 2, hintY, panelW);

  if (renderer.layoutBoxes) {
    renderer.layoutBoxes.comboDrill = {
      stage: { x: 0, y: stage.top, width: w, height: stage.height },
      panel: { x: panelX, y: panelY, width: panelW, height: panelH }
    };
  }
}
