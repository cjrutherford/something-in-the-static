// The guided first-egg workflow: prologue, coach marks for Chapters I-III,
// in-drawer card spotlighting, chapter cards, and the Caretaker's Ledger.
import './onboarding.css';
import {
  CHAPTERS, loadState, saveState, migrate, noteEvent, evaluate, currentStep,
  progress, pendingChapterCards, instrumentPet, instrumentExpedition,
  prepareGuidedStep, resolveStepPresentation, guidedCardState
} from '../onboarding.js';
import { bringHome, FIND_DELAY } from '../finds.js';
import { arrivals } from '../journal.js';
import { activateModal, escapeHtml } from './overlays.js';
import { prefersReducedMotion } from '../a11y.js';

const TICK_MS = 600;
const POPOUT_BUTTONS = ['btnKonfabMode', 'btnBubbleMode', 'btnFloatOnTop', 'btnRoam', 'floatCompanion'];

export function createOnboarding({
  Pet, ExpeditionEngine, getPet, getScreenMode = () => 'room', sound, showToast, announce, tutorialSeen,
  eggSprite, actions = {}, onSillReady, doc = document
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

  // Keep the coach quiet in compact pop-out modes and active canvas-focus runs.
  const compact = () => ['mode-konfab-widget', 'mode-mobile-bubble', 'minimal-popout', 'canvas-focus'].some(c => doc.body?.classList.contains(c));

  function activeGuide(screenMode) {
    if (state.dismissed || prologueOpen || !state.prologueSeen) return null;
    const step = currentStep(state);
    const view = resolveStepPresentation(step, getPet());
    if (!view || !view.guided) return null;
    if (screenMode && view.drawer !== screenMode) return null;
    return view;
  }

  function cardState(screenMode, card) {
    const step = (!state.dismissed && state.prologueSeen) ? currentStep(state) : null;
    return guidedCardState(step, screenMode, card, getPet());
  }

  function drawerBannerMarkup(screenMode) {
    const guide = activeGuide(screenMode);
    if (!guide) return '';
    return `
      <div class="drawer-guide-banner" role="status">
        <span class="drawer-guide-pill">✦ ${escapeHtml(guide.chapterTitle)} · ${guide.stepIndex}/${guide.stepTotal}</span>
        <span><strong>${escapeHtml(guide.title)}:</strong> ${escapeHtml(guide.hint)}</span>
      </div>`;
  }

  function render() {
    const pet = getPet();
    const step = currentStep(state);
    const view = resolveStepPresentation(step, pet);
    const screen = getScreenMode?.() || 'room';
    const insideTargetDrawer = Boolean(view?.drawer && screen === view.drawer);
    const visible = view && !state.dismissed && !prologueOpen && !modalOpen() && state.prologueSeen && !compact() && !insideTargetDrawer;
    caption.hidden = !visible;
    if (!visible) { ring.hidden = true; return; }
    if (shownStep !== view.id) {
      shownStep = view.id;
      const pct = Math.round(((view.stepIndex - 1) / view.stepTotal) * 100);
      const action = view.actionKey && actions[view.actionKey]
        ? `<button type="button" data-coach="${escapeHtml(view.actionKey)}">${escapeHtml(view.actionLabel || view.title)}</button>`
        : '';
      caption.innerHTML = `
        <div class="coach-head">
          <span class="coach-chapter">${escapeHtml(view.chapterTitle)}</span>
          <span class="coach-step-count">STEP ${view.stepIndex}/${view.stepTotal}</span>
        </div>
        <div class="coach-progress" aria-hidden="true"><div class="coach-progress-fill" style="width:${pct}%"></div></div>
        <div class="coach-title">${escapeHtml(view.title)}</div>
        <p>${escapeHtml(view.hint)}</p>
        <div class="coach-actions">${action}<button type="button" data-coach="ledger">📖 Ledger</button><button type="button" data-coach="hide">Hide</button></div>`;
      announce?.(`${view.title}. ${view.hint}`);
    }
    const target = view.guided && view.target ? doc.getElementById(view.target) : null;
    const box = target?.getBoundingClientRect?.();
    const vh = doc.defaultView?.innerHeight || 800;
    const vw = doc.defaultView?.innerWidth || 1280;
    const onScreen = box && box.width > 0 && box.height > 0 && box.width * box.height < vw * vh * 0.5;
    ring.hidden = !onScreen;
    if (onScreen) {
      const pad = 6;
      Object.assign(ring.style, {
        left: `${box.left - pad}px`, top: `${box.top - pad}px`,
        width: `${box.width + pad * 2}px`, height: `${box.height + pad * 2}px`
      });
    }
    const h = caption.offsetHeight || 120;
    const head = doc.querySelector('.hud-top-bar')?.getBoundingClientRect?.();
    const foot = doc.querySelector('.hud-bottom-controls')?.getBoundingClientRect?.();
    const bandTop = (head?.height ? head.bottom : 0) + 8;
    const bandBottom = (foot?.height ? foot.top : vh) - 8;
    const lowest = Math.max(bandTop, bandBottom - h);
    let top = lowest;
    if (onScreen && box.top < bandBottom && box.bottom > bandTop) {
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
  async function prologue(done = () => {}) {
    prologueOpen = true;
    render();
    let prologueMod;
    try { prologueMod = await import('../render/prologue.js'); }
    catch { prologueOpen = false; state.prologueSeen = true; state.chaptersSeen.driftfall = true; saveState(state); render(); done(); return; }
    const { PROLOGUE_PANELS, paintPrologue } = prologueMod;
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
    const step = currentStep(state);
    const prepared = prepareGuidedStep(step, pet, { bringHome, findDelay: FIND_DELAY });
    if (prepared === 'sill') onSillReady?.();
    chapterCard();
    render();
  }
  const timer = setInterval(tick, TICK_MS);
  doc.defaultView?.addEventListener('resize', render);

  return {
    note, ledger, prologue, render, state,
    activeGuide, cardState, drawerBannerMarkup,
    track: (fn, event, when = r => r !== false) => (...args) => {
      const r = fn(...args);
      try { if (when(r)) note(event); } catch { /* ignore */ }
      return r;
    },
    stop: () => clearInterval(timer),
    chapters: CHAPTERS
  };
}
