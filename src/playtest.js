import { SANCTUARY_KEY, SAVE_KEY, saveSanctuaryPets, setActiveSlotIndex, setTutorialSeen, sanitizePetRecord } from './storage.js';

// Run only under the dedicated Vite playtest mode. Never overwrite a sanctuary.
export function seedPlaytest() {
  if (localStorage.getItem(SANCTUARY_KEY) !== null || localStorage.getItem(SAVE_KEY) !== null) return false;
  const now = Date.now();
  const slots = ['Fern', 'Echo'].map((name, i) => sanitizePetRecord({
    name, speciesId: 'sproutlet', originEggId: 'egg_terra', previousStageSpeciesId: 'egg_terra',
    discoveredSpecies: { egg_terra: true, sproutlet: true }, personality: i ? 'Stoic' : 'Agile',
    satiety: 62, energy: 78, happiness: 84, birthTimestamp: now - 7200000 - i,
    lastSimTimestamp: now, stageStartedTimestamp: now - 3600000,
    inventory: { meat: 10, energyBerries: 10, ancientRunes: 0, elementalShards: 0 },
    habits: { food: Array(3).fill(i ? 'berry' : 'meat'), play: Array(3).fill(i ? 'song' : 'peek'),
      bed: Array(3).fill(i ? 'plant' : 'lamp') },
    social: { id: name, round: 1, friends: [{ id: i ? 'Fern' : 'Echo', name: i ? 'Fern' : 'Echo',
      species: 'sproutlet', visits: 2, gift: i ? 'red thread' : 'tiny crown' }] },
    sill: { pending: i ? null : 'shell', shared: ['seed', 'coal'], rounds: 2 }
  }));
  saveSanctuaryPets(slots);
  setActiveSlotIndex(0);
  setTutorialSeen(true);
  return true;
}
