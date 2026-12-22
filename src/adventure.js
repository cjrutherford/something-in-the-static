import { recognizeFind } from './field_notes.js';
import { thresholds } from './journal.js';
import { DungeonMap } from './dungeon_generator.js';
import { sound } from './sound.js';
import { autoSave } from './storage.js';
import { ALL_SPECIES } from './creatures.js';
import { WARDEN_DOSSIERS } from './lore.js';
import { buildPuzzle, recoverInscription, resolveRoomLore } from './dungeon_riddles.js';
import { SEASON_CHALLENGES } from './seasons.js';
import { MotionTracker } from './motion.js';

const withInscription = (text, inscription) => inscription ? `${text} A line on the wall reads: "${inscription}"` : text;

// One inventory key per ledger kind. `relics` is ledger-only because relics are
// forged, not stacked. Keeping this in one place stops the run summary and the
// carried inventory from drifting apart.
export const LOOT_INVENTORY_KEYS = {
  shards: 'elementalShards',
  runes: 'ancientRunes',
  meat: 'meat',
  berries: 'energyBerries'
};

// 5 Thematic Exploration Zones with Distinct Hazard Levels & Visual Themes
export const EXPEDITION_ZONES = [
  {
    id: 'sunlit_plains',
    name: 'Sunlit Plains',
    element: 'EARTH',
    description: 'Breezy grassy plains bathed in radiant solar daylight. Gentle foraging ground.',
    difficulty: 1,
    floorCount: 5,
    wildEncounters: ['puffil', 'emberpup', 'scaleling', 'floraling'],
    bossId: 'titancrag',
    dropWeights: { meat: 35, energyBerry: 35, shards: 20, ancientRune: 10 }
  },
  {
    id: 'ember_ridge',
    name: 'Ember Ridge',
    element: 'FIRE',
    description: 'Volcanic crags and smoking fissures testing physical fortitude.',
    difficulty: 2,
    floorCount: 6,
    wildEncounters: ['emberpup', 'pyrodrake', 'magmasaur', 'torchhound'],
    bossId: 'volcanobeast',
    dropWeights: { meat: 30, energyBerry: 25, shards: 30, ancientRune: 15 }
  },
  {
    id: 'abyssal_reef',
    name: 'Abyssal Reef',
    element: 'WATER',
    description: 'Submerged coral trenches pulsing with bioluminescent tides.',
    difficulty: 3,
    floorCount: 6,
    wildEncounters: ['droplette', 'tidefin', 'craboroc', 'aerofin', 'abysswalker'],
    bossId: 'tideleviathan',
    dropWeights: { meat: 25, energyBerry: 25, shards: 30, ancientRune: 20 }
  },
  {
    id: 'cyber_grid',
    name: 'Cyber Grid',
    element: 'CYBER',
    description: 'Digital matrix highways constructed of neon flux pathways.',
    difficulty: 4,
    floorCount: 7,
    wildEncounters: ['bitling', 'bytebug', 'voltstrike', 'gearjaw', 'photonwasp'],
    bossId: 'dreadpanzer',
    dropWeights: { meat: 20, energyBerry: 20, shards: 35, ancientRune: 25 }
  },
  {
    id: 'void_nexus',
    name: 'Void Nexus',
    element: 'VOID',
    description: 'Gravity-defying dimensional rift at the boundary of spacetime.',
    difficulty: 5,
    floorCount: 8,
    wildEncounters: ['gloomkin', 'spookat', 'specterling', 'fangclaw', 'hellpup'],
    bossId: 'chaoschimera',
    dropWeights: { meat: 15, energyBerry: 15, shards: 40, ancientRune: 30 }
  },
  {
    id: 'prism_reach',
    name: 'Prism Reach',
    element: 'ASTRAL',
    description: 'A suspended causeway of refracted light. Sound carries further than sight.',
    difficulty: 5,
    floorCount: 6,
    wildEncounters: ['glintling', 'chimelet', 'sonari', 'prismarch'],
    bossId: 'apex_aetherwyrm',
    seasonChallengeId: 'harmonic-resonance',
    // The first threshold is approachable by a Champion. The last faces an Ascendant.
    guardianScale: [0.47, 0.50, 0.58, 0.72, 0.92, 1],
    dropWeights: { meat: 15, energyBerry: 15, shards: 40, ancientRune: 30 }
  }
];

export const NODE_TYPES = {
  FORAGE: { id: 'forage', name: 'Forage Glade', icon: '🌿', desc: 'Lush terrain with edible berries and herbs' },
  SHRINE: { id: 'shrine', name: 'Ancient Shrine', icon: '🏛️', desc: 'Runic monument holding ancient relic blessings' },
  MINE: { id: 'mine', name: 'Crystal Geode', icon: '💎', desc: 'Rich crystal deposit with elemental shards' },
  CAMPFIRE: { id: 'campfire', name: 'Warm Campfire', icon: '⛺', desc: 'Rest site to restore energy and warm carrier eggs' },
  BATTLE: { id: 'battle', name: 'Territorial Beast', icon: '⚔️', desc: 'Wild resident guarding the pathway' },
  CHEST: { id: 'chest', name: 'Relic Cache', icon: '🎁', desc: 'Hidden chest containing ancient equipment and resources' },
  BOSS: { id: 'boss', name: 'Zone Guardian', icon: '👑', desc: 'Colossal apex guardian blocking extraction' }
};

export class ExpeditionEngine {
  constructor(pet, onEventCallback) {
    this.pet = pet;
    this.onEvent = onEventCallback || (() => {});
    this.isStepping = false;

    // Rogue-lite Dungeon Crawl State
    this.inDungeonRun = false;
    this.floorIndex = 0;
    this.totalFloors = 5;
    this.floorNodes = [];
    this.selectedNodeIndex = 0;
    this.activeNode = null;
    this.lootCollected = { meat: 0, berries: 0, shards: 0, runes: 0 };
    this.lanternBurnedOut = false;
    this.activeEncounter = null;
    this.timingMinigame = null; // { progress: 0, speed: 0.05, targetMin: 0.4, targetMax: 0.6 }
    
    // Hardware accelerometer tracking (permission-gated on iOS).
    this.motion = new MotionTracker({ onStep: () => this.registerHardwareStep() });
  }

