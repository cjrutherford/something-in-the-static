import { sound } from './sound.js';
import { ALL_SPECIES } from './creatures.js';
import { prefersReducedMotion } from './a11y.js';
import confetti from 'canvas-confetti';

export class BattleEngine {
  constructor(onLogCallback, onUpdateHpCallback, onFinishCallback) {
    this.onLog = onLogCallback || console.log;
    this.onUpdateHp = onUpdateHpCallback || (() => {});
    this.onFinish = onFinishCallback || (() => {});
    this.inProgress = false;
  }

  startBattle(pet1, pet2, isPVP = false) {
    this.inProgress = true;
    this.p1 = {
      name: pet1.name || pet1.speciesName,
      speciesKey: pet1.speciesKey || pet1.speciesId || 'pyrodrake',
      element: pet1.element || 'FIRE',
      secondaryElement: pet1.secondaryElement || null,
      ability: pet1.ability || 'Battle Focus',
      hp: pet1.hp || 100,
      maxHp: pet1.maxHp || 100,
      atk: pet1.atk || 25,
      def: pet1.def || 15,
      spd: pet1.spd || 15,
      specialMove: pet1.specialMove || 'Aether Blast'
    };

    this.p2 = {
      name: pet2.name || pet2.speciesName,
      speciesKey: pet2.speciesKey || pet2.speciesId || 'voltstrike',
      element: pet2.element || 'CYBER',
      secondaryElement: pet2.secondaryElement || null,
      ability: pet2.ability || 'Battle Focus',
      hp: pet2.hp || 100,
      maxHp: pet2.maxHp || 100,
      atk: pet2.atk || 25,
      def: pet2.def || 15,
      spd: pet2.spd || 15,
      specialMove: pet2.specialMove || 'Plasma Burst'
    };

    this.turn = 1;
    this.isPVP = isPVP;
    const p1TypeStr = this.p1.secondaryElement ? `${this.p1.element}/${this.p1.secondaryElement}` : this.p1.element;
    const p2TypeStr = this.p2.secondaryElement ? `${this.p2.element}/${this.p2.secondaryElement}` : this.p2.element;
    this.onLog(`⚔️ BATTLE START! [${this.p1.name} (${p1TypeStr})] VS [${this.p2.name} (${p2TypeStr})]!`);

    // Trigger Entrance Passive Abilities (e.g. Apex Pressure, Toxageddon)
    if (this.p1.ability === 'Apex Pressure') {
      this.p2.atk = Math.floor(this.p2.atk * 0.85);
      this.p2.def = Math.floor(this.p2.def * 0.85);
      this.onLog(`👑 ${this.p1.name}'s [Apex Pressure] lowered rival stats by 15%!`);
    }
    if (this.p2.ability === 'Apex Pressure') {
      this.p1.atk = Math.floor(this.p1.atk * 0.85);
      this.p1.def = Math.floor(this.p1.def * 0.85);
      this.onLog(`👑 Rival's [Apex Pressure] intimidated ${this.p1.name} (-15% Stats)!`);
    }
    if (this.p1.ability === 'Toxageddon') {
      this.onLog(`☣️ ${this.p1.name}'s [Toxageddon] flooded the arena with toxic miasma!`);
    }

    this.onUpdateHp(this.p1.hp, this.p2.hp, this.p1.maxHp, this.p2.maxHp);
  }

  // Dual-Type effectiveness multiplier
  getTypeAdvantage(atkElem, defElem1, defElem2 = null) {
    const table = {
      FIRE: { EARTH: 1.4, WATER: 0.7, POISON: 1.0 },
      WATER: { FIRE: 1.4, CYBER: 0.7, POISON: 0.8 },
      EARTH: { CYBER: 1.4, FIRE: 0.7, POISON: 1.3 },
      CYBER: { WATER: 1.4, EARTH: 0.7, VOID: 1.2, ASTRAL: 0.8 },
      VOID: { ASTRAL: 1.4, CYBER: 0.8, POISON: 1.2 },
      ASTRAL: { VOID: 1.4, CYBER: 1.2 },
      POISON: { WATER: 1.2, EARTH: 0.7, VOID: 0.8, ASTRAL: 0.8 }
    };
    let mult = table[atkElem]?.[defElem1] || 1.0;
    if (defElem2) {
      const mult2 = table[atkElem]?.[defElem2] || 1.0;
      mult = mult * mult2;
    }
    return mult;
  }

