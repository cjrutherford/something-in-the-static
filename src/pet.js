import { readRepair, repairTrust } from './trust_repair.js';
import { readSocial } from './friends.js';
import { learn, favorite, readHabits } from './habits.js';
import { careElapsed } from './sitter.js';
import { bringHome, readSill } from './finds.js';
import { ALL_SPECIES, ELEMENTS } from './creatures.js';
import { DEFAULT_COMPANION_NAME } from './brand.js';
import { PERSONALITY_TRAITS, EGG_PERSONALITIES, getRandomPersonality } from './personalities.js';
import { sound } from './sound.js';
import { autoSave } from './storage.js';
import {
  STAGE_EPOCHS_HOURS,
  getEvolutionForecast,
  resolveEvolutionTarget
} from './evolution.js';
import { createDrillMastery } from './training_mastery.js';
import { SEASON_CHALLENGES } from './seasons.js';
import { emptySeasonRecords, normalizeSeasonRecords, hasRecord, setRecord } from './season_records.js';

// Real-world time conversion constants (Hours, Days, Weeks, Months)
export const MS_PER_MINUTE = 60 * 1000;
export const MS_PER_HOUR = 3600 * 1000;
export const MS_PER_DAY = 24 * MS_PER_HOUR;
export const MS_PER_WEEK = 7 * MS_PER_DAY;
export const MS_PER_MONTH = 30 * MS_PER_DAY;

// Daily care streak milestones. Rewards are granted once when the streak first
// reaches the day count; a missed day resets the streak to 1.
export const CARE_STREAK_REWARDS = {
  3: { meat: 2, berries: 2 },
  7: { shards: 3, runes: 1 },
  14: { shards: 6, runes: 2 },
  30: { shards: 10, runes: 4, meat: 4, berries: 4 }
};

export const STAGE_MILESTONE_REWARDS = {
  25: { meat: 2, berries: 2, bond: 10, label: '+2 Meat · +2 Berries' },
  50: { shards: 3, runes: 1, bond: 20, label: '+3 Shards · +1 Rune' },
  75: { shards: 5, runes: 2, bond: 30, label: '+5 Shards · +2 Runes' },
  100: { shards: 8, runes: 3, meat: 3, berries: 3, bond: 50, label: '+8 Shards · +3 Runes · +3 Meat · +3 Berries' }
};

function localDayKey(now) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Bad Evolution / Failed Stage Mutant IDs
export const BAD_MUTATION_IDS = [
  'slimesludge',
  'toxicgunk',
  'bioabomination',
  'apex_kingsludge',
  'apex_chernobyl',
  'apex_glitchender'
];

// Stage-specific hourly metabolic decay rates (calibrated for multi-month companion)
const STAGE_METABOLISM = {
  1: { satietyPerHour: 6.0, energyPerHour: 5.0, poopIntervalHours: 4.0 },
  2: { satietyPerHour: 4.0, energyPerHour: 3.0, poopIntervalHours: 6.0 },
  3: { satietyPerHour: 3.0, energyPerHour: 2.5, poopIntervalHours: 8.0 },
  4: { satietyPerHour: 2.5, energyPerHour: 2.0, poopIntervalHours: 8.0 },
  5: { satietyPerHour: 2.0, energyPerHour: 2.0, poopIntervalHours: 10.0 }
};

export class Pet {
  constructor(initialData = null, initialEgg = 'egg_solar') {
    if (initialData) {
      this.speciesId = initialData.speciesId || 'egg_solar';
      this.previousStageSpeciesId = initialData.previousStageSpeciesId || null;
      this.originEggId = [this.speciesId, this.previousStageSpeciesId, initialData.originEggId]
        .find(id => ALL_SPECIES[id]?.stageLevel === 0) || null;
      this.name = initialData.name || DEFAULT_COMPANION_NAME;
      this.personality = initialData.personality || 'Brave';

      const now = Date.now();
      this.birthTimestamp = initialData.birthTimestamp || now;
      this.lastSimTimestamp = initialData.lastSimTimestamp || now;
      this.stageStartedTimestamp = initialData.stageStartedTimestamp || now;
      this.careAccelerationMs = initialData.careAccelerationMs || 0;
      this.ageDays = initialData.ageDays !== undefined ? initialData.ageDays : ((now - this.birthTimestamp) / MS_PER_DAY);

      // Deterministic metabolic accumulators
      this.satietyAccumMs = initialData.satietyAccumMs || 0;
      this.energyAccumMs = initialData.energyAccumMs || 0;
      this.poopAccumMs = initialData.poopAccumMs || 0;
      this.neglectAccumMs = initialData.neglectAccumMs || 0;
      this.sicknessAccumMs = initialData.sicknessAccumMs || 0;
      this.starvationAccumMs = initialData.starvationAccumMs || 0;

      // Extended RPG Stats & Vitals
      this.hp = initialData.hp !== undefined ? initialData.hp : 100;
      this.maxHp = initialData.maxHp || 100;
      this.energy = initialData.energy !== undefined ? initialData.energy : 100;
      this.maxEnergy = initialData.maxEnergy || 100;
      this.satiety = initialData.satiety !== undefined ? initialData.satiety : 80;
      this.maxSatiety = initialData.maxSatiety || 100;
      this.happiness = initialData.happiness !== undefined ? initialData.happiness : 75;
      this.maxHappiness = initialData.maxHappiness || 100;
      this.discipline = initialData.discipline !== undefined ? initialData.discipline : 50;
      this.weight = initialData.weight || 5;

      // Attributes
      this.atk = initialData.atk || 15;
      this.def = initialData.def || 12;
      this.spd = initialData.spd || 14;
      this.spi = initialData.spi || 16;
      this.tamerBondXp = initialData.tamerBondXp || 0;
      this.tamerBondLevel = initialData.tamerBondLevel || 1;

      this.poopCount = initialData.poopCount || 0;
      this.isSick = initialData.isSick || false;
      this.isSleeping = initialData.isSleeping || false;
      this.careMistakes = initialData.careMistakes || 0;
      this.trustRepair = readRepair(this.careMistakes ? initialData.trustRepair : null);
      this.trustRepairNotice = initialData.trustRepairNotice === true;
      this.trainingsCount = initialData.trainingsCount || 0;
      this.pvpWins = initialData.pvpWins || 0;
      this.battlesWon = initialData.battlesWon || 0;
      this.battlesLost = initialData.battlesLost || 0;
      this.isDead = initialData.isDead || false;
      this.deathReason = initialData.deathReason || '';
      this.dietMeat = initialData.dietMeat || 0;
      this.dietSnack = initialData.dietSnack || 0;
      this.discoveredSpecies = initialData.discoveredSpecies || { [this.speciesId]: true };

      // Long-term inventory and expedition stats
      this.stepsWalked = initialData.stepsWalked || 0;
      this.itemsFound = initialData.itemsFound || 0;
      this.currentZoneIndex = initialData.currentZoneIndex || 0;
      this.inventory = initialData.inventory || { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 };

      // Stage activity milestone counters
      this.eggCarrierSteps = initialData.eggCarrierSteps || 0;
      this.lastFloatingCare = initialData.lastFloatingCare;
      this.eggWarmthTaps = initialData.eggWarmthTaps || 0;
      this.nurseryGamesPlayed = initialData.nurseryGamesPlayed || 0;
      this.lullabiesSung = initialData.lullabiesSung || 0;
      this.crawlsCompleted = initialData.crawlsCompleted || 0;
      this.targetDrillsHit = initialData.targetDrillsHit || 0;
      this.sparringMatchesWon = initialData.sparringMatchesWon || 0;
      this.meditationCount = initialData.meditationCount || 0;
      this.relicsForged = initialData.relicsForged || 0;

      this.lastDailyReset = initialData.lastDailyReset || now;
      this.dailyQuests = initialData.dailyQuests || this.generateDailyQuests();
      this.careStreak = initialData.careStreak || { days: 0, lastDay: null, best: 0 };
      this.social = readSocial(initialData.social, this.birthTimestamp);
      this.habits = readHabits(initialData.habits);
      this.sill = readSill(initialData.sill);
      this.firstLightUsed = initialData.firstLightUsed === true;
      this.seasonRecords = normalizeSeasonRecords(initialData.seasonRecords);
      this.stageMilestones = initialData.stageMilestones || { stageStartedAt: this.stageStartedTimestamp, claimed: [] };
      this.drillMastery = initialData.drillMastery || createDrillMastery();
      this.pendingStreakNotice = null;
      this.pendingMilestoneNotices = [];
      this.supplyDropPending = false;
      this.lastEvolutionCeremony = null;

      this.simulateCatchUp(now - this.lastSimTimestamp);
      this.checkStageMilestones(now);
    } else {
      this.reset(initialEgg);
    }
  }

