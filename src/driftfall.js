// Driftfall arrival selection and inbox persistence.
//
// The player does not choose the species. Selection is weighted with a bounded
// unseen boost and a recent-family penalty. Every eligible egg keeps a nonzero
// probability, so the result is fair but never deterministic alternation.
//
// Keep claimed shells independently of slot order, release and evolution.

import { ALL_SPECIES, EGGS } from './creatures.js';
import { DEFAULT_COMPANION_NAME } from './brand.js';
import {
  getDriftfallState,
  saveDriftfallState,
  getSanctuaryPets,
  saveSanctuaryPets,
  sanitizePetRecord
} from './storage.js';

export const DRIFTFALL_EGG_IDS = Object.freeze(EGGS.map((egg) => egg.id));

export const DRIFTFALL_DEFAULTS = Object.freeze({
  unseenBoost: 1.8,
  familyPenalty: 0.35,
  penaltyDecay: 0.75,
  memory: 6,
  floor: 0.05
});

function elementOf(eggId) {
  return ALL_SPECIES[eggId]?.element || null;
}

export function arrivalWeights(history = [], options = {}) {
  const { unseenBoost, familyPenalty, penaltyDecay, memory, floor } = {
    ...DRIFTFALL_DEFAULTS,
    ...options
  };
  const recent = history.slice(0, memory);
  const weights = {};
  for (const eggId of DRIFTFALL_EGG_IDS) {
    const element = elementOf(eggId);
    const seen = history.some((entry) => entry?.eggId === eggId);
    let weight = 1 / EGGS.filter(egg => egg.element === element).length;
    if (!seen) weight *= unseenBoost;
    let penalty = 1;
    recent.forEach((entry, index) => {
      if (entry?.eggId === eggId) {
        penalty *= 1 - familyPenalty * Math.pow(penaltyDecay, index);
      } else if (element && entry?.element === element) {
        penalty *= 1 - (familyPenalty * 0.5) * Math.pow(penaltyDecay, index);
      }
    });
    weights[eggId] = Math.max(floor, weight * penalty);
  }
  return weights;
}

export function pickArrival({ rng = Math.random, history = [], options = {} } = {}) {
  const weights = arrivalWeights(history, options);
  const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
  let roll = rng() * total;
  for (const eggId of DRIFTFALL_EGG_IDS) {
    roll -= weights[eggId];
    if (roll <= 0) return eggId;
  }
  return DRIFTFALL_EGG_IDS[DRIFTFALL_EGG_IDS.length - 1];
}

export function createPendingArrival(eggId, { now = Date.now(), id } = {}) {
  if (!DRIFTFALL_EGG_IDS.includes(eggId)) {
    throw new Error(`unknown Driftfall egg: ${eggId}`);
  }
  return {
    id: id || `arrival_${now}_${Math.floor(Math.random() * 1e6)}`,
    eggId,
    element: elementOf(eggId),
    arrivedAt: now,
    status: 'pending'
  };
}

export function acceptPendingArrival(pending, { slots = 1, capacity = 4 } = {}) {
  if (!pending || pending.status !== 'pending') {
    return { ok: false, reason: 'not-pending' };
  }
  if (slots >= capacity) {
    return { ok: false, reason: 'sanctuary-full' };
  }
  return {
    ok: true,
    accepted: { ...pending, status: 'accepted' },
    nextSlots: slots + 1
  };
}

// Fairness evidence for tests and planning. Reports repeat streaks and the
// spread of eggs across a simulated sequence.
export function summarizeArrivals(sequence) {
  const counts = {};
  let longestRepeat = 0;
  let run = 0;
  let previous = null;
  for (const eggId of sequence) {
    counts[eggId] = (counts[eggId] || 0) + 1;
    if (eggId === previous) {
      run += 1;
      longestRepeat = Math.max(longestRepeat, run + 1);
    } else {
      run = 0;
      previous = eggId;
    }
  }
  return {
    total: sequence.length,
    distinct: Object.keys(counts).length,
    counts,
    longestRepeat
  };
}

// Small deterministic PRNG for tests and seed replay.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DRIFTFALL_COOLDOWN_MS = 6 * 60 * 60 * 1000;
export const DRIFTFALL_MAX_PENDING = 3;
export const SANCTUARY_CAPACITY = 4;

export function driftfallCooldown(now = Date.now()) {
  const { lastScanAt } = getDriftfallState();
  return Math.max(0, DRIFTFALL_COOLDOWN_MS - (now - lastScanAt));
}

function drawFromHistory(state, rng) {
  const history = state.history.map(eggId => ({ eggId, element: elementOf(eggId) }));
  return pickArrival({ rng, history });
}

// Single-slot starts and confirmed rebirths receive their shell immediately.
export function welcomeEgg(rng = Math.random) {
  const state = getDriftfallState();
  const eggId = drawFromHistory(state, rng);
  state.history.unshift(eggId);
  saveDriftfallState(state);
  return eggId;
}

export function scanDrift({ now = Date.now(), rng = Math.random } = {}) {
  const state = getDriftfallState();
  const remaining = Math.max(0, DRIFTFALL_COOLDOWN_MS - (now - state.lastScanAt));
  if (remaining > 0) {
    return { ok: false, reason: 'cooldown', remainingMs: remaining };
  }
  if (state.pending.length >= DRIFTFALL_MAX_PENDING) {
    return { ok: false, reason: 'inbox-full' };
  }
  const eggId = drawFromHistory(state, rng);
  const arrival = createPendingArrival(eggId, { now });
  state.pending.push(arrival);
  state.lastScanAt = now;
  saveDriftfallState(state);
  return { ok: true, arrival };
}

export function acceptArrival(id) {
  const state = getDriftfallState();
  const index = state.pending.findIndex((entry) => entry.id === id);
  if (index < 0) return { ok: false, reason: 'not-found' };

  const sanctuary = getSanctuaryPets() || [];
  const check = acceptPendingArrival(state.pending[index], {
    slots: sanctuary.length,
    capacity: SANCTUARY_CAPACITY
  });
  if (!check.ok) return check;

  const record = sanitizePetRecord({
    speciesId: state.pending[index].eggId,
    name: DEFAULT_COMPANION_NAME
  });
  sanctuary.push(record);
  state.history.unshift(record.speciesId);
  saveSanctuaryPets(sanctuary);
  state.pending.splice(index, 1);
  saveDriftfallState(state);
  return { ok: true, count: sanctuary.length, eggId: record.speciesId };
}

export function discardArrival(id) {
  const state = getDriftfallState();
  const index = state.pending.findIndex((entry) => entry.id === id);
  if (index < 0) return { ok: false, reason: 'not-found' };
  const [removed] = state.pending.splice(index, 1);
  saveDriftfallState(state);
  return { ok: true, removed };
}
