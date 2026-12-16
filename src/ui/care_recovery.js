import { readRepair, REPAIR_MS } from '../trust_repair.js';

export function careRecoveryMarkup(pet) {
  if (pet.isDead || !pet.species.stageLevel) return '';
  const progress = readRepair(pet.trustRepair);
  const hours = Math.floor(progress.ms * 24 / REPAIR_MS);
  const task = (key, label) => `<li>${progress[key] ? '✓' : '○'} ${label}</li>`;
  const checkpoint = pet.hasFailedStage
    ? `<p>Return to the previous stage and clear all care mistakes. Your stage timer will restart.</p>
       <button class="evo-cta-btn retry" id="btnDomRetryStage">Retry stage checkpoint</button>`
    : '<p>Retry stage checkpoint unlocks only after a penalty evolution. A forecast alone won’t unlock it.</p>';
  return `<section class="care-recovery">
    ${pet.careMistakes ? `
      <strong>Trust Repair · ${hours}/24 hours</strong>
      <progress value="${progress.ms}" max="${REPAIR_MS}" aria-label="Healthy time toward trust repair"></progress>
      <p>Clear one mistake with 24 healthy hours and three small moments together.</p>
      <ul>
        ${task('care', 'Feed, clean or heal')}
        ${task('play', 'Play together or complete a drill')}
        ${task('bond', 'Tap your awake companion to bond')}
      </ul>
      <p>Offline time counts. Hunger at zero, a full mess, illness or a sitter pauses the clock. A new mistake restarts it.</p>
    ` : ''}
    ${checkpoint}
  </section>`;
}