  // The single loot ledger. Every run reward and every loss goes through here,
  // so `lootCollected` and `pet.inventory` can never disagree.
  addLoot(kind, amount = 1) {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (n <= 0 || !LOOT_INVENTORY_KEYS[kind]) return 0;

    this.lootCollected = this.lootCollected || { meat: 0, berries: 0, shards: 0, runes: 0, relics: 0 };
    this.lootCollected[kind] = (this.lootCollected[kind] || 0) + n;

    const key = LOOT_INVENTORY_KEYS[kind];
    this.pet.inventory = this.pet.inventory || {};
    this.pet.inventory[key] = (this.pet.inventory[key] || 0) + n;
    return n;
  }

  // Removes at most what this run actually collected, so a retreat can never
  // eat inventory the player carried in from a previous run.
  removeLoot(kind, amount = 1) {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (n <= 0 || !LOOT_INVENTORY_KEYS[kind] || !this.lootCollected) return 0;

    const collected = this.lootCollected[kind] || 0;
    const removed = Math.min(n, collected);
    if (removed <= 0) return 0;

    this.lootCollected[kind] = collected - removed;
    const key = LOOT_INVENTORY_KEYS[kind];
    this.pet.inventory = this.pet.inventory || {};
    this.pet.inventory[key] = Math.max(0, (this.pet.inventory[key] || 0) - removed);
    return removed;
  }

  get currentZone() {
    const idx = Math.max(0, Math.min(EXPEDITION_ZONES.length - 1, this.pet.currentZoneIndex || 0));
    return EXPEDITION_ZONES[idx];
  }

  setZone(zoneIndex) {
    if (zoneIndex >= 0 && zoneIndex < EXPEDITION_ZONES.length) {
      this.pet.currentZoneIndex = zoneIndex;
      this.inDungeonRun = false;
      this.floorIndex = 0;
      this.floorNodes = [];
      this.activeNode = null;
      this.activeEncounter = null;
      autoSave(this.pet);
      return true;
    }
    return false;
  }

  // Start a fresh rogue-lite expedition run
  startDungeonRun() {
    const zone = this.currentZone;
    this.inDungeonRun = true;
    this.floorIndex = 0;
    this.totalFloors = zone.floorCount || 5;
    this.lootCollected = { meat: 0, berries: 0, shards: 0, runes: 0, relics: 0 };
    this.activeNode = null;
    this.activeEncounter = null;
    this.timingMinigame = null;
    this.nodeResult = null;
    this.activePuzzle = null;
    this.selectedNodeIndex = 0;
    this.floorNodes = [];
    this.maxTorch = 12;
    this.torch = this.maxTorch;
    this.lanternBurnedOut = false;
    this.dungeonMap = new DungeonMap(zone, this.floorIndex, this.totalFloors);
    this.lastSigilDistance = this.dungeonMap.getSigilBearing?.().distance ?? null;
    sound.select();

    const result = {
      type: 'dungeon_start',
      text: `🗺️ ENTERED ${zone.name.toUpperCase()} — Floor 1/${this.totalFloors}. Find the Warden Sigil to unseal the guardian.`
    };
    this.onEvent(result);
    return result;
  }

  // Generate 2-3 branching nodes for the current floor

  // TOP-DOWN DUNGEON ROOM EXPLORATION
  moveRoom(direction) {
    if (!this.dungeonMap) return false;
    const moved = this.dungeonMap.move(direction);

    if (!moved) {
      if (this.dungeonMap.lastMoveReason === 'sealed') {
        this.onEvent({ type: 'sealed', text: '🔒 The Warden Gate is sealed. Find the Warden Sigil first.' });
      }
      return false;
    }

    this.torch = Math.max(0, (this.torch ?? this.maxTorch) - 1);
    this.pet.recordExpeditionSteps(2);
    sound.switchClick('medium');

    if (this.torch === 0) {
      this.lanternBurnedOut = true;
      this.pet.energy = Math.max(0, this.pet.energy - 2);
      this.pet.happiness = Math.max(0, this.pet.happiness - 1);
    }

    const room = this.dungeonMap.getCurrentRoom();
    const objective = this.dungeonMap.getObjective();
    const bearing = this.dungeonMap.getSigilBearing?.() || null;
    const previousDistance = this.lastSigilDistance;
    const resonanceHint = bearing
      ? bearing.distance === 0
        ? ' ★ The sigil is in this room.'
        : previousDistance === null || previousDistance === undefined
          ? ` ★ Sigil: ${bearing.hint}.`
          : bearing.distance < previousDistance
            ? ' ★ The sigil resonance grows stronger.'
            : bearing.distance > previousDistance
              ? ' ★ The sigil resonance fades.'
              : ''
      : '';
    this.lastSigilDistance = bearing?.distance ?? null;
    const roomHint = room.entity && !room.isCleared
      ? ` ${room.entity.icon} ${room.entity.name} waits here.`
      : room.isCleared ? ' The room is cleared.' : '';
    const lightHint = this.torch === 0 ? ' 🕯️ Your lantern is out — every step costs stamina.' : '';
    const eventResult = {
      type: 'room_entered',
      room,
      objective,
      torch: this.torch,
      sigilBearing: bearing,
      text: `Entered ${room.name}. Objective: ${objective}.${roomHint}${resonanceHint}${lightHint}`
    };
    this.onEvent(eventResult);
    return true;
  }

