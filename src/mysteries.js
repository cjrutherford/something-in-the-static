// Pure mystery engine for Something in the Static.
// Kept eager and small: all heavy prose lives in ./lore/mystery_data.js and is
// loaded lazily via loadMysteryCatalog() so the main bundle stays lean.

export const MYSTERY_THREADS = Object.freeze([
  Object.freeze({
    id: 'the-quiet-window',
    clues: Object.freeze(['clue-night-watch', 'clue-steady-hands', 'clue-lamp-echo'])
  }),
  Object.freeze({
    id: 'resonance-and-rhythm',
    clues: Object.freeze(['clue-drill-pulse', 'clue-mastery-mark', 'clue-echo-memory'])
  }),
  Object.freeze({
    id: 'the-seventh-trace',
    clues: Object.freeze(['clue-rift-static', 'clue-wild-truce', 'clue-sigil-hum'])
  }),
  Object.freeze({
    id: 'shells-in-the-current',
    clues: Object.freeze(['clue-first-molt', 'clue-forged-resonance', 'clue-two-windows'])
  }),
  Object.freeze({
    id: 'notes-between-walls',
    clues: Object.freeze(['clue-campfire-whisper', 'clue-wall-script', 'clue-warden-pause'])
  }),
  Object.freeze({
    id: 'the-third-note',
    clues: Object.freeze(['clue-deep-descent', 'clue-three-wardens', 'clue-six-treasures'])
  })
]);

const hasLore = (pet, id) => pet?.seasonRecords?.lore?.[id] === true;
const loreKeys = (pet) => Object.entries(pet?.seasonRecords?.lore || {})
  .filter(([, flag]) => flag === true)
  .map(([key]) => key);
const wardenKeys = (pet) => Object.entries(pet?.seasonRecords?.wardens || {})
  .filter(([, flag]) => flag === true)
  .map(([key]) => key);
const challengeKeys = (pet) => Object.entries(pet?.seasonRecords?.challenges || {})
  .filter(([, flag]) => flag === true)
  .map(([key]) => key);

export const CLUE_TRIGGERS = Object.freeze({
  'clue-night-watch': (pet, ctx) => {
    const phase = String(ctx?.phase || '').toLowerCase();
    return phase === 'dusk' || phase === 'night' || ctx?.event === 'night-watch';
  },
  'clue-steady-hands': (pet, ctx) => (
    (pet?.careStreak?.best || 0) >= 3
    || (pet?.careStreak?.days || 0) >= 3
    || pet?.trustRepairNotice === true
    || ctx?.event === 'heal'
    || ctx?.event === 'trust-repair'
  ),
  'clue-lamp-echo': (pet, ctx) => (
    (pet?.sill?.shared?.length || 0) >= 1
    || (pet?.lullabiesSung || 0) >= 1
    || ctx?.event === 'sill-share'
    || ctx?.event === 'lullaby'
  ),
  'clue-drill-pulse': (pet, ctx) => (
    ((pet?.drillMastery?.guard?.runs || 0) + (pet?.drillMastery?.combo?.runs || 0)) >= 1
    || (pet?.targetDrillsHit || 0) >= 1
    || ctx?.event === 'drill'
  ),
  'clue-mastery-mark': (pet, ctx) => (
    ['SILVER', 'GOLD'].includes(pet?.drillMastery?.guard?.rank)
    || ['SILVER', 'GOLD'].includes(pet?.drillMastery?.combo?.rank)
    || (pet?.trainingsCount || 0) >= 3
    || ctx?.event === 'drill-mastery'
  ),
  'clue-echo-memory': (pet, ctx) => (
    (pet?.sill?.shared?.length || 0) >= 2
    || (pet?.sill?.rounds || 0) >= 2
    || ctx?.event === 'echo-duet'
  ),
  'clue-rift-static': (pet, ctx) => (
    ctx?.event === 'rift-solved' || ctx?.event === 'mystery'
  ),
  'clue-wild-truce': (pet, ctx) => (
    ctx?.event === 'befriend'
    || ctx?.event === 'wild-truce'
    || ctx?.event === 'heal-sickness'
  ),
  'clue-sigil-hum': (pet, ctx) => (
    loreKeys(pet).some(key => key.startsWith('sigil-')) || ctx?.event === 'sigil'
  ),
  'clue-first-molt': (pet, ctx) => (
    (pet?.species?.stageLevel || 0) >= 2 || ctx?.event === 'evolve'
  ),
  'clue-forged-resonance': (pet, ctx) => (
    (pet?.relicsForged || 0) >= 1
    || (pet?.species?.stageLevel || 0) >= 3
    || ctx?.event === 'forge-relic'
  ),
  'clue-two-windows': (pet, ctx) => (
    (ctx?.slotCount || 0) >= 2
    || (pet?.social?.friends?.length || 0) >= 1
    || ctx?.event === 'friend-visit'
  ),
  'clue-campfire-whisper': (pet, ctx) => (
    ctx?.event === 'campfire' || ctx?.event === 'fountain'
  ),
  'clue-wall-script': (pet, ctx) => (
    loreKeys(pet).some(key => key.startsWith('inscription-')) || ctx?.event === 'inscription'
  ),
  'clue-warden-pause': (pet, ctx) => (
    wardenKeys(pet).length >= 1 || ctx?.event === 'warden-defeated'
  ),
  'clue-deep-descent': (pet, ctx) => (
    (ctx?.floorIndex || 0) >= 2
    || (pet?.inventory?.ancientRunes || 0) >= 1
    || ctx?.event === 'deep-descent'
  ),
  'clue-three-wardens': (pet, ctx) => (
    wardenKeys(pet).length >= 2
    || pet?.seasonRecords?.wardens?.prism_reach === true
    || ctx?.event === 'prism-reach'
  ),
  'clue-six-treasures': (pet, ctx) => (
    (pet?.sill?.shared?.length || 0) >= 4
    || challengeKeys(pet).length >= 1
    || ctx?.event === 'season-challenge'
  )
});

