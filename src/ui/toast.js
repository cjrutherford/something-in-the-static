// Visual toast + isolated screen-reader live region.
// Keeping the visible toast aria-hidden avoids stale announcements and lets
// repeated identical messages re-announce through #toastLive.
export function createToastController({ onLog, doc = typeof document !== 'undefined' ? document : null } = {}) {
  let timer = null;

  function showToast(message, duration = 3000) {
    if (!doc) return;
    const toast = doc.getElementById('hudToast');
    if (!toast) return;

    if (typeof onLog === 'function') onLog(message);

    toast.textContent = message;
    toast.classList.add('show');

    const live = doc.getElementById('toastLive');
    if (live) {
      live.textContent = '';
      const raf = doc.defaultView?.requestAnimationFrame || ((fn) => fn());
      raf(() => { live.textContent = message; });
    }

    const effectiveDuration = /[❌⚠️]/.test(message) ? Math.max(duration, 6000) : duration;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      toast.classList.remove('show');
    }, effectiveDuration);
  }

  return { showToast };
}
