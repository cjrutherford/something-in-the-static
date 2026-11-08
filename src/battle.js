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
      specialMove: pet1.specialMove || 'Signal Blast'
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
    this.p1Charge = 1;
    this.baseIntentCycle = ['attack', 'hex', 'attack', 'charge', 'heavy', 'brace'];
    this.enragedIntentCycle = ['attack', 'heavy', 'hex', 'attack', 'brace', 'heavy'];
    this.intentCycle = this.baseIntentCycle;
    this.intentIndex = 0;
    this.p2Intent = this.intentCycle[0];
    this.p2Enraged = false;
    this.p1Status = { burn: 0 };
    this.p2Brace = false;
    this.p1Guarding = false;
    const p1TypeStr = this.p1.secondaryElement ? `${this.p1.element}/${this.p1.secondaryElement}` : this.p1.element;
    const p2TypeStr = this.p2.secondaryElement ? `${this.p2.element}/${this.p2.secondaryElement}` : this.p2.element;
    this.onLog(`⚔️ BATTLE START! [${this.p1.name} (${p1TypeStr})] VS [${this.p2.name} (${p2TypeStr})]!`);
    this.onLog('🛡️ Focus: ATTACK +1, GUARD +2, SPECIAL costs 3.');
    this.onLog('👁️ Rival intent: attack.');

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

  canUseSpecial() {
    return this.inProgress && (this.p1Charge || 0) >= 3;
  }

  get enemyIntent() {
    return this.p2Intent || 'attack';
  }

  executeTurn(p1ActionType = 'attack', p1Multiplier = 1.0) {
    if (!this.inProgress) return null;

    if (p1ActionType === 'special' && (this.p1Charge || 0) < 3) {
      this.onLog('⚠️ Not enough Focus for a special. Attack or guard to build 3 pips.');
      return {
        winner: null,
        blocked: true,
        p1Hp: this.p1.hp,
        p2Hp: this.p2.hp,
        p1Charge: this.p1Charge || 0,
        p2Intent: this.p2Intent || 'attack',
        turn: this.turn
      };
    }

    let p1Dmg = 0;
    let p2Dmg = 0;
    let logMessages = [];
    this.p1Guarding = p1ActionType === 'guard';

    const rollP1 = Math.random() * 0.4 + 0.8;
    const rollP2 = Math.random() * 0.4 + 0.8;
    const multElemP1 = this.getTypeAdvantage(this.p1.element, this.p2.element, this.p2.secondaryElement);
    const multElemP2 = this.getTypeAdvantage(this.p2.element, this.p1.element, this.p1.secondaryElement);

    const isCritP1 = Math.random() < 0.25;
    const isCritP2 = Math.random() < 0.25;

    // Passive: Blazing Aura (+35% when HP < 35%)
    const p1Aura = (this.p1.ability === 'Blazing Aura' && this.p1.hp < this.p1.maxHp * 0.35) ? 1.35 : 1.0;
    const p2Aura = (this.p2.ability === 'Blazing Aura' && this.p2.hp < this.p2.maxHp * 0.35) ? 1.35 : 1.0;
    const enragedMult = this.p2Enraged ? 1.25 : 1.0;

    // Player 1
    if (p1ActionType === 'guard') {
      this.p1Charge = Math.min(3, (this.p1Charge || 0) + 2);
      sound.trainingHit();
      logMessages.push(`🛡️ ${this.p1.name} raised a guard and built Focus (${this.p1Charge}/3).`);
    } else if (p1ActionType === 'special') {
      this.p1Charge = Math.max(0, (this.p1Charge || 0) - 3);
      sound.specialAttack();
      p1Dmg = Math.max(8, Math.floor((this.p1.atk * 1.5 - this.p2.def * 0.45) * rollP1 * multElemP1 * p1Multiplier * p1Aura));
      const chargeText = p1Multiplier > 1.05 ? ` [CHARGE x${p1Multiplier.toFixed(2)}]` : '';
      logMessages.push(`⚡ ${this.p1.name} spent 3 Focus on [${this.p1.specialMove}] for ${p1Dmg} dmg!${chargeText} ${multElemP1 > 1.1 ? '🔥 SUPER EFFECTIVE!' : multElemP1 < 0.9 ? '🛡️ RESISTED' : ''}`);
    } else {
      this.p1Charge = Math.min(3, (this.p1Charge || 0) + 1);
      sound.trainingHit();
      const crit = isCritP1 ? 1.4 : 1.0;
      p1Dmg = Math.max(5, Math.floor((this.p1.atk - this.p2.def * 0.35) * rollP1 * multElemP1 * crit * p1Multiplier * p1Aura));
      const chargeText = p1Multiplier > 1.05 ? ` [CHARGE x${p1Multiplier.toFixed(2)}]` : '';
      logMessages.push(`🥊 ${this.p1.name} attacked for ${p1Dmg} dmg!${chargeText} ${isCritP1 ? '💥 CRITICAL!' : ''} (+1 Focus)`);
    }

    if (this.p2Brace && p1Dmg > 0) {
      p1Dmg = Math.floor(p1Dmg * 0.5);
      this.p2Brace = false;
      logMessages.push(`🛡️ ${this.p2.name}'s brace halved the hit to ${p1Dmg}.`);
    }

    // Passive: Reactive Plating
    if (this.p2.ability === 'Reactive Plating' && p1Dmg > 10) {
      const reflect = Math.floor(p1Dmg * 0.2);
      this.p1.hp = Math.max(0, this.p1.hp - reflect);
      logMessages.push(`🛡️ ${this.p2.name}'s [Reactive Plating] reflected ${reflect} damage back!`);
    }

    // Player 2 follows a deterministic intent cycle:
    // attack -> hex -> attack -> charge -> heavy -> brace.
    const intent = this.p2Intent || 'attack';
    if (intent === 'hex') {
      if (this.p1Guarding) {
        logMessages.push(`🛡️ Guard resisted ${this.p2.name}'s hex — no burn.`);
      } else {
        this.p1Status.burn = 2;
        logMessages.push(`🔥 ${this.p2.name} hexed ${this.p1.name}: BURN for 2 turns!`);
      }
    } else if (intent === 'charge') {
      logMessages.push(`⚠️ ${this.p2.name} is gathering energy — GUARD next turn!`);
    } else if (intent === 'heavy') {
      const crit = isCritP2 ? 1.2 : 1.0;
      p2Dmg = Math.max(10, Math.floor((this.p2.atk * 1.7 - this.p1.def * 0.35) * rollP2 * multElemP2 * crit * p2Aura * enragedMult));
      logMessages.push(`💥 ${this.p2.name} unleashed a HEAVY STRIKE for ${p2Dmg} dmg!`);
    } else if (intent === 'brace') {
      this.p2Brace = true;
      logMessages.push(`🛡️ ${this.p2.name} braces — the next damaging hit is halved.`);
    } else {
      const crit = isCritP2 ? 1.4 : 1.0;
      p2Dmg = Math.max(5, Math.floor((this.p2.atk - this.p1.def * 0.35) * rollP2 * multElemP2 * crit * p2Aura * enragedMult));
      logMessages.push(`🥊 ${this.p2.name} struck for ${p2Dmg} dmg ${crit > 1 ? '💥 CRITICAL!' : ''}`);
    }

    if (this.p1Guarding && p2Dmg > 0) {
      const absorbed = Math.floor(p2Dmg * 0.65);
      p2Dmg = Math.max(0, p2Dmg - absorbed);
      logMessages.push(`🛡️ Guard absorbed ${absorbed} damage!`);
    }

    this.p2.hp = Math.max(0, this.p2.hp - p1Dmg);
    this.p1.hp = Math.max(0, this.p1.hp - p2Dmg);

    if (this.p1Status.burn > 0) {
      const burnDmg = Math.max(2, Math.floor(this.p1.maxHp * 0.04));
      this.p1.hp = Math.max(0, this.p1.hp - burnDmg);
      this.p1Status.burn--;
      logMessages.push(`🔥 Burn deals ${burnDmg} damage (${this.p1Status.burn} turns left).`);
    }

    if (!this.p2Enraged && this.p2.hp > 0 && this.p2.hp <= this.p2.maxHp * 0.35) {
      this.p2Enraged = true;
      this.intentCycle = this.enragedIntentCycle;
      this.intentIndex = 0;
      this.p2Intent = this.intentCycle[0];
      logMessages.push(`🔥 ${this.p2.name} is ENRAGED! Damage +25% and the intent cycle accelerates.`);
    } else {
      this.intentIndex = (this.intentIndex + 1) % this.intentCycle.length;
      this.p2Intent = this.intentCycle[this.intentIndex];
    }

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
    return {
      winner: null,
      p1Hp: this.p1.hp,
      p2Hp: this.p2.hp,
      p1Charge: this.p1Charge,
      p2Intent: this.p2Intent,
      p1Status: { ...this.p1Status },
      p2Brace: this.p2Brace,
      p2Enraged: this.p2Enraged,
      guarding: this.p1Guarding
    };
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