function unlockRecord(pet, id) {
  if (typeof pet?.unlockLore === 'function') {
    return Boolean(pet.unlockLore(id));
  }
  if (!pet || typeof pet !== 'object') return false;
  if (!pet.seasonRecords || typeof pet.seasonRecords !== 'object') {
    pet.seasonRecords = { wardens: {}, lore: {}, challenges: {} };
  }
  if (!pet.seasonRecords.lore || typeof pet.seasonRecords.lore !== 'object') {
    pet.seasonRecords.lore = {};
  }
  if (pet.seasonRecords.lore[id] === true) return false;
  pet.seasonRecords.lore[id] = true;
  return true;
}

export function evaluateMysteries(pet, ctx = {}) {
  const newClues = [];
  const newMysteries = [];
  if (!pet || typeof pet !== 'object') return { newClues, newMysteries };

  const safeCtx = ctx && typeof ctx === 'object' ? ctx : {};
  const unlockedThisPass = new Set();
  const isUnlocked = (id) => hasLore(pet, id) || unlockedThisPass.has(id);

  for (const thread of MYSTERY_THREADS) {
    for (const clueId of thread.clues) {
      if (isUnlocked(clueId)) continue;
      const predicate = CLUE_TRIGGERS[clueId];
      if (typeof predicate !== 'function') continue;
      let met = false;
      try {
        met = Boolean(predicate(pet, safeCtx));
      } catch {
        met = false;
      }
      if (met && unlockRecord(pet, clueId)) {
        unlockedThisPass.add(clueId);
        newClues.push(clueId);
      }
    }

    const mysteryId = `mystery-${thread.id}`;
    if (!isUnlocked(mysteryId) && thread.clues.every(isUnlocked)) {
      if (unlockRecord(pet, mysteryId)) {
        unlockedThisPass.add(mysteryId);
        newMysteries.push(mysteryId);
      }
    }
  }

  return { newClues, newMysteries };
}

export function mysteryProgress(pet) {
  let totalClues = 0;
  let unlockedClues = 0;
  let unlockedMysteries = 0;

  const threads = MYSTERY_THREADS.map((thread) => {
    const clues = thread.clues.map((id) => ({
      id,
      unlocked: hasLore(pet, id)
    }));
    const unlockedCount = clues.filter(c => c.unlocked).length;
    const totalCount = clues.length;
    const solved = hasLore(pet, `mystery-${thread.id}`) || unlockedCount === totalCount;
    const nextClue = clues.find(c => !c.unlocked);

    totalClues += totalCount;
    unlockedClues += unlockedCount;
    if (solved) unlockedMysteries += 1;

    return {
      id: thread.id,
      clues,
      unlockedCount,
      totalCount,
      solved,
      nextClueId: nextClue ? nextClue.id : null
    };
  });

  return {
    totalClues,
    unlockedClues,
    totalMysteries: MYSTERY_THREADS.length,
    unlockedMysteries,
    threads
  };
}

export function unreadMysteryIds(pet, seenSet) {
  const lore = pet?.seasonRecords?.lore;
  if (!lore || typeof lore !== 'object') return [];
  const seen = seenSet instanceof Set
    ? seenSet
    : new Set(Array.isArray(seenSet) ? seenSet : []);

  const unread = [];
  const emitted = new Set();
  const pushIfUnread = (id) => {
    if (lore[id] === true && !seen.has(id) && !emitted.has(id)) {
      emitted.add(id);
      unread.push(id);
    }
  };

  for (const thread of MYSTERY_THREADS) {
    for (const clueId of thread.clues) pushIfUnread(clueId);
    pushIfUnread(`mystery-${thread.id}`);
  }
  for (const [key, flag] of Object.entries(lore)) {
    if (flag === true && (key.startsWith('clue-') || key.startsWith('mystery-'))) {
      pushIfUnread(key);
    }
  }
  return unread;
}

export function normalizeMysteryId(id) {
  return String(id || '').replace(/^mystery-/, '');
}

export function loadMysteryCatalog() {
  return import('./lore/mystery_data.js');
}