  executeTurn(p1ActionType = 'attack', p2ActionType = 'attack', p1Multiplier = 1.0) {
    if (!this.inProgress) return null;

    let p1Dmg = 0;
    let p2Dmg = 0;
    let logMessages = [];

    const rollP1 = Math.random() * 0.4 + 0.8;
    const rollP2 = Math.random() * 0.4 + 0.8;
    const multElemP1 = this.getTypeAdvantage(this.p1.element, this.p2.element, this.p2.secondaryElement);
    const multElemP2 = this.getTypeAdvantage(this.p2.element, this.p1.element, this.p1.secondaryElement);

    const isCritP1 = Math.random() < 0.25;
    const isCritP2 = Math.random() < 0.25;

    // Passive: Blazing Aura (+35% when HP < 35%)
    const p1Aura = (this.p1.ability === 'Blazing Aura' && this.p1.hp < this.p1.maxHp * 0.35) ? 1.35 : 1.0;
    const p2Aura = (this.p2.ability === 'Blazing Aura' && this.p2.hp < this.p2.maxHp * 0.35) ? 1.35 : 1.0;

    // Player 1
    if (p1ActionType === 'special') {
      sound.specialAttack();
      p1Dmg = Math.max(8, Math.floor((this.p1.atk * 1.5 - this.p2.def * 0.45) * rollP1 * multElemP1 * p1Multiplier * p1Aura));
      const chargeText = p1Multiplier > 1.05 ? ` [CHARGE x${p1Multiplier.toFixed(2)}]` : '';
      logMessages.push(`⚡ ${this.p1.name} unleashed [${this.p1.specialMove}] for ${p1Dmg} dmg!${chargeText} ${multElemP1 > 1.1 ? '🔥 SUPER EFFECTIVE!' : multElemP1 < 0.9 ? '🛡️ RESISTED' : ''}`);
    } else {
      sound.trainingHit();
      const crit = isCritP1 ? 1.4 : 1.0;
      p1Dmg = Math.max(5, Math.floor((this.p1.atk - this.p2.def * 0.35) * rollP1 * multElemP1 * crit * p1Multiplier * p1Aura));
      const chargeText = p1Multiplier > 1.05 ? ` [CHARGE x${p1Multiplier.toFixed(2)}]` : '';
      logMessages.push(`🥊 ${this.p1.name} attacked for ${p1Dmg} dmg!${chargeText} ${isCritP1 ? '💥 CRITICAL!' : ''}`);
    }

    // Passive: Reactive Plating
    if (this.p2.ability === 'Reactive Plating' && p1Dmg > 10) {
      const reflect = Math.floor(p1Dmg * 0.2);
      this.p1.hp = Math.max(0, this.p1.hp - reflect);
      logMessages.push(`🛡️ ${this.p2.name}'s [Reactive Plating] reflected ${reflect} damage back!`);
    }

    // Player 2
    if (p2ActionType === 'special') {
      p2Dmg = Math.max(8, Math.floor((this.p2.atk * 1.5 - this.p1.def * 0.45) * rollP2 * multElemP2 * p2Aura));
      logMessages.push(`⚡ ${this.p2.name} countered with [${this.p2.specialMove}] for ${p2Dmg} dmg! ${multElemP2 > 1.1 ? '💥 SUPER EFFECTIVE!' : multElemP2 < 0.9 ? '🛡️ RESISTED' : ''}`);
    } else {
      const crit = isCritP2 ? 1.4 : 1.0;
      p2Dmg = Math.max(5, Math.floor((this.p2.atk - this.p1.def * 0.35) * rollP2 * multElemP2 * crit * p2Aura));
      logMessages.push(`🥊 ${this.p2.name} struck for ${p2Dmg} dmg ${isCritP2 ? '💥 CRITICAL!' : ''}`);
    }

    this.p2.hp = Math.max(0, this.p2.hp - p1Dmg);
    this.p1.hp = Math.max(0, this.p1.hp - p2Dmg);

    this.onUpdateHp(this.p1.hp, this.p2.hp, this.p1.maxHp, this.p2.maxHp);
    logMessages.forEach(msg => this.onLog(msg));

    if (this.p1.hp <= 0 && this.p2.hp <= 0) {
      this.inProgress = false;
      sound.defeat();
      this.onLog(`⚖️ DOUBLE K.O.! Stalemate!`);
      this.onFinish('draw');
      return { winner: 'draw', p1Hp: 0, p2Hp: 0 };
    } else if (this.p2.hp <= 0) {
      this.inProgress = false;
      sound.victory();
      if (!prefersReducedMotion()) confetti({ particleCount: 85, spread: 75, origin: { y: 0.6 } });
      this.onLog(`🏆 VICTORY! ${this.p1.name} conquered the arena!`);
      this.onFinish('p1');
      return { winner: 'p1', p1Hp: this.p1.hp, p2Hp: 0 };
    } else if (this.p1.hp <= 0) {
      this.inProgress = false;
      sound.defeat();
      this.onLog(`💀 DEFEAT! ${this.p1.name} was knocked out!`);
      this.onFinish('p2');
      return { winner: 'p2', p1Hp: 0, p2Hp: this.p2.hp };
    }

    this.turn++;
    return { winner: null, p1Hp: this.p1.hp, p2Hp: this.p2.hp };
  }
}