  interactCurrentRoom() {
    if (!this.dungeonMap) return false;
    const room = this.dungeonMap.getCurrentRoom();
    if (!room) return false;

    if (room.isBoss) {
      if (!this.dungeonMap.sigilFound) {
        const blocked = { type: 'sealed', text: '🔒 The guardian is sealed. Claim the Warden Sigil first.' };
        this.onEvent(blocked);
        return blocked;
      }
      if (this.dungeonMap.bossDefeated) {
        const ready = { type: 'stairs_ready', text: '🪜 The guardian is defeated. Descend or extract.' };
        this.onEvent(ready);
        return ready;
      }
      return this.resolveBattleNode(true);
    }

    if (!room.entity || room.isCleared) {
      if (room.type === 'spawn') {
        const safe = { type: 'room_cleared', text: '🚪 Sanctuary Gateway — the way back to the surface.' };
        this.onEvent(safe);
        return safe;
      }
      return false;
    }

    const ent = room.entity;
    const fakeNode = {
      type: ent.type,
      name: ent.name,
      icon: ent.icon,
      danger: ent.isBoss ? 'HIGH' : 'MED',
      reward: 'Tactile Rewards'
    };

    if (ent.type === 'forage') {
      this.startTimingMinigame('forage');
      return { type: 'timing_minigame', node: fakeNode, text: '🌿 SICKLE STRIKE: Tap in the green zone!' };
    }
    if (ent.type === 'mine') {
      this.startTimingMinigame('mine');
      return { type: 'timing_minigame', node: fakeNode, text: '💎 RESONANCE PICK: Crack the core!' };
    }
    if (ent.type === 'shrine') {
      this.startInteractivePuzzle('shrine');
      if (this.activePuzzle) this.activePuzzle.isSigil = !!ent.isSigil;
      return {
        type: 'puzzle_minigame',
        node: fakeNode,
        text: ent.isSigil ? '🏛️ WARDEN SIGIL: Align the three runes!' : '🏛️ GLYPH HARMONY: Align the runes!'
      };
    }
    if (ent.type === 'chest') {
      this.startInteractivePuzzle('chest');
      return { type: 'puzzle_minigame', node: fakeNode, text: '🎁 ANCIENT TUMBLER: Pick the lock!' };
    }
    if (ent.type === 'campfire') {
      this.startTimingMinigame('campfire');
      return { type: 'timing_minigame', node: fakeNode, text: '⛺ EMBER BLOW: Stoke the fire and refill your lantern!' };
    }
    if (ent.type === 'mystery') {
      this.startInteractivePuzzle('mystery');
      return { type: 'puzzle_minigame', node: fakeNode, text: '🌀 SPACETIME RIFT: Calibrate the waves!' };
    }
    if (ent.type === 'fountain') {
      this.startTimingMinigame('fountain');
      return { type: 'timing_minigame', node: fakeNode, text: '⛲ CELESTIAL DEW: Catch the restorative drops!' };
    }
    if (ent.type === 'trap') {
      this.startInteractivePuzzle('trap');
      return { type: 'puzzle_minigame', node: fakeNode, text: '⚠️ RUNE TRAP: Cut the safe release wire!' };
    }
    if (ent.type === 'battle') {
      return this.resolveBattleNode(false, Boolean(ent.isElite));
    }
    return null;
  }

  // Mark the current room resolved without silently advancing the floor.
  finishRoom(summaryText, { claimSigil = false } = {}) {
    const room = this.dungeonMap?.getCurrentRoom();
    if (!room) return null;

    if (room.isSigil && !claimSigil) {
      const retry = { type: 'sigil_failed', text: '🏛️ The sigil rejects the incomplete resonance. Try the vault again.' };
      this.onEvent(retry);
      return retry;
    }

    let discovery;
    if (claimSigil || room.isSigil) {
      const id = this.currentZone.id;
      if (thresholds[id] && this.pet.unlockLore?.('sigil-' + id)) discovery = thresholds[id][1];
      discovery = recognizeFind(this.pet, id) || discovery;
      this.dungeonMap.claimSigil();
      summaryText = `🏛️ WARDEN SIGIL CLAIMED! ${summaryText} The guardian gate is now unsealed.`;
    }
    room.isCleared = true;
    autoSave(this.pet);
    const result = { type: 'room_cleared', room, text: summaryText, discovery };
    this.onEvent(result);
    return result;
  }

  completeBattle(winner) {
    const room = this.dungeonMap?.getCurrentRoom();
    if (!room) return null;

    if (winner === 'p1') {
      if (room.isBoss) {
        this.dungeonMap.defeatBoss();
        room.isCleared = true;
        const zone = this.currentZone;
        const firstVictory = this.pet.recordWardenVictory?.(zone.id);
        const dossier = WARDEN_DOSSIERS.find((entry) => entry.zoneId === zone.id);
        const recovered = dossier && this.pet.unlockLore?.(dossier.id);
        autoSave(this.pet);
        const result = {
          type: 'boss_defeated',
          dossierTitle: recovered ? dossier.title : null,
          discovery: firstVictory && !recovered ? thresholds[zone.id]?.[2] : undefined,
          text: '👑 GUARDIAN DEFEATED! The stairs are open — press [B] to descend or [X] to extract with your loot.'
        };
        this.onEvent(result);
        return result;
      }
      room.isCleared = true;
      autoSave(this.pet);
      const result = { type: 'room_cleared', room, text: '⚔️ Wild beast defeated. The room is cleared.' };
      this.onEvent(result);
      return result;
    }

    return this.retreatRun('⚔️ Your companion was defeated and emergency-extracted from the dungeon.');
  }

