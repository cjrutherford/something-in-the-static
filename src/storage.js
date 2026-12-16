import { readRepair } from './trust_repair.js';
import { readSocial } from './friends.js';
import { readHabits } from './habits.js';
import { visits, saveVisits } from './sitter.js';
import { readSill } from './finds.js';
// Storage persistence layer for Something in the Static (Multi-Pet Sanctuary System)
import { ALL_SPECIES } from './creatures.js';
import { DEFAULT_COMPANION_NAME, PRODUCT } from './brand.js';
import { createDrillMastery, rankForScore, DRILL_RANKS } from './training_mastery.js';
import { normalizeSeasonRecords } from './season_records.js';

export const SAVE_KEY = 'AETHERIA_VPET_SAVE';
export const SANCTUARY_KEY = 'AETHERIA_SANCTUARY_PETS';
export const ACTIVE_SLOT_KEY = 'AETHERIA_ACTIVE_SLOT';
export const CODEX_KEY = 'AETHERIA_CODEX_UNLOCKED';
export const TAMER_KEY = 'AETHERIA_TAMER_PROFILE';
export const KEYMAP_KEY = 'AETHERIA_KEYMAP';
export const TUTORIAL_KEY = 'AETHERIA_TUTORIAL_SEEN';
export const SAVE_REVISION_KEY = 'AETHERIA_SAVE_REVISION';
// Additive Driftfall inbox. Old saves simply have no value here.
export const DRIFTFALL_KEY = 'AETHERIA_DRIFTFALL_PENDING';

export const DEFAULT_KEYMAP = {
  btnA: 'a',
  btnB: ' ',
  btnC: 'Escape'
};

function hasStorage() {
  return typeof localStorage !== 'undefined' && localStorage !== null;
}

// Cross-tab save coordination. A tab may only write if it still holds the
// newest revision it loaded. If another tab (or pop-out) saves first, this tab
// refuses to overwrite it and asks the player to reload.
const SAVE_CHANNEL_NAME = 'aetheria-save-coordinator';
let knownSaveRevision = null;
let saveConflict = false;
let saveChannel = null;
let storageListenerBound = false;

function readSaveRevision() {
  if (!hasStorage()) return 0;
  const value = Number(localStorage.getItem(SAVE_REVISION_KEY));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

export function getDriftfallState() {
  if (!hasStorage()) return { pending: [], history: [], lastScanAt: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(DRIFTFALL_KEY) || '{}');
    const pending = Array.isArray(raw.pending)
      ? raw.pending.filter((entry) => entry && typeof entry.id === 'string' && typeof entry.eggId === 'string' && ALL_SPECIES[entry.eggId]?.stageLevel === 0).slice(0, 3)
      : [];
    const history = Array.isArray(raw.history)
      ? raw.history.filter(id => ALL_SPECIES[id]?.stageLevel === 0).slice(0, 32)
      : [];
    return { pending, history, lastScanAt: Number.isFinite(raw.lastScanAt) ? raw.lastScanAt : 0 };
  } catch {
    return { pending: [], history: [], lastScanAt: 0 };
  }
}

export function saveDriftfallState(state) {
  if (!hasStorage()) return false;
  try {
    localStorage.setItem(DRIFTFALL_KEY, JSON.stringify({
      history: state?.history?.slice(0, 32) || [],
      pending: Array.isArray(state?.pending) ? state.pending.slice(0, 3) : [],
      lastScanAt: Number.isFinite(state?.lastScanAt) ? state.lastScanAt : 0
    }));
    return true;
  } catch {
    return false;
  }
}

export function getSaveRevision() {
  return readSaveRevision();
}

function emitSaveStatus(detail) {
  if (typeof window === 'undefined' || typeof CustomEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent('aetheria-save-status', { detail }));
}

function emitSaveConflict(detail) {
  if (typeof window === 'undefined' || typeof CustomEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent('aetheria-save-conflict', { detail }));
}

function markSaveConflict(remoteRevision) {
  if (saveConflict) return;
  saveConflict = true;
  const detail = { revision: remoteRevision, knownRevision: knownSaveRevision, at: Date.now() };
  emitSaveStatus({ ok: false, conflict: true, ...detail });
  emitSaveConflict(detail);
  console.warn('[Storage] Newer save detected in another tab; writes are paused until reload.');
}

