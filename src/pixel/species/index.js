import { eggSpecs } from './eggs.js';
import { babySpecs } from './babies.js';

// speciesId -> spec(grid, ctx) => optional { palette: {...base colour overrides} }
// Eggs and babies ship in the main bundle (they are what a new caretaker sees);
// stages 2-5 load as separate chunks to keep the entry bundle inside budget.
export const SPECS = { ...eggSpecs, ...babySpecs };

let later = null;
export function loadLaterSpecs() {
  later ||= Promise.all([import('./batch_b.js'), import('./batch_c.js')])
    .then(([b, c]) => { Object.assign(SPECS, b.batchBSpecs, c.batchCSpecs); });
  return later;
}
