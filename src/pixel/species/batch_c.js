// Batch C species specs (stage 4 Champions and stage 5 Ascendants), merged in index.js.
// Every spec is wrapped in fit() so the art always keeps the 1px canvas margin.
import { fit } from './c_kit.js';
import { champ1 } from './c_champ1.js';
import { champ2 } from './c_champ2.js';
import { champ3 } from './c_champ3.js';
import { champ4 } from './c_champ4.js';
import { apex1 } from './c_apex1.js';
import { apex2 } from './c_apex2.js';
import { apex3 } from './c_apex3.js';

const raw = { ...champ1, ...champ2, ...champ3, ...champ4, ...apex1, ...apex2, ...apex3 };
export const batchCSpecs = Object.fromEntries(Object.entries(raw).map(([id, spec]) => [id, fit(spec)]));
