// Small, dependency-free accessibility helpers used by the HUD drawers and
// modal dialogs. Keeping them pure makes the focus contract easy to test.

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getFocusable(container) {  if (!container) return [];
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');
  return Array.from(container.querySelectorAll(selector)).filter((el) => {
    if (el.hasAttribute('aria-hidden')) return false;
    if (el.getClientRects && el.getClientRects().length === 0) return false;
    return true;
  });
}

export function focusFirst(container) {
  const items = getFocusable(container);
  const target = items[0] || container;
  if (target && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
    return target;
  }
  return null;
}

// Keep Tab/Shift+Tab inside a dialog. Returns a cleanup function.
export function trapFocus(container, { onEscape } = {}) {
  if (!container || typeof container.addEventListener !== 'function') {
    return () => {};
  }

  const onKeyDown = (event) => {
    if (event.key === 'Escape' && typeof onEscape === 'function') {
      event.preventDefault();
      onEscape();
      return;
    }
    if (event.key !== 'Tab') return;

    const items = getFocusable(container);
    if (items.length === 0) {
      event.preventDefault();
      container.focus?.({ preventScroll: true });
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || active === container)) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  };

  container.addEventListener('keydown', onKeyDown);
  return () => container.removeEventListener('keydown', onKeyDown);
}
