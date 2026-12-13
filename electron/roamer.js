const sprite = document.querySelector('img');
const pause = document.getElementById('pause');
let state, frame = 0;
function paint() {
  if (!state) return;
  const play = document.getElementById('play');
  play.disabled = state.reducedMotion || state.dead;
  play.textContent = state.playful ? 'Quiet' : 'Play';
  play.setAttribute('aria-pressed', String(state.playful));
  document.body.dataset.pose = state.reducedMotion ? '' : state.pose;
  sprite.src = frame && !state.still && !state.pinned ? state.second : state.image;
  document.getElementById('mark').textContent = state.found ? '✦' : state.pose === 'rest' || state.sleeping ? 'zZ' : '';
  document.getElementById('home').title = state.name + ' · ' + state.status;
  pause.textContent = state.pinned ? 'Roam' : 'Pin';
}
window.sill.listen(next => { state = next; paint(); });
setInterval(() => { frame ^= 1; paint(); }, 480);
for (const id of ['home', 'pause', 'play', 'close']) {
  document.getElementById(id).onclick = () => window.sill.action(id);
}
document.body.onmouseenter = () => window.sill.action('hover');
document.body.onmouseleave = () => window.sill.action('leave');
