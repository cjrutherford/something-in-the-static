// C03 — dungeon family registry.
//
// A family is a generator/presentation profile. An instance is a named
// location that references a family. The existing five zones map onto the
// first five families with no behavior change; ASTRAL is registered but has no
// instance yet. Bio-Hazard is a composable anomaly overlay, not a family and
// not an eighth combat element.

export const DUNGEON_FAMILIES = Object.freeze({
  TERRA: Object.freeze({
    id: 'TERRA',
    name: 'Terra',
    spectrum: 'EARTH',
    accent: '#A5D38C',
    palette: Object.freeze({ floor: '#1d3324', wall: '#2f5238', light: '#A5D38C', fog: '#0d1a12' }),
    hazards: Object.freeze(['overgrowth', 'unstable_ground'])
  }),
  IGNIS: Object.freeze({
    id: 'IGNIS',
    name: 'Ignis',
    spectrum: 'FIRE',
    accent: '#FF9067',
    palette: Object.freeze({ floor: '#331b15', wall: '#5c2a1d', light: '#FF9067', fog: '#1a0b08' }),
    hazards: Object.freeze(['ember_wind', 'heat_vent'])
  }),
  ABYSSAL: Object.freeze({
    id: 'ABYSSAL',
    name: 'Abyssal',
    spectrum: 'WATER',
    accent: '#68BEF0',
    palette: Object.freeze({ floor: '#0f2433', wall: '#1b4058', light: '#68BEF0', fog: '#07131c' }),
    hazards: Object.freeze(['tide_surge', 'pressure_drop'])
  }),
  VOLT: Object.freeze({
    id: 'VOLT',
    name: 'Volt',
    spectrum: 'CYBER',
    accent: '#5FE3D4',
    palette: Object.freeze({ floor: '#102a2a', wall: '#1b4a49', light: '#5FE3D4', fog: '#081515' }),
    hazards: Object.freeze(['arc_field', 'grid_lock'])
  }),
  VOID: Object.freeze({
    id: 'VOID',
    name: 'Void',
    spectrum: 'VOID',
    accent: '#AA8CF2',
    palette: Object.freeze({ floor: '#1b1630', wall: '#312a54', light: '#AA8CF2', fog: '#0b0818' }),
    hazards: Object.freeze(['signal_null', 'echo_loop'])
  }),
  ASTRAL: Object.freeze({
    id: 'ASTRAL',
    name: 'Astral',
    spectrum: 'ASTRAL',
    accent: '#E8B4F8',
    palette: Object.freeze({ floor: '#241a33', wall: '#3f2c58', light: '#E8B4F8', fog: '#120b1c' }),
    hazards: Object.freeze(['starfall', 'unwritten_route'])
  })
});

export const ZONE_FAMILY = Object.freeze({
  sunlit_plains: 'TERRA',
  ember_ridge: 'IGNIS',
  abyssal_reef: 'ABYSSAL',
  cyber_grid: 'VOLT',
  void_nexus: 'VOID',
  prism_reach: 'ASTRAL'
});

// Composable overlays. Bio-Hazard is deliberately not a family: it can appear
// inside any family as an anomaly.
export const ANOMALY_OVERLAYS = Object.freeze({
  BIOHAZARD: Object.freeze({
    id: 'BIOHAZARD',
    name: 'Bio-Hazard',
    spectrum: 'POISON',
    families: Object.freeze(['TERRA', 'IGNIS', 'ABYSSAL', 'VOLT', 'VOID', 'ASTRAL']),
    description: 'A cross-family contamination overlay. Spores, corrosion and unstable growth.'
  })
});

export function familyForZone(zone) {
  const id = ZONE_FAMILY[zone?.id];
  return id ? DUNGEON_FAMILIES[id] : null;
}

export function familiesWithoutInstances(zones = []) {
  const used = new Set(zones.map((zone) => ZONE_FAMILY[zone?.id]).filter(Boolean));
  return Object.keys(DUNGEON_FAMILIES).filter((id) => !used.has(id));
}
