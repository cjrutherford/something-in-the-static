const spriteImg = document.getElementById('spriteImg');
const loadingPulse = document.getElementById('loadingPulse');
const spriteBtn = document.getElementById('spriteBtn');
const careCard = document.getElementById('careCard');
const miniNav = document.getElementById('miniNav');
const petName = document.getElementById('petName');
const petStatus = document.getElementById('petStatus');
const vitalsEl = document.getElementById('vitals');
const feedbackEl = document.getElementById('feedback');
const markEl = document.getElementById('mark');
const btnCloseCard = document.getElementById('btnCloseCard');
const btnPrimaryCare = document.getElementById('btnPrimaryCare');
const btnClean = document.getElementById('btnClean');
const btnPet = document.getElementById('btnPet');
const btnSanctuary = document.getElementById('btnSanctuary');
const pauseBtn = document.getElementById('pause');
const playBtn = document.getElementById('play');
const closeBtn = document.getElementById('close');

let state = null;
let frame = 0;
let expanded = false;
let drag = null;
let suppressClickUntil = 0;
let clickTimer = null;
let feedbackTimer = null;
let lastInteractive = false;
const hovered = new Set();

function syncInteractive() {
  const active = Boolean(expanded || drag || hovered.size > 0);
  if (active !== lastInteractive) {
    lastInteractive = active;
    window.sill.setInteractive(active);
  }
}

function showFeedback(message) {
  clearTimeout(feedbackTimer);
  const text = String(message || '').trim();
  if (!text) {
    feedbackEl.hidden = true;
    feedbackEl.textContent = '';
    return;
  }
  feedbackEl.textContent = text;
  feedbackEl.hidden = false;
  feedbackTimer = setTimeout(() => {
    feedbackEl.hidden = true;
    feedbackEl.textContent = '';
  }, 3200);
}

function paint() {
  document.body.classList.toggle('expanded', expanded);
  careCard.hidden = !expanded;
  closeBtn.textContent = expanded ? '× Close' : '×';

  if (!state) {
    loadingPulse.hidden = false;
    spriteImg.hidden = true;
    return;
  }

  loadingPulse.hidden = true;
  spriteImg.hidden = false;

  const isDead = Boolean(state.dead);
  const isEgg = Boolean(state.egg);
  playBtn.disabled = Boolean(state.reducedMotion || isDead);
  playBtn.textContent = state.playful ? 'Quiet' : 'Play';
  playBtn.setAttribute('aria-pressed', String(Boolean(state.playful)));
  pauseBtn.textContent = state.pinned ? 'Roam' : 'Pin';

  document.body.dataset.pose = state.reducedMotion ? '' : (state.pose || '');
  spriteImg.src = frame && !state.still && !state.pinned && state.second ? state.second : state.image;
  markEl.textContent = state.found ? '✦' : (state.pose === 'rest' || state.sleeping ? 'zZ' : '');

  const name = state.name || 'Companion';
  const status = state.status || '';
  petName.textContent = name;
  petStatus.textContent = status || (state.sleeping ? 'Resting quietly' : 'Standing by');
  spriteBtn.title = status ? `${name} · ${status}` : name;

  const hasVitals = Number.isFinite(state.satiety) && Number.isFinite(state.energy) && Number.isFinite(state.happiness);
  if (hasVitals) {
    vitalsEl.hidden = false;
    vitalsEl.textContent = `🍖 ${Math.round(state.satiety)}% · ⚡ ${Math.round(state.energy)}% · 💖 ${Math.round(state.happiness)}%`;
  } else {
    vitalsEl.hidden = true;
  }

  btnPrimaryCare.textContent = isEgg ? '🔥 Warm' : '🍖 Feed';
  btnPrimaryCare.disabled = isDead;
  btnClean.textContent = state.poopCount > 0 ? `🧹 Clean (${state.poopCount})` : '🧹 Clean';
  btnClean.disabled = isDead;
  btnPet.disabled = isDead;
}

function requestExpanded(next) {
  const nextExpanded = Boolean(next);
  if (!nextExpanded) hovered.delete(careCard);
  expanded = nextExpanded;
  syncInteractive();
  paint();
  window.sill.setExpanded(nextExpanded);
}

window.sill.listen(next => {
  state = next;
  if (typeof next?.expanded === 'boolean') {
    if (!next.expanded) hovered.delete(careCard);
    expanded = next.expanded;
    syncInteractive();
  }
  paint();
});

window.sill.onFeedback(msg => {
  showFeedback(msg);
});

window.sill.ready();

setInterval(() => {
  frame ^= 1;
  paint();
}, 480);

for (const el of [spriteBtn, careCard, miniNav]) {
  el.addEventListener('pointerenter', () => {
    hovered.add(el);
    syncInteractive();
  });
  el.addEventListener('pointerleave', () => {
    hovered.delete(el);
    syncInteractive();
  });
}

window.addEventListener('blur', () => {
  hovered.clear();
  syncInteractive();
});

spriteBtn.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  drag = {
    pointerId: e.pointerId,
    startX: e.screenX,
    startY: e.screenY,
    lastX: e.screenX,
    lastY: e.screenY,
    moved: false
  };
  try { spriteBtn.setPointerCapture(e.pointerId); } catch {}
  syncInteractive();
});

spriteBtn.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const dist = Math.hypot(e.screenX - drag.startX, e.screenY - drag.startY);
  if (!drag.moved && dist > 6) {
    drag.moved = true;
    spriteBtn.classList.add('dragging');
  }
  if (drag.moved) {
    const dx = e.screenX - drag.lastX;
    const dy = e.screenY - drag.lastY;
    if (dx || dy) {
      window.sill.drag({ dx, dy });
      drag.lastX = e.screenX;
      drag.lastY = e.screenY;
    }
  }
});

function finishDrag(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const wasMoved = drag.moved;
  drag = null;
  spriteBtn.classList.remove('dragging');
  try { spriteBtn.releasePointerCapture(e.pointerId); } catch {}
  if (wasMoved) suppressClickUntil = Date.now() + 260;
  syncInteractive();
}

spriteBtn.addEventListener('pointerup', finishDrag);
spriteBtn.addEventListener('pointercancel', finishDrag);

spriteBtn.addEventListener('click', e => {
  if (Date.now() < suppressClickUntil) return;
  if (e.detail === 0) {
    requestExpanded(!expanded);
    return;
  }
  if (e.detail >= 2) {
    clearTimeout(clickTimer);
    clickTimer = null;
    return;
  }
  clearTimeout(clickTimer);
  clickTimer = setTimeout(() => {
    clickTimer = null;
    requestExpanded(!expanded);
  }, 210);
});

spriteBtn.addEventListener('dblclick', () => {
  clearTimeout(clickTimer);
  clickTimer = null;
  if (Date.now() < suppressClickUntil) return;
  window.sill.action('home');
});

btnCloseCard.addEventListener('click', () => requestExpanded(false));
btnPrimaryCare.addEventListener('click', () => window.sill.care(state?.egg ? 'warm' : 'feed'));
btnClean.addEventListener('click', () => window.sill.care('clean'));
btnPet.addEventListener('click', () => window.sill.care('pet_tap'));
btnSanctuary.addEventListener('click', () => window.sill.action('home'));

for (const id of ['pause', 'play', 'close']) {
  document.getElementById(id).addEventListener('click', () => window.sill.action(id));
}
