// Element palettes: base colours only. shade.js derives hue-shifted 4-tone ramps.
export const ELEMENT_PALETTES = {
  FIRE:   { body: '#f2713a', belly: '#ffd9a3', accent: '#d8392b', accent2: '#ffc23d', glow: '#ffe56e', horn: '#f6e3bd', wing: '#c63a2e', eye: '#4a1a3a' },
  WATER:  { body: '#3fa9e8', belly: '#c4f0ff', accent: '#2b66cf', accent2: '#7ef0e0', glow: '#a2f7ff', horn: '#e6f8ff', wing: '#2f8ad9', eye: '#142a63' },
  EARTH:  { body: '#7fc24b', belly: '#eee3a6', accent: '#2f9e50', accent2: '#8d5c36', glow: '#c9ff7c', horn: '#d9c9a0', wing: '#4aa55a', eye: '#25331d' },
  CYBER:  { body: '#ecbd2a', belly: '#fff2b3', accent: '#44507a', accent2: '#37e6ff', glow: '#9dfff0', horn: '#bcc6d9', wing: '#5b6a99', eye: '#1b2240' },
  VOID:   { body: '#4d3c80', belly: '#8d7acb', accent: '#2b1f50', accent2: '#c452ff', glow: '#d6a0ff', horn: '#d9d1f2', wing: '#3b2c6c', eye: '#150f2a' },
  ASTRAL: { body: '#e68bd2', belly: '#ffe4f6', accent: '#7c5eff', accent2: '#ffe27a', glow: '#fff3a8', horn: '#f6eaff', wing: '#a77cf2', eye: '#331a5c' },
  POISON: { body: '#9cd12b', belly: '#e8f3a4', accent: '#7c3fa9', accent2: '#dcff45', glow: '#b8ff4c', horn: '#e9e0c4', wing: '#6a9e1f', eye: '#2c1740' },
  DRAGON: { body: '#c9473b', belly: '#f2c98c', accent: '#dba92f', accent2: '#a54ed8', glow: '#ffb347', horn: '#f3e6c4', wing: '#8f2f8a', eye: '#3a1022' }
};

// Shared prism line (egg_prism, glintling, ...) keeps the lilac/gold/ice identity.
export const PRISM_PALETTE = {
  body: '#9a62e0', belly: '#f4dcff', accent: '#7fe6f7', accent2: '#ffd97e', glow: '#ffffff', horn: '#e9d5ff', wing: '#b886f5', eye: '#241446'
};

export const FIXED = { eyeWhite: '#f7f4ff', dark: '#1d1630', spark: '#fff6d6', blushTint: '#ff6f91' };

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Secondary element tints accent regions; `override` replaces whole base colours.
export function buildPalette(element, secondary = null, override = null) {
  const base = ELEMENT_PALETTES[element] || ELEMENT_PALETTES.FIRE;
  const pal = { ...base };
  const sec = secondary && ELEMENT_PALETTES[secondary];
  if (sec && secondary !== element) {
    pal.accent = mixHex(pal.accent, sec.accent, 0.55);
    pal.accent2 = mixHex(pal.accent2, sec.accent2, 0.55);
    pal.glow = mixHex(pal.glow, sec.glow, 0.4);
  }
  return { ...pal, ...(override || {}) };
}