  retreatRun(reason = 'Retreated from the dungeon.') {
    const collected = this.lootCollected || { meat: 0, berries: 0, shards: 0, runes: 0, relics: 0 };

    // Valuable loot is unbanked until extraction: keep half, lose half.
    // Food already in the pack is kept, so a retreat never starves the pet.
    const kept = {
      shards: Math.floor((collected.shards || 0) / 2),
      runes: Math.floor((collected.runes || 0) / 2),
      meat: collected.meat || 0,
      berries: collected.berries || 0,
      relics: collected.relics || 0
    };
    const lost = {
      shards: (collected.shards || 0) - kept.shards,
      runes: (collected.runes || 0) - kept.runes
    };

    this.removeLoot('shards', lost.shards);
    this.removeLoot('runes', lost.runes);
    this.lootCollected = kept;

    this.inDungeonRun = false;
    this.activeEncounter = null;
    this.timingMinigame = null;
    this.activePuzzle = null;
    this.dungeonMap = null;
    this.lastSigilDistance = null;
    this.pet.recordExpeditionSteps(6);
    autoSave(this.pet);

    const items = [
      { name: 'Salvaged Shards', count: kept.shards, icon: '💎' },
      { name: 'Salvaged Runes', count: kept.runes, icon: '📜' },
      { name: 'Kept Provisions', count: kept.meat + kept.berries, icon: '🎒' }
    ];
    if (lost.shards > 0) items.push({ name: 'Shards Lost', count: -lost.shards, icon: '💥' });
    if (lost.runes > 0) items.push({ name: 'Runes Lost', count: -lost.runes, icon: '💥' });

    const result = {
      type: 'run_failed',
      loot: kept,
      lost,
      text: `${reason} Salvaged ${kept.shards} shards and ${kept.runes} runes; lost ${lost.shards} shards and ${lost.runes} runes.`
    };
    this.showRewardCard('⚔️ EXPEDITION RETREAT', reason, items, false);
    this.onEvent(result);
    return result;
  }

  descendFloor() {
    if (!this.dungeonMap?.bossDefeated) {
      const blocked = { type: 'sealed', text: '🪜 The stairs are sealed until the guardian falls.' };
      this.onEvent(blocked);
      return blocked;
    }

    this.floorIndex += 1;
    if (this.floorIndex >= this.totalFloors) {
      return this.extractRun('🏆 All floors cleared. Returning to the surface with the full haul.');
    }

    this.dungeonMap = new DungeonMap(this.currentZone, this.floorIndex, this.totalFloors);
    this.lastSigilDistance = this.dungeonMap.getSigilBearing?.().distance ?? null;
    this.torch = this.maxTorch;
    this.activeEncounter = null;
    this.timingMinigame = null;
    this.activePuzzle = null;
    this.nodeResult = null;
    this.pet.recordExpeditionSteps(8);
    autoSave(this.pet);
    const result = {
      type: 'floor_advanced',
      floor: this.floorIndex + 1,
      total: this.totalFloors,
      torch: this.torch,
      text: `🪜 DESCENDED to Floor ${this.floorIndex + 1}/${this.totalFloors}. Lantern refilled. Find the Warden Sigil.`
    };
    this.onEvent(result);
    return result;
  }

  extractRun(reason = '🏆 Extracted from the dungeon with your loot.') {
    const zone = this.currentZone;
    const challengeId = zone?.seasonChallengeId;
    const challengeCleared = Boolean(challengeId &&
      this.dungeonMap?.bossDefeated &&
      !this.lanternBurnedOut &&
      typeof this.pet.completeChallenge === 'function' &&
      this.pet.completeChallenge(challengeId));

    this.inDungeonRun = false;
    this.activeEncounter = null;
    this.timingMinigame = null;
    this.activePuzzle = null;
    this.pet.recordExpeditionSteps(12);
    this.pet.addBondXp(80);
    autoSave(this.pet);
    const bonus = challengeCleared ? SEASON_CHALLENGES[challengeId]?.reward : null;
    const rewardItems = [
      { name: 'Elemental Shards', count: this.lootCollected.shards, icon: '💎' },
      { name: 'Ancient Runes', count: this.lootCollected.runes, icon: '📜' },
      { name: 'Protein Meat', count: this.lootCollected.meat, icon: '🍖' },
      { name: 'Energy Berries', count: this.lootCollected.berries, icon: '🫐' },
      { name: 'Tamer Bond XP', count: `+${80 + (bonus?.bond || 0)} XP`, icon: '💖' }
    ];
    if (challengeCleared) {
      const reward = SEASON_CHALLENGES[challengeId]?.reward || {};
      rewardItems.push({
        name: SEASON_CHALLENGES[challengeId]?.name || 'Season Challenge',
        count: reward.shards || reward.runes
          ? `+${reward.shards || 0} Shards · +${reward.runes || 0} Runes`
          : 'CLEARED',
        icon: '🎼'
      });
    }
    this.showRewardCard('🏆 EXPEDITION EXTRACTED!', reason, rewardItems, true);
    const challengeText = challengeCleared ? ' 🎼 HARMONIC RESONANCE CLEARED!' : '';
    const result = {
      type: 'extraction_complete',
      loot: this.lootCollected,
      challengeCleared,
      text: `🏆 EXTRACTION SUCCESSFUL! ${reason} (${this.lootCollected.shards} shards, ${this.lootCollected.runes} runes).${challengeText}`
    };
    this.onEvent(result);
    return result;
  }

  generateFloorNodes() {
    const zone = this.currentZone;
    const isFinalFloor = this.floorIndex >= this.totalFloors - 1;

    if (isFinalFloor) {
      this.floorNodes = [
        {
          id: 'node_boss',
          type: 'boss',
          name: `${zone.name} Guardian`,
          icon: '👑',
          desc: 'Defeat the zone guardian to extract with all collected loot!',
          danger: 'HIGH',
          reward: 'Massive Bond XP, Relic & Full Extraction'
        }
      ];
      this.selectedNodeIndex = 0;
      return;
    }

    const availablePool = ['forage', 'mine', 'campfire', 'battle', 'chest', 'shrine'];
    const count = 3;
    const nodes = [];

    for (let i = 0; i < count; i++) {
      const typeKey = availablePool[Math.floor(Math.random() * availablePool.length)];
      const def = NODE_TYPES[typeKey.toUpperCase()] || NODE_TYPES.FORAGE;
      nodes.push({
        id: `node_${this.floorIndex}_${i}`,
        type: def.id,
        name: def.name,
        icon: def.icon,
        desc: def.desc,
        danger: def.id === 'battle' ? 'MODERATE' : 'SAFE',
        reward: def.id === 'mine' ? 'Shards' : def.id === 'forage' ? 'Nutrients' : 'Blessing'
      });
    }
    this.floorNodes = nodes;
    this.selectedNodeIndex = 0;
  }

