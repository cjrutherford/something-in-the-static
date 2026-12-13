// C05 — season manifests and challenge rules.
//
// A season is a versioned release manifest. It may add instances, Wardens,
// forms and discoveries, but it must never expire a companion or remove a
// mandatory evolution route. Validation is pure so it can gate authoring in
// CI before anything ships.

export const SEASON_SCHEMA_VERSION = 1;

export const SEASON_STATUS = Object.freeze(['draft', 'active', 'retired']);

// "permanent" keeps every instance reachable forever.
// "equivalent-route" may rotate an instance but must expose a viable path to
// the same resources and evolution targets. There is deliberately no
// "expiring" mode.
export const POST_SEASON_ACCESS = Object.freeze(['permanent', 'equivalent-route']);

// Season 1 challenge rules. A challenge is a recorded feat, never an expiring
// requirement: losing it later cannot remove the companion's access to content.
export const SEASON_CHALLENGES = Object.freeze({
  'harmonic-resonance': Object.freeze({
    id: 'harmonic-resonance',
    seasonId: 's1-far-harmonics',
    name: 'Harmonic Resonance',
    description:
      'Defeat a Prism Reach guardian and extract without letting the lantern go out, even once.',
    reward: Object.freeze({ shards: 4, runes: 2, bond: 60 })
  })
});

const SEASON_ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
const REF_ID_RE = /^[a-z0-9][a-z0-9_-]{1,63}$/;

export function validateSeasonManifest(manifest, context = {}) {
  const errors = [];
  const push = (message) => errors.push(message);
  if (!manifest || typeof manifest !== 'object') {
    return { ok: false, errors: ['manifest must be an object'] };
  }

  if (manifest.schemaVersion !== SEASON_SCHEMA_VERSION) {
    push(`schemaVersion must be ${SEASON_SCHEMA_VERSION}`);
  }
  if (!SEASON_ID_RE.test(manifest.id || '')) push('id must be lower-kebab-case');
  if (!manifest.title || typeof manifest.title !== 'string') push('title is required');
  if (!SEASON_STATUS.includes(manifest.status)) push(`status must be one of ${SEASON_STATUS.join(', ')}`);
  if (!POST_SEASON_ACCESS.includes(manifest.postSeasonAccess)) {
    push(`postSeasonAccess must be one of ${POST_SEASON_ACCESS.join(', ')}`);
  }

  for (const field of ['introducedSpeciesIds', 'dungeonInstanceIds', 'wardenIds', 'challengeIds', 'loreEntryIds', 'dependencies']) {
    if (!Array.isArray(manifest[field])) {
      push(`${field} must be an array`);
      continue;
    }
    if (new Set(manifest[field]).size !== manifest[field].length) push(`${field} contains duplicates`);
    for (const value of manifest[field]) {
      if (typeof value !== 'string' || !REF_ID_RE.test(value)) push(`${field} has invalid id: ${value}`);
    }
  }

  if (Array.isArray(manifest.introducedSpeciesIds)) {
    if (context.knownSpecies) {
      for (const id of manifest.introducedSpeciesIds) {
        if (!context.knownSpecies.has(id)) push(`unknown species id ${id}`);
      }
    }
    if (context.previouslyIntroduced) {
      for (const id of manifest.introducedSpeciesIds) {
        if (context.previouslyIntroduced.has(id)) push(`species ${id} was already introduced in an earlier season`);
      }
    }
  }

  if (Array.isArray(manifest.dependencies)) {
    for (const dep of manifest.dependencies) {
      if (context.knownSeasonIds && !context.knownSeasonIds.has(dep)) push(`unknown season dependency ${dep}`);
      if (dep === manifest.id) push('season cannot depend on itself');
    }
  }

  if (Array.isArray(manifest.challengeIds) && context.knownChallengeIds) {
    for (const id of manifest.challengeIds) {
      if (!context.knownChallengeIds.has(id)) push(`unknown challenge id ${id}`);
    }
  }

  if (Array.isArray(manifest.loreEntryIds) && context.knownLoreIds) {
    for (const id of manifest.loreEntryIds) {
      if (!context.knownLoreIds.has(id)) push(`unknown lore entry ${id}`);
    }
  }

  return { ok: errors.length === 0, errors };
}

export function validateSeasonSet(manifests, context = {}) {
  const errors = [];
  const ids = new Set();
  const introduced = new Set();
  for (const manifest of manifests) {
    const result = validateSeasonManifest(manifest, {
      ...context,
      knownSeasonIds: ids,
      previouslyIntroduced: introduced
    });
    for (const error of result.errors) errors.push(`${manifest?.id || '<unknown>'}: ${error}`);
    if (manifest?.id) ids.add(manifest.id);
    for (const id of manifest?.introducedSpeciesIds || []) introduced.add(id);
  }
  return { ok: errors.length === 0, errors };
}

export function emptySeasonManifest(id, title) {
  return {
    schemaVersion: SEASON_SCHEMA_VERSION,
    id,
    title,
    status: 'draft',
    introducedSpeciesIds: [],
    dungeonInstanceIds: [],
    wardenIds: [],
    challengeIds: [],
    loreEntryIds: [],
    postSeasonAccess: 'permanent',
    dependencies: [],
    notes: 'Draft manifest. IDs must resolve before activation.'
  };
}
