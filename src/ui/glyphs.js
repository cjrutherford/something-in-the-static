// Signal Spectrum and lineage glyph markup.
//
// Paths resolve through Vite's BASE_URL so the same UI works at a subpath
// deployment. The SVG libraries are installed by scripts/build-brand-assets.py.

import { ELEMENTS, LINEAGES } from '../creatures.js';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

export function spectrumGlyphUrl(element) {
  const slug = ELEMENTS[element]?.glyph;
  return slug ? `${BASE}glyphs/spectra/${slug}.svg` : '';
}

export function lineageGlyphUrl(tag) {
  const slug = LINEAGES[tag]?.glyph;
  return slug ? `${BASE}glyphs/lineages/${slug}.svg` : '';
}

export function spectrumGlyph(element, size = 14) {
  const url = spectrumGlyphUrl(element);
  if (!url) return '';
  const label = ELEMENTS[element]?.name || element;
  return `<img class="sigil-glyph" src="${url}" width="${size}" height="${size}" alt="${label} sigil" loading="lazy" />`;
}

export function spectrumLabel(element) {
  const meta = ELEMENTS[element];
  return meta ? `${spectrumGlyph(element)}<span>${meta.name}</span>` : String(element || '');
}

export function lineageChips(tags = [], size = 12) {
  return tags
    .map((tag) => {
      const url = lineageGlyphUrl(tag);
      const label = LINEAGES[tag]?.name || tag;
      if (!url) return `<span class="lineage-chip">${label}</span>`;
      return `<span class="lineage-chip"><img class="sigil-glyph" src="${url}" width="${size}" height="${size}" alt="" loading="lazy" />${label}</span>`;
    })
    .join('');
}
