import { drawKeepsakes } from './render/keepsakes.js';
import { dailyProgress } from './ui/nursery_progress.js';
import { drawSanctuary } from './render/sanctuary.js';
import { familyForZone } from './dungeon_families.js';
import { spriteEngine } from './highres_sprites.js';
import { SPRITES } from './sprites.js';
import { ELEMENTS } from './creatures.js';
import { renderBattleScene, renderGuardDrillScene } from './render/combat.js';
import { preloadZoneArt, renderZoneBackground } from './render/zone_background.js';
import { wrapLines, fitLines } from './render/text.js';
import { renderComboDrillScene } from './render/combo_drill.js';
import {
  renderElementBackground as drawElementBackground,
  renderHabitatPlatform as drawHabitatPlatform,
  renderVignette as drawVignette
} from './render/habitat.js';
export class LCDRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.width = canvas.width;
    this.height = canvas.height;
    this.animationTick = 0;
    this.touchMode = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    this.zoneArt = preloadZoneArt();
    this.safeTop = 0;
    this.safeBottom = 0;
    // Interactive clickable bounding boxes cached per frame
    this.hitboxes = {
      pet: null,
      poop: [],
      menuItems: [],
      battleP1: null,
      battleP2: null,
      battleAttackBtn: null,
      battleSpecialBtn: null,
      battleGuardBtn: null,
      battleFleeBtn: null,
      evoBranches: [],
      evoActionBtn: null,
      statusTabs: [],
      hubCards: []
    };
    // Ambient floating love heart particles
    this.petHearts = [];
    // Ambient floating Zzz sleep bubbles
    this.sleepBubbles = [];
    // Active personality quirk emote bubble state
    this.activeQuirk = null;
    // Screen Shake juice parameters
    this.shakeAmount = 0;
    this.shakeDuration = 0;
    this.shakeStartTime = 0;
    // Habitat dynamic rain & star particles
    this.rainDrops = [];
    for (let i = 0; i < 40; i++) {
      this.rainDrops.push({ x: Math.random() * 800, y: Math.random() * 600, len: 12 + Math.random() * 14, speed: 6 + Math.random() * 6 });
    }
  }

  triggerShake(amount = 6, durationMs = 250) {
    this.shakeAmount = amount;
    this.shakeDuration = durationMs;
    this.shakeStartTime = Date.now();
  }

  resize(w, h) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.width = w;
    this.height = h;
    this.ctx.imageSmoothingEnabled = false;
  }

  clear() {
    this.ctx.imageSmoothingEnabled = false;

    // Reset context transform before clearing
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Evaluate active screen shake
    if (this.shakeAmount > 0) {
      const elapsed = Date.now() - this.shakeStartTime;
      if (elapsed < this.shakeDuration) {
        const decay = 1 - (elapsed / this.shakeDuration);
        const offsetX = (Math.random() - 0.5) * 2 * this.shakeAmount * decay;
        const offsetY = (Math.random() - 0.5) * 2 * this.shakeAmount * decay;
        this.ctx.translate(offsetX, offsetY);
      } else {
        this.shakeAmount = 0;
      }
    }

    const grad = this.ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#07090e');
    grad.addColorStop(1, '#020408');
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.hitboxes.poop = [];
    this.hitboxes.menuItems = [];
    this.hitboxes.evoBranches = [];
    this.hitboxes.evoActionBtn = null;
    this.hitboxes.statusTabs = [];
    this.hitboxes.hubCards = [];
  }

  drawUtility16(matrix16, startX, startY, scale = 2, color = '#f8fafc') {
    if (!matrix16) return;
    this.ctx.fillStyle = color;
    for (let r = 0; r < 16; r++) {
      const row = matrix16[r];
      for (let c = 0; c < 16; c++) {
        if (row && row[c] === '1') {
          this.ctx.fillRect(startX + c * scale, startY + r * scale, scale, scale);
        }
      }
    }
  }

  addPetHeart(x, y) {
    this.petHearts.push({
      x: x + (Math.random() * 20 - 10),
      y: y,
      alpha: 1.0,
      scale: 1.0,
      vy: -1.8
    });
  }

  renderPetHearts() {
    for (let i = this.petHearts.length - 1; i >= 0; i--) {
      const h = this.petHearts[i];
      h.y += h.vy;
      h.alpha -= 0.025;
      h.scale += 0.01;

      if (h.alpha <= 0) {
        this.petHearts.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, h.alpha);
      this.ctx.fillStyle = '#ff3366';
      this.ctx.font = 'bold 22px Courier New, monospace';
      this.ctx.fillText('\u2764\ufe0f', h.x, h.y);
      this.ctx.restore();
    }
  }

  renderElementBackground(elementName) {
    drawElementBackground(this.ctx, this.width, this.height, this.animationTick, elementName);
  }

  renderPet(pet, animFrame = 0, offsetX = 0, offsetY = 0) {
    const elemName = pet.species.element;
    const drawSize = 64 * Math.max(1, Math.floor(Math.min(352, this.width * 0.58, this.height * 0.4) / 64)); // integer multiple of the 64px native sprite (32px legacy sprites scale 2x per step)
    if (pet.isSleeping) {
      const side = { lamp: 1, plant: -1 }[pet.habits?.spot] || 0;
      offsetX = side * Math.min(this.width * 0.27, (this.width - drawSize) / 2 - 10);
    }
    const cx = Math.round((this.width - drawSize) / 2 + offsetX);
    const cy = Math.round(this.height * 0.51 - drawSize / 2 + offsetY);
    drawSanctuary(this, pet, Math.round(cy - offsetY + drawSize * 0.77));

    this.hitboxes.pet = { x: cx, y: cy, width: drawSize, height: drawSize };

    // Habitat pedestal / elemental holo-platform under the companion.
    this.renderHabitatPlatform(cx, cy, drawSize, elemName);

    // MORTAL PENALTY DISPLAY: If pet is dead, render Memorial Tombstone
    if (pet.isDead) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      this.ctx.beginPath();
      this.ctx.ellipse(this.width / 2 + offsetX, cy + drawSize - 4, drawSize * 0.38, 14, 0, 0, Math.PI * 2);
      this.ctx.fill();

      // Draw Tombstone
      const tombScale = Math.floor(drawSize / 16);
      const tx = Math.floor((this.width - 16 * tombScale) / 2) + offsetX;
      const ty = cy + Math.floor((drawSize - 16 * tombScale) / 2);
      this.drawUtility16(SPRITES.tombstone, tx, ty, tombScale, '#94a3b8');

      // Epitaph Banner
      this.ctx.fillStyle = '#ef4444';
      this.ctx.font = 'bold 15px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('\u271d IN MEMORIAM \u271d', this.width * 0.5, cy - 24);
      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.font = '12px Courier New, monospace';
      this.ctx.fillText(`${pet.name} (${pet.species.name})`, this.width * 0.5, cy - 6);
      this.ctx.fillStyle = '#f87171';
      this.ctx.font = '11px Courier New, monospace';
      this.ctx.fillText(`Cause: ${pet.deathReason || 'Neglect & Starvation'}`, this.width * 0.5, cy + drawSize + 22);
      this.ctx.fillStyle = '#38bdf8';
      this.ctx.fillText('Tap [\u2795 NEW EGG] to rebirth in Sanctuary', this.width * 0.5, cy + drawSize + 40);
      this.renderVignette();
      return;
    }

    // Get sprite with elemental glow aura
    const spriteCanvas = spriteEngine.getSprite(pet.speciesId, animFrame, elemName);

    // Drop shadow
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    this.ctx.beginPath();
    this.ctx.ellipse(this.width / 2 + offsetX, cy + drawSize - 4, drawSize * 0.38, 14, 0, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, cx, cy, drawSize, drawSize);
    this.hitboxes.find = null;
    drawKeepsakes(this, pet, Math.round(cy - offsetY + drawSize * 0.77), drawSize, animFrame);

    // Poop / Sickness status
    if (pet.poopCount > 0) {
      for (let i = 0; i < pet.poopCount; i++) {
        const px = this.width - 60 - (i * 36);
        const py = this.height * 0.65;
        const scale = 2.4;
        this.hitboxes.poop.push({ x: px, y: py, width: 16 * scale, height: 16 * scale });
        this.drawUtility16(SPRITES.poop, px, py, scale, '#f59e0b');
      }
    }
    if (pet.isSick) {
      this.drawUtility16(SPRITES.skull, 30, this.height * 0.35, 2.5, '#ef4444');
    }
    if (pet.isSleeping) {
      this.drawUtility16(SPRITES.sleep, cx + drawSize + 10, cy - 20, 2.5, '#38bdf8');
    }

    this.renderPetHearts();
    this.renderVignette();
  }

  // Elemental holo-pedestal: concentric rings, rune ticks and a soft glow.
  renderHabitatPlatform(cx, cy, drawSize, elemName) {
    drawHabitatPlatform(this.ctx, this.animationTick, cx, cy, drawSize, elemName);
  }


  renderVignette() {
    drawVignette(this.ctx, this.width, this.height);
  }

  // FULLSCREEN BATTLE ARENA
  renderBattleScene(p1, p2, p1Action = 'idle', p2Action = 'idle', effect = null, zoneElement = null, engine = null) {
    renderBattleScene(this, p1, p2, p1Action, p2Action, effect, zoneElement, engine);
  }

  // FULLSCREEN TRAINING DRILL
  renderTrainingScene(pet, punchPhase = 0) {
    this.clear();
    this.renderElementBackground('EARTH');

    const animFrame = punchPhase > 0 ? 1 : 0;
    const petSprite = spriteEngine.getSprite(pet.speciesId, animFrame, pet.species.element);
    const size = Math.min(160, Math.floor(this.height * 0.35));

    const petX = Math.floor(this.width * 0.3) + (punchPhase > 0 ? 30 : 0);
    const petY = Math.floor(this.height * 0.5) - Math.floor(size / 2);

    this.ctx.drawImage(petSprite, 0, 0, petSprite.width, petSprite.height, petX, petY, size, size);

    const bagX = Math.floor(this.width * 0.65);
    const bagY = petY - 20;

    this.ctx.fillStyle = '#1e293b';
    this.ctx.fillRect(bagX + 18, 0, 8, bagY);

    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(bagX, bagY, 44, size + 10);
    this.ctx.strokeStyle = '#d97706';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(bagX, bagY, 44, size + 10);

    if (punchPhase === 2) {
      this.drawUtility16(SPRITES.energyBlast, bagX - 15, bagY + 40, 2.5, '#ffb703');
    }
  }


  renderGuardDrillScene(pet, state) {
    renderGuardDrillScene(this, pet, state);
  }

  renderComboDrillScene(pet, state) {
    renderComboDrillScene(this, pet, state);
  }

  // TOP-DOWN PROCEDURAL DUNGEON ROOM & MINIMAP RENDERER
  renderTopDownDungeon(pet, map, zone, animFrame = 0, engine = null) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const room = map.getCurrentRoom();
    if (!room) return;

    const compact = w < 620;
    const elem = zone.element || 'EARTH';
    const palette = {
      FIRE: { floor: '#1c0a0a', wall: '#450a0a', door: '#f97316', glow: '#fb923c' },
      WATER: { floor: '#051923', wall: '#003554', door: '#00a6fb', glow: '#38bdf8' },
      CYBER: { floor: '#050b14', wall: '#082f49', door: '#00f2fe', glow: '#facc15' },
      VOID: { floor: '#180a29', wall: '#3b0764', door: '#c084fc', glow: '#a78bfa' },
      EARTH: { floor: '#06281e', wall: '#064e3b', door: '#10b981', glow: '#34d399' },
      ASTRAL: { floor: '#1e1033', wall: '#4c1d95', door: '#f472b6', glow: '#c084fc' },
      POISON: { floor: '#101a06', wall: '#365314', door: '#84cc16', glow: '#a3e635' }
    }[elem] || { floor: '#0f172a', wall: '#1e293b', door: '#38bdf8', glow: '#38bdf8' };

    const objective = map.getObjective ? map.getObjective() : 'Find the Warden Sigil';
    const torch = Math.max(0, Math.round(engine?.torch ?? 0));
    const maxTorch = engine?.maxTorch || 12;

    this.hitboxes.dungeonDoors = [];
    this.hitboxes.dungeonEntity = null;
    this.hitboxes.dungeonExit = null;
    this.hitboxes.dungeonExtract = null;

    // Header: zone, floor, objective. Start below the DOM status bar.
    const headerY = Math.max(12, (this.safeTop || 0) + 8);
    ctx.fillStyle = 'rgba(7, 10, 18, 0.94)';
    ctx.fillRect(12, headerY, w - 24, 40);
    ctx.strokeStyle = palette.door;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, headerY, w - 24, 40);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.glow;
    ctx.font = 'bold 13px Courier New, monospace';
    ctx.fillText(
      compact
        ? `${zone.name.toUpperCase()} · F${map.floorIndex + 1}/${map.totalFloors}`
        : `${zone.name.toUpperCase()}  ·  FLOOR ${map.floorIndex + 1}/${map.totalFloors}`,
      26,
      headerY + 17
    );

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px Courier New, monospace';
    ctx.fillText(`🎯 ${objective}`, 26, headerY + 32);

    ctx.textAlign = 'right';
    ctx.fillStyle = room.isBoss && !map.sigilFound ? '#f87171' : '#94a3b8';
    ctx.font = 'bold 10px Courier New, monospace';
    const explored = map.getExploredCount?.() || 0;
    ctx.fillText(
      room.isBoss && !map.sigilFound
        ? (compact ? '🔒 SEALED' : '🔒 WARDEN GATE SEALED')
        : (compact ? `${explored}/${map.rooms.size}` : `ROOM ${explored}/${map.rooms.size} EXPLORED`),
      w - 26,
      headerY + 17
    );

    // Resource strip: torch pips, loot, explored.
    const resY = headerY + 46;
    ctx.fillStyle = 'rgba(7, 10, 18, 0.82)';
    ctx.fillRect(12, resY, w - 24, 26);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(12, resY, w - 24, 26);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 9px Courier New, monospace';
    ctx.fillText('🕯️ LANTERN', 24, resY + 16);
    const pipX = 96;
    const pipW = compact ? 6 : 11;
    for (let i = 0; i < maxTorch; i++) {
      const lit = i < torch;
      ctx.fillStyle = lit ? (torch <= 3 ? '#f87171' : '#fbbf24') : 'rgba(148, 163, 184, 0.22)';
      ctx.fillRect(pipX + i * (pipW + (compact ? 1 : 2)), resY + 7, pipW, 12);
    }
    const shards = engine?.lootCollected?.shards ?? 0;
    const runes = engine?.lootCollected?.runes ?? 0;
    const lootX = compact ? 186 : 250;
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 10px Courier New, monospace';
    ctx.fillText(
      compact ? `💎${shards} 📜${runes}` : `💎 ${shards}   📜 ${runes}`,
      Math.min(lootX, w - 130),
      resY + 16
    );

    const bearing = map.getObjectiveBearing?.() || map.getSigilBearing?.() || null;
    if (bearing) {
      const bearingText = bearing.distance === 0
        ? (map.bossDefeated ? '★ DESCEND' : '★ HERE')
        : (compact ? `★${bearing.distance}${bearing.label}` : `★ ${bearing.distance} ${bearing.label}`);
      ctx.textAlign = 'right';
      ctx.fillStyle = bearing.distance === 0 ? '#4ade80' : '#fbbf24';
      ctx.font = 'bold 9px Courier New, monospace';
      ctx.fillText(bearingText, w - 24, resY + 16);
      ctx.textAlign = 'left';
    }

    // Arena.
    const marginX = compact ? 14 : Math.min(34, w * 0.04);
    const arenaY = resY + 34;
    const arenaW = w - marginX * 2;
    const usableH = h - (this.safeBottom || 0);
    const arenaH = Math.max(110, Math.min(usableH * 0.46, compact ? 330 : 390, (usableH - arenaY - 24) * 0.66));
    const arenaBottom = arenaY + arenaH;

    const family = familyForZone(zone);
    ctx.save();
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = family?.palette.floor || palette.floor;
    ctx.fillRect(marginX, arenaY, arenaW, arenaH);
    ctx.restore();
    ctx.strokeStyle = family?.palette.wall || palette.wall;
    ctx.lineWidth = 4;
    ctx.strokeRect(marginX, arenaY, arenaW, arenaH);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    const tile = 30;
    for (let gx = marginX; gx < marginX + arenaW; gx += tile) {
      ctx.beginPath(); ctx.moveTo(gx, arenaY); ctx.lineTo(gx, arenaBottom); ctx.stroke();
    }
    for (let gy = arenaY; gy < arenaBottom; gy += tile) {
      ctx.beginPath(); ctx.moveTo(marginX, gy); ctx.lineTo(marginX + arenaW, gy); ctx.stroke();
    }

    // Room label.
    ctx.textAlign = 'left';
    ctx.fillStyle = room.color || palette.glow;
    ctx.font = 'bold 11px Courier New, monospace';
    ctx.fillText(`${room.icon || '🏛️'} ${room.name.toUpperCase()}`, marginX + 14, arenaY + 20);

    // Doors.
    const doorSize = compact ? 38 : 46;
    const addDoor = (dir, x, y, width, height, label, align) => {
      ctx.fillStyle = palette.door;
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Courier New, monospace';
      ctx.textAlign = align;
      if (dir === 'N') ctx.fillText('▲ [N]', x + width / 2, y - 5);
      if (dir === 'S') ctx.fillText('▼ [S]', x + width / 2, y + height + 16);
      if (dir === 'W') ctx.fillText('◀ [W]', x - 5, y + height / 2 + 4);
      if (dir === 'E') ctx.fillText('[E] ▶', x + width + 5, y + height / 2 + 4);
      // Touch targets must be at least 48px even when the drawn door is 8px.
      const padX = this.touchMode || this.width < 620 ? 20 : 12;
      const padY = this.touchMode || this.width < 620 ? 20 : 14;
      const hitW = Math.max(width + padX * 2, 48);
      const hitH = Math.max(height + padY * 2, 48);
      this.hitboxes.dungeonDoors.push({
        dir,
        x: x - (hitW - width) / 2,
        y: y - (hitH - height) / 2,
        width: hitW,
        height: hitH
      });
    };
    if (room.doors.N) addDoor('N', marginX + arenaW * 0.5 - doorSize / 2, arenaY - 4, doorSize, 8, 'N', 'center');
    if (room.doors.S) addDoor('S', marginX + arenaW * 0.5 - doorSize / 2, arenaBottom - 4, doorSize, 8, 'S', 'center');
    if (room.doors.W) addDoor('W', marginX - 4, arenaY + arenaH * 0.5 - doorSize / 2, 8, doorSize, 'W', 'right');
    if (room.doors.E) addDoor('E', marginX + arenaW - 4, arenaY + arenaH * 0.5 - doorSize / 2, 8, doorSize, 'E', 'left');

    // Companion and interactable prop.
    const petSize = Math.min(compact ? 66 : 92, Math.floor(arenaH * 0.42));
    const petX = marginX + arenaW * 0.24 - petSize / 2;
    const petY = arenaY + arenaH * 0.52 - petSize / 2;
    const sprite = spriteEngine.getSprite(pet.speciesId, animFrame, pet.species.element);
    ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, petX, petY, petSize, petSize);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(petX + petSize / 2, petY + petSize - 2, petSize * 0.35, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (room.entity && !room.isCleared) {
      const ent = room.entity;
      const entSize = Math.min(compact ? 70 : 96, Math.floor(arenaH * 0.44));
      const entX = marginX + arenaW * 0.70 - entSize / 2;
      const entY = arenaY + arenaH * 0.52 - entSize / 2;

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
      const badgeText = locked
        ? '🔒 SEALED — SIGIL REQUIRED'
        : isElite
          ? '💀 ELITE — TAP TO ENGAGE'
          : 'TAP TO ENGAGE';
      const badgeW = locked || isElite ? Math.min(arenaW * 0.7, 230) : Math.min(arenaW * 0.58, 170);
      const badgeX = entX + entSize / 2 - badgeW / 2;
      let badgeY = entY - 30;
      if (badgeY < arenaY + 24) badgeY = Math.min(arenaY + arenaH - 26, entY + entSize + 6);

      if (isElite) {
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(entX + entSize / 2, entY + entSize / 2, entSize * 0.62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = locked ? 'rgba(127, 29, 29, 0.92)' : isElite ? 'rgba(76, 5, 25, 0.94)' : 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(badgeX, badgeY, badgeW, 22);
      ctx.strokeStyle = locked ? '#f87171' : isElite ? '#fb7185' : '#fde047';
      ctx.lineWidth = 1;
      ctx.strokeRect(badgeX, badgeY, badgeW, 22);
      ctx.fillStyle = locked || isElite ? '#fecdd3' : '#fde047';
      ctx.font = 'bold 9px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + 15);

      this.hitboxes.dungeonEntity = { x: entX - 16, y: entY - 34, width: entSize + 32, height: entSize + 42, entity: ent };
    } else if (room.isBoss && map.bossDefeated) {
      const portalX = marginX + arenaW * 0.66;
      const portalY = arenaY + arenaH * 0.32;
      const portalSize = Math.min(compact ? 100 : 150, arenaH * 0.45);
      const pulse = 0.55 + 0.25 * Math.sin((this.animationTick || 0) * 0.08);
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
      ctx.font = 'bold 12px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🪜 DESCENT OPEN', portalX + portalSize / 2, portalY + portalSize / 2 + 4);
    } else if (room.isCleared && room.type !== 'spawn') {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 12px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('✨ ROOM CLEARED', marginX + arenaW * 0.70, arenaY + arenaH * 0.52);
    }

    // Bottom command panel.
    const panelY = arenaBottom + 12;
    const panelH = Math.max(56, Math.min(104, usableH - panelY - 8));
    const panelX = marginX;
    const panelW = arenaW;
    ctx.fillStyle = 'rgba(7, 10, 18, 0.92)';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    const mapW = compact ? 74 : 108;
    const mapX = panelX + panelW - mapW - 12;
    const mapY = panelY + 10;
    const textW = panelW - mapW - 34;

    let prompt = this.touchMode || compact
      ? 'TAP A DOOR TO MOVE  ·  TAP AN OBJECT TO INTERACT'
      : 'WASD / ARROWS TO MOVE  ·  [E] INTERACT';
    let promptColor = '#e2e8f0';
    if (room.isBoss && !map.sigilFound) {
      prompt = '🔒 WARDEN GATE SEALED — FIND THE WARDEN SIGIL';
      promptColor = '#f87171';
    } else if (room.isBoss && map.bossDefeated) {
      prompt = 'GUARDIAN DEFEATED — CHOOSE YOUR EXIT';
      promptColor = '#4ade80';
    } else if (room.entity && !room.isCleared) {
      prompt = `TAP ${room.entity.name.toUpperCase()} OR [E] TO INTERACT`;
      promptColor = '#fde047';
    } else if (room.isCleared && room.type !== 'spawn') {
      prompt = map.sigilFound
        ? 'ROOM CLEARED — HEAD TO THE WARDEN GATE'
        : 'ROOM CLEARED — MOVE ON TO FIND THE SIGIL';
      promptColor = '#4ade80';
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = promptColor;
    ctx.font = 'bold 11px Courier New, monospace';
    ctx.fillText(prompt, panelX + 14, panelY + 24, textW);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px Courier New, monospace';
    const bearingHint = bearing && bearing.distance > 0
      ? `  ·  ★ ${bearing.distance} ${bearing.label}`
      : bearing && bearing.distance === 0
        ? '  ·  ★ Objective room'
        : '';
    const subline = room.isBoss && map.bossDefeated
      ? 'Descend deeper for more loot, or extract now with everything you have.'
      : 'Objective: ' + objective + (map.sigilFound ? '  ·  Gate unsealed' : '  ·  The gate is sealed') + bearingHint;
    ctx.fillText(subline, panelX + 14, panelY + 42, textW);

    if (room.isBoss && map.bossDefeated) {
      const btnW = Math.min(132, (textW - 10) / 2);
      const btnH = 28;
      const by = panelY + 54;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.fillRect(panelX + 14, by, btnW, btnH);
      ctx.strokeStyle = '#4ade80';
      ctx.strokeRect(panelX + 14, by, btnW, btnH);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = 'bold 10px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🪜 DESCEND [B]', panelX + 14 + btnW / 2, by + 18);
      this.hitboxes.dungeonExit = { x: panelX + 14, y: by, width: btnW, height: btnH };

      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fillRect(panelX + 24 + btnW, by, btnW, btnH);
      ctx.strokeStyle = '#38bdf8';
      ctx.strokeRect(panelX + 24 + btnW, by, btnW, btnH);
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('🏆 EXTRACT [X]', panelX + 24 + btnW + btnW / 2, by + 18);
      this.hitboxes.dungeonExtract = { x: panelX + 24 + btnW, y: by, width: btnW, height: btnH };
    }

    // Minimap with fog, sigil and guardian markers.
    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
    ctx.fillRect(mapX, mapY, mapW, mapW);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.strokeRect(mapX, mapY, mapW, mapW);
    const cellW = mapW / map.gridWidth;
    const cellH = mapW / map.gridHeight;
    for (let gy = 0; gy < map.gridHeight; gy++) {
      for (let gx = 0; gx < map.gridWidth; gx++) {
        const r = map.getRoom(gx, gy);
        if (!r) continue;
        const rx = mapX + gx * cellW + 2;
        const ry = mapY + gy * cellH + 2;
        if (!r.isExplored) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
        } else if (gx === map.playerX && gy === map.playerY) {
          ctx.fillStyle = '#00f2fe';
        } else if (r.isCleared) {
          ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
        } else {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
        }
        ctx.fillRect(rx, ry, cellW - 4, cellH - 4);
        if (r.isSigil && r.isExplored) {
          ctx.fillStyle = '#fbbf24';
          ctx.font = `bold ${Math.max(8, cellW * 0.5)}px Courier New, monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('★', rx + cellW / 2 - 1, ry + cellH / 2 + 3);
        }
        if (r.isBoss && r.isExplored) {
          ctx.fillStyle = '#f87171';
          ctx.font = `bold ${Math.max(8, cellW * 0.5)}px Courier New, monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('♛', rx + cellW / 2 - 1, ry + cellH / 2 + 3);
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = '8px Courier New, monospace';
    ctx.fillText('★ SIGIL  ♛ GUARDIAN', mapX, mapY + mapW + 12);
  }

  // FULLSCREEN ROGUE-LITE EXPEDITION (FLOOR PROGRESSION, TIMING BAR & NODE CHOICES)
  renderExpeditionScene(pet, zone, logText = '', animFrame = 0, isWalking = false, expeditionEngine = null) {
    this.clear();
    renderZoneBackground(this, zone);

    const isEgg = pet.species.stageLevel === 0;
    const inDungeon = Boolean(expeditionEngine?.inDungeonRun && expeditionEngine.dungeonMap);

    // Check if Top-Down Procedural Dungeon Map is active
    if (inDungeon) {
      this.renderTopDownDungeon(pet, expeditionEngine.dungeonMap, zone, animFrame, expeditionEngine);
    } else {
      const size = Math.min(130, Math.floor(this.height * 0.28));
      const x = Math.floor(this.width * 0.5) - Math.floor(size / 2);
      const y = Math.floor(this.height * 0.38) - Math.floor(size / 2);
      const spriteCanvas = spriteEngine.getSprite(pet.speciesId, isWalking ? animFrame : 0, pet.species.element);
      this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, x, y, size, size);
    }

    if (!inDungeon) {
      // 1. Zone & Floor Navigation Header
      const floorText = expeditionEngine?.inDungeonRun
        ? `FLOOR ${expeditionEngine.floorIndex + 1}/${expeditionEngine.totalFloors}`
        : 'EXPEDITION GATEWAY';
    
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      this.ctx.fillRect(this.width * 0.12, 54, this.width * 0.76, 36);
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 1.5;
      this.ctx.strokeRect(this.width * 0.12, 54, this.width * 0.76, 36);

      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = 'bold 13px Courier New, monospace';
      this.ctx.textAlign = 'center';
      const roomTitle = (expeditionEngine?.dungeonMap?.getCurrentRoom()?.name) || zone.name;
      this.ctx.fillText(`${roomTitle.toUpperCase()} [${floorText}]`, this.width * 0.5, 76);

      // 2. Status Banner (Loot & Steps)
      if (logText) {
        this.ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        this.ctx.fillRect(this.width * 0.08, 96, this.width * 0.84, 26);
        this.ctx.fillStyle = isEgg ? '#f97316' : '#fde047';
        this.ctx.font = '12px Courier New, monospace';
        this.ctx.fillText(logText, this.width * 0.5, 114);
      }

    }

    // 2.5. TACTILE NODE REWARD & LOOT SPLASH CARD
    if (expeditionEngine?.nodeResult) {
      const res = expeditionEngine.nodeResult;
      const cardW = Math.min(480, this.width * 0.88);
      // Grow the card when a summary has more than three rows so reward and
      // loss entries never collide with the dismiss button.
      const subLines = fitLines(this.ctx, res.subtitle, cardW - 32, 6);
      const subExtra = (subLines.length - 1) * 14;
      const cardH = 190 + subExtra + Math.max(0, (res.items?.length || 0) - 3) * 24;
      const bx = (this.width - cardW) / 2;
      const by = this.height * 0.52 - Math.max(0, (cardH - 190) / 2);

      this.ctx.fillStyle = 'rgba(7, 10, 18, 0.98)';
      this.ctx.fillRect(bx, by, cardW, cardH);
      this.ctx.strokeStyle = res.isVictory ? '#38bdf8' : '#f59e0b';
      this.ctx.lineWidth = 2.5;
      this.ctx.strokeRect(bx, by, cardW, cardH);

      // Header title
      this.ctx.fillStyle = res.isVictory ? '#38bdf8' : '#fbbf24';
      this.ctx.font = 'bold 15px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(res.title, this.width * 0.5, by + 28);

      // Narrative subtitle
      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.font = '11px Courier New, monospace';
      subLines.forEach((line, i) => this.ctx.fillText(line, this.width * 0.5, by + 48 + i * 14, cardW - 24));

      // Items / Rewards List
      this.ctx.textAlign = 'left';
      res.items.forEach((item, idx) => {
        const iy = by + 76 + subExtra + idx * 24;
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 12px Courier New, monospace';
        this.ctx.fillText(`${item.icon} ${item.name}:`, bx + 24, iy, (cardW - 56) * 0.48);

        const rawCount = String(item.count);
        const isNegative = rawCount.startsWith('-');
        this.ctx.fillStyle = isNegative ? '#f87171' : '#4ade80';
        this.ctx.font = 'bold 13px Courier New, monospace';
        this.ctx.textAlign = 'right';
        this.ctx.fillText(/^\d/.test(rawCount) ? `+${rawCount}` : rawCount, bx + cardW - 24, iy, (cardW - 56) * 0.52);
        this.ctx.textAlign = 'left';
      });

      // Dismiss instruction button
      this.ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      this.ctx.fillRect(bx + 30, by + cardH - 34, cardW - 60, 24);
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(bx + 30, by + cardH - 34, cardW - 60, 24);

      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 11px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('TAP ANYWHERE OR PRESS [B / SPACE] TO CONTINUE', this.width * 0.5, by + cardH - 18);
      return;
    }

    // 3. Active Timing Mini-Game (Forage & Mining)
    if (expeditionEngine?.timingMinigame) {
      const minigame = expeditionEngine.timingMinigame;
      const barW = Math.min(360, this.width * 0.8);
      const barH = 26;
      const bx = (this.width - barW) / 2;
      const by = this.height * 0.58;

      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      this.ctx.fillRect(bx - 10, by - 26, barW + 20, barH + 48);
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(bx - 10, by - 26, barW + 20, barH + 48);

      let title = 'TIMING STRIKE! PRESS [B / SPACE] IN GREEN ZONE';
      if (minigame.mode === 'mine') title = '\ud83d\udc8e RESONANCE PICK: STRIKE THE GOLD CORE!';
      if (minigame.mode === 'campfire') title = '\u26fa EMBER BLOW: STOKE AT MAXIMUM GLOW!';
      if (minigame.mode === 'fountain') title = '\u26f2 NECTAR CATCH: INTERCEPT THE RESTORATIVE DEW!';

      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 12px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(title, this.width * 0.5, by - 8);

      // Track Bar
      this.ctx.fillStyle = '#1e293b';
      this.ctx.fillRect(bx, by, barW, barH);

      // Success Green Zone
      const greenX = bx + barW * minigame.targetMin;
      const greenW = barW * (minigame.targetMax - minigame.targetMin);
      this.ctx.fillStyle = '#22c55e';
      this.ctx.fillRect(greenX, by, greenW, barH);

      // Moving Needle
      const needleX = bx + barW * minigame.position;
      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillRect(needleX - 2, by - 4, 5, barH + 8);

      return;
    }

    // 3.5. INTERACTIVE PUZZLE MINI-GAME (SHRINES, LOCKS & RIFTS)
    if (expeditionEngine?.activePuzzle) {
      const p = expeditionEngine.activePuzzle;
      const cardW = Math.min(480, this.width * 0.88);
      const promptLines = fitLines(this.ctx, p.prompt, cardW - 32, 4);
      const promptExtra = (promptLines.length - 1) * 14;
      const cardH = 175 + promptExtra;
      const bx = (this.width - cardW) / 2;
      const by = Math.min(this.height * 0.54, this.height - cardH - 8);

      this.ctx.fillStyle = 'rgba(7, 10, 18, 0.98)';
      this.ctx.fillRect(bx, by, cardW, cardH);
      this.ctx.strokeStyle = '#00f2fe';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(bx, by, cardW, cardH);

      this.ctx.fillStyle = '#00f2fe';
      this.ctx.font = 'bold 14px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(p.title, this.width * 0.5, by + 26);

      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.font = '11px Courier New, monospace';
      promptLines.forEach((line, i) => this.ctx.fillText(line, this.width * 0.5, by + 48 + i * 14));

      // Render interactive options buttons
      if (p.options) {
        this.hitboxes.puzzleOptions = [];
        const optW = (cardW - 36 - (p.options.length - 1) * 10) / p.options.length;
        const optH = 46;
        const optY = by + 68 + promptExtra;

        p.options.forEach((opt, idx) => {
          const optX = bx + 18 + idx * (optW + 10);
          this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          this.ctx.fillRect(optX, optY, optW, optH);
          this.ctx.strokeStyle = '#38bdf8';
          this.ctx.lineWidth = 1.5;
          this.ctx.strokeRect(optX, optY, optW, optH);

          this.ctx.fillStyle = '#fde047';
          this.ctx.font = 'bold 12px Courier New, monospace';
          this.ctx.textAlign = 'center';
          this.ctx.fillText(`[${idx + 1}] ${opt}`, optX + optW * 0.5, optY + 28);

          this.hitboxes.puzzleOptions.push({ x: optX, y: optY, width: optW, height: optH, index: idx });
        });

        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = '10px Courier New, monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('TAP CHOICE OR USE [A] / [B] / [C]', this.width * 0.5, by + cardH - 14);
      }
      return;
    }

    // 4. Wild Combat Encounter Overlay
    if (expeditionEngine?.activeEncounter) {
      const rival = expeditionEngine.activeEncounter;
      const boxW = Math.min(480, this.width * 0.86);
      const boxH = 140;
      const bx = (this.width - boxW) / 2;
      const by = this.height * 0.60;

      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
      this.ctx.fillRect(bx, by, boxW, boxH);
      this.ctx.strokeStyle = rival.isBoss ? '#f59e0b' : '#ef4444';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(bx, by, boxW, boxH);

      this.ctx.fillStyle = rival.isBoss ? '#fbbf24' : '#f87171';
      this.ctx.font = 'bold 14px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(rival.speciesName.toUpperCase(), this.width * 0.5, by + 28);

      this.ctx.fillStyle = '#e2e8f0';
      this.ctx.font = '12px Courier New, monospace';
      this.ctx.fillText(`Element: ${rival.element} | HP: ${rival.hp}/${rival.maxHp}`, this.width * 0.5, by + 56);

      if (rival.isBoss) {
        this.ctx.fillStyle = '#fbbf24';
        this.ctx.fillText('[B] \u2694\ufe0f DUEL THE GUARDIAN | [C] \ud83c\udff3\ufe0f RETREAT WITH HALF LOOT', this.width * 0.5, by + 90);
        this.ctx.fillStyle = '#f87171';
        this.ctx.font = '11px Courier New, monospace';
        this.ctx.fillText('The guardian blocks extraction. You must fight to open the stairs.', this.width * 0.5, by + 118);
      } else {
        this.ctx.fillStyle = '#38bdf8';
        this.ctx.fillText('[A] \ud83e\udd1d BEFRIEND | [B] \u2694\ufe0f DUEL | [C] \ud83d\udca8 ESCAPE', this.width * 0.5, by + 90);
        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = '11px Courier New, monospace';
        this.ctx.fillText('Choose strategy via controller buttons', this.width * 0.5, by + 118);
      }
      return;
    }

    // 5. Rogue-lite Multi-Branch Floor Node Selection
    if (expeditionEngine?.inDungeonRun && !expeditionEngine.dungeonMap && expeditionEngine.floorNodes.length > 0) {
      const nodes = expeditionEngine.floorNodes;
      const cardW = Math.min(480, this.width * 0.88);
      const cardH = 46;
      const startY = this.height * 0.56;

      this.ctx.fillStyle = '#fbbf24';
      this.ctx.font = 'bold 13px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('SELECT FLOOR DESTINATION [KEY 1, 2, 3 OR CLICK]:', this.width * 0.5, startY - 12);

      this.hitboxes.expeditionNodes = [];
      nodes.forEach((node, idx) => {
        const ny = startY + idx * (cardH + 8);
        const isSelected = idx === expeditionEngine.selectedNodeIndex;
        const nx = (this.width - cardW) / 2;

        this.ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.9)';
        this.ctx.fillRect(nx, ny, cardW, cardH);
        this.ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(56, 189, 248, 0.4)';
        this.ctx.lineWidth = isSelected ? 2 : 1;
        this.ctx.strokeRect(nx, ny, cardW, cardH);

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 13px Courier New, monospace';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`[${idx + 1}] ${node.icon} ${node.name.toUpperCase()}`, nx + 14, ny + 20);

        this.ctx.fillStyle = node.danger === 'HIGH' ? '#f87171' : '#94a3b8';
        this.ctx.font = '11px Courier New, monospace';
        this.ctx.fillText(`${node.desc} (${node.danger})`, nx + 14, ny + 36);

        this.hitboxes.expeditionNodes.push({ x: nx, y: ny, width: cardW, height: cardH, index: idx });
      });
      return;
    }

    if (!inDungeon) {
      // 6. Dungeon Start Gateway (If not inside a run)
      const cardW = Math.min(440, this.width * 0.84);
      const by = this.height * 0.62;
      const bx = (this.width - cardW) / 2;

      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      this.ctx.fillRect(bx, by, cardW, 110);
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 1.5;
      this.ctx.strokeRect(bx, by, cardW, 110);

      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = 'bold 14px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('WARDEN DUNGEON READY', this.width * 0.5, by + 24);

      const maxTextW = cardW - 28;
      this.ctx.fillStyle = '#e2e8f0';
      const bodyFont = '11px Courier New, monospace';
      const bodyLines = wrapLines(this.ctx, 
        'Find the Warden Sigil → unseal the guardian → descend or extract.',
        maxTextW,
        bodyFont
      );
      this.ctx.font = bodyFont;
      bodyLines.slice(0, 2).forEach((line, index) => {
        this.ctx.fillText(line, this.width * 0.5, by + 46 + index * 14);
      });

      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = '10px Courier New, monospace';
      this.ctx.fillText(
        `Difficulty D${zone.difficulty}  ·  ${zone.floorCount || 5} floors  ·  12 lantern fuel per floor`,
        this.width * 0.5,
        by + 78,
        maxTextW
      );

      this.ctx.fillStyle = '#22c55e';
      this.ctx.font = 'bold 11px Courier New, monospace';
      this.ctx.fillText(
        this.touchMode || this.width < 620 ? '[B] START DUNGEON  ·  [C] EXIT' : '[B / SPACE] START DUNGEON  ·  [C / ESC] EXIT',
        this.width * 0.5,
        by + 98,
        maxTextW
      );
    }
  }

  renderCodexDetail(species, isDiscovered) {
    this.clear();
    this.renderElementBackground(species?.element || 'ASTRAL');

    const cardW = Math.min(520, this.width * 0.88);
    const cardH = Math.min(380, this.height * 0.75);
    const x = (this.width - cardW) / 2;
    const y = (this.height - cardH) / 2;

    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(x, y, cardW, cardH);
    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, cardW, cardH);

    if (isDiscovered) {
      const sprite = spriteEngine.getSprite(species.id, (this.animationTick % 2), species.element);
      this.ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, x + 30, y + 40, 96, 96);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 18px Courier New, monospace';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(species.name.toUpperCase(), x + 150, y + 60);

      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = '13px Courier New, monospace';
      const elemStr = species.secondaryElement ? `${species.element} / ${species.secondaryElement}` : species.element;
      this.ctx.fillText(`Stage: ${species.stage} | Elem: ${elemStr}`, x + 150, y + 85);
      this.ctx.fillText(`Move:  ${species.specialMove || 'Signal Blast'}`, x + 150, y + 105);
      if (species.ability) {
        this.ctx.fillStyle = '#a3e635';
        this.ctx.fillText(`Passive: [${species.ability}]`, x + 150, y + 125);
      }

      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.fillText(`HP: ${species.maxHp}  ATK: ${species.atk}  DEF: ${species.def}  SPD: ${species.spd}`, x + 30, y + 175);
      if (species.convergenceDesc) {
        this.ctx.fillStyle = '#fbbf24';
        this.ctx.fillText(species.convergenceDesc.substring(0, 52), x + 30, y + 205);
      }
    } else {
      this.ctx.fillStyle = '#64748b';
      this.ctx.font = 'bold 20px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('??? [UNDISCOVERED SPECIES] ???', this.width * 0.5, y + 140);
    }
  }

  // ON-SCREEN MENU WITH RESPONSIVE ADAPTATION AND DYNAMIC SCROLLBAR
  renderMenuOverlay(title, lines = [], totalItems = 0, startIndex = 0) {
    const isNarrow = this.width < 420;
    const modalW = isNarrow ? Math.max(280, this.width - 24) : Math.min(560, this.width * 0.92);
    const modalH = isNarrow ? Math.min(340, this.height * 0.72) : Math.min(430, this.height * 0.82);
    const x = (this.width - modalW) / 2;
    const y = isNarrow ? 20 : (this.height - modalH) / 2 - 15;

    this.ctx.fillStyle = 'rgba(10, 15, 26, 0.96)';
    this.ctx.fillRect(x, y, modalW, modalH);
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, modalW, modalH);

    this.ctx.fillStyle = '#00f0ff';
    this.ctx.font = isNarrow ? 'bold 12px Courier New, monospace' : 'bold 15px Courier New, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(title.toUpperCase(), this.width * 0.5, y + (isNarrow ? 22 : 32));

    this.ctx.textAlign = 'left';
    this.hitboxes.menuItems = [];

    const rowHeight = isNarrow ? 22 : 28;
    const startY = y + (isNarrow ? 44 : 68);
    const scrollbarW = 6;
    const contentW = modalW - (totalItems > lines.length ? 26 : 16);

    lines.forEach((line, idx) => {
      const rowY = startY + idx * rowHeight;
      const rowBox = { x: x + 8, y: rowY - (isNarrow ? 14 : 18), width: contentW, height: rowHeight - 2, index: line.originalIndex ?? idx };
      this.hitboxes.menuItems.push(rowBox);

      if (line.selected) {
        this.ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
        this.ctx.fillRect(rowBox.x, rowBox.y, rowBox.width, rowBox.height);
        this.ctx.strokeStyle = '#00f0ff';
        this.ctx.lineWidth = 1.5;
        this.ctx.strokeRect(rowBox.x, rowBox.y, rowBox.width, rowBox.height);

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = isNarrow ? 'bold 11px Courier New, monospace' : 'bold 13px Courier New, monospace';
        this.ctx.fillText(`\u25b6 ${line.text}`, x + (isNarrow ? 12 : 20), rowY);
      } else {
        if (line.text.includes('\u274c') || line.text.includes('Deceased')) {
          this.ctx.fillStyle = '#f87171';
        } else if (line.text.includes('\u2705')) {
          this.ctx.fillStyle = '#4ade80';
        } else if (line.text.includes('---')) {
          this.ctx.fillStyle = '#fbbf24';
        } else {
          this.ctx.fillStyle = '#94a3b8';
        }
        this.ctx.font = isNarrow ? '11px Courier New, monospace' : '13px Courier New, monospace';
        this.ctx.fillText(`  ${line.text}`, x + (isNarrow ? 12 : 20), rowY);
      }
    });

    // SCROLLBAR TRACK & THUMB (IF CONTENT EXCEEDS PAGE)
    if (totalItems > lines.length && totalItems > 0) {
      const trackX = x + modalW - 14;
      const trackY = startY - 14;
      const trackH = lines.length * rowHeight;
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      this.ctx.fillRect(trackX, trackY, scrollbarW, trackH);
      this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
      this.ctx.strokeRect(trackX, trackY, scrollbarW, trackH);

      const thumbH = Math.max(16, Math.floor((lines.length / totalItems) * trackH));
      const maxScroll = totalItems - lines.length;
      const thumbY = trackY + (maxScroll > 0 ? (startIndex / maxScroll) * (trackH - thumbH) : 0);

      this.ctx.fillStyle = '#00f0ff';
      this.ctx.fillRect(trackX, thumbY, scrollbarW, thumbH);
    }

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = isNarrow ? '10px Courier New, monospace' : '11px Courier New, monospace';
    this.ctx.textAlign = 'center';
    const scrollHint = totalItems > lines.length ? `[SCROLL WHEEL / A/B/C] (${startIndex + 1}-${startIndex + lines.length}/${totalItems})` : '[CLICK ROW] OR USE [A/B/C]';
    this.ctx.fillText(scrollHint, this.width * 0.5, y + modalH - (isNarrow ? 8 : 14));
  }

  // INTERACTIVE EVOLUTION TREE & LIVE TRAJECTORY FORECAST SCREEN
  renderEvolutionTreeScreen(pet, forecast, selectedBranchIdx = 0) {
    this.clear();
    const elemName = pet?.species?.element || 'FIRE';
    this.renderElementBackground(elemName);

    const isNarrow = this.width < 460;
    const modalW = isNarrow ? Math.max(296, this.width - 16) : Math.min(640, this.width * 0.94);
    const modalH = isNarrow ? Math.min(440, this.height * 0.76) : Math.min(470, this.height * 0.80);
    const x = (this.width - modalW) / 2;
    const y = isNarrow ? 54 : Math.max(58, (this.height - modalH) / 2 - 10);

    // Outer glass panel
    this.ctx.fillStyle = 'rgba(8, 12, 22, 0.96)';
    this.ctx.fillRect(x, y, modalW, modalH);
    this.ctx.strokeStyle = forecast.canEvolveNow ? '#4ade80' : '#00f2fe';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, modalW, modalH);

    // Header Title & Stage Epoch Progress Bar
    this.ctx.fillStyle = forecast.canEvolveNow ? '#4ade80' : '#00f2fe';
    this.ctx.font = isNarrow ? 'bold 12px Courier New, monospace' : 'bold 14px Courier New, monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`🧬 EVOLUTION TREE: ${pet.species.stage.toUpperCase()} ➔ ${forecast.nextStageLabel.toUpperCase()}`, x + 14, y + 22);

    // Epoch Time Bar
    const epochBarX = x + 14;
    const epochBarY = y + 30;
    const epochBarW = modalW - 28;
    const epochBarH = 14;
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fillRect(epochBarX, epochBarY, epochBarW, epochBarH);
    this.ctx.fillStyle = forecast.isEpochComplete ? '#22c55e' : '#38bdf8';
    this.ctx.fillRect(epochBarX, epochBarY, (epochBarW * (forecast.epochProgressPct || 0)) / 100, epochBarH);
    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(epochBarX, epochBarY, epochBarW, epochBarH);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 10px Courier New, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(
      `STAGE EPOCH: ${forecast.epochProgressPct}% (${forecast.remainingText})`,
      epochBarX + epochBarW * 0.5,
      epochBarY + 11
    );

    const branches = forecast.branches || [];
    this.hitboxes.evoBranches = [];
    this.hitboxes.evoActionBtn = null;

    if (branches.length === 0) {
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 15px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('✨ SUPREME ASCENDANT STAGE ACHIEVED ✨', this.width * 0.5, y + modalH * 0.45);
      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.font = '12px Courier New, monospace';
      this.ctx.fillText('Your companion has reached the pinnacle of cosmic evolution.', this.width * 0.5, y + modalH * 0.55);
      return;
    }

    const safeIdx = Math.max(0, Math.min(branches.length - 1, selectedBranchIdx));
    const selectedBranch = branches[safeIdx];
    const projectedId = forecast.projectedBranch?.targetId;

    // Visual Node Graph Row (Current Pet on Left -> Branch Nodes on Right)
    const graphTop = y + 52;
    const graphH = isNarrow ? 115 : 132;
    const curNodeX = x + (isNarrow ? 18 : 28);
    const curNodeY = graphTop + graphH * 0.5 - 26;
    const curNodeSize = isNarrow ? 44 : 52;

    // Draw Current Species Node
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(curNodeX, curNodeY, curNodeSize, curNodeSize);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(curNodeX, curNodeY, curNodeSize, curNodeSize);

    const curSprite = spriteEngine.getSprite(pet.speciesId, this.animationTick % 2, pet.species.element);
    this.ctx.drawImage(curSprite, 0, 0, curSprite.width, curSprite.height, curNodeX + 4, curNodeY + 4, curNodeSize - 8, curNodeSize - 8);

    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.font = 'bold 10px Courier New, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(pet.species.name.substring(0, 10), curNodeX + curNodeSize * 0.5, curNodeY + curNodeSize + 12);

    // Branch Nodes Column
    const branchListX = x + (isNarrow ? 90 : 124);
    const branchListW = modalW - (isNarrow ? 102 : 140);
    const branchNodeH = Math.min(32, Math.floor((graphH - (branches.length - 1) * 4) / branches.length));

    branches.forEach((b, idx) => {
      const by = graphTop + idx * (branchNodeH + 4);
      const isSelected = idx === safeIdx;
      const isProjected = b.targetId === projectedId;

      // Connector line from Current Species to Branch Node
      this.ctx.strokeStyle = isProjected
        ? (b.isPenalty ? '#ef4444' : '#4ade80')
        : (isSelected ? '#00f2fe' : 'rgba(148, 163, 184, 0.3)');
      this.ctx.lineWidth = isProjected || isSelected ? 2 : 1;
      this.ctx.beginPath();
      this.ctx.moveTo(curNodeX + curNodeSize, curNodeY + curNodeSize * 0.5);
      this.ctx.lineTo(branchListX, by + branchNodeH * 0.5);
      this.ctx.stroke();

      // Node Box
      this.ctx.fillStyle = isSelected
        ? 'rgba(0, 242, 254, 0.22)'
        : (isProjected ? 'rgba(34, 197, 94, 0.14)' : 'rgba(15, 23, 42, 0.85)');
      this.ctx.fillRect(branchListX, by, branchListW, branchNodeH);

      this.ctx.strokeStyle = isSelected
        ? '#00f2fe'
        : (isProjected ? (b.isPenalty ? '#ef4444' : '#4ade80') : 'rgba(56, 189, 248, 0.3)');
      this.ctx.lineWidth = isSelected ? 2 : 1;
      this.ctx.strokeRect(branchListX, by, branchListW, branchNodeH);

      // Mini Sprite Icon
      const sp = b.targetSpecies;
      const spSprite = spriteEngine.getSprite(sp.id, 0, sp.element);
      const iconSz = Math.max(18, branchNodeH - 6);
      this.ctx.drawImage(spSprite, 0, 0, spSprite.width, spSprite.height, branchListX + 6, by + 3, iconSz, iconSz);

      // Branch Name & Archetype
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = b.isPenalty ? '#f87171' : '#ffffff';
      this.ctx.font = isNarrow ? 'bold 10px Courier New, monospace' : 'bold 11px Courier New, monospace';
      const labelStr = `${sp.name} [${b.archetype}]`;
      this.ctx.fillText(labelStr.substring(0, isNarrow ? 26 : 38), branchListX + iconSz + 12, by + branchNodeH * 0.62);

      // Right-aligned Trajectory / Match Badge
      this.ctx.textAlign = 'right';
      if (isProjected) {
        this.ctx.fillStyle = b.isPenalty ? '#f87171' : '#4ade80';
        this.ctx.font = 'bold 10px Courier New, monospace';
        this.ctx.fillText(isNarrow ? '★ ON TRACK' : '★ CURRENT TRAJECTORY', branchListX + branchListW - 8, by + branchNodeH * 0.62);
      } else {
        this.ctx.fillStyle = b.met ? '#4ade80' : '#94a3b8';
        this.ctx.font = '10px Courier New, monospace';
        this.ctx.fillText(`${b.metCount}/${b.totalCount} MET`, branchListX + branchListW - 8, by + branchNodeH * 0.62);
      }

      this.hitboxes.evoBranches.push({
        x: branchListX,
        y: by,
        width: branchListW,
        height: branchNodeH,
        index: idx
      });
    });

    // Selected Branch Recipe Detail Card (Bottom Half)
    const detailY = graphTop + graphH + 10;
    const detailH = modalH - (detailY - y) - 44;
    const detailX = x + 14;
    const detailW = modalW - 28;

    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    this.ctx.fillRect(detailX, detailY, detailW, detailH);
    this.ctx.strokeStyle = selectedBranch.isPenalty ? 'rgba(239, 68, 68, 0.5)' : 'rgba(56, 189, 248, 0.4)';
    this.ctx.lineWidth = 1.5;
    this.ctx.strokeRect(detailX, detailY, detailW, detailH);

    // Selected Branch Header
    const selSp = selectedBranch.targetSpecies;
    const elemBadge = selSp.secondaryElement ? `${selSp.element}/${selSp.secondaryElement}` : selSp.element;
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = selectedBranch.isPenalty ? '#f87171' : '#fde047';
    this.ctx.font = isNarrow ? 'bold 11px Courier New, monospace' : 'bold 12px Courier New, monospace';
    this.ctx.fillText(
      `RECIPE: ${selSp.name.toUpperCase()} (${elemBadge}) — ${selectedBranch.metCount}/${selectedBranch.totalCount} MET`,
      detailX + 10,
      detailY + 18
    );

    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = '10px Courier New, monospace';
    this.ctx.fillText((selectedBranch.summary || '').substring(0, isNarrow ? 44 : 68), detailX + 10, detailY + 32);

    // Requirement Progress Bars
    const reqStartY = detailY + 42;
    const maxReqs = Math.min(5, selectedBranch.criteria.length);
    const reqRowH = Math.min(26, Math.floor((detailH - 46) / Math.max(1, maxReqs)));

    selectedBranch.criteria.slice(0, maxReqs).forEach((c, rIdx) => {
      const ry = reqStartY + rIdx * reqRowH;
      const barW = isNarrow ? 70 : 120;
      const barX = detailX + detailW - barW - 10;
      const barH = Math.max(8, reqRowH - 10);

      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = c.met ? '#4ade80' : '#e2e8f0';
      this.ctx.font = isNarrow ? '10px Courier New, monospace' : '11px Courier New, monospace';
      this.ctx.fillText(`${c.met ? '✅' : '⏳'} ${c.label}: ${c.currentText}`, detailX + 10, ry + barH);

      // Mini progress gauge
      this.ctx.fillStyle = '#07090e';
      this.ctx.fillRect(barX, ry + 2, barW, barH);
      this.ctx.fillStyle = c.met ? '#22c55e' : '#38bdf8';
      this.ctx.fillRect(barX, ry + 2, (barW * (c.progressPct || 0)) / 100, barH);
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(barX, ry + 2, barW, barH);
    });

    // Bottom Action Bar (ASCEND NOW button, RETRY STAGE button, or Navigation Hint)
    const btnY = y + modalH - 34;
    const btnH = 26;
    const btnW = Math.min(340, modalW - 40);
    const btnX = x + (modalW - btnW) / 2;

    if (forecast.canEvolveNow) {
      this.ctx.fillStyle = 'rgba(34, 197, 94, 0.28)';
      this.ctx.fillRect(btnX, btnY, btnW, btnH);
      this.ctx.strokeStyle = '#4ade80';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(btnX, btnY, btnW, btnH);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 12px Courier New, monospace';
      this.ctx.textAlign = 'center';
      const targetName = forecast.projectedBranch?.targetSpecies?.name || 'NEXT STAGE';
      this.ctx.fillText(`✨ [B / TAP] ASCEND INTO ${targetName.toUpperCase()} NOW! ✨`, this.width * 0.5, btnY + 17);

      this.hitboxes.evoActionBtn = {
        x: btnX,
        y: btnY,
        width: btnW,
        height: btnH,
        action: 'evolve_now'
      };
    } else if (pet.hasFailedStage) {
      this.ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
      this.ctx.fillRect(btnX, btnY, btnW, btnH);
      this.ctx.strokeStyle = '#fbbf24';
      this.ctx.lineWidth = 1.5;
      this.ctx.strokeRect(btnX, btnY, btnW, btnH);

      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 11px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('🔄 [B / TAP] REWIND & RETRY STAGE CHECKPOINT', this.width * 0.5, btnY + 17);

      this.hitboxes.evoActionBtn = {
        x: btnX,
        y: btnY,
        width: btnW,
        height: btnH,
        action: 'retry_stage'
      };
    } else {
      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = '10px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('TAP BRANCH NODE OR PRESS [A] TO INSPECT • [C / ESC] RETURN TO HABITAT', this.width * 0.5, btnY + 17);
    }
  }

  // DRAMATIC EVOLUTION CEREMONY SEQUENCE & ASCENSION CARD
  renderEvolutionCeremony(ceremonyState) {
    this.clear();
    const toSp = ceremonyState?.toSpecies;
    const fromSp = ceremonyState?.fromSpecies;
    const elemName = toSp?.element || 'ASTRAL';
    this.renderElementBackground(elemName);

    const progress = ceremonyState?.progress ?? 1.0; // 0.0 -> 1.0
    const cx = this.width * 0.5;
    const cy = this.height * 0.36;
    const size = Math.min(160, Math.floor(this.height * 0.32));

    // Converging Signal Rings
    for (let r = 0; r < 3; r++) {
      const radius = (size * 0.55) + ((this.animationTick * 4 + r * 35) % 90);
      this.ctx.strokeStyle = ceremonyState?.isPenalty ? 'rgba(239, 68, 68, 0.55)' : 'rgba(0, 242, 254, 0.55)';
      this.ctx.lineWidth = 2.5;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    // Sprite Morphing (alternates rapidly before 0.65, then locks onto new species)
    const showNew = progress >= 0.65 || (this.animationTick % 2 === 0 && progress > 0.25);
    const activeSp = (showNew ? toSp : fromSp) || toSp;
    if (activeSp) {
      const spriteCanvas = spriteEngine.getSprite(activeSp.id, this.animationTick % 2, activeSp.element);
      this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, cx - size * 0.5, cy - size * 0.5, size, size);
    }

    // Ascension Summary Card
    const cardW = Math.min(500, this.width * 0.90);
    const cardH = 195;
    const bx = (this.width - cardW) / 2;
    const by = this.height * 0.54;

    this.ctx.fillStyle = 'rgba(7, 10, 18, 0.96)';
    this.ctx.fillRect(bx, by, cardW, cardH);
    this.ctx.strokeStyle = ceremonyState?.isPenalty ? '#ef4444' : '#4ade80';
    this.ctx.lineWidth = 2.5;
    this.ctx.strokeRect(bx, by, cardW, cardH);

    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = ceremonyState?.isPenalty ? '#f87171' : '#4ade80';
    this.ctx.font = 'bold 15px Courier New, monospace';
    const banner = ceremonyState?.isPenalty
      ? '⚠️ STAGE MUTATION PENALTY ⚠️'
      : '✨ STAGE ASCENSION COMPLETE! ✨';
    this.ctx.fillText(banner, cx, by + 26);

    if (toSp) {
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 16px Courier New, monospace';
      this.ctx.fillText(`${fromSp?.name || 'Companion'} ➔ ${toSp.name.toUpperCase()}`, cx, by + 50);

      const elemStr = toSp.secondaryElement ? `${toSp.element} / ${toSp.secondaryElement}` : toSp.element;
      const gains = ceremonyState?.statGains || { maxHp: 0, atk: 0, def: 0, spd: 0 };
      const narrow = this.width < 520;
      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = `${narrow ? 11 : 12}px Courier New, monospace`;
      if (narrow) {
        // Keep the summary inside the card on phones instead of letting the
        // element/ability sentence run off the right edge of the canvas.
        this.ctx.fillText(`Stage: ${toSp.stage} • ${elemStr}`, cx, by + 72);
        this.ctx.fillText(`Ability: [${toSp.ability || 'Focus'}]`, cx, by + 88);
        this.ctx.fillStyle = '#fde047';
        this.ctx.font = 'bold 11px Courier New, monospace';
        this.ctx.fillText(`+${gains.maxHp} HP  +${gains.atk} ATK  +${gains.def} DEF  +${gains.spd} SPD`, cx, by + 110);
        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.font = '10px Courier New, monospace';
        this.ctx.fillText(`Unlocked: ${toSp.specialMove || 'Signal Burst'}`, cx, by + 130);
      } else {
        this.ctx.fillText(`Stage: ${toSp.stage} | Element: ${elemStr} | Ability: [${toSp.ability || 'Focus'}]`, cx, by + 72);
        this.ctx.fillStyle = '#fde047';
        this.ctx.font = 'bold 12px Courier New, monospace';
        this.ctx.fillText(
          `STAT BOOST: +${gains.maxHp} HP  +${gains.atk} ATK  +${gains.def} DEF  +${gains.spd} SPD`,
          cx,
          by + 98
        );
        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.font = '11px Courier New, monospace';
        this.ctx.fillText(`Special Technique Unlocked: ${toSp.specialMove || 'Signal Burst'}`, cx, by + 122);
      }
    }

    const btnW = cardW - 60;
    const btnX = bx + 30;
    const btnY = by + cardH - 38;
    this.ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    this.ctx.fillRect(btnX, btnY, btnW, 26);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 1.5;
    this.ctx.strokeRect(btnX, btnY, btnW, 26);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 11px Courier New, monospace';
    this.ctx.fillText('TAP ANYWHERE OR PRESS [B / SPACE] TO CONTINUE', cx, btnY + 17);
  }

  // 2-TAB VISUAL STATUS, ATTRIBUTES & STAGE BOUNTIES DASHBOARD
  renderStatusDashboard(pet, activeTab = 0) {
    this.clear();
    const sp = pet.species;
    this.renderElementBackground(sp.element || 'FIRE');

    const isNarrow = this.width < 460;
    const modalW = isNarrow ? Math.max(296, this.width - 16) : Math.min(600, this.width * 0.92);
    const modalH = isNarrow ? Math.min(430, this.height * 0.76) : Math.min(450, this.height * 0.78);
    const x = (this.width - modalW) / 2;
    const y = isNarrow ? 54 : Math.max(58, (this.height - modalH) / 2 - 10);

    this.ctx.fillStyle = 'rgba(8, 12, 22, 0.96)';
    this.ctx.fillRect(x, y, modalW, modalH);
    this.ctx.strokeStyle = '#00f2fe';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, modalW, modalH);

    // Top Tab Switcher
    this.hitboxes.statusTabs = [];
    const tabs = ['📊 VITALS & ATTRIBUTES', '📜 STAGE BOUNTIES & RECORD'];
    const tabW = (modalW - 28) / 2;
    const tabY = y + 12;
    const tabH = 28;

    tabs.forEach((label, idx) => {
      const tx = x + 14 + idx * tabW;
      const isSelected = idx === activeTab;
      this.ctx.fillStyle = isSelected ? 'rgba(0, 242, 254, 0.25)' : 'rgba(15, 23, 42, 0.85)';
      this.ctx.fillRect(tx, tabY, tabW - 4, tabH);
      this.ctx.strokeStyle = isSelected ? '#00f2fe' : 'rgba(56, 189, 248, 0.3)';
      this.ctx.lineWidth = isSelected ? 2 : 1;
      this.ctx.strokeRect(tx, tabY, tabW - 4, tabH);

      this.ctx.fillStyle = isSelected ? '#ffffff' : '#94a3b8';
      this.ctx.font = isNarrow ? 'bold 10px Courier New, monospace' : 'bold 11px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(label, tx + (tabW - 4) * 0.5, tabY + 18);

      this.hitboxes.statusTabs.push({ x: tx, y: tabY, width: tabW - 4, height: tabH, index: idx });
    });

    if (activeTab === 0) {
      // TAB 0: Profile Header + Vitals + RPG Attributes
      const cardY = tabY + 38;
      const sprite = spriteEngine.getSprite(pet.speciesId, this.animationTick % 2, sp.element);
      this.ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, x + 20, cardY, 64, 64);

      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 15px Courier New, monospace';
      const elemStr = sp.secondaryElement ? `${sp.element}/${sp.secondaryElement}` : sp.element;
      this.ctx.fillText(`${pet.name} — ${sp.name} [${sp.stage}]`, x + 96, cardY + 18);

      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = '11px Courier New, monospace';
      this.ctx.fillText(
        `Element: ${elemStr} | Trait: ${pet.trait.name} | Age: ${pet.ageDays.toFixed(1)}d`,
        x + 96,
        cardY + 36
      );

      this.ctx.fillStyle = '#fde047';
      this.ctx.fillText(
        `Tamer Bond: Lvl ${pet.tamerBondLevel} (${pet.tamerBondXp} XP) | Passive: [${sp.ability || 'Focus'}]`,
        x + 96,
        cardY + 54
      );

      // Vitals Bars
      const vitals = [
        { label: 'SATIETY (FOOD)', val: pet.satiety, max: pet.maxSatiety, color: '#f97316' },
        { label: 'ENERGY (STAMINA)', val: pet.energy, max: pet.maxEnergy, color: '#38bdf8' },
        { label: 'HAPPINESS (MORALE)', val: pet.happiness, max: pet.maxHappiness, color: '#ec4899' },
        { label: 'DISCIPLINE MASTERY', val: pet.discipline, max: 100, color: '#a855f7' }
      ];

      const vStartY = cardY + 76;
      const barW = modalW - 40;
      vitals.forEach((v, i) => {
        const vy = vStartY + i * 34;
        this.ctx.textAlign = 'left';
        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.font = 'bold 11px Courier New, monospace';
        this.ctx.fillText(`${v.label}: ${v.val}%`, x + 20, vy);

        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(x + 20, vy + 5, barW, 12);
        this.ctx.fillStyle = v.color;
        this.ctx.fillRect(x + 20, vy + 5, (barW * Math.min(100, v.val)) / 100, 12);
        this.ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        this.ctx.strokeRect(x + 20, vy + 5, barW, 12);
      });

      // Combat Attributes Grid
      const gridY = vStartY + 148;
      const boxW = (modalW - 44) / 2;
      const stats = [
        `⚔️ ATK: ${pet.atk}   🛡️ DEF: ${pet.def}`,
        `⚡ SPD: ${pet.spd}   🔮 SPI: ${pet.spi}`,
        `⚖️ Weight: ${pet.weight}g (Meat: ${pet.dietMeat} / Berry: ${pet.dietSnack})`,
        `⚠️ Care Mistakes: ${pet.careMistakes} | Poop: ${pet.poopCount}/4`
      ];

      stats.forEach((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const sx = x + 20 + col * (boxW + 4);
        const sy = gridY + row * 34;

        this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        this.ctx.fillRect(sx, sy, boxW, 28);
        this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        this.ctx.strokeRect(sx, sy, boxW, 28);

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = isNarrow ? '10px Courier New, monospace' : '11px Courier New, monospace';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(st, sx + 10, sy + 18);
      });
    } else {
      // TAB 1: Stage Bounties (Daily Quests) & Career Record
      const qStartY = tabY + 46;
      const quests = pet.dailyQuests || [];

      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 12px Courier New, monospace';
      this.ctx.fillText('DAILY STAGE BOUNTIES & MILESTONES:', x + 20, qStartY);

      quests.forEach((q, idx) => {
        const qy = qStartY + 12 + idx * 44;
        const qW = modalW - 40;
        this.ctx.fillStyle = q.completed ? 'rgba(34, 197, 94, 0.15)' : 'rgba(15, 23, 42, 0.9)';
        this.ctx.fillRect(x + 20, qy, qW, 38);
        this.ctx.strokeStyle = q.completed ? '#4ade80' : 'rgba(56, 189, 248, 0.3)';
        this.ctx.strokeRect(x + 20, qy, qW, 38);

        this.ctx.fillStyle = q.completed ? '#4ade80' : '#ffffff';
        this.ctx.font = isNarrow ? 'bold 10px Courier New, monospace' : 'bold 11px Courier New, monospace';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`${q.completed ? '✅' : '⏳'} ${q.text} (${q.current}/${q.target})`, x + 28, qy + 16);

        this.ctx.fillStyle = '#38bdf8';
        this.ctx.font = '10px Courier New, monospace';
        this.ctx.fillText(`Reward: ${q.reward}`, x + 28, qy + 31);
      });

      const recY = y + modalH - 68;
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      this.ctx.fillRect(x + 20, recY, modalW - 40, 32);
      this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      this.ctx.strokeRect(x + 20, recY, modalW - 40, 32);

      this.ctx.fillStyle = '#e2e8f0';
      this.ctx.font = '11px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(
        `ARENA: ${pet.battlesWon}W-${pet.battlesLost}L | STEPS: ${pet.stepsWalked} | SHARDS: ${pet.inventory?.elementalShards || 0} | RUNES: ${pet.inventory?.ancientRunes || 0}`,
        this.width * 0.5,
        recY + 20
      );
    }

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = '10px Courier New, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('[A] SWITCH TAB • [C / ESC] RETURN TO HABITAT', this.width * 0.5, y + modalH - 12);
  }

  // TACTILE ACTION CARD HUB OVERLAY (FOR CARE, TRAIN, EXPLORE DOCKS)
  renderQuickHubOverlay(title, subtitle, cards = [], selectedIndex = 0) {
    const isNarrow = this.width < 460;
    const modalW = isNarrow ? Math.max(296, this.width - 16) : Math.min(560, this.width * 0.90);
    const cardH = isNarrow ? 50 : 56;
    const modalH = Math.min(this.height * 0.78, 96 + cards.length * (cardH + 8));
    const x = (this.width - modalW) / 2;
    const y = Math.max(56, (this.height - modalH) / 2 - 10);

    this.ctx.fillStyle = 'rgba(8, 12, 22, 0.96)';
    this.ctx.fillRect(x, y, modalW, modalH);
    this.ctx.strokeStyle = '#00f2fe';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, modalW, modalH);

    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = '#00f2fe';
    this.ctx.font = 'bold 14px Courier New, monospace';
    this.ctx.fillText(title.toUpperCase(), this.width * 0.5, y + 24);

    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = '11px Courier New, monospace';
    this.ctx.fillText(subtitle, this.width * 0.5, y + 42);

    this.hitboxes.hubCards = [];
    const startY = y + 54;

    cards.forEach((card, idx) => {
      const cy = startY + idx * (cardH + 8);
      const cw = modalW - 28;
      const cx = x + 14;
      const isSelected = idx === selectedIndex;

      this.ctx.fillStyle = isSelected ? 'rgba(0, 242, 254, 0.22)' : 'rgba(15, 23, 42, 0.9)';
      this.ctx.fillRect(cx, cy, cw, cardH);
      this.ctx.strokeStyle = isSelected ? '#00f2fe' : (card.alert ? '#f43f5e' : 'rgba(56, 189, 248, 0.32)');
      this.ctx.lineWidth = isSelected ? 2 : 1.5;
      this.ctx.strokeRect(cx, cy, cw, cardH);

      // Icon
      this.ctx.textAlign = 'left';
      this.ctx.font = 'bold 20px Courier New, monospace';
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillText(card.icon || '✨', cx + 12, cy + cardH * 0.62);

      // Title & Subtitle
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = isNarrow ? 'bold 11px Courier New, monospace' : 'bold 13px Courier New, monospace';
      this.ctx.fillText(card.title, cx + 46, cy + 22);

      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = isNarrow ? '10px Courier New, monospace' : '11px Courier New, monospace';
      this.ctx.fillText(card.subtitle || '', cx + 46, cy + 40);

      // Right Badge
      if (card.badge) {
        this.ctx.textAlign = 'right';
        this.ctx.fillStyle = card.alert ? '#f43f5e' : '#fde047';
        this.ctx.font = 'bold 11px Courier New, monospace';
        this.ctx.fillText(card.badge, cx + cw - 12, cy + 30);
      }

      this.hitboxes.hubCards.push({
        x: cx,
        y: cy,
        width: cw,
        height: cardH,
        index: idx
      });
    });

    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = '10px Courier New, monospace';
    this.ctx.fillText('TAP CARD OR USE [A] CYCLE • [B] SELECT • [C] CLOSE', this.width * 0.5, y + modalH - 10);
  }

  // FULLSCREEN INTERACTIVE NURSERY (BABY PEEK-A-BOO MINI-GAME)
  renderNurseryScene(pet, nurseryState) {
    this.clear();
    this.renderElementBackground(pet.species.element || 'FIRE');

    const top = this.safeTop + 8;
    const bottom = this.height - this.safeBottom - 116;
    const tall = bottom - top >= 230;
    const size = Math.max(32, Math.min(150, bottom - top - (tall ? 144 : 94), this.width * 0.65));
    const cx = Math.floor((this.width - size) / 2);
    const cy = Math.floor((top + 94 + bottom - (tall ? 50 : 0) - size) / 2);

    // Bounding box for baby
    this.hitboxes.pet = { x: cx, y: cy, width: size, height: size };

    // Draw baby pet or hiding blanket
    if (nurseryState.isPeeking) {
      const spriteCanvas = spriteEngine.getSprite(pet.speciesId, 1, pet.species.element);
      this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, cx, cy - 25, size, size);
      
      // Floating joy hearts / giggle stars
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 24px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('\u2728 GIGGLE! \u2728', this.width * 0.5, cy - 40);
    } else {
      // Hiding behind soft baby crib / nursery cushion
      const spriteCanvas = spriteEngine.getSprite(pet.speciesId, 0, pet.species.element);
      this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, cx, cy, size, size);

      // Cute playful curtain / hands covering
      const cushionW = size * 1.2;
      const cushionH = size * 0.7;
      const cushionX = (this.width - cushionW) / 2;
      const cushionY = cy + size * 0.35;

      this.ctx.fillStyle = 'rgba(244, 114, 182, 0.85)';
      this.ctx.fillRect(cushionX, cushionY, cushionW, cushionH);
      this.ctx.strokeStyle = '#fbcfe8';
      this.ctx.lineWidth = 3;
      this.ctx.strokeRect(cushionX, cushionY, cushionW, cushionH);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 16px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('\ud83d\ude48 PEEK-A-...', this.width * 0.5, cushionY + cushionH * 0.55);
    }

    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(this.width * 0.05, top, this.width * 0.9, 38);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.strokeRect(this.width * 0.05, top, this.width * 0.9, 38);
    this.ctx.fillStyle = '#00f0ff';
    this.ctx.font = 'bold 15px Courier New, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(nurseryState.bannerText || 'Tap baby or press [B]', this.width / 2, top + 24, this.width * 0.85);
    if (tall) {
      this.ctx.fillStyle = '#f472b6';
      this.ctx.font = 'bold 13px Courier New, monospace';
      this.ctx.fillText(`Today's games · ${dailyProgress(pet, 'nursery_peek')}`, this.width / 2, bottom - 12);
    }

    this.renderPetHearts();
  }

  // FULLSCREEN TARGET TOSS MINI-GAME (IN-TRAINING STAGE)
  renderTargetTossScene(pet, tossState) {
    this.clear();
    this.renderElementBackground('WATER');

    const size = Math.min(140, Math.floor(this.height * 0.3));
    const petX = Math.floor(this.width * 0.2);
    const petY = Math.floor(this.height * 0.52) - Math.floor(size / 2);

    // Pet standing on left
    const spriteCanvas = spriteEngine.getSprite(pet.speciesId, tossState.isThrowing ? 1 : 0, pet.species.element);
    this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, petX, petY, size, size);

    // Moving Ring Target on right
    const targetX = Math.floor(this.width * 0.75);
    const targetY = tossState.targetY;
    const targetR = 28;

    this.ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
    this.ctx.beginPath();
    this.ctx.arc(targetX, targetY, targetR, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = '#ef4444';
    this.ctx.lineWidth = 4;
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.arc(targetX, targetY, targetR * 0.5, 0, Math.PI * 2);
    this.ctx.stroke();

    // Thrown projectile ball / energy orb
    if (tossState.ballActive) {
      this.ctx.fillStyle = '#00f0ff';
      this.ctx.beginPath();
      this.ctx.arc(tossState.ballX, tossState.ballY, 12, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }

    // Top instruction banner
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(this.width * 0.15, 70, this.width * 0.7, 44);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(this.width * 0.15, 70, this.width * 0.7, 44);

    this.ctx.fillStyle = tossState.bannerColor || '#00f0ff';
    this.ctx.font = 'bold 15px Courier New, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(tossState.bannerText || '\ud83c\udfaf TIMING DRILL: PRESS [B] OR CLICK TO LAUNCH!', this.width * 0.5, 98);

    // Drills count
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    this.ctx.fillRect(this.width * 0.25, this.height * 0.76, this.width * 0.5, 34);
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 13px Courier New, monospace';
    this.ctx.fillText(`BULLSEYES HIT: ${pet.targetDrillsHit || 0} / 5 TARGET`, this.width * 0.5, this.height * 0.76 + 22);
  }

  // FULLSCREEN COSMIC MEDITATION SCENE (APEX STAGE)
  renderCosmicMeditationScene(pet, medState) {
    this.clear();
    this.renderElementBackground('ASTRAL');

    const size = Math.min(180, Math.floor(this.height * 0.4));
    const cx = (this.width - size) / 2;
    const cy = (this.height - size) / 2;

    // Harmonization Rings
    const pulse = Math.sin(this.animationTick * 0.15) * 20;
    this.ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.arc(this.width * 0.5, this.height * 0.5, size * 0.65 + pulse, 0, Math.PI * 2);
    this.ctx.stroke();

    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(this.width * 0.5, this.height * 0.5, size * 0.9 + pulse * 1.5, 0, Math.PI * 2);
    this.ctx.stroke();

    const spriteCanvas = spriteEngine.getSprite(pet.speciesId, (this.animationTick % 2), pet.species.element);
    this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, cx, cy, size, size);

    // Instruction Banner
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(this.width * 0.15, 70, this.width * 0.7, 44);
    this.ctx.strokeStyle = '#c084fc';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(this.width * 0.15, 70, this.width * 0.7, 44);

    this.ctx.fillStyle = '#e9d5ff';
    this.ctx.font = 'bold 15px Courier New, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(medState.bannerText || '\ud83d\udd2e CELESTIAL HARMONIZATION: HOLD TO CHANNEL', this.width * 0.5, 98);

    // Channel progress bar
    const barW = Math.min(320, this.width * 0.65);
    const barX = (this.width - barW) / 2;
    const barY = this.height * 0.78;
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fillRect(barX, barY, barW, 20);
    this.ctx.fillStyle = '#c084fc';
    this.ctx.fillRect(barX, barY, (barW * (medState.progress || 0)) / 100, 20);
    this.ctx.strokeStyle = '#a855f7';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(barX, barY, barW, 20);
  }
}