  // Select and engage a node on the current floor
  chooseNode(index) {
    if (index < 0 || index >= this.floorNodes.length) return null;
    this.selectedNodeIndex = index;
    const node = this.floorNodes[index];
    this.activeNode = node;
    this.pet.recordExpeditionSteps(2);
    sound.click();

    if (node.type === 'forage') {
      // 1. Foraging: Timing Strike Mini-Game
      this.startTimingMinigame('forage');
      return { type: 'timing_minigame', node, text: '🌿 SICKLE STRIKE: Tap screen or [B] in the Green Zone!' };
    }

    if (node.type === 'mine') {
      // 2. Mining: Dual-Needle Resonance Breaker
      this.startTimingMinigame('mine');
      return { type: 'timing_minigame', node, text: '💎 RESONANCE PICK: Crack the crystal fissure in the Golden Core!' };
    }

    if (node.type === 'shrine') {
      // 3. Shrine: Celestial Glyph Alignment (Interactive 3-Glyph Sequence)
      this.startInteractivePuzzle('shrine');
      return { type: 'puzzle_minigame', node, text: '🏛️ GLYPH HARMONY: Align the glowing elemental runes!' };
    }

    if (node.type === 'chest') {
      // 4. Chest: Lockpick Dial Tension
      this.startInteractivePuzzle('chest');
      return { type: 'puzzle_minigame', node, text: '🎁 ANCIENT TUMBLER: Crack the runic tumbler lock!' };
    }

    if (node.type === 'campfire') {
      // 5. Campfire: Flame Kindling Breath Rhythm
      this.startTimingMinigame('campfire');
      return { type: 'timing_minigame', node, text: '⛺ EMBER BLOW: Stoke the fire at peak glow!' };
    }

    if (node.type === 'mystery') {
      // 6. Void Rift: Quantum Dice Gamble / Calibration
      this.startInteractivePuzzle('mystery');
      return { type: 'puzzle_minigame', node, text: '🌀 SPACETIME RIFT: Stabilize the dimensional frequency!' };
    }

    if (node.type === 'fountain') {
      // 7. Celestial Spring: Vitality Basin Catch
      this.startTimingMinigame('fountain');
      return { type: 'timing_minigame', node, text: '⛲ CELESTIAL SPRING: Catch the sparkling falling dew!' };
    }

    if (node.type === 'battle' || node.type === 'boss') {
      return this.resolveBattleNode(node.type === 'boss');
    }

    return null;
  }


  // UNIQUE INTERACTIVE PUZZLE ENGINE (SHRINE, CHEST, VOID RIFT)
  startInteractivePuzzle(type = 'shrine') {
    this.activePuzzle = buildPuzzle(type);
    if (type === 'mystery') this.playRiftTone();
  }

  playRiftTone() {
    const tone = this.activePuzzle?.tone;
    if (!tone) return;
    try {
      sound.beep(tone, 0.5, 'sine');
      setTimeout(() => sound.beep(tone, 0.5, 'sine'), 650);
    } catch { /* audio is a bonus clue, never required */ }
  }

  // A clean solve recovers the zone's next wall inscription.
  inscriptionReward(items) {
    const text = recoverInscription(this.pet, this.currentZone?.id);
    if (text) items.push({ name: 'Inscription recovered', count: '→ Journal', icon: '📜' });
    return text;
  }

