// The guided first-egg workflow: prologue, coach marks for Chapter I, chapter
// cards, and the Caretaker's Ledger. main.js only creates it and calls
// prologue()/ledger()/note(); everything else hooks in from here.
import './onboarding.css';
import {
  CHAPTERS, loadState, saveState, migrate, noteEvent, evaluate, currentStep,
  progress, pendingChapterCards, instrumentPet, instrumentExpedition
} from '../onboarding.js';
import { PROLOGUE_PANELS, paintPrologue } from '../render/prologue.js';
import { arrivals } from '../journal.js';
import { activateModal, escapeHtml } from './overlays.js';
import { prefersReducedMotion } from '../a11y.js';

const TICK_MS = 600;
const POPOUT_BUTTONS = ['btnKonfabMode', 'btnBubbleMode', 'btnFloatOnTop'];

export function createOnboarding({
  Pet, ExpeditionEngine, getPet, sound, showToast, announce, tutorialSeen,
  eggSprite, actions = {}, doc = document
}) {
  const state = migrate(loadState(), { tutorialSeen });
  const host = doc.getElementById('tutorialContainer');
  let prologueOpen = false;

  // Existing progress is recorded quietly so returning players don't get a
  // burst of toasts the first time this loads.
  try { evaluate(state, getPet()); } catch { /* pet not ready */ }
  saveState(state);

  function celebrate(steps) {
    if (!steps.length) return;
    saveState(state);
    for (const step of steps) {
      showToast?.(`📖 ${step.title}: ${step.line || 'noted in the ledger.'}`, 6000);
      announce?.(`Ledger: ${step.title} complete.`);
    }
    try { sound?.select?.(); } catch { /* audio optional */ }
    render();
  }

  function note(event) {
    celebrate(noteEvent(state, event));
  }

  instrumentPet(Pet, event => queueMicrotask(() => note(event)));
  instrumentExpedition(ExpeditionEngine, note);
  for (const id of POPOUT_BUTTONS) doc.getElementById(id)?.addEventListener('click', () => note('popout'));

  // ---- coach caption + ring -------------------------------------------------
  const ring = doc.createElement('div');
  ring.id = 'coachRing';
  ring.setAttribute('aria-hidden', 'true');
  const caption = doc.createElement('div');
  caption.id = 'coachCaption';
  caption.setAttribute('role', 'status');
  ring.hidden = caption.hidden = true;
  doc.body.append(ring, caption);
  let shownStep = '';

  caption.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-coach]');
    if (!btn) return;
    const kind = btn.dataset.coach;
    if (kind === 'hide') {
      state.dismissed = true;
      saveState(state);
      showToast?.("📖 Guide hidden. SYSTEM → Caretaker's Ledger brings it back.");
    } else if (kind === 'ledger') ledger();
    else actions[kind]?.();
    render();
  });

  const modalOpen = () => !!(host?.childElementCount || doc.getElementById('confirmModalContainer')?.childElementCount);

  // The konfab widget, mobile bubble, minimal pop-out and active canvas-focus
  // scenes (dungeons, battles, drills) keep the coach quiet so it never covers gameplay.
  const compact = () => ['mode-konfab-widget', 'mode-mobile-bubble', 'minimal-popout', 'canvas-focus'].some(c => doc.body?.classList.contains(c));

  function render() {
    const step = currentStep(state);
    const visible = step && !state.dismissed && !prologueOpen && !modalOpen() && state.prologueSeen && !compact();
    caption.hidden = !visible;
    if (!visible) { ring.hidden = true; return; }
    if (shownStep !== step.id) {
      shownStep = step.id;
      const action = actions[step.id] ? `<button type="button" data-coach="${step.id}">${step.id === 'hatch' ? '✨ First Light' : '✏️ Name it'}</button>` : '';
      caption.innerHTML = `
        <div class="coach-chapter">${escapeHtml(step.chapter.title)}</div>
        <div class="coach-title">${escapeHtml(step.title)}</div>
        <p>${escapeHtml(step.hint)}</p>
        <div class="coach-actions">${action}<button type="button" data-coach="ledger">📖 Ledger</button><button type="button" data-coach="hide">Hide</button></div>`;
      announce?.(`${step.title}. ${step.hint}`);
    }
    const target = step.guided && step.target ? doc.getElementById(step.target) : null;
    const box = target?.getBoundingClientRect?.();
    const vh = doc.defaultView?.innerHeight || 800;
    const vw = doc.defaultView?.innerWidth || 1280;
    // A target that fills most of the screen (the habitat canvas) gets no ring:
    // ringing the whole viewport reads as noise, and the hint already says "tap the egg".
    const onScreen = box && box.width > 0 && box.height > 0 && box.width * box.height < vw * vh * 0.5;
    ring.hidden = !onScreen;
    if (onScreen) {
      const pad = 6;
      Object.assign(ring.style, {
        left: `${box.left - pad}px`, top: `${box.top - pad}px`,
        width: `${box.width + pad * 2}px`, height: `${box.height + pad * 2}px`
      });
    }
    // Keep the caption in the free band between the top HUD and the action dock,
    // so it never covers controls, and on the side of that band away from the target.
    const h = caption.offsetHeight || 120;
    const head = doc.querySelector('.hud-top-bar')?.getBoundingClientRect?.();
    const foot = doc.querySelector('.hud-bottom-controls')?.getBoundingClientRect?.();
    const bandTop = (head?.height ? head.bottom : 0) + 8;
    const bandBottom = (foot?.height ? foot.top : vh) - 8;
    const lowest = Math.max(bandTop, bandBottom - h);
    let top = lowest;
    if (onScreen && box.top < bandBottom && box.bottom > bandTop) {
      // Target sits inside the band: go below it if there is room, else above.
      top = box.bottom + 18 + h <= bandBottom ? box.bottom + 18 : Math.max(bandTop, box.top - h - 18);
    }
    top = Math.min(Math.max(top, bandTop), lowest);
    caption.style.top = `${Math.round(top)}px`;
  }

  // ---- chapter cards --------------------------------------------------------
  function chapterCard() {
    const pending = pendingChapterCards(state);
    if (!pending.length || modalOpen() || prologueOpen || !state.prologueSeen || compact()) return;
    const chapter = pending[pending.length - 1];
    for (const c of pending) state.chaptersSeen[c.id] = true;
    saveState(state);
    openCard(`
      <div class="tutorial-modal-header"><span class="tutorial-modal-title" id="coachCardTitle">${escapeHtml(chapter.title)}</span></div>
      <div class="tutorial-modal-body">
        <p class="coach-card-line">${escapeHtml(chapter.card)}</p>
        <ul class="coach-list">${chapter.steps.map(s => `<li>${escapeHtml(s.title)}</li>`).join('')}</ul>
      </div>
      <div class="tutorial-modal-actions">
        <button class="tutorial-btn-secondary" id="btnCoachLedger">LEDGER</button>
        <button class="tutorial-btn-primary" id="btnTutorialSkip" data-autofocus>ONWARD</button>
      </div>`, 'coachCardTitle');
    try { sound?.evolve?.(); } catch { /* optional */ }
    host.querySelector('#btnCoachLedger').onclick = () => { closeCard(); ledger(); };
  }

  function openCard(inner, labelId, extraClass = '') {
    host.innerHTML = `
      <div class="tutorial-modal-backdrop">
        <div class="tutorial-modal-card coach-card ${extraClass}" role="dialog" aria-modal="true" aria-labelledby="${labelId}">${inner}</div>
      </div>`;
    const skip = host.querySelector('#btnTutorialSkip');
    if (skip && !skip.onclick) skip.onclick = closeCard;
    activateModal(host);
  }

  function closeCard() {
    host.replaceChildren();
    render();
  }

  // ---- the ledger -----------------------------------------------------------
  function ledger() {
    const rows = progress(state).map(({ chapter, open, complete, steps }) => {
      const done = steps.filter(s => s.complete).length;
      const body = open
        ? `<ul class="coach-list">${steps.map(s => `<li class="${s.complete ? 'done' : ''}"><span>${s.complete ? '✓' : '○'}</span> <strong>${escapeHtml(s.title)}</strong>${s.complete ? (s.line ? `<em>${escapeHtml(s.line)}</em>` : '') : `<em>${escapeHtml(s.hint)}</em>`}</li>`).join('')}</ul>`
        : '<p class="coach-locked">Finish the chapter before this one to open it.</p>';
      return `<details class="coach-chapter-row" ${open && !complete ? 'open' : ''}>
        <summary>${escapeHtml(chapter.title)} <span>${open ? `${done}/${steps.length}` : '🔒'}</span></summary>${body}</details>`;
    }).join('');
    openCard(`
      <div class="tutorial-modal-header"><span class="tutorial-modal-title" id="coachLedgerTitle">📖 Caretaker's Ledger</span></div>
      <div class="tutorial-modal-body coach-ledger">${rows}</div>
      <div class="tutorial-modal-actions">
        <button class="tutorial-btn-secondary" id="btnCoachPrologue">REPLAY PROLOGUE</button>
        ${state.dismissed ? '<button class="tutorial-btn-secondary" id="btnCoachShow">SHOW GUIDE</button>' : ''}
        <button class="tutorial-btn-primary" id="btnTutorialSkip" data-autofocus>CLOSE</button>
      </div>`, 'coachLedgerTitle', 'coach-ledger-card');
    host.querySelector('#btnCoachPrologue').onclick = () => { host.replaceChildren(); prologue(); };
    const show = host.querySelector('#btnCoachShow');
    if (show) show.onclick = () => { state.dismissed = false; saveState(state); shownStep = ''; closeCard(); };
  }

  // ---- prologue -------------------------------------------------------------
  function prologue(done = () => {}) {
    prologueOpen = true;
    render();
    const pet = getPet();
    const sprite = (() => { try { return eggSprite?.(); } catch { return null; } })();
    const lastLine = arrivals[pet?.speciesId] || 'Tonight something came with the current and stopped at my window.';
    const panels = PROLOGUE_PANELS.map(p => ({ ...p, caption: p.caption || lastLine }));
    let index = 0;
    let t = 0;
    let raf = 0;
    const still = prefersReducedMotion?.() ?? false;

    host.innerHTML = `
      <div class="tutorial-modal-backdrop coach-prologue">
        <div class="tutorial-modal-card coach-card" role="dialog" aria-modal="true" aria-labelledby="coachPrologueCaption">
          <canvas id="coachPrologueCanvas" width="640" height="400" aria-hidden="true"></canvas>
          <p class="coach-card-line" id="coachPrologueCaption" aria-live="polite"></p>
          <div class="tutorial-modal-actions">
            <span class="coach-dots" id="coachPrologueDots"></span>
            <button class="tutorial-btn-secondary" id="btnTutorialSkip">SKIP</button>
            <button class="tutorial-btn-primary" id="btnCoachNext" data-autofocus>NEXT</button>
          </div>
        </div>
      </div>`;
    const canvas = host.querySelector('#coachPrologueCanvas');
    const ctx = canvas.getContext('2d');
    const text = host.querySelector('#coachPrologueCaption');
    const dots = host.querySelector('#coachPrologueDots');
    const next = host.querySelector('#btnCoachNext');

    const frame = () => {
      const panel = panels[index].id;
      paintPrologue(ctx, panel, still ? 90 : t, sprite);
      if (!still) { t += 1; raf = requestAnimationFrame(frame); }
    };
    const show = () => {
      t = 0;
      cancelAnimationFrame(raf);
      text.textContent = panels[index].caption;
      dots.textContent = panels.map((_, i) => (i === index ? '●' : '○')).join(' ');
      next.textContent = index === panels.length - 1 ? 'GO TO THE WINDOW' : 'NEXT';
      frame();
    };
    const finish = () => {
      cancelAnimationFrame(raf);
      host.replaceChildren();
      prologueOpen = false;
      state.prologueSeen = true;
      state.chaptersSeen.driftfall = true;
      saveState(state);
      render();
      done();
    };
    host.querySelector('#btnTutorialSkip').onclick = finish;
    next.onclick = () => {
      try { sound?.select?.(); } catch { /* optional */ }
      if (index < panels.length - 1) { index += 1; show(); } else finish();
    };
    activateModal(host);
    show();
  }

  // ---- heartbeat ------------------------------------------------------------
  function tick() {
    const pet = getPet();
    if (!pet) return;
    celebrate(evaluate(state, pet));
    // A first mess to practise on, if the nest is already spotless.
    const step = currentStep(state);
    if (step?.id === 'clean' && pet.species?.stageLevel > 0 && !pet.isSleeping && !pet.isDead && !(pet.poopCount > 0)) {
      pet.poopCount = 1;
    }
    chapterCard();
    render();
  }
  const timer = setInterval(tick, TICK_MS);
  doc.defaultView?.addEventListener('resize', render);

  return {
    note, ledger, prologue, render, state,
    track: (fn, event, when = r => r !== false) => (...args) => {
      const r = fn(...args);
      try { if (when(r)) note(event); } catch { /* ignore */ }
      return r;
    },
    stop: () => clearInterval(timer),
    chapters: CHAPTERS
  };
}
