// World lore surfaced in the Signal Codex.
//
// All three egg-origin accounts are presented with equal weight. None is
// confirmed, and no UI copy may declare one canon. This is deliberate: the
// mystery is a product invariant, not a placeholder.

export const EGG_ORIGIN_NOTE =
  'The sanctuary records three accounts with equal weight. None has been confirmed, and none is treated as canon.';

export const EGG_ORIGIN_THEORIES = Object.freeze([
  Object.freeze({
    id: 'signal-bloom',
    title: 'The Signal Bloom',
    summary:
      'Eggs condense where the Static folds back on itself. A sanctuary is simply a place where the pattern becomes dense enough to hold a shell.'
  }),
  Object.freeze({
    id: 'warden-seeding',
    title: 'The Warden Seeding',
    summary:
      'Wardens do not guard eggs by accident. They place them deliberately, and the sigils are a ledger of where each one was left.'
  }),
  Object.freeze({
    id: 'drift-confluence',
    title: 'The Drift Confluence',
    summary:
      'The Drift runs through the ruins of a vanished civilization. Perhaps the eggs are the last of what its people left behind.'
  })
]);

// Warden dossiers are season discoveries. They are additive lore: defeating a
// guardian records the dossier, but nothing in the core loop depends on it.
export const WARDEN_DOSSIERS = Object.freeze([
  Object.freeze({
    id: 'far-harmonics',
    seasonId: 's1-far-harmonics',
    title: 'The Far Harmonics',
    wardenId: 'apex_aetherwyrm',
    zoneId: 'prism_reach',
    requirement: 'Find the Warden Sigil and defeat the guardian of Prism Reach to recover this dossier.',
    summary:
      'Prism Reach rings at a pitch the sanctuary cannot record. The Aether-Wyrm has been holding that note for longer than the Drift has carried eggs. When it falls silent, the corridor keeps the shape of the sound. Whatever the Wardens were keeping out, this one was keeping it tuned.',
    quote: 'A warden does not guard a door. A warden decides which note the door is allowed to make.'
  })
]);

export const WORLD_GLOSSARY = Object.freeze([
  Object.freeze({ term: 'The Static', text: 'The signal-saturated layer of reality the sanctuary sits inside.' }),
  Object.freeze({ term: 'The Drift', text: 'The currents that carry signal, weather and arriving eggs.' }),
  Object.freeze({ term: 'Driftfall', text: 'The moment an egg washes up at a sanctuary.' }),
  Object.freeze({ term: 'Signal Spectra', text: 'The seven combat spectra: Ignis, Terra, Abyssal, Volt, Void, Astral, Bio-Hazard.' }),
  Object.freeze({ term: 'Resonance', text: 'The way a companion and its caretaker learn to answer each other.' }),
  Object.freeze({ term: 'Warden', text: 'A keeper of a dungeon and its sigil.' }),
  Object.freeze({ term: 'Sanctuary', text: 'Home habitat and the place a companion is raised.' })
]);