  solvePuzzleChoice(choiceIdx) {
    if (!this.activePuzzle) return;
    const p = this.activePuzzle;
    this.activePuzzle = null;

    if (p.type === 'shrine') {
      const chosen = p.options[choiceIdx];
      const isSuccess = chosen === p.target;
      if (isSuccess) {
        this.addLoot('runes', 2);
        this.addLoot('shards', 3);
        this.pet.discipline = Math.min(100, this.pet.discipline + 8);
        this.pet.addBondXp(45);
        const items = [
          { name: 'Ancient Runes', count: 2, icon: '📜' },
          { name: 'Elemental Shards', count: 3, icon: '💎' },
          { name: 'Discipline', count: '+8%', icon: '🛡️' },
          { name: 'Bond XP', count: '+45 XP', icon: '💖' }
        ];
        const inscription = this.inscriptionReward(items);
        this.showRewardCard('🏛️ PERFECT RUNE HARMONY!', withInscription(`Resonance tuned to ${chosen} flawlessly!`, inscription), items, true);
        if (p.isSigil) this.finishRoom('🏛️ SHRINE HARMONIZED: The Warden Sigil is yours!', { claimSigil: true });
        else this.finishRoom('🏛️ SHRINE HARMONIZED: Inscribed 2x Runes!');
      } else {
        if (p.isSigil) {
          this.onEvent({ type: 'sigil_failed', text: '🏛️ The sigil rejects the miscast resonance. Try the vault again.' });
        } else {
          this.addLoot('runes', 1);
          this.showRewardCard('🏛️ PARTIAL HARMONY', `Minor static frequency. Recovered partial glyph.`, [
            { name: 'Ancient Rune', count: 1, icon: '📜' }
          ], false);
          this.finishRoom('🏛️ Shrine resonated with partial rune.');
        }
      }
    } else if (p.type === 'chest') {
      const chosen = p.options[choiceIdx];
      const isSuccess = chosen === p.target;
      if (isSuccess) {
        this.addLoot('shards', 4);
        this.addLoot('runes', 1);
        this.pet.addBondXp(50);
        const items = [
          { name: 'Elemental Shards', count: 4, icon: '💎' },
          { name: 'Ancient Runes', count: 1, icon: '📜' },
          { name: 'Bond XP', count: '+50 XP', icon: '💖' }
        ];
        const inscription = this.inscriptionReward(items);
        this.showRewardCard('🎁 RELIC LOCKBOX OPENED!', withInscription('The tumbler clicked and the vault surrendered its hoard!', inscription), items, true);
        this.finishRoom('🎁 RELIC CACHE: Recovered 4x Shards & 1x Rune!');
      } else {
        this.pet.happiness = Math.max(0, this.pet.happiness - 5);
        this.showRewardCard('🎁 LOCK JAMMED', 'The tumbler resisted and the vault sealed itself.', [
          { name: 'Happiness', count: '-5', icon: '💔' }
        ], false);
        this.finishRoom('🎁 Lock jammed: no treasure recovered.');
      }
    } else if (p.type === 'mystery') {
      const isMegaJackpot = p.options[choiceIdx] === p.target;
      if (isMegaJackpot) {
        this.addLoot('shards', 8);
        this.addLoot('runes', 2);
        this.pet.addBondXp(60);
        const items = [
          { name: 'Elemental Shards', count: 8, icon: '💎' },
          { name: 'Ancient Runes', count: 2, icon: '📜' },
          { name: 'Bond XP', count: '+60 XP', icon: '💖' }
        ];
        const lore = resolveRoomLore(this.pet, this.currentZone?.id, 'mystery');
        if (lore.clueId || lore.inscription) items.push({ name: 'Field Note', count: '→ Codex', icon: '📜' });
        const sub = withInscription(lore.note ? `Rift collapsed into crystallized cosmic wealth! ${lore.note}` : 'Rift collapsed into crystallized cosmic wealth!', lore.inscription);
        this.showRewardCard('🌀 QUANTUM STABILIZATION!', sub, items, true);
        this.finishRoom('🌀 QUANTUM RIFT: Mined 8x Shards & 2x Runes!');
      } else {
        this.pet.happiness = Math.max(0, this.pet.happiness - 10);
        this.showRewardCard('🌀 RIFT COLLAPSE', `Wrong phase. The rift was ${p.target}. The backwash rattled your companion (-10 Happiness).`, [
          { name: 'Happiness', count: '-10', icon: '💔' }
        ], false);
        this.finishRoom('🌀 Rift vanished in faint ether.');
      }
    } else if (p.type === 'trap') {
      const chosen = p.options[choiceIdx];
      const isSuccess = chosen === p.target;
      if (isSuccess) {
        this.addLoot('shards', 2);
        this.addLoot('runes', 1);
        this.pet.addBondXp(20);
        const items = [
          { name: 'Elemental Shards', count: 2, icon: '💎' },
          { name: 'Ancient Runes', count: 1, icon: '📜' },
          { name: 'Bond XP', count: '+20 XP', icon: '💖' }
        ];
        const inscription = this.inscriptionReward(items);
        this.showRewardCard('⚠️ TRAP DISARMED!', withInscription('The pressure plate clicked safely and released a hidden cache.', inscription), items, true);
        this.finishRoom('⚠️ Rune trap disarmed: recovered 2x Shards & 1x Rune!');
      } else {
        const currentHp = Number.isFinite(this.pet.hp) ? this.pet.hp : 100;
        this.pet.hp = Math.max(1, currentHp - 12);
        this.pet.happiness = Math.max(0, (this.pet.happiness || 0) - 6);
        this.torch = Math.max(0, (this.torch || 0) - 2);
        if (!this.torch) this.lanternBurnedOut = true;
        this.showRewardCard('⚠️ TRAP SPRUNG!', 'A rune bolt scorched the companion and dimmed the lantern.', [
          { name: 'HP', count: -12, icon: '💔' },
          { name: 'Happiness', count: -6, icon: '💔' },
          { name: 'Lantern', count: -2, icon: '🕯️' }
        ], false);
        this.finishRoom('⚠️ The trap sprung: -12 HP and -2 lantern fuel.');
      }
    }
  }

  startTimingMinigame(mode = 'forage') {
    this.timingMinigame = {
      mode,
      position: 0.0,
      direction: 1,
      speed: 0.035,
      targetMin: 0.38,
      targetMax: 0.62,
      hits: 0,
      requiredHits: 1
    };
  }

  updateTimingMinigame() {
    if (!this.timingMinigame) return;
    this.timingMinigame.position += this.timingMinigame.speed * this.timingMinigame.direction;
    if (this.timingMinigame.position >= 1.0) {
      this.timingMinigame.position = 1.0;
      this.timingMinigame.direction = -1;
    } else if (this.timingMinigame.position <= 0.0) {
      this.timingMinigame.position = 0.0;
      this.timingMinigame.direction = 1;
    }
  }

