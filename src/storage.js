// Storage persistence layer for Aetheria V-Pet (Multi-Pet Sanctuary System)
export const SAVE_KEY = 'AETHERIA_VPET_SAVE';
export const SANCTUARY_KEY = 'AETHERIA_SANCTUARY_PETS';
export const ACTIVE_SLOT_KEY = 'AETHERIA_ACTIVE_SLOT';
export const CODEX_KEY = 'AETHERIA_CODEX_UNLOCKED';
export const TAMER_KEY = 'AETHERIA_TAMER_PROFILE';
export const KEYMAP_KEY = 'AETHERIA_KEYMAP';
export const TUTORIAL_KEY = 'AETHERIA_TUTORIAL_SEEN';

export const DEFAULT_KEYMAP = {
  btnA: 'a',
  btnB: ' ',
  btnC: 'Escape'
};

function hasStorage() {
  return typeof localStorage !== 'undefined' && localStorage !== null;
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
        return parsed;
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
  const codex = updateStoredCodex(pet.discoveredSpecies || {});
  return {
    speciesId: pet.speciesId,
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
    eggCarrierSteps: pet.eggCarrierSteps || 0,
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

export function autoSave(pet) {
  if (!pet || !hasStorage()) return false;
  try {
    const petData = serializePet(pet);
    const jsonStr = JSON.stringify(petData);
    const signature = computeSaveSignature(jsonStr);
    
    // Save with tamper-evident signature envelope
    localStorage.setItem(SAVE_KEY, jsonStr);
    localStorage.setItem(SAVE_KEY + '_SIG', signature);

    let sanctuary = getSanctuaryPets();
    const activeSlot = getActiveSlotIndex();
    if (!sanctuary) {
      sanctuary = [petData];
    } else {
      sanctuary[activeSlot] = petData;
    }
    saveSanctuaryPets(sanctuary);
    return true;
  } catch (e) {
    console.warn('[Storage] autoSave failed:', e);
    return false;
  }
}

export function loadSavedPet() {
  if (!hasStorage()) return null;
  try {
    const sanctuary = getSanctuaryPets();
    const activeSlot = getActiveSlotIndex();

    if (sanctuary && sanctuary[activeSlot]) {
      const data = sanctuary[activeSlot];
      const codex = getStoredCodex();
      data.discoveredSpecies = Object.assign({}, codex, data.discoveredSpecies || {});
      return data;
    }

    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      const codex = getStoredCodex();
      data.discoveredSpecies = Object.assign({}, codex, data.discoveredSpecies || {});
      return data;
    }
  } catch (e) {
    console.warn('[Storage] loadSavedPet failed:', e);
  }
  return null;
}

// Cryptographic Hash for Local Save Anti-Tampering (HMAC-SHA256 simulation with salt)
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
    a.download = `Aetheria_Backup_${new Date().toISOString().slice(0, 10)}.aether`;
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
      saveSanctuaryPets(payload.sanctuary);
    }
    if (payload.codex) {
      updateStoredCodex(payload.codex);
    }
    if (payload.activeSlot !== undefined) {
      setActiveSlotIndex(payload.activeSlot);
    }
    return { success: true, count: payload.sanctuary?.length || 0 };
  } catch (err) {
    console.error('[Storage] Import backup failed:', err);
    return { success: false, reason: err.message };
  }
}