  reset(eggId = 'egg_solar', personality = null) {
    const now = Date.now();
    this.speciesId = eggId;
    this.originEggId = eggId;
    this.previousStageSpeciesId = null;
    this.name = DEFAULT_COMPANION_NAME;
    this.personality = personality || EGG_PERSONALITIES[eggId] || getRandomPersonality();
    const trait = PERSONALITY_TRAITS[this.personality] || PERSONALITY_TRAITS.Brave;

    this.birthTimestamp = now;
    this.lastSimTimestamp = now;
    this.stageStartedTimestamp = now;
    this.careAccelerationMs = 0;
    this.ageDays = 0;

    this.satietyAccumMs = 0;
    this.energyAccumMs = 0;
    this.poopAccumMs = 0;
    this.neglectAccumMs = 0;
    this.sicknessAccumMs = 0;
    this.starvationAccumMs = 0;

    // Base RPG Vitals Spread
    this.hp = 100;
    this.maxHp = 100;
    this.energy = 100;
    this.maxEnergy = 100;
    this.satiety = 80;
    this.maxSatiety = 100;
    this.happiness = 80;
    this.maxHappiness = 100;
    this.discipline = Math.min(100, Math.max(0, 50 + (trait.disciplineBonus || 0)));
    this.weight = 5;

    // Attributes
    this.atk = 12 + (trait.atkBonus || 0);
    this.def = 10;
    this.spd = 12 + (trait.speedBonus || 0);
    this.spi = 14;
    this.tamerBondXp = 0;
    this.tamerBondLevel = 1;

    this.poopCount = 0;
    this.isSick = false;
    this.isSleeping = false;
    this.careMistakes = 0;
    this.trustRepair = readRepair();
    this.trustRepairNotice = false;
    this.trainingsCount = 0;
    this.pvpWins = 0;
    this.battlesWon = 0;
    this.battlesLost = 0;
    this.isDead = false;
    this.deathReason = '';

    this.dietMeat = 0;
    this.dietSnack = 0;
    this.discoveredSpecies = { [eggId]: true };

    this.stepsWalked = 0;
    this.itemsFound = 0;
    this.currentZoneIndex = 0;
    this.inventory = { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 };

    this.eggCarrierSteps = 0;
    this.eggWarmthTaps = 0;
    this.nurseryGamesPlayed = 0;
    this.lullabiesSung = 0;
    this.crawlsCompleted = 0;
    this.targetDrillsHit = 0;
    this.sparringMatchesWon = 0;
    this.meditationCount = 0;
    this.relicsForged = 0;

    this.lastDailyReset = now;
    this.dailyQuests = this.generateDailyQuests();
    this.careStreak = { days: 0, lastDay: null, best: 0 };
    this.social = readSocial();
    this.habits = readHabits();
    this.sill = readSill();
    this.firstLightUsed = false;
    this.seasonRecords = emptySeasonRecords();
    this.stageMilestones = { stageStartedAt: now, claimed: [] };
    this.drillMastery = createDrillMastery();
    this.pendingStreakNotice = null;
    this.pendingMilestoneNotices = [];
    this.supplyDropPending = false;
    this.lastEvolutionCeremony = null;

    autoSave(this);
  }

  get hasFailedStage() {
    return BAD_MUTATION_IDS.includes(this.speciesId) && !!this.previousStageSpeciesId;
  }

  get needsAttention() {
    if (this.isDead || this.species.stageLevel === 0) return false;
    return this.satiety <= 15 || this.poopCount >= 3 || this.isSick;
  }

  get evolutionReady() {
    if (this.isDead) return false;
    return getEvolutionForecast(this).canEvolveNow;
  }

  // First Light is a one-time onboarding ritual: a companion can hatch its egg
  // immediately instead of waiting out the two-hour epoch. It never changes the
  // stage table, and each save slot can spend it only once.
  get canUseFirstLight() {
    return !this.isDead && !this.firstLightUsed && this.species.stageLevel === 0;
  }

  useFirstLight() {
    if (!this.canUseFirstLight) return false;
    this.firstLightUsed = true;

    const targetHours = STAGE_EPOCHS_HOURS[0];
    const elapsedHours = this.getHoursInCurrentStage();
    const remainingMinutes = Math.max(0, (targetHours - elapsedHours) * 60);
    this.applyCareAcceleration(Math.ceil(remainingMinutes));

    // The hatch recipe is "25 steps or shell warmth"; the ritual supplies the
    // warmth so the Evolution screen can offer ASCEND immediately.
    this.stepsWalked = Math.max(this.stepsWalked || 0, 25);
    this.eggCarrierSteps = Math.max(this.eggCarrierSteps || 0, 25);
    this.eggWarmthTaps = Math.max(this.eggWarmthTaps || 0, 1);
    this.addBondXp(50);
    this.setQuestProgress('egg_carrier_steps', 25);
    this.updateQuestProgress('warm_shell', 8);
    this.recordCareDay();
    this.checkStageMilestones(Date.now());
    this.tick();
    autoSave(this);
    return true;
  }

