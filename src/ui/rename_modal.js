// In-game companion rename card. Native window.prompt is forbidden by the
// project rules, so this modal is the single supported rename path.

import { activateModal } from './overlays.js';
import { sanitizeCompanionName } from './companion_name.js';
import './rename_modal.css';

export { sanitizeCompanionName };

export function openRenameModal({ container, currentName, onSave, sound }) {
  if (!container) return;
  const safeCurrent = sanitizeCompanionName(currentName) || 'Nova';

  container.innerHTML = `
    <div class="confirm-modal-backdrop">
      <div class="confirm-modal-card rename-modal-card" role="dialog" aria-modal="true" aria-labelledby="renamePetTitle">
        <div class="tutorial-modal-header">
          <span class="icon">✏️</span>
          <span class="tutorial-modal-title" id="renamePetTitle">RENAME COMPANION</span>
        </div>
        <div class="tutorial-modal-body">
          <p>Choose the name your companion carries through every evolution.</p>
          <label class="rename-field" for="renamePetInput">
            <span>COMPANION NAME</span>
            <input id="renamePetInput" data-autofocus type="text" maxlength="24"
              autocomplete="off" autocapitalize="words" spellcheck="false" />
          </label>
          <p class="rename-hint">Up to 24 characters. Quotes and angle brackets are removed so saves stay safe.</p>
          <p class="rename-error" id="renamePetError" role="alert"></p>
        </div>
        <div class="tutorial-modal-actions">
          <button class="tutorial-btn-secondary" id="btnRenameCancel">CANCEL</button>
          <button class="tutorial-btn-primary" id="btnRenameSave">SAVE NAME</button>
        </div>
      </div>
    </div>
  `;

  const input = document.getElementById('renamePetInput');
  const error = document.getElementById('renamePetError');
  input.value = safeCurrent;

  const close = () => {
    container.innerHTML = '';
  };

  const save = () => {
    const name = sanitizeCompanionName(input.value);
    if (!name) {
      error.textContent = 'Enter at least one letter or number.';
      input.focus();
      sound?.cancel?.();
      return;
    }
    close();
    sound?.victory?.();
    onSave?.(name);
  };

  document.getElementById('btnRenameCancel')?.addEventListener('click', () => {
    sound?.cancel?.();
    close();
  });
  document.getElementById('btnRenameSave')?.addEventListener('click', save);
  input?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      save();
    }
  });
  input?.addEventListener('input', () => {
    if (error) error.textContent = '';
  });

  activateModal(container);
  requestAnimationFrame(() => {
    input?.focus();
    input?.select();
  });
}
