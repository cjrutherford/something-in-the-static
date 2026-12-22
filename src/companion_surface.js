import { registerPlugin } from '@capacitor/core';
import { isNativeApp } from './native_bridge.js';
import { spriteEngine } from './highres_sprites.js';
import { prefersReducedMotion } from './a11y.js';
import { waitingFind } from './finds.js';

const widget = registerPlugin('CompanionWidget');
export function pinHabitat() { return widget.pin(); }

let previous;
export function publishCompanion(pet, speech, { force = false } = {}) {
  if (!window.desktopPet && !isNativeApp()) return;
  const found = Boolean(waitingFind(pet));
  const status = pet.isDead ? 'In memory' : found ? 'Something is waiting on the sill.' : (speech?.text || '');
  const reducedMotion = prefersReducedMotion();
  const still = pet.isDead || pet.isSleeping || reducedMotion;
  const satiety = Math.round(pet.satiety ?? 100);
  const energy = Math.round(pet.energy ?? 100);
  const happiness = Math.round(pet.happiness ?? 100);
  const poopCount = Number(pet.poopCount || 0);
  const stageLevel = pet.species?.stageLevel ?? 0;
  const needsAttention = Boolean(pet.needsAttention || pet.evolutionReady);
  const signature = JSON.stringify([
    pet.social.id, pet.name, pet.speciesId, status, still, reducedMotion,
    pet.isDead, pet.isSleeping, found, satiety, energy, happiness, poopCount, needsAttention
  ]);
  if (!force && signature === previous) return;
  previous = signature;
  const image = frame => spriteEngine.getSprite(pet.speciesId, frame, pet.species.element).toDataURL();
  const snapshot = {
    petId: pet.social.id, name: pet.name, status,
    image: image(0), second: image(1),
    still, reducedMotion, sleeping: pet.isSleeping, egg: stageLevel === 0
  };
  window.desktopPet?.update({
    ...snapshot,
    found,
    dead: pet.isDead,
    satiety,
    energy,
    happiness,
    poopCount,
    stageLevel,
    needsAttention
  });
  if (isNativeApp()) widget.update(snapshot).catch(error => {
    previous = null;
    console.warn('Widget snapshot unavailable', error.message);
  });
}

export async function toggleDesktopRoamer(getPet, getSpeech) {
  if (!window.desktopPet) return false;
  const pet = getPet?.();
  if (pet) publishCompanion(pet, getSpeech?.(pet), { force: true });
  return window.desktopPet.toggle();
}

export function bindDesktopRoamer({ getPet, getSpeech, onCare, onState } = {}) {
  const bridge = typeof window !== 'undefined' ? window.desktopPet : null;
  if (!bridge) return;
  bridge.onRequestSnapshot?.(() => {
    const pet = getPet?.();
    if (pet) publishCompanion(pet, getSpeech?.(pet), { force: true });
  });
  bridge.onState?.((state) => {
    onState?.(Boolean(state?.open));
  });
  bridge.onCare?.((req) => {
    const message = onCare?.(req);
    if (message) bridge.sendFeedback?.(message);
    const pet = getPet?.();
    if (pet) publishCompanion(pet, getSpeech?.(pet), { force: true });
  });
}