  hasSeasonRecord(bucket, id) {
    return hasRecord(this.seasonRecords, bucket, id);
  }

  recordWardenVictory(zoneId) {
    const added = setRecord(this.seasonRecords, 'wardens', zoneId);
    if (added) autoSave(this);
    return added;
  }

  unlockLore(id) {
    const added = setRecord(this.seasonRecords, 'lore', id);
    if (added) autoSave(this);
    return added;
  }

  completeChallenge(id) {
    const challenge = SEASON_CHALLENGES[id];
    if (!challenge) return false;
    if (!setRecord(this.seasonRecords, 'challenges', id)) return false;

    if (id === 'harmonic-resonance' && this.lullabiesSung >= 2) {
      setRecord(this.seasonRecords, 'lore', 'harmonic-lullaby');
    }
    const reward = challenge.reward || {};
    this.inventory = this.inventory || {};
    if (reward.shards) this.inventory.elementalShards = (this.inventory.elementalShards || 0) + reward.shards;
    if (reward.runes) this.inventory.ancientRunes = (this.inventory.ancientRunes || 0) + reward.runes;
    if (reward.bond) this.addBondXp(reward.bond);
    sound.victory();
    autoSave(this);
    return true;
  }

  applyCareAcceleration(minutes) {
    if (this.isDead || minutes <= 0) return 0;
    const bonusMs = minutes * MS_PER_MINUTE;
    this.careAccelerationMs = (this.careAccelerationMs || 0) + bonusMs;
    autoSave(this);
    return minutes;
  }

  rewindToLastStage() {
    if (!this.hasFailedStage) return false;
    this.speciesId = this.previousStageSpeciesId;
    this.stageStartedTimestamp = Date.now();
    this.stageMilestones = { stageStartedAt: this.stageStartedTimestamp, claimed: [] };
    this.pendingMilestoneNotices = [];
    this.careAccelerationMs = 0;
    this.careMistakes = 0;
    this.trustRepair = readRepair();
    this.trustRepairNotice = false;
    this.neglectAccumMs = 0;
    this.poopCount = this.poopAccumMs = 0;
    this.sicknessAccumMs = this.starvationAccumMs = 0;
    this.discipline = Math.max(50, this.discipline);
    this.isSick = false;
    this.isDead = false;
    this.hp = this.maxHp;
    this.satiety = 80;
    this.energy = 80;
    this.happiness = 80;
    sound.evolve();
    autoSave(this);
    return true;
  }

  get trait() {
    return PERSONALITY_TRAITS[this.personality] || PERSONALITY_TRAITS.Brave;
  }

  getIdleQuirk() {
    if (this.isDead || this.species.stageLevel === 0 || this.isSleeping) {
      return null;
    }
    const personality = this.personality || (this.trait && this.trait.name) || 'Brave';
    switch (personality) {
      case 'Brave':
        return {
          type: 'brave',
          name: 'Shadow Sparring',
          emote: '🥊',
          bubbleText: 'HAAAH!',
          desc: 'Sparring shadow punches and striking a fierce battle stance!',
          animation: 'sparring',
          auraColor: 'rgba(239, 68, 68, 0.4)'
        };
      case 'Glutton':
        return {
          type: 'glutton',
          name: 'Food Daydream',
          emote: '🍖',
          bubbleText: 'YUMMM...',
          desc: 'Daydreaming of juicy meat and sweet berries!',
          animation: 'daydream',
          auraColor: 'rgba(245, 158, 11, 0.4)'
        };
      case 'Agile':
        return {
          type: 'agile',
          name: 'Restless Hops',
          emote: '⚡',
          bubbleText: 'ZIP!',
          desc: 'Fast restless hops and zippy lightning-quick dashes!',
          animation: 'zippy',
          auraColor: 'rgba(56, 189, 248, 0.4)'
        };
      case 'Stoic':
        return {
          type: 'stoic',
          name: 'Deep Meditation',
          emote: '🧘',
          bubbleText: 'OMMM...',
          desc: 'Deep calm meditation with subtle tranquil aura breathing.',
          animation: 'meditate',
          auraColor: 'rgba(168, 85, 247, 0.4)'
        };
      default:
        return {
          type: 'brave',
          name: 'Shadow Sparring',
          emote: '🥊',
          bubbleText: 'HAAAH!',
          desc: 'Sparring shadow punches and battle stance.',
          animation: 'sparring',
          auraColor: 'rgba(239, 68, 68, 0.4)'
        };
    }
  }

  get species() {
    return ALL_SPECIES[this.speciesId] || ALL_SPECIES.egg_solar;
  }

  // Stage-appropriate mass ceiling prevents a long-lived pet from ballooning
  // indefinitely through repeated feeding. It stays above the highest branch
  // weight requirement while keeping the long save physically plausible.
  get weightCap() {
    const caps = { 0: 10, 1: 50, 2: 90, 3: 130, 4: 180, 5: 240 };
    return caps[this.species.stageLevel] ?? 240;
  }

  get element() {
    return ELEMENTS[this.species.element] || ELEMENTS.FIRE;
  }

  triggerDeath(reason = 'Neglect & Starvation') {
    this.isDead = true;
    this.deathReason = reason;
    this.hp = 0;
    this.energy = 0;
    this.satiety = 0;
    sound.damage();
    autoSave(this);
  }

