// Modular Top-Down Dungeon Room & Minimap renderer.
// Computes all boxes strictly inside `renderer.getStageRect()` so the minimap,
// legend, prompt, and exit buttons never spill behind the care HUD or touch bar.
import { familyForZone } from '../dungeon_families.js';
import { spriteEngine } from '../highres_sprites.js';

const PALETTES = {
  FIRE: { floor: '#1c0a0a', wall: '#450a0a', door: '#f97316', glow: '#fb923c' },
  WATER: { floor: '#051923', wall: '#003554', door: '#00a6fb', glow: '#38bdf8' },
  CYBER: { floor: '#050b14', wall: '#082f49', door: '#00f2fe', glow: '#facc15' },
  VOID: { floor: '#180a29', wall: '#3b0764', door: '#c084fc', glow: '#a78bfa' },
  EARTH: { floor: '#06281e', wall: '#064e3b', door: '#10b981', glow: '#34d399' },
  ASTRAL: { floor: '#1e1033', wall: '#4c1d95', door: '#f472b6', glow: '#c084fc' },
  POISON: { floor: '#101a06', wall: '#365314', door: '#84cc16', glow: '#a3e635' }
};

export function computeDungeonLayout(stage) {
  const x = stage.x;
  const w = stage.width;
  const top = stage.top;
  const bottom = stage.bottom;
  const h = stage.height;
  const compact = stage.compact;
  const landscape = h < 270 && w >= 580;

  if (landscape) {
    const headerH = 26;
    const header = { x, y: top, width: Math.floor(w * 0.56) - 4, height: headerH };
    const resource = { x: header.x + header.width + 6, y: top, width: w - header.width - 6, height: headerH };
    const bodyTop = top + headerH + 6;
    const bodyH = Math.max(80, bottom - bodyTop);
    const sideW = Math.max(180, Math.min(260, Math.floor(w * 0.34)));
    const arenaW = Math.max(200, w - sideW - 10);
    const doorPad = 14;
    const arena = {
      x: x + 12,
      y: bodyTop + doorPad,
      width: Math.max(120, arenaW - 24),
      height: Math.max(72, bodyH - doorPad * 2)
    };
    const panel = { x: x + arenaW + 10, y: bodyTop, width: sideW, height: bodyH };
    const mapW = Math.max(36, Math.min(72, Math.floor(panel.height * 0.42), panel.width - 20));
    const minimap = { x: panel.x + panel.width - mapW - 10, y: panel.y + 8, width: mapW, height: mapW };
    const legendY = minimap.y + mapW + 10;
    const btnH = 24;
    const btnY = panel.y + panel.height - btnH - 6;
    const btnGap = 6;
    const btnW = Math.floor((panel.width - 20 - btnGap) / 2);
    const exitBtn = { x: panel.x + 10, y: btnY, width: btnW, height: btnH };
    const extractBtn = { x: exitBtn.x + btnW + btnGap, y: btnY, width: btnW, height: btnH };
    const textBox = {
      x: panel.x + 10,
      y: panel.y + 8,
      width: Math.max(60, minimap.x - panel.x - 16),
      height: Math.max(36, btnY - panel.y - 12)
    };
    return { mode: 'landscape', stage, header, resource, arena, panel, minimap, legendY, textBox, exitBtn, extractBtn };
  }

  const headerH = h < 360 ? 32 : 38;
  const resourceH = h < 360 ? 22 : 26;
  const header = { x, y: top, width: w, height: headerH };
  const resource = { x, y: header.y + header.height + 4, width: w, height: resourceH };

  const panelH = Math.max(82, Math.min(116, Math.floor(h * 0.25)));
  const panel = { x, y: bottom - panelH, width: w, height: panelH };

  const doorPad = 14;
  const arenaTop = resource.y + resource.height + doorPad;
  const arenaBottom = panel.y - doorPad;
  const marginX = compact ? 10 : Math.min(28, Math.floor(w * 0.03));
  const arena = {
    x: x + marginX,
    y: arenaTop,
    width: Math.max(120, w - marginX * 2),
    height: Math.max(72, arenaBottom - arenaTop)
  };

  // Minimap + 12px legend fit strictly inside `panel`.
  const mapW = Math.max(40, Math.min(panelH - 26, compact ? 66 : 86));
  const minimap = { x: panel.x + panel.width - mapW - 10, y: panel.y + 8, width: mapW, height: mapW };
  const legendY = minimap.y + mapW + 11;

  const textX = panel.x + 12;
  const textW = Math.max(80, minimap.x - textX - 10);
  const textBox = { x: textX, y: panel.y + 8, width: textW, height: panelH - 16 };
  const btnH = Math.min(26, Math.max(22, panelH - 54));
  const btnY = panel.y + panelH - btnH - 6;
  const btnGap = 8;
  const btnW = Math.min(132, Math.max(60, Math.floor((textW - btnGap) / 2)));
  const exitBtn = { x: textX, y: btnY, width: btnW, height: btnH };
  const extractBtn = { x: textX + btnW + btnGap, y: btnY, width: btnW, height: btnH };

  return { mode: 'standard', stage, header, resource, arena, panel, minimap, legendY, textBox, exitBtn, extractBtn };
}

