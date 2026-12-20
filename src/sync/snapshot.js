import {
  SANCTUARY_KEY, ACTIVE_SLOT_KEY, CODEX_KEY, SAVE_KEY, DRIFTFALL_KEY, KEYMAP_KEY,
  TUTORIAL_KEY, getKeyMap, getTutorialSeen, getActiveSlotIndex, getStoredCodex,
  getDriftfallState, computeSaveSignature, bumpSaveRevision, sanitizePetRecord, portablePet
} from '../storage.js';
import { ALL_SPECIES } from '../creatures.js';
import { visits, normalizeVisits } from '../sitter.js';
import { BOUTIQUE_KEY, BoutiqueEngine } from '../boutique.js';
import { ONBOARDING_KEY, loadState as onboardingState, sanitizeState as onboardingClean } from '../onboarding.js';

export const AUDIO = 'static.audio';
export const BASE = 'static.sync.base';
const record = x => x && typeof x === 'object' && !Array.isArray(x);
function check(ok) {
  if (!ok) throw new Error('Invalid sanctuary save');
}

function safeTree(value, depth = 0) {
  check(depth < 24);
  if (typeof value === 'string') check(!/[<>]/.test(value));
  if (typeof value === 'number') check(Number.isFinite(value));
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      check(!['__proto__', 'constructor', 'prototype'].includes(key) && !/[<>]/.test(key));
      safeTree(child, depth + 1);
    }
  }
}

export function validate(save) {
  check(record(save) && save.schema === 1 && Number.isSafeInteger(save.savedAt) && save.savedAt > 0);
  safeTree(save);
  check(new TextEncoder().encode(JSON.stringify(save)).length <= 256 * 1024);
  const { sanctuary, activeSlot, settings, boutique, driftfall, sitterVisits, codex } = save;
  check(Array.isArray(sanctuary) && sanctuary.length >= 1 && sanctuary.length <= 4);
  check(Number.isInteger(activeSlot) && activeSlot >= 0 && activeSlot < sanctuary.length);
  for (const pet of sanctuary) {
    check(record(pet) && Object.hasOwn(ALL_SPECIES, pet.speciesId) && typeof pet.name === 'string'
      && Number.isSafeInteger(pet.birthTimestamp) && pet.birthTimestamp > 0 && record(pet.inventory));
  }
  check(record(codex) && record(driftfall) && Array.isArray(driftfall.pending) && Array.isArray(driftfall.history));
  check(Array.isArray(sitterVisits) && normalizeVisits(sitterVisits, Number.MAX_SAFE_INTEGER).length === sitterVisits.length);
  check(boutique === null || (record(boutique) && record(boutique.unlockedItems) &&
    ['activeShell','activeShader','activeBiome'].every(k => /^[a-z0-9_]+$/i.test(boutique[k]))));
  check(record(settings) && record(settings.keyMap) && ['btnA','btnB','btnC'].every(k => typeof settings.keyMap[k] === 'string'));
  check(['tutorial','muted','haptics','music'].every(k => typeof settings[k] === 'boolean') && Number.isInteger(settings.track));
  check(settings.onboarding === undefined || record(settings.onboarding));
  return save;
}

export function audioSettings() {
  try {
    const a = JSON.parse(localStorage.getItem(AUDIO)) || {};
    return { muted: !!a.muted, haptics: a.haptics !== false, music: !!a.music, track: Math.max(0, Math.trunc(a.track) || 0) };
  } catch { return { muted: false, haptics: true, music: false, track: 0 }; }
}

export function snapshot() {
  const raw = JSON.parse(localStorage.getItem(SANCTUARY_KEY));
  check(Array.isArray(raw) && raw.every(p => record(p) && Object.hasOwn(ALL_SPECIES, p.speciesId)));
  const codex = getStoredCodex();
  const sanctuary = raw.map(p => portablePet(sanitizePetRecord(p), codex));
  return validate({
    schema: 1, savedAt: Date.now(), sanctuary, activeSlot: getActiveSlotIndex(),
    settings: { keyMap: getKeyMap(), tutorial: getTutorialSeen(), ...audioSettings(), onboarding: onboardingState() },
    codex, driftfall: getDriftfallState(), sitterVisits: visits(),
    boutique: localStorage.getItem(BOUTIQUE_KEY) ? new BoutiqueEngine().data : null
  });
}

// PostgreSQL JSONB can reorder keys. Capture the comparison before awaiting any I/O.
export function content(save) {
  return JSON.stringify({ ...save, savedAt: 0 }, (_, v) =>
    record(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
}

export async function digest(value) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(hash)));
}

export function install(save, baseline) {
  validate(save);
  const pets = save.sanctuary.map(p => portablePet(sanitizePetRecord(p), save.codex));
  const active = JSON.stringify(pets[save.activeSlot]);
  const { keyMap, tutorial, muted, haptics, music, track, onboarding } = save.settings;
  const changes = new Map([
    [SANCTUARY_KEY, JSON.stringify(pets)], [ACTIVE_SLOT_KEY, String(save.activeSlot)],
    [SAVE_KEY, active], [SAVE_KEY + '_SIG', computeSaveSignature(active)],
    [CODEX_KEY, JSON.stringify(save.codex)], [KEYMAP_KEY, JSON.stringify(keyMap)],
    [TUTORIAL_KEY, String(tutorial)], [AUDIO, JSON.stringify({ muted, haptics, music, track })],
    [DRIFTFALL_KEY, JSON.stringify(save.driftfall)], ['static.sitter', JSON.stringify(save.sitterVisits)],
    [BOUTIQUE_KEY, save.boutique ? JSON.stringify(save.boutique) : null], [BASE, JSON.stringify(baseline)]
  ]);
  if (onboarding) changes.set(ONBOARDING_KEY, JSON.stringify(onboardingClean(onboarding)));
  const previous = [];
  function put(k, v) {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  }
  try {
    for (const [k, v] of changes) {
      previous.push([k, localStorage.getItem(k)]);
      put(k, v);
    }
    check(bumpSaveRevision('sync'));
  } catch (error) {
    for (const [k, v] of previous.reverse()) put(k, v);
    throw error;
  }
}