  // EXPANDED STAGE-SPECIFIC CHECKLIST BOUNTIES
  generateDailyQuests() {
    const stage = this.species.stageLevel;

    if (stage === 0) {
      return [
        { id: 'egg_carrier_steps', text: 'Carry Egg on Expedition (25 steps)', target: 25, current: Math.min(25, this.stepsWalked), reward: '🔥 +15m Incubation Warmth', completed: this.stepsWalked >= 25 },
        { id: 'warm_shell', text: 'Gently warm egg shell 8 times', target: 8, current: 0, reward: '✨ +20 Tamer Bond XP', completed: false },
        { id: 'field_manual', text: 'Inspect Tamer Field Manual', target: 1, current: 0, reward: '📜 +15 Discipline', completed: false }
      ];
    } else if (stage === 1) {
      return [
        { id: 'nursery_peek', text: 'Play Nursery Peek-A-Boo', target: 3, current: 0, reward: '🍖 Protein Meat x3', completed: false },
        { id: 'baby_lullaby', text: 'Rock baby with calm Lullaby', target: 2, current: 0, reward: '💖 +20 Morale', completed: false },
        { id: 'crawl_exercise', text: 'Guide baby through Crawl drill', target: 2, current: 0, reward: '⚡ Agility Berry x3', completed: false },
        { id: 'baby_feed', text: 'Nourish baby with warm meals', target: 4, current: 0, reward: '💎 2x Elemental Shards', completed: false },
        { id: 'clean_crib', text: 'Maintain clean habitat (poop flushed)', target: 2, current: 0, reward: '✨ +25 Bond XP', completed: false }
      ];
    } else if (stage === 2) {
      return [
        { id: 'target_bullseye', text: 'Land Bullseyes in Target Toss drill', target: 5, current: 0, reward: '⚡ Agility Berry x4', completed: false },
        { id: 'punch_drill', text: 'Complete heavy Punch Bag drills', target: 4, current: 0, reward: '🍖 Protein Meat x3', completed: false },
        { id: 'growth_weight', text: 'Bulk weight above 15 grams', target: 15, current: Math.min(15, this.weight), reward: '💪 +2 ATK & +2 DEF', completed: this.weight >= 15 },
        { id: 'wild_scout', text: 'Walk 50 expedition steps in wild', target: 50, current: 0, reward: '💎 4x Elemental Shards', completed: false },
        { id: 'discipline_drill', text: 'Reach 60% Discipline via training', target: 60, current: Math.min(60, this.discipline), reward: '✨ Ancient Relic Rune', completed: this.discipline >= 60 }
      ];
    } else if (stage === 3) {
      return [
        { id: 'arena_sparring', text: 'Win Colosseum Arena Matches', target: 6, current: 0, reward: '🏆 +60 Bond XP', completed: false },
        { id: 'wild_scout', text: 'Walk 120 expedition steps in wild', target: 120, current: 0, reward: '💎 6x Elemental Shards', completed: false },
        { id: 'craft_relic', text: 'Forge an Ancient Stat Relic', target: 1, current: 0, reward: '🌟 +2 to All Stats', completed: false },
        { id: 'balanced_nutrition', text: 'Feed 6 protein meals & berries', target: 6, current: 0, reward: '🍖 Meat x4', completed: false },
        { id: 'zero_mistakes', text: 'Maintain flawless care (0 mistakes)', target: 1, current: this.careMistakes === 0 ? 1 : 0, reward: '💖 +15 Morale', completed: this.careMistakes === 0 }
      ];
    } else if (stage === 4) {
      return [
        { id: 'colosseum_apex', text: 'Triumph in Ranked Colosseum trials', target: 8, current: 0, reward: '👑 Apex Crest', completed: false },
        { id: 'high_winrate', text: 'Maintain 70%+ Combat Win Rate', target: 70, current: 0, reward: '⚔️ +4 ATK, +4 SPD', completed: false },
        { id: 'extreme_drills', text: 'Master 15 heavy training sessions', target: 15, current: 0, reward: '⚡ Berries x8', completed: false },
        { id: 'deep_expedition', text: 'Explore 200 steps across all zones', target: 200, current: 0, reward: '💎 3x Ancient Runes', completed: false }
      ];
    } else {
      return [
        { id: 'celestial_meditation', text: 'Complete Cosmic Harmonization', target: 3, current: 0, reward: '🔮 Cosmic Radiance', completed: false },
        { id: 'arena_dominance', text: 'Undefeated in 5 Arena bouts', target: 5, current: 0, reward: '✨ Transcendent XP', completed: false },
        { id: 'sanctuary_harmony', text: 'Maintain 100% Vitals spread', target: 1, current: 0, reward: '🌌 Eternal Harmony', completed: false }
      ];
    }
  }

  updateQuestProgress(id, amount = 1) {
    if (!this.dailyQuests) this.dailyQuests = this.generateDailyQuests();
    const q = this.dailyQuests.find(item => item.id === id);
    if (q && !q.completed) {
      q.current = Math.min(q.target, q.current + amount);
      if (q.current >= q.target) this.finishQuest(q);
      autoSave(this);
    }
  }

  // Some bounties measure an absolute value (weight, win rate, discipline)
  // rather than an accumulated counter. This avoids adding the value to itself.
  setQuestProgress(id, value) {
    if (!this.dailyQuests) this.dailyQuests = this.generateDailyQuests();
    const q = this.dailyQuests.find(item => item.id === id);
    if (q && !q.completed) {
      q.current = Math.min(q.target, Math.max(q.current, Number(value) || 0));
      if (q.current >= q.target) this.finishQuest(q);
      autoSave(this);
    }
  }

  finishQuest(q) {
    q.completed = true;
    sound.victory();
    const id = q.id || '';
    if (id.includes('feed') || id.includes('nutrition')) this.inventory.meat = (this.inventory.meat || 0) + 2;
    if (id.includes('train') || id.includes('drill') || id.includes('target')) this.inventory.energyBerries = (this.inventory.energyBerries || 0) + 2;
    if (id.includes('expedition') || id.includes('scout') || id.includes('shards')) this.inventory.elementalShards = (this.inventory.elementalShards || 0) + 3;
    if (id.includes('rune')) this.inventory.ancientRunes = (this.inventory.ancientRunes || 0) + 1;
    if (id === 'high_winrate') { this.atk += 4; this.spd += 4; }
    if (id === 'growth_weight') { this.atk += 2; this.def += 2; }
    if (id === 'field_manual') this.discipline = Math.min(100, this.discipline + 15);
    this.discipline = Math.min(100, this.discipline + 8);
    this.addBondXp(40);
  }

  recordExpeditionSteps(count = 1) {
    if (!count || count <= 0) return;
    this.stepsWalked = (this.stepsWalked || 0) + count;
    this.eggCarrierSteps = (this.eggCarrierSteps || 0) + count;
    this.updateQuestProgress('wild_scout', count);
    this.updateQuestProgress('deep_expedition', count);
  }

  addBondXp(amount) {
    this.tamerBondXp += amount;
    const nextLvl = this.tamerBondLevel * 100;
    if (this.tamerBondXp >= nextLvl) {
      this.tamerBondLevel++;
      sound.victory();
    }
  }