export function renderTopDownDungeon(renderer, pet, map, zone, animFrame = 0, engine = null) {
  const ctx = renderer.ctx;
  const room = map.getCurrentRoom();
  if (!room) return;

  const stage = renderer.getStageRect(6);
  const L = computeDungeonLayout(stage);
  const compact = stage.compact;
  const elem = zone.element || 'EARTH';
  const palette = PALETTES[elem] || { floor: '#0f172a', wall: '#1e293b', door: '#38bdf8', glow: '#38bdf8' };
  const objective = map.getObjective ? map.getObjective() : 'Find the Warden Sigil';
  const torch = Math.max(0, Math.round(engine?.torch ?? 0));
  const maxTorch = engine?.maxTorch || 12;
  const explored = map.getExploredCount?.() || 0;

  renderer.hitboxes.dungeonDoors = [];
  renderer.hitboxes.dungeonEntity = null;
  renderer.hitboxes.dungeonExit = null;
  renderer.hitboxes.dungeonExtract = null;

  // Header
  ctx.fillStyle = 'rgba(7, 10, 18, 0.94)';
  ctx.fillRect(L.header.x, L.header.y, L.header.width, L.header.height);
  ctx.strokeStyle = palette.door;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(L.header.x, L.header.y, L.header.width, L.header.height);

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.glow;
  ctx.font = `bold ${L.mode === 'landscape' ? 11 : 12}px Courier New, monospace`;
  const titleText = compact || L.mode === 'landscape'
    ? `${zone.name.toUpperCase()} · F${map.floorIndex + 1}/${map.totalFloors}`
    : `${zone.name.toUpperCase()}  ·  FLOOR ${map.floorIndex + 1}/${map.totalFloors}`;
  if (L.mode === 'landscape') {
    ctx.fillText(`${titleText} · 🎯 ${objective}`, L.header.x + 10, L.header.y + 17, L.header.width - 20);
  } else {
    ctx.fillText(titleText, L.header.x + 12, L.header.y + 15, L.header.width * 0.64);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px Courier New, monospace';
    ctx.fillText(`🎯 ${objective}`, L.header.x + 12, L.header.y + L.header.height - 6, L.header.width - 24);
    ctx.textAlign = 'right';
    ctx.fillStyle = room.isBoss && !map.sigilFound ? '#f87171' : '#94a3b8';
    ctx.font = 'bold 10px Courier New, monospace';
    ctx.fillText(
      room.isBoss && !map.sigilFound
        ? (compact ? '🔒 SEALED' : '🔒 WARDEN GATE SEALED')
        : (compact ? `${explored}/${map.rooms.size}` : `ROOM ${explored}/${map.rooms.size} EXPLORED`),
      L.header.x + L.header.width - 12,
      L.header.y + 15
    );
  }

  // Resource strip
  ctx.fillStyle = 'rgba(7, 10, 18, 0.84)';
  ctx.fillRect(L.resource.x, L.resource.y, L.resource.width, L.resource.height);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(L.resource.x, L.resource.y, L.resource.width, L.resource.height);

  const resMid = L.resource.y + Math.floor(L.resource.height * 0.66);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 9px Courier New, monospace';
  const lanternLabel = compact || L.mode === 'landscape' ? '🕯️' : '🕯️ LANTERN';
  ctx.fillText(lanternLabel, L.resource.x + 8, resMid);
  const pipX = L.resource.x + (compact || L.mode === 'landscape' ? 26 : 78);
  const pipW = compact || L.mode === 'landscape' ? 5 : 10;
  const pipGap = compact || L.mode === 'landscape' ? 1 : 2;
  for (let i = 0; i < maxTorch; i++) {
    ctx.fillStyle = i < torch ? (torch <= 3 ? '#f87171' : '#fbbf24') : 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(pipX + i * (pipW + pipGap), L.resource.y + 6, pipW, Math.max(8, L.resource.height - 12));
  }
  const shards = engine?.lootCollected?.shards ?? 0;
  const runes = engine?.lootCollected?.runes ?? 0;
  const lootX = pipX + maxTorch * (pipW + pipGap) + 10;
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 10px Courier New, monospace';
  ctx.fillText(`💎${shards} 📜${runes}`, Math.min(lootX, L.resource.x + L.resource.width - 110), resMid);

  const bearing = map.getObjectiveBearing?.() || map.getSigilBearing?.() || null;
  if (bearing) {
    const bearingText = bearing.distance === 0
      ? (map.bossDefeated ? '★ DESCEND' : '★ HERE')
      : (compact || L.mode === 'landscape' ? `★${bearing.distance}${bearing.label}` : `★ ${bearing.distance} ${bearing.label}`);
    ctx.textAlign = 'right';
    ctx.fillStyle = bearing.distance === 0 ? '#4ade80' : '#fbbf24';
    ctx.font = 'bold 9px Courier New, monospace';
    ctx.fillText(bearingText, L.resource.x + L.resource.width - 8, resMid);
    ctx.textAlign = 'left';
  }

  // Arena
  const { x: ax, y: ay, width: aw, height: ah } = L.arena;
  const ab = ay + ah;
  const family = familyForZone(zone);
  ctx.save();
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = family?.palette.floor || palette.floor;
  ctx.fillRect(ax, ay, aw, ah);
  ctx.restore();
  ctx.strokeStyle = family?.palette.wall || palette.wall;
  ctx.lineWidth = 3;
  ctx.strokeRect(ax, ay, aw, ah);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  const tile = 30;
  for (let gx = ax; gx < ax + aw; gx += tile) {
    ctx.beginPath(); ctx.moveTo(gx, ay); ctx.lineTo(gx, ab); ctx.stroke();
  }
  for (let gy = ay; gy < ab; gy += tile) {
    ctx.beginPath(); ctx.moveTo(ax, gy); ctx.lineTo(ax + aw, gy); ctx.stroke();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = room.color || palette.glow;
  ctx.font = 'bold 10px Courier New, monospace';
  ctx.fillText(`${room.icon || '🏛️'} ${room.name.toUpperCase()}`, ax + 10, ay + 16, aw - 20);

  // Doors
  const doorSize = compact ? 34 : 44;
  const addDoor = (dir, dx, dy, dw, dh, align) => {
    ctx.fillStyle = palette.door;
    ctx.fillRect(dx, dy, dw, dh);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Courier New, monospace';
    ctx.textAlign = align;
    if (dir === 'N') ctx.fillText('▲ [N]', dx + dw / 2, dy - 3);
    if (dir === 'S') ctx.fillText('▼ [S]', dx + dw / 2, dy + dh + 11);
    if (dir === 'W') ctx.fillText('◀', dx - 4, dy + dh / 2 + 4);
    if (dir === 'E') ctx.fillText('▶', dx + dw + 4, dy + dh / 2 + 4);
    const hitW = Math.max(dw + 24, 48);
    const hitH = Math.max(dh + 24, 48);
    renderer.hitboxes.dungeonDoors.push({
      dir,
      x: dx - (hitW - dw) / 2,
      y: dy - (hitH - dh) / 2,
      width: hitW,
      height: hitH
    });
  };
  if (room.doors.N) addDoor('N', ax + aw * 0.5 - doorSize / 2, ay - 3, doorSize, 6, 'center');
  if (room.doors.S) addDoor('S', ax + aw * 0.5 - doorSize / 2, ab - 3, doorSize, 6, 'center');
  if (room.doors.W) addDoor('W', ax - 3, ay + ah * 0.5 - doorSize / 2, 6, doorSize, 'right');
  if (room.doors.E) addDoor('E', ax + aw - 3, ay + ah * 0.5 - doorSize / 2, 6, doorSize, 'left');

  // Companion & Room Entity
  const petSize = Math.max(38, Math.min(compact ? 64 : 88, Math.floor(ah * 0.46)));
  const petX = ax + aw * 0.24 - petSize / 2;
  const petY = ay + ah * 0.54 - petSize / 2;
  const sprite = spriteEngine.getSprite(pet.speciesId, animFrame, pet.species.element);
  ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, petX, petY, petSize, petSize);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(petX + petSize / 2, petY + petSize - 2, petSize * 0.35, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (room.entity && !room.isCleared) {
    const ent = room.entity;
    const entSize = Math.max(40, Math.min(compact ? 68 : 92, Math.floor(ah * 0.48)));
    const entX = ax + aw * 0.70 - entSize / 2;
    const entY = ay + ah * 0.54 - entSize / 2;

    if (ent.type === 'battle' || ent.type === 'boss') {
      const rival = spriteEngine.getSprite(ent.speciesKey || 'pyrodrake', animFrame, elem);
      ctx.drawImage(rival, 0, 0, rival.width, rival.height, entX, entY, entSize, entSize);
    } else {
      ctx.font = `bold ${Math.floor(entSize * 0.55)}px Courier New, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(ent.icon, entX + entSize / 2, entY + entSize * 0.72);
    }

    const isElite = Boolean(ent.isElite);
    const locked = ent.type === 'boss' && !map.sigilFound;
    const badgeText = locked ? '🔒 SEALED — SIGIL REQUIRED' : isElite ? '💀 ELITE — TAP TO ENGAGE' : 'TAP TO ENGAGE';
    const badgeW = Math.min(aw * 0.62, locked || isElite ? 210 : 156);
    const badgeX = Math.max(ax + 6, Math.min(ax + aw - badgeW - 6, entX + entSize / 2 - badgeW / 2));
    let badgeY = entY - 24;
    if (badgeY < ay + 18) badgeY = Math.min(ab - 22, entY + entSize + 4);

    if (isElite) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(entX + entSize / 2, entY + entSize / 2, entSize * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = locked ? 'rgba(127, 29, 29, 0.92)' : isElite ? 'rgba(76, 5, 25, 0.94)' : 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(badgeX, badgeY, badgeW, 20);
    ctx.strokeStyle = locked ? '#f87171' : isElite ? '#fb7185' : '#fde047';
    ctx.lineWidth = 1;
    ctx.strokeRect(badgeX, badgeY, badgeW, 20);
    ctx.fillStyle = locked || isElite ? '#fecdd3' : '#fde047';
    ctx.font = 'bold 9px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + 13, badgeW - 8);

    renderer.hitboxes.dungeonEntity = { x: entX - 14, y: entY - 26, width: entSize + 28, height: entSize + 34, entity: ent };
  } else if (room.isBoss && map.bossDefeated) {
    const portalSize = Math.min(compact ? 84 : 120, ah * 0.56);
    const portalX = ax + aw * 0.70 - portalSize / 2;
    const portalY = ay + ah * 0.52 - portalSize / 2;
    const pulse = 0.55 + 0.25 * Math.sin((renderer.animationTick || 0) * 0.08);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(portalX + portalSize / 2, portalY + portalSize / 2, portalSize * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(portalX + portalSize / 2, portalY + portalSize / 2, portalSize * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 11px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🪜 DESCENT OPEN', portalX + portalSize / 2, portalY + portalSize / 2 + 4);
  } else if (room.isCleared && room.type !== 'spawn') {
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 11px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✨ ROOM CLEARED', ax + aw * 0.70, ay + ah * 0.52);
  }

  // Command + Minimap panel
  ctx.fillStyle = 'rgba(7, 10, 18, 0.92)';
  ctx.fillRect(L.panel.x, L.panel.y, L.panel.width, L.panel.height);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(L.panel.x, L.panel.y, L.panel.width, L.panel.height);

  let prompt = renderer.touchMode || compact
    ? 'TAP A DOOR OR D-PAD · TAP OBJECT TO INTERACT'
    : 'WASD / ARROWS TO MOVE  ·  [E] INTERACT';
  let promptColor = '#e2e8f0';
  if (room.isBoss && !map.sigilFound) {
    prompt = '🔒 WARDEN GATE SEALED — FIND THE SIGIL';
    promptColor = '#f87171';
  } else if (room.isBoss && map.bossDefeated) {
    prompt = 'GUARDIAN DEFEATED — CHOOSE EXIT';
    promptColor = '#4ade80';
  } else if (room.entity && !room.isCleared) {
    prompt = `TAP ${room.entity.name.toUpperCase()} OR [E]`;
    promptColor = '#fde047';
  } else if (room.isCleared && room.type !== 'spawn') {
    prompt = map.sigilFound ? 'ROOM CLEARED — HEAD TO GUARDIAN' : 'ROOM CLEARED — FIND THE SIGIL';
    promptColor = '#4ade80';
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = promptColor;
  ctx.font = 'bold 10px Courier New, monospace';
  ctx.fillText(prompt, L.textBox.x, L.textBox.y + 14, L.textBox.width);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '9px Courier New, monospace';
  const bearingHint = bearing && bearing.distance > 0
    ? ` · ★ ${bearing.distance} ${bearing.label}`
    : bearing && bearing.distance === 0 ? ' · ★ Here' : '';
  const subline = room.isBoss && map.bossDefeated
    ? 'Descend deeper or extract with your haul.'
    : `${objective}${map.sigilFound ? ' · Unsealed' : ' · Sealed'}${bearingHint}`;
  ctx.fillText(subline, L.textBox.x, L.textBox.y + 30, L.textBox.width);

  if (room.isBoss && map.bossDefeated) {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.fillRect(L.exitBtn.x, L.exitBtn.y, L.exitBtn.width, L.exitBtn.height);
    ctx.strokeStyle = '#4ade80';
    ctx.strokeRect(L.exitBtn.x, L.exitBtn.y, L.exitBtn.width, L.exitBtn.height);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 9px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🪜 DESCEND [B]', L.exitBtn.x + L.exitBtn.width / 2, L.exitBtn.y + L.exitBtn.height * 0.68, L.exitBtn.width - 6);
    renderer.hitboxes.dungeonExit = { ...L.exitBtn };

    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fillRect(L.extractBtn.x, L.extractBtn.y, L.extractBtn.width, L.extractBtn.height);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(L.extractBtn.x, L.extractBtn.y, L.extractBtn.width, L.extractBtn.height);
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('🏆 EXTRACT [X]', L.extractBtn.x + L.extractBtn.width / 2, L.extractBtn.y + L.extractBtn.height * 0.68, L.extractBtn.width - 6);
    renderer.hitboxes.dungeonExtract = { ...L.extractBtn };
  }

  // Minimap strictly inside panel
  const { x: mapX, y: mapY, width: mapW } = L.minimap;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
  ctx.fillRect(mapX, mapY, mapW, mapW);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.strokeRect(mapX, mapY, mapW, mapW);
  const cellW = mapW / map.gridWidth;
  const cellH = mapW / map.gridHeight;
  for (let gy = 0; gy < map.gridHeight; gy++) {
    for (let gx = 0; gx < map.gridWidth; gx++) {
      const r = map.getRoom(gx, gy);
      if (!r) continue;
      const rx = mapX + gx * cellW + 1.5;
      const ry = mapY + gy * cellH + 1.5;
      if (!r.isExplored) ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
      else if (gx === map.playerX && gy === map.playerY) ctx.fillStyle = '#00f2fe';
      else if (r.isCleared) ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
      else ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.fillRect(rx, ry, Math.max(2, cellW - 3), Math.max(2, cellH - 3));
      if (r.isSigil && r.isExplored) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = `bold ${Math.max(7, cellW * 0.5)}px Courier New, monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('★', rx + (cellW - 3) / 2, ry + (cellH - 3) / 2 + 3);
      }
      if (r.isBoss && r.isExplored) {
        ctx.fillStyle = '#f87171';
        ctx.font = `bold ${Math.max(7, cellW * 0.5)}px Courier New, monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('♛', rx + (cellW - 3) / 2, ry + (cellH - 3) / 2 + 3);
      }
    }
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '8px Courier New, monospace';
  ctx.fillText('★ SIGIL ♛ BOSS', mapX, L.legendY, mapW + 8);

  if (renderer.layoutBoxes) {
    renderer.layoutBoxes.dungeon = {
      mode: L.mode,
      stage: { x: 0, y: stage.top, width: renderer.width, height: stage.height },
      header: L.header,
      resource: L.resource,
      arena: L.arena,
      panel: L.panel,
      minimap: L.minimap,
      legend: { x: mapX, y: L.legendY - 8, width: mapW, height: 10 },
      exitBtn: room.isBoss && map.bossDefeated ? L.exitBtn : null,
      extractBtn: room.isBoss && map.bossDefeated ? L.extractBtn : null
    };
  }
}
