import { registerPlugin } from '@capacitor/core';
import { isNativeApp } from './native_bridge.js';
import { spriteEngine } from './highres_sprites.js';
import { prefersReducedMotion } from './a11y.js';
import { waitingFind } from './finds.js';

const widget = registerPlugin('CompanionWidget');
export function pinHabitat() { return widget.pin(); }

let previous;
export function publishCompanion(pet, speech) {
  if (!window.desktopPet && !isNativeApp()) return;
  const found = Boolean(waitingFind(pet));
  const status = pet.isDead ? 'In memory' : found ? 'Something is waiting on the sill.' : speech.text;
  const reducedMotion = prefersReducedMotion();
  const still = pet.isDead || pet.isSleeping || reducedMotion;
  const signature = JSON.stringify([pet.social.id, pet.name, pet.speciesId, status, still, reducedMotion, pet.isDead, pet.isSleeping]);
  if (signature === previous) return;
  previous = signature;
  const image = frame => spriteEngine.getSprite(pet.speciesId, frame, pet.species.element).toDataURL();
  const snapshot = { petId: pet.social.id, name: pet.name, status, image: image(0), second: image(1), still, reducedMotion, sleeping: pet.isSleeping, egg: pet.species.stageLevel === 0 };
  window.desktopPet?.update({ ...snapshot, found, dead: pet.isDead, sleeping: pet.isSleeping });
  if (isNativeApp()) widget.update(snapshot).catch(error => {
    previous = null;
    console.warn('Widget snapshot unavailable', error.message);
  });
}
