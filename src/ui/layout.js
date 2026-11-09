// Viewport layout helpers for the canvas shell.

export function applyRendererViewport(renderer, touchControls) {
  renderer.resize(window.innerWidth, window.innerHeight);
  const hudBottom = document.querySelector('.hud-top-bar')?.getBoundingClientRect().bottom || 0;
  const abcTop = document.querySelector('.controller-triad')?.getBoundingClientRect().top || window.innerHeight;
  renderer.safeTop = Math.max(0, Math.round(hudBottom));
  renderer.safeBottom = Math.max(0, Math.round(window.innerHeight - abcTop + 6));
  document.documentElement.style.setProperty('--touch-bottom', `${renderer.safeBottom}px`);
  touchControls?.refresh();
}

export function setDungeonMode(active) {
  const changed = document.body.classList.contains('dungeon-active') !== active;
  if (changed) document.body.classList.toggle('dungeon-active', active);
  return changed;
}