export function getSaveCoordinatorState() {
  return {
    revision: readSaveRevision(),
    knownRevision: knownSaveRevision,
    conflict: saveConflict
  };
}

export function initSaveCoordinator() {
  if (typeof window === 'undefined') return;
  if (knownSaveRevision === null) knownSaveRevision = readSaveRevision();

  if (!saveChannel && typeof BroadcastChannel !== 'undefined') {
    try {
      saveChannel = new BroadcastChannel(SAVE_CHANNEL_NAME);
      saveChannel.onmessage = (event) => {
        const revision = Number(event.data?.revision);
        if (!Number.isFinite(revision) || revision <= 0) return;
        if (knownSaveRevision !== null && revision > knownSaveRevision) {
          markSaveConflict(revision);
        }
      };
    } catch (error) {
      console.warn('[Storage] BroadcastChannel unavailable:', error);
    }
  }

  if (!storageListenerBound) {
    storageListenerBound = true;
    window.addEventListener('storage', (event) => {
      if (event.key !== SAVE_REVISION_KEY) return;
      const revision = Number(event.newValue) || 0;
      if (knownSaveRevision !== null && revision > knownSaveRevision) {
        markSaveConflict(revision);
      }
    });
  }
}

function commitSaveRevision(reason = 'save') {
  if (!hasStorage()) return 0;
  const next = readSaveRevision() + 1;
  try {
    localStorage.setItem(SAVE_REVISION_KEY, String(next));
    knownSaveRevision = next;
    saveConflict = false;
    if (saveChannel) {
      try {
        saveChannel.postMessage({ type: 'saved', revision: next, reason, at: Date.now() });
      } catch {
        // A closed channel must not turn a successful save into a failure.
      }
    }
    emitSaveStatus({ ok: true, revision: next, reason, at: Date.now() });
    return next;
  } catch (error) {
    emitSaveStatus({ ok: false, error: error?.message || 'revision write failed', at: Date.now() });
    return 0;
  }
}

export function bumpSaveRevision(reason = 'save') {
  return commitSaveRevision(reason);
}

const MAX_SAFE_STAT = 1_000_000;
const MAX_ACCUM_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_TIMESTAMP_AGE_MS = 10 * 365 * 24 * 60 * 60 * 1000;

