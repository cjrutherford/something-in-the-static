// Viewport layout helpers for the canvas shell.
// Single source of truth for the playable safe stage between top HUD and bottom chrome.

const visibleRect = (rect) => rect && Number.isFinite(rect.height) && rect.height > 0 ? rect : null;

export function computeSafeInsets(viewport, rects = {}) {
  const vh = Math.max(1, Number(viewport?.height) || 0);
  const topRect = visibleRect(rects.topBarRect);
  const bottomRect = visibleRect(rects.bottomControlsRect);
  const touchRect = visibleRect(rects.touchBarRect);

  let safeTop = topRect ? Math.max(0, Math.ceil(topRect.bottom)) : 0;
  const hudBottom = bottomRect ? Math.max(0, Math.ceil(vh - bottomRect.top)) : 0;
  const touchBottom = touchRect ? Math.max(0, Math.ceil(vh - touchRect.top)) : 0;
  let safeBottom = Math.max(hudBottom, touchBottom);

  // Never allow chrome measurements to collapse the playable band to zero.
  if (safeTop + safeBottom > vh - 80) {
    const scale = Math.max(0, (vh - 80) / Math.max(1, safeTop + safeBottom));
    safeTop = Math.floor(safeTop * scale);
    safeBottom = Math.floor(safeBottom * scale);
  }

  return { safeTop, safeBottom, hudBottom };
}

export function computeStageRect(width, height, safeTop = 0, safeBottom = 0, pad = 6) {
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  const padX = Math.max(4, Math.min(pad, Math.floor(w * 0.04)));
  const top = Math.min(h - 40, Math.max(0, Math.ceil(safeTop) + pad));
  const bottom = Math.max(top + 40, Math.floor(h - Math.max(0, Math.ceil(safeBottom)) - pad));
  const stageH = Math.max(40, bottom - top);
  const stageW = Math.max(40, w - padX * 2);
  return {
    x: padX,
    y: top,
    width: stageW,
    height: stageH,
    top,
    bottom,
    compact: w < 640,
    short: stageH < 300
  };
}

function measureBarRect(el) {
  if (!el || el.hidden) return null;
  const style = typeof getComputedStyle === 'function' ? getComputedStyle(el) : null;
  if (style && (style.display === 'none' || style.visibility === 'hidden')) return null;
  const rect = el.getBoundingClientRect?.();
  return visibleRect(rect);
}

const lastCssVars = new Map();
function setRootVar(style, name, value) {
  if (lastCssVars.get(name) === value) return;
  lastCssVars.set(name, value);
  style.setProperty(name, value);
}

export function applyRendererViewport(renderer, touchControls) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  renderer.resize(vw, vh);

  const topBar = document.querySelector('.hud-top-bar');
  const bottomControls = document.querySelector('.hud-bottom-controls');
  const touchBar = document.getElementById('touchDungeonControls');

  const topBarRect = measureBarRect(topBar);
  const bottomControlsRect = measureBarRect(bottomControls);
  const prelim = computeSafeInsets({ width: vw, height: vh }, { topBarRect, bottomControlsRect, touchBarRect: null });

  const rootStyle = document.documentElement.style;
  setRootVar(rootStyle, '--hud-bottom', `${prelim.hudBottom}px`);
  setRootVar(rootStyle, '--touch-bottom', `${prelim.hudBottom}px`);
  touchControls?.refresh?.();

  // Measure touch bar after refresh so visibility changes apply immediately.
  const touchBarRect = measureBarRect(touchBar);
  const { safeTop, safeBottom, hudBottom } = computeSafeInsets(
    { width: vw, height: vh },
    { topBarRect, bottomControlsRect, touchBarRect }
  );

  renderer.safeTop = safeTop;
  renderer.safeBottom = safeBottom;

  const drawerTop = safeTop + 6;
  const drawerMaxH = Math.max(140, Math.floor(vh - safeTop - hudBottom - 16));
  setRootVar(rootStyle, '--stage-top', `${safeTop}px`);
  setRootVar(rootStyle, '--stage-bottom', `${safeBottom}px`);
  setRootVar(rootStyle, '--hud-bottom', `${hudBottom}px`);
  setRootVar(rootStyle, '--drawer-top', `${drawerTop}px`);
  setRootVar(rootStyle, '--drawer-max-h', `${drawerMaxH}px`);
  document.body?.classList.toggle('touch-bar-visible', Boolean(touchBarRect));
}

export function observeViewportLayout(renderer, getTouchControls, onUpdate) {
  let raf = 0;
  const sync = () => {
    raf = 0;
    applyRendererViewport(renderer, getTouchControls?.());
    onUpdate?.();
  };
  const schedule = () => {
    if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(sync);
    else if (typeof requestAnimationFrame !== 'function') sync();
  };

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(schedule);
    for (const sel of ['.hud-top-bar', '.hud-bottom-controls', '#touchDungeonControls']) {
      const el = document.querySelector(sel);
      if (el) ro.observe(el);
    }
  }
  window.addEventListener('resize', sync);
  window.visualViewport?.addEventListener('resize', sync);
  window.addEventListener('load', schedule);
  if (document.fonts?.ready) document.fonts.ready.then(schedule).catch(() => {});

  return {
    sync,
    schedule,
    observeTouchBar() {
      const el = document.getElementById('touchDungeonControls');
      if (el && ro) ro.observe(el);
      schedule();
    },
    disconnect() {
      if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
      window.removeEventListener('load', schedule);
    }
  };
}

export function setDungeonMode(active) {
  const changed = document.body.classList.contains('dungeon-active') !== active;
  if (changed) document.body.classList.toggle('dungeon-active', active);
  return changed;
}