  // UNIFIED DETERMINISTIC DELTA-TIME METABOLISM ENGINE
  advanceSimulation(elapsedMs, metabolicMs = elapsedMs) {
    if (!elapsedMs || elapsedMs <= 0 || this.isDead) return null;

    bringHome(this, elapsedMs);
    this.ageDays += (elapsedMs / MS_PER_DAY);
    elapsedMs = metabolicMs;
    const stage = this.species.stageLevel;

    if (stage > 0 && elapsedMs > 0) {
      const rates = STAGE_METABOLISM[stage] || STAGE_METABOLISM[3];
      const sleepModifier = this.isSleeping ? 0.30 : 1.0;

      // 1. Deterministic Satiety Decay
      const msPerSatietyPoint = MS_PER_HOUR / (rates.satietyPerHour * sleepModifier);
      // Count only the portion of this tick spent at the threshold. A long
      // offline tick can cross both thresholds at different times.
      const emptyAfter = Math.max(0, this.satiety * msPerSatietyPoint - this.satietyAccumMs);
      const fullAfter = this.poopCount >= 4 ? 0 : this.isSleeping ? Infinity :
        Math.max(0, (4 - this.poopCount) * rates.poopIntervalHours * MS_PER_HOUR - this.poopAccumMs);
      // Credit only the healthy part of an offline interval, before any new mistake.
      repairTrust(this, null, Math.min(elapsedMs, emptyAfter, fullAfter));
      const hungryMs = Math.max(0, elapsedMs - emptyAfter);
      const dirtyMs = Math.max(0, elapsedMs - fullAfter);
      this.satietyAccumMs = (this.satietyAccumMs || 0) + elapsedMs;
      if (this.satietyAccumMs >= msPerSatietyPoint) {
        const pointsLost = Math.floor(this.satietyAccumMs / msPerSatietyPoint);
        this.satietyAccumMs %= msPerSatietyPoint;
        this.satiety = Math.max(0, this.satiety - pointsLost);
      }

      // 2. Deterministic Energy Decay or Sleep Recovery
      if (this.isSleeping) {
        const msPerEnergyGain = MS_PER_HOUR / 15.0; // +15% energy per hour asleep
        this.energyAccumMs = (this.energyAccumMs || 0) + elapsedMs;
        if (this.energyAccumMs >= msPerEnergyGain) {
          const gained = Math.floor(this.energyAccumMs / msPerEnergyGain);
          this.energyAccumMs %= msPerEnergyGain;
          this.energy = Math.min(this.maxEnergy, this.energy + gained);
        }
      } else {
        const msPerEnergyLoss = MS_PER_HOUR / rates.energyPerHour;
        this.energyAccumMs = (this.energyAccumMs || 0) + elapsedMs;
        if (this.energyAccumMs >= msPerEnergyLoss) {
          const lost = Math.floor(this.energyAccumMs / msPerEnergyLoss);
          this.energyAccumMs %= msPerEnergyLoss;
          this.energy = Math.max(0, this.energy - lost);
        }
      }

      // 3. Deterministic Poop Generation (paused while sleeping)
      if (!this.isSleeping) {
        const msPerPoop = rates.poopIntervalHours * MS_PER_HOUR;
        this.poopAccumMs = (this.poopAccumMs || 0) + elapsedMs;
        if (this.poopAccumMs >= msPerPoop) {
          const newPoops = Math.floor(this.poopAccumMs / msPerPoop);
          this.poopAccumMs %= msPerPoop;
          const prevPoop = this.poopCount;
          this.poopCount = Math.min(4, this.poopCount + newPoops);
          if (this.poopCount > prevPoop) {
            sound.callAlert();
          }
        }
      }

      // 4. 2-Hour Grace Window for Care Mistakes (when Satiety == 0 or Poop == 4)
      const isNeglected = (this.satiety === 0 || this.poopCount >= 4);
      if (isNeglected) {
        this.neglectAccumMs = (this.neglectAccumMs || 0) + Math.max(hungryMs, dirtyMs);
        const graceWindowMs = 2 * MS_PER_HOUR;
        if (this.neglectAccumMs >= graceWindowMs) {
          const rawMistakes = Math.floor(this.neglectAccumMs / graceWindowMs);
          // Cap offline mistake surge so a busy day doesn't instantly ruin a multi-month pet
          const addedMistakes = Math.min(4, rawMistakes);
          this.careMistakes += addedMistakes;
          this.trustRepair = readRepair();
          this.neglectAccumMs %= graceWindowMs;
          this.happiness = Math.max(0, this.happiness - (addedMistakes * 8));
        }
      } else {
        this.neglectAccumMs = 0;
      }

      // 5. Sickness & Mortality Safeguards
      if (this.poopCount >= 4) {
        this.sicknessAccumMs = (this.sicknessAccumMs || 0) + dirtyMs;
        if (this.sicknessAccumMs >= 6 * MS_PER_HOUR) {
          this.isSick = true;
        }
      } else if (!this.isSick) {
        this.sicknessAccumMs = 0;
      }

      if (this.isSick) {
        if (this.sicknessAccumMs >= 42 * MS_PER_HOUR) {
          this.triggerDeath('Untreated Illness & Toxic Infection');
          return { event: 'dead', text: '💀 Your creature succumbed to an untreated illness.' };
        }
      }

      if (this.satiety === 0) {
        this.starvationAccumMs = (this.starvationAccumMs || 0) + hungryMs;
        if (this.starvationAccumMs >= 48 * MS_PER_HOUR) {
          this.triggerDeath('Prolonged Starvation & Neglect');
          return { event: 'dead', text: '💀 Your creature collapsed from prolonged starvation.' };
        }
      } else {
        this.starvationAccumMs = 0;
      }

      if (this.careMistakes >= 16) {
        this.triggerDeath('Severe Trauma & Care Neglect');
        return { event: 'dead', text: '💀 Your creature perished from cumulative care neglect.' };
      }
    }

    if (Date.now() - this.lastDailyReset > MS_PER_DAY) {
      this.dailyQuests = this.generateDailyQuests();
      this.lastDailyReset = Date.now();
      this.inventory = this.inventory || { meat: 0, energyBerries: 0, ancientRunes: 0, elementalShards: 0 };
      this.inventory.meat = Math.min(99, (this.inventory.meat || 0) + 4);
      this.inventory.energyBerries = Math.min(99, (this.inventory.energyBerries || 0) + 4);
      this.supplyDropPending = true;
    }

    this.lastSimTimestamp = Date.now();
    autoSave(this);

    if (this.evolutionReady) {
      return {
        event: 'evolution_ready',
        forecast: getEvolutionForecast(this)
      };
    }

    return null;
  }

  simulateCatchUp(elapsedMs) {
    if (elapsedMs < 1000 || this.isDead) return;
    this.advanceSimulation(elapsedMs, careElapsed(this.lastSimTimestamp, this.lastSimTimestamp + elapsedMs));
  }

