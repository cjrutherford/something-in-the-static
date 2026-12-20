// Sprite cache over the 64x64 pixel-art pipeline (src/pixel). The pipeline and
// every species spec load as separate chunks in loadAll(), which main.js awaits
// before the first frame, so the entry bundle stays inside its budget.
let engine = null;

function emptyFrame() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  return c;
}

export class HighResSpriteEngine {
  constructor() {
    this.cache = {};
  }

  async loadAll() {
    try {
      const mod = await import('./pixel/engine.js');
      await mod.loadPixelSpecs();
      engine = mod;
    } catch { /* offline before the chunks were cached: sprites stay empty */ }
    this.cache = {};
  }

  getSprite(speciesId, frame = 0, element = 'FIRE') {
    const key = `${speciesId}_${frame}_${element}`;
    if (this.cache[key]) return this.cache[key];
    const pixel = engine?.hasPixelSpec(speciesId) ? engine.createPixelCanvas64(speciesId, frame, element) : null;
    if (!pixel) return emptyFrame(); // not cached, so the real art replaces it once loaded
    this.cache[key] = pixel;
    return pixel;
  }
}

export const spriteEngine = new HighResSpriteEngine();
