// Zone art rendering for expedition and dungeon screens.
// Uses the six approved environment paintings with a legibility scrim.

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

export const ZONE_ART = Object.freeze({
  sunlit_plains: 'terra-sunlit-plains.webp',
  ember_ridge: 'ignis-ember-ridge.webp',
  abyssal_reef: 'abyssal-sunken-signal.webp',
  cyber_grid: 'volt-cyber-grid.webp',
  void_nexus: 'void-nexus.webp',
  prism_reach: 'astral-observatory.webp'
});

export function preloadZoneArt() {
  const images = {};
  if (typeof Image === 'undefined') return images;
  for (const [id, file] of Object.entries(ZONE_ART)) {
    const image = new Image();
    image.decoding = 'async';
    image.src = `${BASE}backgrounds/${file}`;
    images[id] = image;
  }
  return images;
}

export function renderZoneBackground(renderer, zone) {
  const image = renderer.zoneArt?.[zone?.id];
  if (!image?.complete || !image.naturalWidth) {
    renderer.renderElementBackground(zone?.element || 'EARTH');
    return;
  }
  const w = renderer.width;
  const h = renderer.height;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const dw = image.naturalWidth * scale;
  const dh = image.naturalHeight * scale;
  renderer.ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);

  const scrim = renderer.ctx.createLinearGradient(0, 0, 0, h);
  scrim.addColorStop(0, 'rgba(4, 8, 14, 0.86)');
  scrim.addColorStop(0.42, 'rgba(4, 8, 14, 0.46)');
  scrim.addColorStop(1, 'rgba(4, 8, 14, 0.9)');
  renderer.ctx.fillStyle = scrim;
  renderer.ctx.fillRect(0, 0, w, h);
}