  evolveNow() {
    if (this.isDead) return null;
    const nextSpeciesId = resolveEvolutionTarget(this);
    if (!nextSpeciesId) return null;

    const prevSp = this.species;
    const nextSp = ALL_SPECIES[nextSpeciesId] || prevSp;

    const oldStats = {
      maxHp: this.maxHp,
      atk: this.atk,
      def: this.def,
      spd: this.spd,
      spi: this.spi
    };

    this.previousStageSpeciesId = this.speciesId;
    this.speciesId = nextSpeciesId;
    if (!BAD_MUTATION_IDS.includes(nextSpeciesId)) {
      this.careMistakes = 0;
      this.neglectAccumMs = 0;
      this.trustRepair = readRepair();
    }
    this.stageStartedTimestamp = Date.now();
    this.stageMilestones = { stageStartedAt: this.stageStartedTimestamp, claimed: [] };
    this.pendingMilestoneNotices = [];
    this.careAccelerationMs = 0;
    this.discoveredSpecies[nextSpeciesId] = true;

    // Apply species stage stat ascension boost
    this.maxHp = Math.max(this.maxHp + 20, nextSp.maxHp || this.maxHp);
    this.hp = this.maxHp;
    this.atk = Math.max(this.atk + 4, nextSp.atk || this.atk);
    this.def = Math.max(this.def + 4, nextSp.def || this.def);
    this.spd = Math.max(this.spd + 4, nextSp.spd || this.spd);
    this.spi = Math.max(this.spi + 4, Math.round(((nextSp.atk || 20) + (nextSp.def || 20)) * 0.55));

    this.dailyQuests = this.generateDailyQuests();
    sound.evolve();
    autoSave(this);

    const isPenalty = BAD_MUTATION_IDS.includes(nextSpeciesId);
    const ceremony = {
      fromSpecies: prevSp,
      toSpecies: nextSp,
      isPenalty,
      statGains: {
        maxHp: this.maxHp - oldStats.maxHp,
        atk: this.atk - oldStats.atk,
        def: this.def - oldStats.def,
        spd: this.spd - oldStats.spd,
        spi: this.spi - oldStats.spi
      },
      timestamp: Date.now()
    };

    this.lastEvolutionCeremony = ceremony;
    return ceremony;
  }

  // Records one day of active care. The first care action of a new local day
  // advances the streak; the same day is idempotent. Milestones grant supplies
  // and shards so a daily habit has a visible payoff.
  recordCareDay(now = Date.now()) {
    if (!this.careStreak || typeof this.careStreak !== 'object') {
      this.careStreak = { days: 0, lastDay: null, best: 0 };
    }

    const today = localDayKey(now);
    if (this.careStreak.lastDay === today) return null;

    const yesterday = localDayKey(now - MS_PER_DAY);
    const days = this.careStreak.lastDay === yesterday
      ? Math.max(1, (this.careStreak.days || 0) + 1)
      : 1;

    this.careStreak.days = days;
    this.careStreak.lastDay = today;
    this.careStreak.best = Math.max(this.careStreak.best || 0, days);

    const reward = CARE_STREAK_REWARDS[days] || null;
    if (reward) {
      this.inventory = this.inventory || { meat: 0, energyBerries: 0, ancientRunes: 0, elementalShards: 0 };
      if (reward.meat) this.inventory.meat = (this.inventory.meat || 0) + reward.meat;
      if (reward.berries) this.inventory.energyBerries = (this.inventory.energyBerries || 0) + reward.berries;
      if (reward.shards) this.inventory.elementalShards = (this.inventory.elementalShards || 0) + reward.shards;
      if (reward.runes) this.inventory.ancientRunes = (this.inventory.ancientRunes || 0) + reward.runes;
    }

    const notice = { days, best: this.careStreak.best, reward };
    this.pendingStreakNotice = notice;
    return notice;
  }

  consumeStreakNotice() {
    const notice = this.pendingStreakNotice || null;
    this.pendingStreakNotice = null;
    return notice;
  }

  feedMeat() {
    if (this.isDead || this.species.stageLevel === 0 || this.isSleeping) return false;
    if (!this.inventory || (this.inventory.meat || 0) <= 0) return false;
    if (this.satiety < this.maxSatiety) {
      this.inventory.meat -= 1;
      this.satiety = Math.min(this.maxSatiety, this.satiety + 30);
      this.starvationAccumMs = 0;
      const weightGain = this.personality === 'Glutton' ? 3 : 2;
      this.weight = Math.min(this.weightCap, this.weight + weightGain);
      this.dietMeat++;
      learn(this, 'food', 'meat');
      this.happiness = Math.min(this.maxHappiness, this.happiness + 5);
      this.addBondXp(10);
      this.applyCareAcceleration(10);
      this.updateQuestProgress('baby_feed', 1);
      this.updateQuestProgress('balanced_nutrition', 1);
      this.setQuestProgress('growth_weight', this.weight);
      repairTrust(this, 'care');
      this.recordCareDay();
      sound.eat();
      autoSave(this);
      return true;
    } else {
      sound.cancel();
      return false;
    }
  }

  feedSnack() {
    if (this.isDead || this.species.stageLevel === 0 || this.isSleeping) return false;
    if (!this.inventory || (this.inventory.energyBerries || 0) <= 0) return false;
    if (this.energy < this.maxEnergy || this.happiness < this.maxHappiness || this.satiety < this.maxSatiety) {
      this.inventory.energyBerries -= 1;
      this.satiety = Math.min(this.maxSatiety, this.satiety + 15);
      this.energy = Math.min(this.maxEnergy, this.energy + 20);
      this.happiness = Math.min(this.maxHappiness, this.happiness + 25);
      this.weight = Math.min(this.weightCap, this.weight + 1);
      this.dietSnack++;
      learn(this, 'food', 'berry');
      this.addBondXp(10);
      this.updateQuestProgress('baby_feed', 1);
      this.updateQuestProgress('balanced_nutrition', 1);
      this.setQuestProgress('growth_weight', this.weight);
      repairTrust(this, 'care');
      this.recordCareDay();
      sound.eat();
      autoSave(this);
      return true;
    } else {
      sound.cancel();
      return false;
    }
  }

  train(success) {
    if (this.isDead || this.species.stageLevel === 0 || this.isSleeping) return false;
    if (this.energy < 15) {
      sound.cancel();
      return false;
    }

    this.energy = Math.max(0, this.energy - 15);
    this.trainingsCount++;
    if (this.weight > 5) this.weight--;
    this.updateQuestProgress('punch_drill', 1);
    this.updateQuestProgress('extreme_drills', 1);

    if (success) {
      learn(this, 'play', 'drill');
      sound.victory();
      this.discipline = Math.min(100, this.discipline + 5);
      this.atk += 1;
      this.spd += 1;
      this.happiness = Math.min(this.maxHappiness, this.happiness + 4);
      this.addBondXp(20);
      this.applyCareAcceleration(30); // +30m stage growth bonus
      this.setQuestProgress('discipline_drill', this.discipline);
    } else {
      repairTrust(this, 'play');
      sound.damage();
      this.discipline = Math.min(100, this.discipline + 2);
      this.atk += 1;
      this.applyCareAcceleration(10);
    }
    this.recordCareDay();
    autoSave(this);
    return true;
  }

