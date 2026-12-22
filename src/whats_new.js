import { compareSemver, isLoopbackHost } from './updates.js';

export const LAST_SEEN_VERSION_KEY = 'aetheria_last_seen_version_v1';

const PREEXISTING_SAVE_KEYS = Object.freeze([
  'AETHERIA_SANCTUARY_V2',
  'AETHERIA_SANCTUARY_PETS',
  'AETHERIA_TUTORIAL_SEEN',
  'AETHERIA_ONBOARDING'
]);

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function defaultHostname() {
  try {
    return globalThis.location?.hostname || '';
  } catch {
    return '';
  }
}

function readLastSeen(storage) {
  try {
    const raw = storage?.getItem?.(LAST_SEEN_VERSION_KEY);
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    return trimmed || null;
  } catch {
    return null;
  }
}

export function detectPreexistingSave(storage = defaultStorage()) {
  if (!storage || typeof storage.getItem !== 'function') return false;
  try {
    for (const key of PREEXISTING_SAVE_KEYS) {
      const value = storage.getItem(key);
      if (value !== null && value !== undefined && String(value).trim().length > 0) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export const HAD_PREEXISTING_SAVE = detectPreexistingSave();

export function markVersionSeen(version, storage = defaultStorage()) {
  if (typeof version !== 'string') return false;
  const trimmed = version.trim();
  if (!trimmed) return false;
  try {
    if (typeof storage?.setItem !== 'function') return false;
    storage.setItem(LAST_SEEN_VERSION_KEY, trimmed);
    return true;
  } catch {
    return false;
  }
}

export function evaluateWhatsNew({
  currentVersion,
  storage = defaultStorage(),
  hadPreexistingSave = HAD_PREEXISTING_SAVE,
  hostname = defaultHostname(),
  force = false
} = {}) {
  const lastSeen = readLastSeen(storage);

  if (!force && isLoopbackHost(hostname)) {
    return {
      show: false,
      reason: 'loopback',
      currentVersion,
      lastSeen
    };
  }

  if (force) {
    return {
      show: true,
      reason: 'manual',
      currentVersion,
      lastSeen,
      upgradedFromLegacy: !lastSeen && Boolean(hadPreexistingSave)
    };
  }

  if (!lastSeen) {
    if (hadPreexistingSave) {
      return {
        show: true,
        reason: 'legacy-upgrade',
        currentVersion,
        lastSeen: null,
        upgradedFromLegacy: true
      };
    }
    markVersionSeen(currentVersion, storage);
    return {
      show: false,
      reason: 'fresh-install',
      currentVersion,
      lastSeen: currentVersion
    };
  }

  if (compareSemver(currentVersion, lastSeen) > 0) {
    return {
      show: true,
      reason: 'version-upgrade',
      currentVersion,
      lastSeen,
      upgradedFromLegacy: false
    };
  }

  return {
    show: false,
    reason: 'current',
    currentVersion,
    lastSeen
  };
}

export function loadReleaseNotes() {
  return import('./release_notes.js');
}
