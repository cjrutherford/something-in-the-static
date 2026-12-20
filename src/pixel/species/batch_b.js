// Batch B species specs (stage 2 In-Training and stage 3 Rookie); merged in index.js.
import { fitAll } from './b_fit.js';
import { trainSpecs1 } from './b_train_1.js';
import { trainSpecs2 } from './b_train_2.js';
import { rookieSpecs1 } from './b_rookie_1.js';
import { rookieSpecs2 } from './b_rookie_2.js';
import { rookieSpecs3 } from './b_rookie_3.js';
import { rookieSpecs4 } from './b_rookie_4.js';

// Drawn at generous scale, then fit to ~43px (In-Training) / ~50px (Rookie) with feet anchored near y=58.
export const batchBSpecs = {
  ...fitAll({ ...trainSpecs1, ...trainSpecs2 }, 43),
  ...fitAll({ ...rookieSpecs1, ...rookieSpecs2, ...rookieSpecs3, ...rookieSpecs4 }, 50)
};
