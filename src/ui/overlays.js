import { focusFirst, trapFocus } from '../a11y.js';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

// Attach focus trapping and initial focus to a freshly injected modal.
export function activateModal(container) {
  const dialog = container?.querySelector('[role="dialog"]') || container?.firstElementChild;
  if (!dialog) return;
  if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');

  trapFocus(dialog, {
    onEscape: () => {
      const close = dialog.querySelector(
        '#btnTutorialSkip, #btnConfirmCancel, #btnRenameCancel, #btnCloseProngModal, #btnCloseWidgetHub, #btnDeclineChallenge'
      );
      if (close) close.click();
    }
  });

  requestAnimationFrame(() => {
    const preferred = dialog.querySelector('[data-autofocus]');
    if (preferred && typeof preferred.focus === 'function') {
      preferred.focus({ preventScroll: true });
    } else {
      focusFirst(dialog);
    }
  });
}
