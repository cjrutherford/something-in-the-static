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
      'The eggs did not begin here. They arrive through the Drift from somewhere the sanctuary cannot observe, and the Drift keeps no record of the journey.'
  })
]);

export const WORLD_GLOSSARY = Object.freeze([
  Object.freeze({ term: 'The Static', text: 'The signal-saturated layer of reality the sanctuary sits inside.' }),
  Object.freeze({ term: 'The Drift', text: 'The currents that carry signal, weather and arriving eggs.' }),
  Object.freeze({ term: 'Driftfall', text: 'Provisional term for an egg arriving at a sanctuary.' }),
  Object.freeze({ term: 'Signal Spectra', text: 'The seven combat spectra: Ignis, Terra, Abyssal, Volt, Void, Astral, Bio-Hazard.' }),
  Object.freeze({ term: 'Resonance', text: 'The bond between a companion and its Warden-tamer.' }),
  Object.freeze({ term: 'Warden', text: 'A keeper of a dungeon and its sigil.' }),
  Object.freeze({ term: 'Sanctuary', text: 'Home habitat and the place a companion is raised.' })
]);