  cleanPoop() {
    if (this.poopCount > 0) {
      this.poopCount = 0;
      this.poopAccumMs = 0;
      this.happiness = Math.min(this.maxHappiness, this.happiness + 15);
      this.addBondXp(15);
      this.updateQuestProgress('clean_crib', 1);
      repairTrust(this, 'care');
      this.recordCareDay();
      autoSave(this);
      return true;
    }
    return false;
  }

  heal() {
    if (this.isSick) {
      this.isSick = false;
      this.sicknessAccumMs = 0;
      this.hp = this.maxHp;
      sound.victory();
      this.addBondXp(25);
      repairTrust(this, 'care');
      this.recordCareDay();
      autoSave(this);
      return true;
    }
    sound.cancel();
    return false;
  }

  toggleSleep() {
    if (this.isSleeping) learn(this, 'bed', this.habits.spot);
    else this.habits.spot = favorite(this, 'bed') || this.habits.spot;
    this.isSleeping = !this.isSleeping;
    if (this.isSleeping) this.updateQuestProgress('baby_lullaby', 1);
    this.recordCareDay();
    sound.select();
    autoSave(this);
    return this.isSleeping;
  }

  scoldOrPraise(action) {
    if (this.isDead || this.species.stageLevel === 0) return;
    if (action === 'praise') {
      repairTrust(this, 'bond');
      this.discipline = Math.min(100, this.discipline + 3);
      this.happiness = Math.min(this.maxHappiness, this.happiness + 8);
      this.addBondXp(10);
    } else if (action === 'scold') {
      this.discipline = Math.min(100, this.discipline + 10);
      this.happiness = Math.max(0, this.happiness - 10);
    }
    this.recordCareDay();
    autoSave(this);
  }

  warmEgg() {
    if (this.species.stageLevel !== 0 || this.isDead) return false;
    this.applyCareAcceleration(0.5); // 30 seconds incubation warmth
    this.eggWarmthTaps = (this.eggWarmthTaps || 0) + 1;
    this.addBondXp(2);
    this.updateQuestProgress('warm_shell', 1);
    this.recordCareDay();
    sound.click();
    autoSave(this);
    return true;
  }

  playNurseryGame() {
    if (this.species.stageLevel !== 1 || this.isDead) return false;
    this.nurseryGamesPlayed++;
    learn(this, 'play', 'peek');
    this.discipline = Math.min(100, this.discipline + 6);
    this.happiness = Math.min(this.maxHappiness, this.happiness + 15);
    this.satiety = Math.max(0, this.satiety - 8);
    this.addBondXp(20);
    this.applyCareAcceleration(15); // +15m Baby growth acceleration
    this.updateQuestProgress('nursery_peek', 1);
    this.recordCareDay();
    sound.victory();
    autoSave(this);
    return true;
  }

  singLullaby() {
    if (this.species.stageLevel !== 1 || this.isDead) return false;
    this.lullabiesSung = (this.lullabiesSung || 0) + 1;
    learn(this, 'play', 'song');
    this.energy = Math.min(100, this.energy + 20);
    this.happiness = Math.min(100, this.happiness + 15);
    this.addBondXp(25);
    this.applyCareAcceleration(15);
    this.updateQuestProgress('baby_lullaby', 1);
    this.recordCareDay();
    sound.victory();
    autoSave(this);
    return true;
  }

  performCrawlExercise() {
    if (this.species.stageLevel !== 1 || this.isDead) return false;
    this.crawlsCompleted = (this.crawlsCompleted || 0) + 1;
    learn(this, 'play', 'crawl');
    this.discipline = Math.min(100, this.discipline + 8);
    this.spd += 1;
    this.satiety = Math.max(0, this.satiety - 10);
    this.addBondXp(25);
    this.applyCareAcceleration(15);
    this.updateQuestProgress('crawl_exercise', 1);
    sound.victory();
    autoSave(this);
    return true;
  }

  playTargetToss(hit) {
    if (this.species.stageLevel < 2 || this.isDead) return false;
    this.trainingsCount++;
    if (!hit) repairTrust(this, 'play');
    if (hit) {
      this.targetDrillsHit = (this.targetDrillsHit || 0) + 1;
      learn(this, 'play', 'drill');
      this.discipline = Math.min(100, this.discipline + 6);
      this.spd += 1;
      this.addBondXp(25);
      this.applyCareAcceleration(30); // +30m growth acceleration
      this.updateQuestProgress('target_bullseye', 1);
      sound.victory();
    } else {
      sound.damage();
    }
    autoSave(this);
    return hit;
  }

  recordSparringWin() {
    repairTrust(this, 'play');
    this.sparringMatchesWon++;
    this.battlesWon++;
    this.discipline = Math.min(100, this.discipline + 8);
    this.addBondXp(40);
    this.applyCareAcceleration(60); // +1h growth acceleration for Arena victory
    this.updateQuestProgress('arena_sparring', 1);
    this.updateQuestProgress('colosseum_apex', 1);
    this.updateQuestProgress('arena_dominance', 1);
    const total = (this.battlesWon || 0) + (this.battlesLost || 0);
    this.setQuestProgress('high_winrate', total > 0 ? Math.round((this.battlesWon / total) * 100) : 0);
    sound.victory();
    autoSave(this);
  }

  forgeRelic() {
    const shards = this.inventory.elementalShards || 0;
    const runes = this.inventory.ancientRunes || 0;
    if (shards < 5 || runes < 1) return false;

    this.inventory.elementalShards -= 5;
    this.inventory.ancientRunes -= 1;
    this.relicsForged = (this.relicsForged || 0) + 1;
    this.atk += 2;
    this.def += 2;
    this.spi += 2;
    this.spd += 2;
    this.addBondXp(100);
    this.applyCareAcceleration(120); // +2h growth acceleration for forging a Relic
    this.updateQuestProgress('craft_relic', 1);
    sound.evolve();
    autoSave(this);
    return true;
  }

  meditateAether() {
    this.meditationCount++;
    learn(this, 'play', 'meditation');
    this.discipline = 100;
    this.energy = 100;
    this.happiness = 100;
    this.isSick = false;
    this.addBondXp(100);
    this.updateQuestProgress('celestial_meditation', 1);
    this.updateQuestProgress('sanctuary_harmony', 1);
    sound.evolve();
    autoSave(this);
    return true;
  }

