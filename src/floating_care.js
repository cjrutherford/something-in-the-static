import { getActiveSlotIndex, getSanctuaryPets, getSaveCoordinatorState } from './storage.js';

// Native retries a pending request when the WebView is recreated. Keep its
// receipt in the same save as the pet so a retry cannot spend a second item.
export function applyFloatingCare(pet, { petId, action, id, time }) {
  if (Date.now() - time > 60000) return 'Care expired · Try again';
  if (!id || !petId || pet.social.id !== petId) return 'Companion changed';
  const state = getSaveCoordinatorState();
  if (state.conflict || (state.knownRevision !== null && state.revision > state.knownRevision)) return 'Check your save';
  if (pet.lastFloatingCare === id) return 'Already handled';
  if (pet.isDead) return 'In memory';
  const egg = pet.species.stageLevel === 0;
  if (action === 'warm' && !egg) return 'Already hatched';
  if (action === 'feed') {
    if (egg) return 'An egg needs warmth';
    if (pet.isSleeping) return 'Sleeping';
    if (!pet.inventory?.meat) return 'No meat left';
    if (pet.satiety >= pet.maxSatiety) return 'Already full';
  }
  if (action === 'clean' && !pet.poopCount) return 'Already clean';
  const choices = {
    warm: [() => pet.warmEgg(), 'Warmed · 30s closer'],
    feed: [() => pet.feedMeat(), 'Fed · 1 meat'],
    clean: [() => pet.cleanPoop(), 'Cleaned ✧']
  };
  if (!Object.hasOwn(choices, action)) return 'Unknown action';
  const [perform, message] = choices[action];
  const previous = pet.lastFloatingCare;
  pet.lastFloatingCare = id;
  if (!perform()) {
    pet.lastFloatingCare = previous;
    return 'Care unavailable';
  }
  // These pet methods all autosave. Only confirm after reading the saved slot.
  if (getSanctuaryPets()?.[getActiveSlotIndex()]?.lastFloatingCare !== id) return 'Check your save';
  return action === 'warm' && pet.evolutionReady ? 'Warmed · Ready to hatch' : message;
}