  pressTimingAction() {
    if (!this.timingMinigame) return false;
    const { position, targetMin, targetMax, mode } = this.timingMinigame;
    const isSuccess = position >= targetMin && position <= targetMax;
    this.timingMinigame = null;

    if (isSuccess) {
      if (mode === 'forage') {
        this.addLoot('meat', 2);
        this.addLoot('berries', 2);
        this.showRewardCard('🌿 PERFECT HARVEST!', 'Flawless sickle cut yielded pristine provisions!', [
          { name: 'Protein Meat', count: 2, icon: '🍖' },
          { name: 'Energy Berries', count: 2, icon: '🫐' }
        ], true);
        this.finishRoom('🌿 PERFECT HARVEST: Gathered 2x Meat & 2x Berries!');
      } else if (mode === 'mine') {
        this.addLoot('shards', 4);
        this.showRewardCard('💎 CLEAN STRIKE!', 'Direct bullseye strike cracked the geode wide open!', [
          { name: 'Elemental Shards', count: 4, icon: '💎' }
        ], true);
        this.finishRoom('💎 CLEAN STRIKE: Mined 4x Elemental Shards!');
      } else if (mode === 'campfire') {
        this.pet.energy = Math.min(100, this.pet.energy + 45);
        this.pet.happiness = Math.min(100, this.pet.happiness + 25);
        this.torch = Math.min(this.maxTorch, (this.torch || 0) + 4);
        const isEgg = this.pet.species.stageLevel === 0;
        if (isEgg) {
          this.pet.applyCareAcceleration(60);
        }
        const lore = resolveRoomLore(this.pet, this.currentZone?.id, 'campfire');
        this.showRewardCard('⛺ ROARING ROAST!', lore.note ? `Perfect breath stoking ignited a warm hearth! ${lore.note}` : 'Perfect breath stoking ignited a warm hearth!', [
          { name: 'Energy', count: '+45', icon: '⚡' },
          { name: 'Happiness', count: '+25', icon: '💖' },
          ...(isEgg ? [{ name: 'Egg Warmth', count: '+60 min', icon: '🥚' }] : []),
          ...(lore.clueId ? [{ name: 'Field Note', count: '→ Codex', icon: '📜' }] : [])
        ], true);
        this.finishRoom('⛺ ROARING CAMPFIRE: Sizzling trail rations!');
      } else if (mode === 'fountain') {
        this.pet.energy = 100;
        this.pet.isSick = false;
        this.pet.happiness = Math.min(100, this.pet.happiness + 30);
        this.torch = this.maxTorch;
        const lore = resolveRoomLore(this.pet, this.currentZone?.id, 'fountain');
        this.showRewardCard('⛲ PERFECT DEW CATCH!', lore.note ? `Caught pure pristine drop of revitalizing celestial nectar! ${lore.note}` : 'Caught pure pristine drop of revitalizing celestial nectar!', [
          { name: 'Energy', count: '100% FULL', icon: '⚡' },
          { name: 'Sickness', count: 'CLEANSED', icon: '💉' },
          { name: 'Happiness', count: '+30', icon: '💖' },
          ...(lore.clueId ? [{ name: 'Field Note', count: '→ Codex', icon: '📜' }] : [])
        ], true);
        this.finishRoom('⛲ CELESTIAL SPRING: Nectar caught!');
      }
      return true;
    } else {
      if (mode === 'forage') {
        this.addLoot('berries', 1);
        this.showRewardCard('🌿 GRAZED HARVEST', 'Off-center cut recovered basic wild berries.', [
          { name: 'Energy Berries', count: 1, icon: '🫐' }
        ], false);
        this.finishRoom('🌿 Partial harvest: Gathered 1x Berry.');
      } else {
        this.addLoot('shards', 1);
        this.showRewardCard('💎 CHIPPED QUARRY', 'Glancing pick blow yielded a minor shard fragment.', [
          { name: 'Elemental Shards', count: 1, icon: '💎' }
        ], false);
        this.finishRoom('💎 Chipped stone: Recovered 1x Shard.');
      }
      return false;
    }
  }


  showRewardCard(title, subtitle, items = [], isVictory = true) {
    this.nodeResult = {
      title,
      subtitle,
      items,
      isVictory,
      timestamp: Date.now()
    };
    if (isVictory) sound.victory();
    else sound.cancel();
  }

  dismissRewardCard() {
    this.nodeResult = null;
    sound.select();
  }

  resolveMysteryNode() {
    const isLucky = Math.random() < 0.65;
    if (isLucky) {
      this.addLoot('shards', 6);
      this.addLoot('runes', 2);
      this.showRewardCard('🌀 ANCIENT RIFT LOOTED!', 'Dimensional fracture surrendered lost treasures!', [
        { name: 'Elemental Shards', count: 6, icon: '💎' },
        { name: 'Ancient Runes', count: 2, icon: '📜' },
        { name: 'Bond Experience', count: 50, icon: '💖' }
      ], true);
      this.finishRoom('🌀 Dimensional Rift yielded 6x Shards & 2x Runes!');
    } else {
      this.pet.happiness = Math.max(0, this.pet.happiness - 15);
      this.showRewardCard('🌀 UNSTABLE VOID SHOCK!', 'Spatial feedback jolted companion (-15 Happiness)', [
        { name: 'Happiness Morale', count: -15, icon: '💔' }
      ], false);
      this.finishRoom('🌀 Spacetime rift collapsed with shockwave.');
    }
  }

  resolveFountainNode() {
    this.pet.energy = 100;
    this.pet.isSick = false;
    this.pet.happiness = Math.min(100, this.pet.happiness + 25);
    this.torch = this.maxTorch;
    this.showRewardCard('⛲ CELESTIAL FOUNTAIN', 'Pure glowing waters cleansed companions sickness & vitals!', [
      { name: 'Energy', count: '+100% MAX', icon: '⚡' },
      { name: 'Status', count: 'SICKNESS CURED', icon: '💉' },
      { name: 'Happiness', count: '+25', icon: '💖' }
    ], true);
    return this.finishRoom('⛲ CELESTIAL FOUNTAIN: Restored full energy and cleansed sickness!');
  }

  resolveShrineNode() {
    this.addLoot('runes', 1);
    this.pet.discipline = Math.min(100, this.pet.discipline + 6);
    this.pet.addBondXp(35);
    this.showRewardCard('🏛️ SHRINE BLESSING', 'Primordial altar channeled ancient knowledge!', [
      { name: 'Ancient Rune', count: 1, icon: '📜' },
      { name: 'Discipline', count: '+6%', icon: '🛡️' },
      { name: 'Bond XP', count: '+35 XP', icon: '💖' }
    ], true);
    return this.finishRoom('🏛️ ANCIENT SHRINE: Primordial rune channeled!');
  }

