// Shared in-game confirmation card. Native window.confirm is forbidden, so all
// destructive actions route through this two-button modal with focus trapping.

import { activateModal } from './overlays.js';

export function createConfirmModal({ sound }) {
  return function showConfirmModal(title, message, onConfirm, confirmText = 'CONFIRM', cancelText = 'CANCEL') {
    const container = document.getElementById('confirmModalContainer');
    sound?.callAlert?.();

    container.innerHTML = `
      <div class="confirm-modal-backdrop">
        <div class="confirm-modal-card" role="dialog" aria-modal="true" aria-label="${title}">
          <div class="tutorial-modal-header">
            <span class="icon">⚠️</span>
            <span class="tutorial-modal-title">${title}</span>
          </div>
          <div class="tutorial-modal-body">
            <p>${message}</p>
          </div>
          <div class="tutorial-modal-actions">
            <button class="tutorial-btn-secondary" id="btnConfirmCancel">${cancelText}</button>
            <button class="tutorial-btn-primary" id="btnConfirmOk">${confirmText}</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btnConfirmCancel').addEventListener('click', () => {
      container.innerHTML = '';
      sound?.cancel?.();
    });

    document.getElementById('btnConfirmOk').addEventListener('click', () => {
      container.innerHTML = '';
      sound?.select?.();
      if (onConfirm) onConfirm();
    });

    activateModal(container);
  };
}
