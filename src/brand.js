// Central display brand copy for Something in the Static.
//
// DISPLAY ONLY. Nothing in this module may be used as a persistence key,
// platform identifier, protocol scheme, cache name, species id or schema
// field. Those values are frozen in docs/rebrand/compatibility-matrix.md.
//
// Keeping the copy here means R02–R07 can be reverted by reverting this file
// and its call sites, without touching saves, schemas or distribution IDs.

export const PRODUCT = Object.freeze({
  name: 'Something in the Static',
  shortName: 'In the Static',
  subtitle: 'Monster V-Pet',
  hudTitle: 'SOMETHING IN THE STATIC',
  hudTag: 'MONSTER V-PET',
  legacyName: 'Aetheria',
  description:
    'Something in the Static — a multi-month virtual pet, evolution and dungeon-crawling companion with a deep evolution web, expeditions, arena battles, and desktop/mobile widgets.',
  author: 'Something in the Static',
  email: 'dev@somethinginthestatic.example',
  homepage: 'https://somethinginthestatic.example',
  copyright: 'Copyright © 2026 Something in the Static',
  slug: 'something-in-the-static',
  artifactName: 'SomethingInTheStatic'
});

export const WORLD = Object.freeze({
  staticName: 'The Static',
  drift: 'The Drift',
  driftfall: 'Driftfall',
  spectra: 'Signal Spectra',
  resonance: 'Resonance',
  warden: 'Warden',
  sanctuary: 'Sanctuary'
});

export const LABELS = Object.freeze({
  codex: 'Signal Codex',
  codexUpper: 'SIGNAL CODEX',
  cast: 'STATIC-CAST',
  forge: 'ANCIENT SIGNAL FORGE',
  digivice: 'SIGNAL-DIGIVICE // NEO',
  habitatCanvas: `${PRODUCT.name} habitat canvas`
});

// New saves only. Existing companions keep whatever name their owner gave
// them; nothing in the app rewrites a stored pet.name.
export const DEFAULT_COMPANION_NAME = 'Nova';

export const MUSIC_TRACKS = Object.freeze(['STATIC DAWN', 'STARLIT SANCTUARY', 'BITSTREAM PULSE']);
