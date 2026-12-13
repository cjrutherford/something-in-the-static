import { setSitter, sitterActive } from '../sitter.js';
import { autoSave, getSanctuaryPets } from '../storage.js';
import { sound } from '../sound.js';

export function bindSitter(getPet, showConfirmModal, showToast, refresh) {
  const button = document.getElementById('btnSitter');
  const update = () => {
    const on = sitterActive();
    button.textContent = on ? 'SITTER ON · END VISIT' : 'ARRANGE A SITTER';
    button.setAttribute('aria-pressed', String(on));
    document.getElementById('sitterBadge').hidden = !on;
  };
  update();
  window.addEventListener('storage', update);
  button.onclick = () => {
    const start = !sitterActive();
    showConfirmModal(start ? 'Going away?' : 'Welcome home',
      start ? 'The sitter will look after every companion until you end the visit. Food, energy, hygiene and illness timers hold steady. Growth and little discoveries continue. No supplies are spent and quiet alerts pause.'
        : 'Resume normal care for all companions now? Time with the sitter will stay protected.',
      () => {
        const pet = getPet();
        pet.tick();
        if (!autoSave(pet)) return showToast('Save unavailable. Sitter settings unchanged.');
        try {
          const oldest = Math.min(...getSanctuaryPets().map(p => p.lastSimTimestamp));
          setSitter(start, oldest);
        } catch {
          return showToast('Could not save the sitter visit. Check device storage.');
        }
        update();
        refresh();
        sound.select();
        showToast(start ? 'The sitter has the keys. Safe travels!' : 'The sitter left the lamp on for you.');
      }, start ? 'START VISIT' : 'RESUME CARE');
  };
}