// NPC Challengers representing all elemental paths & Apex bosses
export const NPC_CHALLENGERS = [
  { name: 'Wild Emberpup', speciesName: 'Emberpup', speciesId: 'emberpup', element: 'FIRE', hp: 45, maxHp: 45, atk: 14, def: 8, spd: 11, specialMove: 'Flame Bark' },
  { name: 'Gladiator Pyrodrake', speciesName: 'Pyrodrake', speciesId: 'pyrodrake', element: 'FIRE', hp: 105, maxHp: 105, atk: 28, def: 18, spd: 16, specialMove: 'Blaze Breath' },
  { name: 'Abyssal Craboroc', speciesName: 'Craboroc', speciesId: 'craboroc', element: 'WATER', hp: 115, maxHp: 115, atk: 22, def: 28, spd: 12, specialMove: 'Iron Vise' },
  { name: 'Cyber Voltstrike', speciesName: 'Voltstrike', speciesId: 'voltstrike', element: 'CYBER', hp: 95, maxHp: 95, atk: 27, def: 19, spd: 22, specialMove: 'Plasma Blade' },
  { name: 'Guardian Titan-Crag', speciesName: 'Titan-Crag', speciesId: 'titancrag', element: 'EARTH', hp: 285, maxHp: 285, atk: 48, def: 70, spd: 20, specialMove: 'Earthquake Trample' },
  { name: 'Sovereign Ignis-Rex', speciesName: 'Ignis-Rex', speciesId: 'ignisrex', element: 'FIRE', hp: 240, maxHp: 240, atk: 62, def: 42, spd: 32, specialMove: 'Supernova Roar' },
  { name: 'Reaper Ghoullion', speciesName: 'Reaper-Ghoullion', speciesId: 'reaperghoullion', element: 'VOID', hp: 215, maxHp: 215, atk: 72, def: 36, spd: 45, specialMove: 'Soul Harvester' },
  { name: 'APEX Sol-Emperor', speciesName: 'Sol-Emperor Drakon', speciesId: 'apex_solemperor', element: 'FIRE', hp: 480, maxHp: 480, atk: 135, def: 95, spd: 82, specialMove: 'Cosmic Solar Ray' },
  { name: 'APEX Omni-Nexus', speciesName: 'Omni-Nexus Prime', speciesId: 'apex_omninexus', element: 'CYBER', hp: 470, maxHp: 470, atk: 140, def: 100, spd: 90, specialMove: 'Zero-Point Annihilation' }
];