function clampNumber(value, min, max, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampTimestamp(value, fallback = Date.now()) {
  const n = Number(value);
  const now = Date.now();
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(now + 60 * 60 * 1000, Math.max(now - MAX_TIMESTAMP_AGE_MS, n));
}

function clampAccumulator(value) {
  return clampNumber(value, 0, MAX_ACCUM_MS, 0);
}

function sanitizeText(value, fallback = '', maxLength = 80) {
  if (typeof value !== 'string') return fallback;
  // Names, quest labels and imported strings are rendered into innerHTML in
  // several HUD screens. Strip angle brackets/quotes at the storage boundary.
  return value
    .replace(/[<>"'`]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLength) || fallback;
}

export function sanitizePetRecord(data) {
  if (!data || typeof data !== 'object') return null;
  const speciesId = ALL_SPECIES[data.speciesId] ? data.speciesId : 'egg_solar';
  const previousStageSpeciesId = ALL_SPECIES[data.previousStageSpeciesId]
    ? data.previousStageSpeciesId
    : null;

  const sanitized = {
    ...data,
    speciesId,
    previousStageSpeciesId,
    originEggId: ALL_SPECIES[data.originEggId]?.stageLevel === 0 ? data.originEggId : null,
    name: sanitizeText(data.name, DEFAULT_COMPANION_NAME, 24),
    personality: sanitizeText(data.personality, 'Brave', 24),
    deathReason: sanitizeText(data.deathReason, '', 120),
    ageDays: clampNumber(data.ageDays, 0, 100000, 0),
    satiety: clampNumber(data.satiety, 0, 100, 80),
    maxSatiety: clampNumber(data.maxSatiety, 1, 1000, 100),
    energy: clampNumber(data.energy, 0, 100, 100),
    maxEnergy: clampNumber(data.maxEnergy, 1, 1000, 100),
    happiness: clampNumber(data.happiness, 0, 100, 80),
    maxHappiness: clampNumber(data.maxHappiness, 1, 1000, 100),
    discipline: clampNumber(data.discipline, 0, 100, 50),
    weight: clampNumber(data.weight, 0, 10000, 5),
    hp: clampNumber(data.hp, 0, MAX_SAFE_STAT, 100),
    maxHp: clampNumber(data.maxHp, 1, MAX_SAFE_STAT, 100),
    atk: clampNumber(data.atk, 0, MAX_SAFE_STAT, 15),
    def: clampNumber(data.def, 0, MAX_SAFE_STAT, 12),
    spd: clampNumber(data.spd, 0, MAX_SAFE_STAT, 14),
    spi: clampNumber(data.spi, 0, MAX_SAFE_STAT, 16),
    trustRepair: readRepair(data.trustRepair),
    trustRepairNotice: data.trustRepairNotice === true,
    careMistakes: clampNumber(data.careMistakes, 0, 1000, 0),
    poopCount: clampNumber(data.poopCount, 0, 4, 0),
    stepsWalked: clampNumber(data.stepsWalked, 0, MAX_SAFE_STAT, 0),
    eggCarrierSteps: clampNumber(data.eggCarrierSteps, 0, MAX_SAFE_STAT, 0),
    lastFloatingCare: typeof data.lastFloatingCare === 'string' ? data.lastFloatingCare.slice(0, 64) : undefined,
    eggWarmthTaps: clampNumber(data.eggWarmthTaps, 0, MAX_SAFE_STAT, 0),
    nurseryGamesPlayed: clampNumber(data.nurseryGamesPlayed, 0, MAX_SAFE_STAT, 0),
    lullabiesSung: clampNumber(data.lullabiesSung, 0, MAX_SAFE_STAT, 0),
    crawlsCompleted: clampNumber(data.crawlsCompleted, 0, MAX_SAFE_STAT, 0),
    targetDrillsHit: clampNumber(data.targetDrillsHit, 0, MAX_SAFE_STAT, 0),
    trainingsCount: clampNumber(data.trainingsCount, 0, MAX_SAFE_STAT, 0),
    battlesWon: clampNumber(data.battlesWon, 0, MAX_SAFE_STAT, 0),
    battlesLost: clampNumber(data.battlesLost, 0, MAX_SAFE_STAT, 0),
    tamerBondLevel: clampNumber(data.tamerBondLevel, 1, 1000, 1),
    tamerBondXp: clampNumber(data.tamerBondXp, 0, MAX_SAFE_STAT, 0),
    relicsForged: clampNumber(data.relicsForged, 0, MAX_SAFE_STAT, 0),
    // Six zones after the Astral instance; keep older saves valid.
    currentZoneIndex: clampNumber(data.currentZoneIndex, 0, 5, 0),

    // Deterministic metabolism accumulators and lifecycle timestamps must be
    // finite and bounded; otherwise a hostile 1e999 accumulator can drain a
    // pet to zero on the first tick, or a timestamp can fake a decade of age.
    satietyAccumMs: clampAccumulator(data.satietyAccumMs),
    energyAccumMs: clampAccumulator(data.energyAccumMs),
    poopAccumMs: clampAccumulator(data.poopAccumMs),
    neglectAccumMs: clampAccumulator(data.neglectAccumMs),
    sicknessAccumMs: clampAccumulator(data.sicknessAccumMs),
    starvationAccumMs: clampAccumulator(data.starvationAccumMs),
    careAccelerationMs: clampNumber(data.careAccelerationMs, 0, MAX_TIMESTAMP_AGE_MS, 0),
    birthTimestamp: clampTimestamp(data.birthTimestamp),
    lastSimTimestamp: clampTimestamp(data.lastSimTimestamp),
    stageStartedTimestamp: clampTimestamp(data.stageStartedTimestamp),
    lastDailyReset: clampTimestamp(data.lastDailyReset),

    // Booleans imported as the string "false" must not become truthy.
    isDead: data.isDead === true,
    isSick: data.isSick === true,
    isSleeping: data.isSleeping === true,
    social: readSocial(data.social, Number.isSafeInteger(data.birthTimestamp) ? data.birthTimestamp : undefined),
    habits: readHabits(data.habits),
    sill: readSill(data.sill),
    firstLightUsed: data.firstLightUsed === true,
    seasonRecords: normalizeSeasonRecords(data.seasonRecords)
  };

  const inventory = data.inventory && typeof data.inventory === 'object' ? data.inventory : {};
  sanitized.inventory = {
    meat: clampNumber(inventory.meat, 0, 9999, 6),
    energyBerries: clampNumber(inventory.energyBerries, 0, 9999, 6),
    ancientRunes: clampNumber(inventory.ancientRunes, 0, 9999, 0),
    elementalShards: clampNumber(inventory.elementalShards, 0, 9999, 0)
  };

  sanitized.discoveredSpecies = {};
  if (data.discoveredSpecies && typeof data.discoveredSpecies === 'object') {
    Object.keys(data.discoveredSpecies).forEach(id => {
      const flag = data.discoveredSpecies[id];
      if (ALL_SPECIES[id] && flag !== false && flag !== 'false') sanitized.discoveredSpecies[id] = true;
    });
  }
  if (!Object.keys(sanitized.discoveredSpecies).length) {
    sanitized.discoveredSpecies[speciesId] = true;
  }

  sanitized.dailyQuests = Array.isArray(data.dailyQuests)
    ? data.dailyQuests
        .filter(q => q && typeof q === 'object')
        .slice(0, 8)
        .map(q => ({
          id: sanitizeText(q.id, 'quest', 32),
          text: sanitizeText(q.text, 'Daily Bounty', 100),
          target: clampNumber(q.target, 1, MAX_SAFE_STAT, 1),
          current: clampNumber(q.current, 0, MAX_SAFE_STAT, 0),
          completed: q.completed === true,
          reward: sanitizeText(q.reward, '', 100)
        }))
    : null;

  const streak = data.careStreak && typeof data.careStreak === 'object' ? data.careStreak : {};
  sanitized.careStreak = {
    days: clampNumber(streak.days, 0, MAX_SAFE_STAT, 0),
    best: clampNumber(streak.best, 0, MAX_SAFE_STAT, 0),
    lastDay: sanitizeText(streak.lastDay, '', 10) || null
  };

  const milestoneData = data.stageMilestones && typeof data.stageMilestones === 'object' ? data.stageMilestones : {};
  const claimed = Array.isArray(milestoneData.claimed)
    ? [...new Set(milestoneData.claimed.map(Number).filter((value) => [25, 50, 75, 100].includes(value)))].sort((a, b) => a - b)
    : [];
  sanitized.stageMilestones = {
    stageStartedAt: clampTimestamp(milestoneData.stageStartedAt, sanitized.stageStartedTimestamp),
    claimed
  };

  const masteryData = data.drillMastery && typeof data.drillMastery === 'object' ? data.drillMastery : {};
  const sanitizeDrill = (entry) => {
    const best = clampNumber(entry?.best, 0, 3, 0);
    const rank = DRILL_RANKS.includes(entry?.rank) ? entry.rank : rankForScore(best);
    return {
      best,
      runs: clampNumber(entry?.runs, 0, MAX_SAFE_STAT, 0),
      rank
    };
  };
  sanitized.drillMastery = {
    guard: sanitizeDrill(masteryData.guard),
    combo: sanitizeDrill(masteryData.combo)
  };

  // Runtime-only fields are never part of the persisted save shape.
  delete sanitized.lastEvolutionCeremony;
  delete sanitized.lineageHistory;
  delete sanitized.pendingStreakNotice;
  delete sanitized.pendingMilestoneNotices;

  return sanitized;
}

export function getKeyMap() {
  if (!hasStorage()) return Object.assign({}, DEFAULT_KEYMAP);
  try {
    const raw = localStorage.getItem(KEYMAP_KEY);
    if (raw) {
      return Object.assign({}, DEFAULT_KEYMAP, JSON.parse(raw));
    }
  } catch (e) {
    console.warn('[Storage] Failed to read keymap:', e);
  }
  return Object.assign({}, DEFAULT_KEYMAP);
}

export function saveKeyMap(keyMap) {
  if (!hasStorage()) return;
  try {
    localStorage.setItem(KEYMAP_KEY, JSON.stringify(keyMap));
  } catch (e) {
    console.warn('[Storage] Failed to save keymap:', e);
  }
}

export function getTutorialSeen() {
  if (!hasStorage()) return false;
  try {
    return localStorage.getItem(TUTORIAL_KEY) === 'true';
  } catch (e) {
    return false;
  }
}

export function setTutorialSeen(seen = true) {
  if (!hasStorage()) return;
  try {
    localStorage.setItem(TUTORIAL_KEY, seen ? 'true' : 'false');
  } catch (e) {}
}

export function getStoredCodex() {
  if (!hasStorage()) return {};
  try {
    const raw = localStorage.getItem(CODEX_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('[Storage] Failed to read codex from localStorage:', e);
  }
  return {};
}

export function updateStoredCodex(discovered) {
  if (!hasStorage()) return discovered || {};
  try {
    const current = getStoredCodex();
    let updated = false;

    if (Array.isArray(discovered)) {
      discovered.forEach(id => {
        if (id && !current[id]) {
          current[id] = true;
          updated = true;
        }
      });
    } else if (discovered && typeof discovered === 'object') {
      Object.keys(discovered).forEach(id => {
        if (discovered[id] && !current[id]) {
          current[id] = true;
          updated = true;
        }
      });
    }

    if (updated || !localStorage.getItem(CODEX_KEY)) {
      localStorage.setItem(CODEX_KEY, JSON.stringify(current));
    }
    return current;
  } catch (e) {
    console.warn('[Storage] Failed to update stored codex:', e);
    return getStoredCodex();
  }
}

export function getSanctuaryPets() {
  if (!hasStorage()) return null;
  try {
    const raw = localStorage.getItem(SANCTUARY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed.map(sanitizePetRecord).filter(Boolean);
        if (sanitized.length > 0) return sanitized;
      }
    }
  } catch (e) {
    console.warn('[Storage] Failed to read sanctuary pets:', e);
  }
  return null;
}

export function saveSanctuaryPets(petsList) {
  if (!hasStorage()) return;
  try {
    localStorage.setItem(SANCTUARY_KEY, JSON.stringify(petsList));
  } catch (e) {
    console.warn('[Storage] Failed to save sanctuary pets:', e);
  }
}

export function getActiveSlotIndex() {
  if (!hasStorage()) return 0;
  try {
    const raw = localStorage.getItem(ACTIVE_SLOT_KEY);
    if (raw !== null) {
      const idx = parseInt(raw, 10);
      if (!isNaN(idx) && idx >= 0) return idx;
    }
  } catch (e) {}
  return 0;
}

export function setActiveSlotIndex(idx) {
  if (!hasStorage()) return;
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(idx));
  } catch (e) {}
}

export function serializePet(pet) {
  return portablePet(pet, updateStoredCodex(pet.discoveredSpecies || {}));
}

// A pure projection for sync. Reading an inactive slot must never update the codex.
export function portablePet(pet, codex) {
  return {
    speciesId: pet.speciesId,
    originEggId: pet.originEggId || null,
    previousStageSpeciesId: pet.previousStageSpeciesId || null,
    name: pet.name,
    personality: pet.personality,
    birthTimestamp: pet.birthTimestamp || Date.now(),
    lastSimTimestamp: pet.lastSimTimestamp || Date.now(),
    stageStartedTimestamp: pet.stageStartedTimestamp || Date.now(),
    careAccelerationMs: pet.careAccelerationMs || 0,
    satietyAccumMs: pet.satietyAccumMs || 0,
    energyAccumMs: pet.energyAccumMs || 0,
    poopAccumMs: pet.poopAccumMs || 0,
    neglectAccumMs: pet.neglectAccumMs || 0,
    sicknessAccumMs: pet.sicknessAccumMs || 0,
    starvationAccumMs: pet.starvationAccumMs || 0,
    ageDays: pet.ageDays || 0,
    hp: pet.hp,
    maxHp: pet.maxHp,
    energy: pet.energy,
    maxEnergy: pet.maxEnergy,
    satiety: pet.satiety,
    maxSatiety: pet.maxSatiety,
    happiness: pet.happiness,
    maxHappiness: pet.maxHappiness,
    discipline: pet.discipline,
    weight: pet.weight,
    atk: pet.atk,
    def: pet.def,
    spd: pet.spd,
    spi: pet.spi,
    tamerBondXp: pet.tamerBondXp,
    tamerBondLevel: pet.tamerBondLevel,
    poopCount: pet.poopCount,
    isSick: pet.isSick,
    isSleeping: pet.isSleeping,
    trustRepair: readRepair(pet.trustRepair),
    trustRepairNotice: pet.trustRepairNotice === true,
    careMistakes: pet.careMistakes,
    trainingsCount: pet.trainingsCount,
    pvpWins: pet.pvpWins,
    battlesWon: pet.battlesWon,
    battlesLost: pet.battlesLost,
    isDead: pet.isDead,
    deathReason: pet.deathReason || '',
    dietMeat: pet.dietMeat,
    dietSnack: pet.dietSnack,
    discoveredSpecies: pet.discoveredSpecies || codex,
    stepsWalked: pet.stepsWalked || 0,
    itemsFound: pet.itemsFound || 0,
    currentZoneIndex: pet.currentZoneIndex || 0,
    inventory: pet.inventory || { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 },
    careStreak: pet.careStreak || { days: 0, lastDay: null, best: 0 },
    social: readSocial(pet.social, pet.birthTimestamp),
    habits: readHabits(pet.habits),
    sill: readSill(pet.sill),
    firstLightUsed: pet.firstLightUsed === true,
    seasonRecords: normalizeSeasonRecords(pet.seasonRecords),
    stageMilestones: pet.stageMilestones || { stageStartedAt: pet.stageStartedTimestamp, claimed: [] },
    drillMastery: pet.drillMastery || createDrillMastery(),
    eggCarrierSteps: pet.eggCarrierSteps || 0,
    lastFloatingCare: pet.lastFloatingCare,
    eggWarmthTaps: pet.eggWarmthTaps || 0,
    nurseryGamesPlayed: pet.nurseryGamesPlayed || 0,
    lullabiesSung: pet.lullabiesSung || 0,
    crawlsCompleted: pet.crawlsCompleted || 0,
    targetDrillsHit: pet.targetDrillsHit || 0,
    sparringMatchesWon: pet.sparringMatchesWon || 0,
    meditationCount: pet.meditationCount || 0,
    relicsForged: pet.relicsForged || 0,
    dailyQuests: pet.dailyQuests || null,
    lastDailyReset: pet.lastDailyReset || Date.now()
  };
}

export function autoSave(pet, visitingPet = null) {
  if (!pet || !hasStorage()) return false;
  try {
    const currentRevision = readSaveRevision();
    if (knownSaveRevision === null) knownSaveRevision = currentRevision;
    if (currentRevision > knownSaveRevision) {
      markSaveConflict(currentRevision);
      return false;
    }

    const sanctuary = getSanctuaryPets() || [];
    const activeSlot = getActiveSlotIndex();
    if (visitingPet?.social) {
      const partner = sanctuary.find((p, i) => i !== activeSlot && p.social.id === visitingPet.social.id);
      if (!partner) return false;
      partner.social = readSocial(visitingPet.social);
    }
    const petData = serializePet(pet);
    const jsonStr = JSON.stringify(petData);
    const signature = computeSaveSignature(jsonStr);
    
    // Save with tamper-evident signature envelope
    localStorage.setItem(SAVE_KEY, jsonStr);
    localStorage.setItem(SAVE_KEY + '_SIG', signature);

    sanctuary[sanctuary.length ? activeSlot : 0] = petData;
    saveSanctuaryPets(sanctuary);
    return commitSaveRevision('autosave') > 0;
  } catch (e) {
    console.warn('[Storage] autoSave failed:', e);
    emitSaveStatus({ ok: false, error: e?.message || 'save failed', at: Date.now() });
    return false;
  }
}

export function loadSavedPet() {
  if (!hasStorage()) return null;
  knownSaveRevision = readSaveRevision();
  saveConflict = false;
  try {
    const sanctuary = getSanctuaryPets();
    const activeSlot = getActiveSlotIndex();

    if (sanctuary && sanctuary[activeSlot]) {
      const data = sanitizePetRecord(sanctuary[activeSlot]);
      if (!data) return null;
      const codex = getStoredCodex();
      data.discoveredSpecies = Object.assign({}, codex, data.discoveredSpecies || {});
      return data;
    }

    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const signature = localStorage.getItem(SAVE_KEY + '_SIG');
      if (signature && signature !== computeSaveSignature(raw)) {
        console.warn('[Storage] Legacy save signature mismatch; refusing the tampered record.');
        return null;
      }
      const data = sanitizePetRecord(JSON.parse(raw));
      if (!data) return null;
      const codex = getStoredCodex();
      data.discoveredSpecies = Object.assign({}, codex, data.discoveredSpecies || {});
      return data;
    }
  } catch (e) {
    console.warn('[Storage] loadSavedPet failed:', e);
  }
  return null;
}

