import { drawKeepsakes } from './render/keepsakes.js';
import { dailyProgress } from './ui/nursery_progress.js';
import { drawSanctuary } from './render/sanctuary.js';
import { spriteEngine } from './highres_sprites.js';
import { SPRITES } from './sprites.js';
import { ELEMENTS } from './creatures.js';
import { renderBattleScene, renderGuardDrillScene } from './render/combat.js';
import { renderTopDownDungeon as drawTopDownDungeon } from './render/dungeon.js';
import { computeStageRect } from './ui/layout.js';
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
    this.layoutBoxes = {};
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

  getStageRect(pad = 6) {
    return computeStageRect(this.width, this.height, this.safeTop, this.safeBottom, pad);
  }

  triggerShake(amount = 6, durationMs = 250) {
    this.shakeAmount = amount;
    this.shakeDuration = durationMs;
    this.shakeStartTime = Date.now();
  }

  resize(w, h) {
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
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
    const stage = this.getStageRect(6);
    const drawSize = 64 * Math.max(1, Math.floor(Math.min(352, this.width * 0.58, stage.height * 0.56) / 64)); // integer multiple of the 64px native sprite (32px legacy sprites scale 2x per step)
    if (pet.isSleeping) {
      const side = { lamp: 1, plant: -1 }[pet.habits?.spot] || 0;
      offsetX = side * Math.min(this.width * 0.27, (this.width - drawSize) / 2 - 10);
    }
    const cx = Math.round((this.width - drawSize) / 2 + offsetX);
    const midY = stage.top + stage.height * 0.56;
    const cy = Math.round(Math.max(stage.top + 8, Math.min(stage.bottom - drawSize - 8, midY - drawSize / 2)) + offsetY);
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

    const stage = this.getStageRect(8);
    const animFrame = punchPhase > 0 ? 1 : 0;
    const petSprite = spriteEngine.getSprite(pet.speciesId, animFrame, pet.species.element);
    const size = Math.max(56, Math.min(160, Math.floor(stage.height * 0.55)));

    const petX = Math.floor(this.width * 0.3) + (punchPhase > 0 ? 30 : 0);
    const petY = Math.floor(stage.top + (stage.height - size) / 2);

    this.ctx.drawImage(petSprite, 0, 0, petSprite.width, petSprite.height, petX, petY, size, size);

    const bagX = Math.floor(this.width * 0.65);
    const bagY = Math.max(stage.top + 8, petY - 12);
    const bagH = Math.min(size + 10, stage.bottom - bagY - 4);

    this.ctx.fillStyle = '#1e293b';
    this.ctx.fillRect(bagX + 18, stage.top, 8, Math.max(0, bagY - stage.top));

    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(bagX, bagY, 44, bagH);
    this.ctx.strokeStyle = '#d97706';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(bagX, bagY, 44, bagH);

    if (punchPhase === 2) {
      this.drawUtility16(SPRITES.energyBlast, bagX - 15, bagY + Math.floor(bagH * 0.35), 2.5, '#ffb703');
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
    drawTopDownDungeon(this, pet, map, zone, animFrame, engine);
  }

  // FULLSCREEN ROGUE-LITE EXPEDITION (FLOOR PROGRESSION, TIMING BAR & NODE CHOICES)
  renderExpeditionScene(pet, zone, logText = '', animFrame = 0, isWalking = false, expeditionEngine = null) {
    this.clear();
    renderZoneBackground(this, zone);

    const stage = this.getStageRect(6);
    const isEgg = pet.species.stageLevel === 0;
    const inDungeon = Boolean(expeditionEngine?.inDungeonRun && expeditionEngine.dungeonMap);
    this.layoutBoxes.overlay = null;

    // Check if Top-Down Procedural Dungeon Map is active
    if (inDungeon) {
      this.renderTopDownDungeon(pet, expeditionEngine.dungeonMap, zone, animFrame, expeditionEngine);
    } else {
      const headerH = stage.short ? 28 : 34;
      const logH = logText ? 22 : 0;
      const gwH = stage.short ? 88 : 106;
      const spriteTop = stage.top + headerH + logH + 10;
      const spriteBottom = stage.bottom - gwH - 8;
      const availH = Math.max(40, spriteBottom - spriteTop);
      const size = Math.max(40, Math.min(130, Math.floor(availH * 0.88)));
      const x = Math.floor(this.width * 0.5) - Math.floor(size / 2);
      const y = Math.floor(spriteTop + (availH - size) / 2);
      const spriteCanvas = spriteEngine.getSprite(pet.speciesId, isWalking ? animFrame : 0, pet.species.element);
      this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, x, y, size, size);

      const floorText = expeditionEngine?.inDungeonRun
        ? `FLOOR ${expeditionEngine.floorIndex + 1}/${expeditionEngine.totalFloors}`
        : 'EXPEDITION GATEWAY';

      const hdrW = Math.min(640, stage.width);
      const hdrX = (this.width - hdrW) / 2;
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      this.ctx.fillRect(hdrX, stage.top, hdrW, headerH);
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 1.5;
      this.ctx.strokeRect(hdrX, stage.top, hdrW, headerH);

      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = `bold ${stage.short ? 11 : 13}px Courier New, monospace`;
      this.ctx.textAlign = 'center';
      const roomTitle = (expeditionEngine?.dungeonMap?.getCurrentRoom()?.name) || zone.name;
      this.ctx.fillText(`${roomTitle.toUpperCase()} [${floorText}]`, this.width * 0.5, stage.top + headerH * 0.65, hdrW - 16);

      if (logText) {
        const logY = stage.top + headerH + 4;
        this.ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        this.ctx.fillRect(hdrX, logY, hdrW, logH);
        this.ctx.fillStyle = isEgg ? '#f97316' : '#fde047';
        this.ctx.font = '11px Courier New, monospace';
        this.ctx.fillText(logText, this.width * 0.5, logY + 15, hdrW - 14);
      }
    }

    // 2.5. TACTILE NODE REWARD & LOOT SPLASH CARD
    if (expeditionEngine?.nodeResult) {
      const res = expeditionEngine.nodeResult;
      const cardW = Math.min(480, stage.width);
      const maxSub = stage.short ? 2 : 5;
      const subLines = fitLines(this.ctx, res.subtitle, cardW - 28, maxSub);
      const lineH = stage.short ? 12 : 14;
      const rowH = stage.short ? 18 : 22;
      const items = res.items || [];
      const naturalH = 104 + subLines.length * lineH + items.length * rowH;
      const cardH = Math.min(stage.height - 4, Math.max(118, naturalH));
      const bx = (this.width - cardW) / 2;
      const by = Math.floor(stage.top + (stage.height - cardH) / 2);

      this.ctx.fillStyle = 'rgba(7, 10, 18, 0.98)';
      this.ctx.fillRect(bx, by, cardW, cardH);
      this.ctx.strokeStyle = res.isVictory ? '#38bdf8' : '#f59e0b';
      this.ctx.lineWidth = 2.5;
      this.ctx.strokeRect(bx, by, cardW, cardH);

      this.ctx.fillStyle = res.isVictory ? '#38bdf8' : '#fbbf24';
      this.ctx.font = `bold ${stage.short ? 13 : 15}px Courier New, monospace`;
      this.ctx.textAlign = 'center';
      this.ctx.fillText(res.title, this.width * 0.5, by + 24, cardW - 20);

      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.font = `${stage.short ? 10 : 11}px Courier New, monospace`;
      subLines.forEach((line, i) => this.ctx.fillText(line, this.width * 0.5, by + 42 + i * lineH, cardW - 22));

      const btnH = 24;
      const btnY = by + cardH - btnH - 8;
      const listTop = by + 48 + subLines.length * lineH;
      const maxRows = Math.max(1, Math.floor((btnY - listTop - 4) / rowH));
      this.ctx.textAlign = 'left';
      items.slice(0, maxRows).forEach((item, idx) => {
        const iy = listTop + 12 + idx * rowH;
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${stage.short ? 11 : 12}px Courier New, monospace`;
        this.ctx.fillText(`${item.icon} ${item.name}:`, bx + 18, iy, (cardW - 44) * 0.52);

        const rawCount = String(item.count);
        const isNegative = rawCount.startsWith('-');
        this.ctx.fillStyle = isNegative ? '#f87171' : '#4ade80';
        this.ctx.font = `bold ${stage.short ? 11 : 13}px Courier New, monospace`;
        this.ctx.textAlign = 'right';
        this.ctx.fillText(/^\d/.test(rawCount) ? `+${rawCount}` : rawCount, bx + cardW - 18, iy, (cardW - 44) * 0.48);
        this.ctx.textAlign = 'left';
      });

      this.ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      this.ctx.fillRect(bx + 20, btnY, cardW - 40, btnH);
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(bx + 20, btnY, cardW - 40, btnH);

      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 10px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('TAP ANYWHERE OR PRESS [B / SPACE] TO CONTINUE', this.width * 0.5, btnY + 16, cardW - 48);
      this.layoutBoxes.overlay = { type: 'reward', x: bx, y: by, width: cardW, height: cardH };
      return;
    }

    // 3. Active Timing Mini-Game (Forage & Mining)
    if (expeditionEngine?.timingMinigame) {
      const minigame = expeditionEngine.timingMinigame;
      const barW = Math.min(360, stage.width - 24);
      const barH = 26;
      const boxH = barH + 48;
      const bx = (this.width - barW) / 2;
      const boxY = Math.floor(stage.top + (stage.height - boxH) / 2);
      const by = boxY + 26;

      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      this.ctx.fillRect(bx - 10, boxY, barW + 20, boxH);
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(bx - 10, boxY, barW + 20, boxH);

      let title = 'TIMING STRIKE! PRESS [B / SPACE] IN GREEN ZONE';
      if (minigame.mode === 'mine') title = '\ud83d\udc8e RESONANCE PICK: STRIKE THE GOLD CORE!';
      if (minigame.mode === 'campfire') title = '\u26fa EMBER BLOW: STOKE AT MAXIMUM GLOW!';
      if (minigame.mode === 'fountain') title = '\u26f2 NECTAR CATCH: INTERCEPT THE RESTORATIVE DEW!';

      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 11px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(title, this.width * 0.5, by - 8, barW + 8);

      this.ctx.fillStyle = '#1e293b';
      this.ctx.fillRect(bx, by, barW, barH);
      const greenX = bx + barW * minigame.targetMin;
      const greenW = barW * (minigame.targetMax - minigame.targetMin);
      this.ctx.fillStyle = '#22c55e';
      this.ctx.fillRect(greenX, by, greenW, barH);
      const needleX = bx + barW * minigame.position;
      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillRect(needleX - 2, by - 4, 5, barH + 8);

      this.layoutBoxes.overlay = { type: 'timing', x: bx - 10, y: boxY, width: barW + 20, height: boxH };
      return;
    }

    // 3.5. INTERACTIVE PUZZLE MINI-GAME (SHRINES, LOCKS & RIFTS)
    if (expeditionEngine?.activePuzzle) {
      const p = expeditionEngine.activePuzzle;
      const cardW = Math.min(480, stage.width);
      const lineH = stage.short ? 12 : 14;
      const promptLines = fitLines(this.ctx, p.prompt, cardW - 28, stage.short ? 3 : 4);
      const optH = stage.short ? 36 : 44;
      const naturalH = 92 + promptLines.length * lineH + optH;
      const cardH = Math.min(stage.height - 4, Math.max(128, naturalH));
      const bx = (this.width - cardW) / 2;
      const by = Math.floor(stage.top + (stage.height - cardH) / 2);

      this.ctx.fillStyle = 'rgba(7, 10, 18, 0.98)';
      this.ctx.fillRect(bx, by, cardW, cardH);
      this.ctx.strokeStyle = '#00f2fe';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(bx, by, cardW, cardH);

      this.ctx.fillStyle = '#00f2fe';
      this.ctx.font = `bold ${stage.short ? 12 : 14}px Courier New, monospace`;
      this.ctx.textAlign = 'center';
      this.ctx.fillText(p.title, this.width * 0.5, by + 22, cardW - 18);

      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.font = `${stage.short ? 10 : 11}px Courier New, monospace`;
      promptLines.forEach((line, i) => this.ctx.fillText(line, this.width * 0.5, by + 40 + i * lineH, cardW - 20));

      if (p.options) {
        this.hitboxes.puzzleOptions = [];
        const gap = stage.compact ? 6 : 10;
        const optW = (cardW - 24 - (p.options.length - 1) * gap) / p.options.length;
        const optY = by + cardH - optH - 22;

        p.options.forEach((opt, idx) => {
          const optX = bx + 12 + idx * (optW + gap);
          this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          this.ctx.fillRect(optX, optY, optW, optH);
          this.ctx.strokeStyle = '#38bdf8';
          this.ctx.lineWidth = 1.5;
          this.ctx.strokeRect(optX, optY, optW, optH);

          this.ctx.fillStyle = '#fde047';
          this.ctx.font = `bold ${stage.compact ? 10 : 12}px Courier New, monospace`;
          this.ctx.textAlign = 'center';
          this.ctx.fillText(`[${idx + 1}] ${opt}`, optX + optW * 0.5, optY + optH * 0.6, optW - 8);

          this.hitboxes.puzzleOptions.push({ x: optX, y: optY, width: optW, height: optH, index: idx });
        });

        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = '10px Courier New, monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('TAP CHOICE OR USE [A] / [B] / [C]', this.width * 0.5, by + cardH - 8, cardW - 16);
      }
      this.layoutBoxes.overlay = { type: 'puzzle', x: bx, y: by, width: cardW, height: cardH };
      return;
    }

    // 4. Wild Combat Encounter Overlay
    if (expeditionEngine?.activeEncounter) {
      const rival = expeditionEngine.activeEncounter;
      const boxW = Math.min(480, stage.width);
      const boxH = Math.min(136, stage.height - 8);
      const bx = (this.width - boxW) / 2;
      const by = Math.floor(stage.top + (stage.height - boxH) / 2);

      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
      this.ctx.fillRect(bx, by, boxW, boxH);
      this.ctx.strokeStyle = rival.isBoss ? '#f59e0b' : '#ef4444';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(bx, by, boxW, boxH);

      this.ctx.fillStyle = rival.isBoss ? '#fbbf24' : '#f87171';
      this.ctx.font = 'bold 14px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(rival.speciesName.toUpperCase(), this.width * 0.5, by + 26, boxW - 16);

      this.ctx.fillStyle = '#e2e8f0';
      this.ctx.font = '12px Courier New, monospace';
      this.ctx.fillText(`Element: ${rival.element} | HP: ${rival.hp}/${rival.maxHp}`, this.width * 0.5, by + 52, boxW - 16);

      if (rival.isBoss) {
        this.ctx.fillStyle = '#fbbf24';
        this.ctx.fillText('[B] \u2694\ufe0f DUEL THE GUARDIAN | [C] \ud83c\udff3\ufe0f RETREAT WITH HALF LOOT', this.width * 0.5, by + 84, boxW - 16);
        this.ctx.fillStyle = '#f87171';
        this.ctx.font = '11px Courier New, monospace';
        this.ctx.fillText('The guardian blocks extraction. You must fight to open the stairs.', this.width * 0.5, by + 110, boxW - 16);
      } else {
        this.ctx.fillStyle = '#38bdf8';
        this.ctx.fillText('[A] \ud83e\udd1d BEFRIEND | [B] \u2694\ufe0f DUEL | [C] \ud83d\udca8 ESCAPE', this.width * 0.5, by + 84, boxW - 16);
        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = '11px Courier New, monospace';
        this.ctx.fillText('Choose strategy via controller buttons', this.width * 0.5, by + 110, boxW - 16);
      }
      this.layoutBoxes.overlay = { type: 'encounter', x: bx, y: by, width: boxW, height: boxH };
      return;
    }

    // 5. Rogue-lite Multi-Branch Floor Node Selection
    if (expeditionEngine?.inDungeonRun && !expeditionEngine.dungeonMap && expeditionEngine.floorNodes.length > 0) {
      const nodes = expeditionEngine.floorNodes;
      const cardW = Math.min(480, stage.width);
      const cardH = Math.min(46, Math.max(32, Math.floor((stage.height - 32) / Math.max(1, nodes.length)) - 6));
      const totalH = nodes.length * (cardH + 6) + 20;
      const startY = Math.floor(stage.bottom - totalH + 20);

      this.ctx.fillStyle = '#fbbf24';
      this.ctx.font = 'bold 12px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('SELECT FLOOR DESTINATION [KEY 1, 2, 3 OR CLICK]:', this.width * 0.5, startY - 8, cardW);

      this.hitboxes.expeditionNodes = [];
      nodes.forEach((node, idx) => {
        const ny = startY + idx * (cardH + 6);
        const isSelected = idx === expeditionEngine.selectedNodeIndex;
        const nx = (this.width - cardW) / 2;

        this.ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.9)';
        this.ctx.fillRect(nx, ny, cardW, cardH);
        this.ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(56, 189, 248, 0.4)';
        this.ctx.lineWidth = isSelected ? 2 : 1;
        this.ctx.strokeRect(nx, ny, cardW, cardH);

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 12px Courier New, monospace';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`[${idx + 1}] ${node.icon} ${node.name.toUpperCase()}`, nx + 12, ny + 18, cardW - 24);

        this.ctx.fillStyle = node.danger === 'HIGH' ? '#f87171' : '#94a3b8';
        this.ctx.font = '10px Courier New, monospace';
        this.ctx.fillText(`${node.desc} (${node.danger})`, nx + 12, ny + cardH - 8, cardW - 24);

        this.hitboxes.expeditionNodes.push({ x: nx, y: ny, width: cardW, height: cardH, index: idx });
      });
      return;
    }

    if (!inDungeon) {
      // 6. Dungeon Start Gateway (If not inside a run)
      const cardW = Math.min(440, stage.width);
      const cardH = stage.short ? 88 : 106;
      const by = stage.bottom - cardH;
      const bx = (this.width - cardW) / 2;

      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      this.ctx.fillRect(bx, by, cardW, cardH);
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 1.5;
      this.ctx.strokeRect(bx, by, cardW, cardH);

      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = 'bold 13px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('WARDEN DUNGEON READY', this.width * 0.5, by + 20);

      const maxTextW = cardW - 24;
      this.ctx.fillStyle = '#e2e8f0';
      const bodyFont = '10px Courier New, monospace';
      const bodyLines = wrapLines(this.ctx,
        'Find the Warden Sigil → unseal the guardian → descend or extract.',
        maxTextW,
        bodyFont
      );
      this.ctx.font = bodyFont;
      bodyLines.slice(0, 2).forEach((line, index) => {
        this.ctx.fillText(line, this.width * 0.5, by + 38 + index * 13);
      });

      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = '10px Courier New, monospace';
      this.ctx.fillText(
        `Difficulty D${zone.difficulty}  ·  ${zone.floorCount || 5} floors  ·  12 lantern fuel per floor`,
        this.width * 0.5,
        by + cardH - 28,
        maxTextW
      );

      this.ctx.fillStyle = '#22c55e';
      this.ctx.font = 'bold 11px Courier New, monospace';
      this.ctx.fillText(
        this.touchMode || this.width < 620 ? '[B] START DUNGEON  ·  [C] EXIT' : '[B / SPACE] START DUNGEON  ·  [C / ESC] EXIT',
        this.width * 0.5,
        by + cardH - 10,
        maxTextW
      );
      this.layoutBoxes.overlay = { type: 'gateway', x: bx, y: by, width: cardW, height: cardH };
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

    const stage = this.getStageRect(6);
    const progress = ceremonyState?.progress ?? 1.0; // 0.0 -> 1.0
    const cx = this.width * 0.5;
    const cardW = Math.min(500, stage.width);
    const cardH = Math.min(195, Math.max(132, Math.floor(stage.height * 0.58)));
    const by = stage.bottom - cardH;
    const bx = (this.width - cardW) / 2;
    const topBand = Math.max(56, by - stage.top - 8);
    const size = Math.max(48, Math.min(150, Math.floor(topBand * 0.85)));
    const cy = stage.top + topBand * 0.5;

    // Converging Signal Rings
    for (let r = 0; r < 3; r++) {
      const radius = (size * 0.48) + ((this.animationTick * 4 + r * 28) % 64);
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

    this.ctx.fillStyle = 'rgba(7, 10, 18, 0.96)';
    this.ctx.fillRect(bx, by, cardW, cardH);
    this.ctx.strokeStyle = ceremonyState?.isPenalty ? '#ef4444' : '#4ade80';
    this.ctx.lineWidth = 2.5;
    this.ctx.strokeRect(bx, by, cardW, cardH);

    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = ceremonyState?.isPenalty ? '#f87171' : '#4ade80';
    this.ctx.font = `bold ${stage.short ? 12 : 14}px Courier New, monospace`;
    const banner = ceremonyState?.isPenalty
      ? '⚠️ STAGE MUTATION PENALTY ⚠️'
      : '✨ STAGE ASCENSION COMPLETE! ✨';
    this.ctx.fillText(banner, cx, by + 22, cardW - 16);

    if (toSp) {
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = `bold ${stage.short ? 13 : 15}px Courier New, monospace`;
      this.ctx.fillText(`${fromSp?.name || 'Companion'} ➔ ${toSp.name.toUpperCase()}`, cx, by + 44, cardW - 16);

      const elemStr = toSp.secondaryElement ? `${toSp.element} / ${toSp.secondaryElement}` : toSp.element;
      const gains = ceremonyState?.statGains || { maxHp: 0, atk: 0, def: 0, spd: 0 };
      const narrow = this.width < 520 || stage.short;
      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = `${narrow ? 10 : 12}px Courier New, monospace`;
      if (narrow) {
        this.ctx.fillText(`Stage: ${toSp.stage} • ${elemStr} · [${toSp.ability || 'Focus'}]`, cx, by + 64, cardW - 16);
        this.ctx.fillStyle = '#fde047';
        this.ctx.font = 'bold 10px Courier New, monospace';
        this.ctx.fillText(`+${gains.maxHp} HP  +${gains.atk} ATK  +${gains.def} DEF  +${gains.spd} SPD`, cx, by + 84, cardW - 16);
        if (cardH >= 155) {
          this.ctx.fillStyle = '#cbd5e1';
          this.ctx.font = '10px Courier New, monospace';
          this.ctx.fillText(`Unlocked: ${toSp.specialMove || 'Signal Burst'}`, cx, by + 104, cardW - 16);
        }
      } else {
        this.ctx.fillText(`Stage: ${toSp.stage} | Element: ${elemStr} | Ability: [${toSp.ability || 'Focus'}]`, cx, by + 70, cardW - 16);
        this.ctx.fillStyle = '#fde047';
        this.ctx.font = 'bold 12px Courier New, monospace';
        this.ctx.fillText(
          `STAT BOOST: +${gains.maxHp} HP  +${gains.atk} ATK  +${gains.def} DEF  +${gains.spd} SPD`,
          cx,
          by + 96,
          cardW - 16
        );
        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.font = '11px Courier New, monospace';
        this.ctx.fillText(`Special Technique Unlocked: ${toSp.specialMove || 'Signal Burst'}`, cx, by + 120, cardW - 16);
      }
    }

    const btnW = cardW - 40;
    const btnX = bx + 20;
    const btnY = by + cardH - 32;
    this.ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    this.ctx.fillRect(btnX, btnY, btnW, 24);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 1.5;
    this.ctx.strokeRect(btnX, btnY, btnW, 24);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 10px Courier New, monospace';
    this.ctx.fillText('TAP ANYWHERE OR PRESS [B / SPACE] TO CONTINUE', cx, btnY + 16, btnW - 10);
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

    const stage = this.getStageRect(6);
    const top = stage.top;
    const bottom = stage.bottom;
    const tall = stage.height >= 200;
    const bannerH = stage.short ? 32 : 38;
    const footerH = tall ? 26 : 6;
    const playTop = top + bannerH + 14;
    const playBottom = bottom - footerH;
    const playH = Math.max(44, playBottom - playTop);
    const size = Math.max(40, Math.min(150, Math.floor(playH * 0.78), Math.floor(this.width * 0.55)));
    const cx = Math.floor((this.width - size) / 2);
    const cy = Math.floor(playTop + (playH - size) / 2);

    this.hitboxes.pet = { x: cx, y: cy, width: size, height: size };

    if (nurseryState.isPeeking) {
      const spriteCanvas = spriteEngine.getSprite(pet.speciesId, 1, pet.species.element);
      const peekY = Math.max(playTop + 18, cy - 16);
      this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, cx, peekY, size, size);
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = `bold ${stage.short ? 16 : 22}px Courier New, monospace`;
      this.ctx.textAlign = 'center';
      this.ctx.fillText('\u2728 GIGGLE! \u2728', this.width * 0.5, Math.max(playTop + 14, peekY - 10));
    } else {
      const spriteCanvas = spriteEngine.getSprite(pet.speciesId, 0, pet.species.element);
      this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, cx, cy, size, size);

      const cushionW = size * 1.2;
      const cushionH = size * 0.65;
      const cushionX = (this.width - cushionW) / 2;
      const cushionY = cy + size * 0.35;

      this.ctx.fillStyle = 'rgba(244, 114, 182, 0.85)';
      this.ctx.fillRect(cushionX, cushionY, cushionW, cushionH);
      this.ctx.strokeStyle = '#fbcfe8';
      this.ctx.lineWidth = 3;
      this.ctx.strokeRect(cushionX, cushionY, cushionW, cushionH);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 15px Courier New, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('\ud83d\ude48 PEEK-A-...', this.width * 0.5, cushionY + cushionH * 0.58);
    }

    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(stage.x, top, stage.width, bannerH);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.strokeRect(stage.x, top, stage.width, bannerH);
    this.ctx.fillStyle = '#00f0ff';
    this.ctx.font = `bold ${stage.short ? 12 : 14}px Courier New, monospace`;
    this.ctx.textAlign = 'center';
    this.ctx.fillText(nurseryState.bannerText || 'Tap baby or press [B]', this.width / 2, top + bannerH * 0.64, stage.width - 16);
    if (tall) {
      this.ctx.fillStyle = '#f472b6';
      this.ctx.font = 'bold 12px Courier New, monospace';
      this.ctx.fillText(`Today's games · ${dailyProgress(pet, 'nursery_peek')}`, this.width / 2, bottom - 6, stage.width);
    }

    this.renderPetHearts();
  }

  // Shared safe-stage geometry for Target Toss animation, rendering, and hit detection
  getTargetTossBounds() {
    const stage = this.getStageRect(6);
    const bannerH = stage.short ? 32 : 40;
    const footH = 30;
    const playTop = stage.top + bannerH + 8;
    const playBottom = stage.bottom - footH - 8;
    const playH = Math.max(48, playBottom - playTop);
    const targetR = Math.min(28, Math.floor(playH * 0.22));
    const minY = playTop + targetR;
    const maxY = Math.max(minY, playBottom - targetR);
    const centerY = Math.floor((playTop + playBottom) / 2);
    return { stage, bannerH, footH, playTop, playBottom, playH, targetR, minY, maxY, centerY };
  }

  // FULLSCREEN TARGET TOSS MINI-GAME (IN-TRAINING STAGE)
  renderTargetTossScene(pet, tossState) {
    this.clear();
    this.renderElementBackground('WATER');

    const { stage, bannerH, footH, playTop, playBottom, playH, targetR, minY, maxY } = this.getTargetTossBounds();

    const size = Math.max(48, Math.min(136, Math.floor(playH * 0.72)));
    const petX = Math.floor(this.width * 0.2);
    const petY = Math.floor(playTop + (playH - size) / 2);

    const spriteCanvas = spriteEngine.getSprite(pet.speciesId, tossState.isThrowing ? 1 : 0, pet.species.element);
    this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, petX, petY, size, size);

    const targetX = Math.floor(this.width * 0.75);
    const targetY = Math.max(minY, Math.min(maxY, tossState.targetY));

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

    if (tossState.ballActive) {
      this.ctx.fillStyle = '#00f0ff';
      this.ctx.beginPath();
      this.ctx.arc(tossState.ballX, Math.max(playTop, Math.min(playBottom, tossState.ballY)), 12, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }

    const bannerW = Math.min(540, stage.width);
    const bannerX = (this.width - bannerW) / 2;
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(bannerX, stage.top, bannerW, bannerH);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(bannerX, stage.top, bannerW, bannerH);

    this.ctx.fillStyle = tossState.bannerColor || '#00f0ff';
    this.ctx.font = `bold ${stage.short ? 11 : 14}px Courier New, monospace`;
    this.ctx.textAlign = 'center';
    this.ctx.fillText(tossState.bannerText || '\ud83c\udfaf TIMING DRILL: PRESS [B] OR CLICK TO LAUNCH!', this.width * 0.5, stage.top + bannerH * 0.64, bannerW - 14);

    const footW = Math.min(360, stage.width * 0.85);
    const footX = (this.width - footW) / 2;
    const footY = stage.bottom - footH;
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    this.ctx.fillRect(footX, footY, footW, footH);
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 12px Courier New, monospace';
    this.ctx.fillText(`BULLSEYES HIT: ${pet.targetDrillsHit || 0} / 5 TARGET`, this.width * 0.5, footY + 20, footW - 12);
  }

  // FULLSCREEN COSMIC MEDITATION SCENE (APEX STAGE)
  renderCosmicMeditationScene(pet, medState) {
    this.clear();
    this.renderElementBackground('ASTRAL');

    const stage = this.getStageRect(6);
    const bannerH = stage.short ? 32 : 40;
    const barH = 20;
    const playTop = stage.top + bannerH + 10;
    const playBottom = stage.bottom - barH - 12;
    const playH = Math.max(52, playBottom - playTop);
    const midY = playTop + playH / 2;

    const size = Math.max(48, Math.min(168, Math.floor(playH * 0.72)));
    const cx = (this.width - size) / 2;
    const cy = midY - size / 2;

    const pulse = Math.sin(this.animationTick * 0.15) * Math.min(16, playH * 0.08);
    this.ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.arc(this.width * 0.5, midY, Math.max(10, size * 0.56 + pulse), 0, Math.PI * 2);
    this.ctx.stroke();

    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(this.width * 0.5, midY, Math.max(16, size * 0.76 + pulse * 1.3), 0, Math.PI * 2);
    this.ctx.stroke();

    const spriteCanvas = spriteEngine.getSprite(pet.speciesId, (this.animationTick % 2), pet.species.element);
    this.ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, cx, cy, size, size);

    const bannerW = Math.min(540, stage.width);
    const bannerX = (this.width - bannerW) / 2;
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(bannerX, stage.top, bannerW, bannerH);
    this.ctx.strokeStyle = '#c084fc';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(bannerX, stage.top, bannerW, bannerH);

    this.ctx.fillStyle = '#e9d5ff';
    this.ctx.font = `bold ${stage.short ? 11 : 14}px Courier New, monospace`;
    this.ctx.textAlign = 'center';
    this.ctx.fillText(medState.bannerText || '\ud83d\udd2e CELESTIAL HARMONIZATION: HOLD TO CHANNEL', this.width * 0.5, stage.top + bannerH * 0.64, bannerW - 14);

    const barW = Math.min(320, stage.width * 0.78);
    const barX = (this.width - barW) / 2;
    const barY = stage.bottom - barH;
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fillRect(barX, barY, barW, barH);
    this.ctx.fillStyle = '#c084fc';
    this.ctx.fillRect(barX, barY, (barW * (medState.progress || 0)) / 100, barH);
    this.ctx.strokeStyle = '#a855f7';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(barX, barY, barW, barH);
  }
}