  resolveCampfireNode() {
    this.pet.energy = Math.min(100, this.pet.energy + 35);
    this.pet.happiness = Math.min(100, this.pet.happiness + 20);
    this.torch = Math.min(this.maxTorch, (this.torch || 0) + 4);
    this.pet.addBondXp(25);
    const isEgg = this.pet.species.stageLevel === 0;
    if (isEgg) {
      this.pet.applyCareAcceleration(45);
    }
    this.showRewardCard('⛺ WARM CAMPFIRE', 'Sheltered campsite warmed companion and roasted trail snacks!', [
      { name: 'Energy Restored', count: '+35', icon: '⚡' },
      { name: 'Happiness', count: '+20', icon: '💖' },
      ...(isEgg ? [{ name: 'Egg Incubation', count: '+45 min warmth', icon: '🥚' }] : [])
    ], true);
    return this.finishRoom('⛺ WARM CAMPFIRE: Rested by crackling embers!');
  }

  resolveChestNode() {
    this.addLoot('shards', 4);
    this.addLoot('runes', 1);
    this.showRewardCard('🎁 RELIC LOCKBOX', 'Cracked open an ancient stone-bound chest!', [
      { name: 'Elemental Shards', count: 4, icon: '💎' },
      { name: 'Ancient Runes', count: 1, icon: '📜' }
    ], true);
    return this.finishRoom('🎁 RELIC CACHE: Recovered 4x Shards & 1x Rune!');
  }

  resolveBattleNode(isBoss = false, isElite = false) {
    const zone = this.currentZone;
    const roomEntity = this.dungeonMap?.getCurrentRoom()?.entity;
    let rivalId = 'pyrodrake';

    if (isBoss) {
      rivalId = zone.bossId || 'ignisrex';
    } else if (roomEntity?.speciesKey) {
      rivalId = roomEntity.speciesKey;
    } else {
      const pool = zone.wildEncounters || ['puffil'];
      rivalId = pool[Math.floor(Math.random() * pool.length)];
    }

    const sp = ALL_SPECIES[rivalId] || ALL_SPECIES.pyrodrake;
    const scale = isBoss ? zone.guardianScale?.[this.floorIndex] : undefined;
    const hpMultiplier = isBoss ? scale ?? 1.25 : isElite ? 1.18 : 1;
    const atkMultiplier = isBoss ? scale ?? 1.15 : isElite ? 1.12 : 1;
    this.activeEncounter = {
      isBoss,
      isElite,
      speciesKey: sp.id,
      speciesName: isBoss ? `👑 ${sp.name} [BOSS]` : isElite ? `💀 ${sp.name} [ELITE]` : sp.name,
      element: sp.element,
      secondaryElement: sp.secondaryElement || null,
      ability: sp.ability || 'Wild Fury',
      hp: Math.floor(sp.maxHp * hpMultiplier),
      maxHp: Math.floor(sp.maxHp * hpMultiplier),
      atk: Math.floor(sp.atk * atkMultiplier),
      def: Math.floor(sp.def * (scale ?? 1)),
      spd: sp.spd,
      specialMove: sp.specialMove || 'Primal Surge'
    };

    sound.callAlert();
    const result = {
      type: 'wild_choice',
      encounter: this.activeEncounter,
      text: isBoss
        ? `👑 APEX GUARDIAN ${this.activeEncounter.speciesName} BLOCKS EXTRACTION!`
        : isElite
          ? `💀 ELITE ${this.activeEncounter.speciesName} GUARDS A RICH CACHE!`
          : `🐾 WILD ${this.activeEncounter.speciesName} APPEARED!`
    };
    this.onEvent(result);
    return result;
  }

  befriendEncounter() {
    if (!this.activeEncounter) return null;
    const rival = this.activeEncounter;
    this.activeEncounter = null;

    if (rival.isBoss || rival.isElite) {
      sound.cancel();
      const label = rival.isBoss ? 'Zone Guardian' : 'Elite Beast';
      const result = { type: 'boss_immune', text: `👑 The ${label} cannot be pacified! You must duel!` };
      this.onEvent(result);
      return result;
    }

    // Cost 1 berry to befriend
    if (this.pet.inventory.energyBerries >= 1) {
      this.pet.inventory.energyBerries -= 1;
      this.pet.addBondXp(40);
      (this.pet.discoveredSpecies ||= {})[rival.speciesKey] = true;
      const lore = resolveRoomLore(this.pet, this.currentZone?.id, 'befriend');
      sound.victory();
      return this.finishRoom(`🤝 Shared berries with ${rival.speciesName}! Logged in Codex & +40 Bond XP.${lore.note ? ` ${lore.note}` : ''}`);
    } else {
      sound.cancel();
      return this.finishRoom(`🐾 ${rival.speciesName} growled and dashed away (no berries to offer).`);
    }
  }

  fleeEncounter() {
    if (!this.activeEncounter) return null;
    const rival = this.activeEncounter;
    if (rival.isBoss) {
      const blocked = { type: 'boss_immune', text: '👑 The guardian blocks the way. You must fight or extract.' };
      this.onEvent(blocked);
      return blocked;
    }
    this.activeEncounter = null;
    sound.click();
    const result = { type: 'fled', text: `💨 Slipped away from ${rival.speciesName}. The room remains uncleared.` };
    this.onEvent(result);
    return result;
  }

  // HARDWARE ACCELEROMETER MOTION INTEGRATION
  initAccelerometer() {
    return this.motion.init();
  }

  requestMotionPermission() {
    return this.motion.requestPermission();
  }

  get motionStatus() {
    return this.motion.status;
  }

  handleDeviceMotion(event) {
    return this.motion.handle(event);
  }

  registerHardwareStep() {
    this.pet.recordExpeditionSteps(1);

    // Egg warmth acceleration
    if (this.pet.species.stageLevel === 0) {
      this.pet.applyCareAcceleration(0.25);
    }

    sound.click();
    const result = {
      type: 'accel_step',
      totalSteps: this.pet.stepsWalked,
      text: `👟 REAL STEP +1 (Total: ${this.pet.stepsWalked}) | Warmth +15s`
    };
    this.onEvent(result);
    autoSave(this.pet);
  }
}