// Lightweight non-cryptographic save checksum (tamper-evident, not tamper-proof).
// This is deliberately not described as HMAC-SHA256: it is a fast local
// integrity check for accidental corruption, not a security boundary.
const SALT = 'AETHERIA_SECRET_SALT_2026_NEO';

export function computeSaveSignature(jsonString) {
  let hash = 0;
  const str = SALT + jsonString + SALT;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32bit integer
  }
  return 'SIG_' + Math.abs(hash).toString(16).padStart(8, '0');
}

export function exportSaveBackup() {
  if (!hasStorage()) return false;
  try {
    const sanctuary = getSanctuaryPets() || [];
    const codex = getStoredCodex();
    const activeSlot = getActiveSlotIndex();
    const payload = {
      version: '2.0.0',
      sitterVisits: visits(),
      timestamp: Date.now(),
      activeSlot,
      sanctuary,
      codex
    };
    const jsonStr = JSON.stringify(payload);
    const signature = computeSaveSignature(jsonStr);
    const backupObj = {
      aetherData: jsonStr,
      signature
    };
    const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${PRODUCT.artifactName}_Backup_${new Date().toISOString().slice(0, 10)}.aether`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch (err) {
    console.error('[Storage] Export backup failed:', err);
    return false;
  }
}

export function importSaveBackup(jsonContent) {
  if (!hasStorage()) return { success: false, reason: 'No localStorage available' };
  try {
    const backupObj = typeof jsonContent === 'string' ? JSON.parse(jsonContent) : jsonContent;
    if (!backupObj.aetherData || !backupObj.signature) {
      return { success: false, reason: 'Invalid .aether backup structure' };
    }
    const expectedSig = computeSaveSignature(backupObj.aetherData);
    if (backupObj.signature !== expectedSig) {
      return { success: false, reason: 'Backup signature verification failed (data was tampered)' };
    }
    const payload = JSON.parse(backupObj.aetherData);
    if (payload.sanctuary && Array.isArray(payload.sanctuary)) {
      const sanitized = payload.sanctuary.map(sanitizePetRecord).filter(Boolean).slice(0, 4);
      if (sanitized.length === 0) {
        return { success: false, reason: 'Backup contains no valid companion records' };
      }
      saveSanctuaryPets(sanitized);
      saveVisits(payload.sitterVisits);
      payload.sanctuary = sanitized;
    }
    if (payload.codex) {
      updateStoredCodex(payload.codex);
    }
    if (payload.activeSlot !== undefined && Array.isArray(payload.sanctuary) && payload.sanctuary.length > 0) {
      const slot = Math.max(0, Math.min(payload.sanctuary.length - 1, Number(payload.activeSlot) || 0));
      setActiveSlotIndex(slot);
    }
    bumpSaveRevision('import');
    return { success: true, count: payload.sanctuary?.length || 0 };
  } catch (err) {
    console.error('[Storage] Import backup failed:', err);
    return { success: false, reason: err.message };
  }
}