  getBattleStats() {
    const sp = this.species;
    const trait = this.trait;
    const hpBonus = (this.weight > 20) ? 15 : 0;

    return {
      name: this.name,
      speciesKey: this.speciesId,
      speciesName: sp.name,
      element: sp.element,
      secondaryElement: sp.secondaryElement || null,
      ability: sp.ability || 'Battle Focus',
      hp: this.hp + hpBonus,
      maxHp: this.maxHp + hpBonus,
      atk: this.atk,
      def: this.def,
      spd: this.spd,
      spi: this.spi,
      specialMove: sp.specialMove || 'Signal Pulse',
      stage: sp.stage,
      discipline: this.discipline,
      traitName: trait.name
    };
  }

  getStageProgressPct(now = Date.now()) {
    const stage = this.species.stageLevel;
    const targetHours = STAGE_EPOCHS_HOURS[stage];
    if (!Number.isFinite(targetHours) || targetHours <= 0) return 100;
    const elapsedMs = Math.max(0, now - this.stageStartedTimestamp) + (this.careAccelerationMs || 0);
    return Math.min(100, (elapsedMs / (targetHours * MS_PER_HOUR)) * 100);
  }

  getStageMilestoneState(now = Date.now()) {
    const stage = this.species.stageLevel;
    const progressPct = this.getStageProgressPct(now);
    const valid = this.stageMilestones?.stageStartedAt === this.stageStartedTimestamp;
    const claimed = new Set(valid ? this.stageMilestones.claimed || [] : []);
    const milestones = [25, 50, 75, 100].map((pct) => ({
      pct,
      claimed: claimed.has(pct),
      reward: STAGE_MILESTONE_REWARDS[pct]
    }));
    return {
      stage,
      progressPct: Math.round(progressPct),
      next: milestones.find((entry) => !entry.claimed)?.pct ?? null,
      milestones
    };
  }

  checkStageMilestones(now = Date.now()) {
    if (this.isDead) return [];
    const stage = this.species.stageLevel;
    const targetHours = STAGE_EPOCHS_HOURS[stage];
    if (!Number.isFinite(targetHours) || targetHours <= 0) return [];

    if (!this.stageMilestones || this.stageMilestones.stageStartedAt !== this.stageStartedTimestamp) {
      this.stageMilestones = { stageStartedAt: this.stageStartedTimestamp, claimed: [] };
    }

    const progressPct = this.getStageProgressPct(now);
    const claimed = new Set(this.stageMilestones.claimed || []);
    const notices = [];

    for (const milestone of [25, 50, 75, 100]) {
      if (progressPct + 1e-9 < milestone || claimed.has(milestone)) continue;
      claimed.add(milestone);
      const reward = STAGE_MILESTONE_REWARDS[milestone];
      this.inventory = this.inventory || { meat: 0, energyBerries: 0, ancientRunes: 0, elementalShards: 0 };
      if (reward.meat) this.inventory.meat = (this.inventory.meat || 0) + reward.meat;
      if (reward.berries) this.inventory.energyBerries = (this.inventory.energyBerries || 0) + reward.berries;
      if (reward.shards) this.inventory.elementalShards = (this.inventory.elementalShards || 0) + reward.shards;
      if (reward.runes) this.inventory.ancientRunes = (this.inventory.ancientRunes || 0) + reward.runes;
      if (reward.bond) this.addBondXp(reward.bond);
      notices.push({ milestone, reward });
    }

    this.stageMilestones.claimed = [...claimed].sort((a, b) => a - b);
    if (notices.length) {
      this.pendingMilestoneNotices = [...(this.pendingMilestoneNotices || []), ...notices];
    }
    return notices;
  }

  consumeMilestoneNotices() {
    const notices = this.pendingMilestoneNotices || [];
    this.pendingMilestoneNotices = [];
    return notices;
  }

  getHoursInCurrentStage() {
    const rawElapsedMs = Math.max(0, Date.now() - this.stageStartedTimestamp);
    const totalEffectiveMs = rawElapsedMs + (this.careAccelerationMs || 0);
    return totalEffectiveMs / MS_PER_HOUR;
  }

  getDaysInCurrentStage() {
    return this.getHoursInCurrentStage() / 24;
  }

  getEvolutionForecast() {
    return getEvolutionForecast(this);
  }

  // Backward-compatible wrapper powered 1:1 by src/evolution.js
  getEvolutionRequirements() {
    if (this.isDead) {
      return {
        nextStage: 'Deceased (Memorial Tombstone)',
        progressPercent: 0,
        encouragement: `Your companion fell to ${this.deathReason || 'neglect'}. Rebirth a new DigiEgg in Sanctuary.`,
        criteria: [
          { name: 'Status', current: `Deceased (${this.deathReason})`, met: false }
        ]
      };
    }

    if (this.hasFailedStage) {
      return {
        nextStage: 'Failed Mutation (Stage Degraded)',
        progressPercent: 0,
        encouragement: 'Care standards failed! Use [🔄 RETRY STAGE] to return to the checkpoint and try again.',
        criteria: [
          { name: 'Mutant Form', current: `${this.species.name} (Penalty)`, met: false },
          { name: 'Stage Action', current: 'Retry Checkpoint Available', met: true }
        ]
      };
    }

    const forecast = getEvolutionForecast(this);
    if (forecast.stage >= 5) {
      return {
        nextStage: 'Eternal Apex Form',
        progressPercent: 100,
        encouragement: 'Supreme cosmic titan. Your bond has transcended physical limits!',
        criteria: [
          { name: 'Cosmic Harmonization', current: `${this.meditationCount} celestial meditations`, met: true },
          { name: 'Eternal Mastery', current: 'Transcendent (Max Bond)', met: true }
        ]
      };
    }

    const projected = forecast.projectedBranch;
    const epochCriterion = {
      name: 'Stage Growth Epoch',
      current: `${forecast.epochProgressPct}% (${forecast.remainingText})`,
      met: forecast.isEpochComplete
    };

    const branchCriteria = projected
      ? projected.criteria.map(c => ({
          name: c.label,
          current: c.currentText,
          met: c.met
        }))
      : [];

    return {
      nextStage: projected ? `${projected.targetSpecies.name} (${projected.archetype})` : forecast.nextStageLabel,
      progressPercent: forecast.epochProgressPct,
      canEvolveNow: forecast.canEvolveNow,
      projectedBranch: projected,
      forecast,
      encouragement: projected
        ? `Trajectory: ${projected.targetSpecies.name} — ${projected.summary}`
        : 'Nurture and train your companion to unlock stage branches.',
      criteria: [epochCriterion, ...branchCriteria]
    };
  }

  tick() {
    if (this.isDead) return null;
    const now = Date.now();
    const elapsedMs = Math.max(0, now - this.lastSimTimestamp);
    const result = this.advanceSimulation(elapsedMs, careElapsed(this.lastSimTimestamp, this.lastSimTimestamp + elapsedMs));
    this.checkStageMilestones(now);
    return result;
  }

  checkEvolution() {
    return resolveEvolutionTarget(this);
  }
}
