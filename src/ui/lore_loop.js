// Interactive Static Intercepts & unread mystery cues for Slice 3.
// Presents in-game modal cards at calm moments in the sanctuary without ever
// interrupting active dungeons, battles, drills, or Chapter I onboarding.
import './lore_loop.css';
import { evaluateMysteries, unreadMysteryIds, loadMysteryCatalog, normalizeMysteryId } from '../mysteries.js';
import { activateModal, escapeHtml } from './overlays.js';

const SEEN_KEY = 'AETHERIA_SEEN_MYSTERIES';

function loadSeen(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(SEEN_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveSeen(set, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SEEN_KEY, JSON.stringify([...set].slice(-128)));
  } catch { /* ignore quota errors */ }
}

export function createLoreLoop({
  getPet, getContext, getScreenMode, isBusy = () => false,
  save, sound, showToast, announce, openCodex, doc = document
}) {
  const seen = loadSeen();
  const pendingQueue = [];
  let showing = false;
  let badgeEl = null;

  function ensureBadge() {
    if (badgeEl && badgeEl.isConnected) return badgeEl;
    const sysBtn = doc.getElementById('dockBtnSystem');
    if (!sysBtn) return null;
    badgeEl = doc.createElement('span');
    badgeEl.id = 'badgeLore';
    badgeEl.className = 'dock-badge badge-lore';
    badgeEl.setAttribute('aria-hidden', 'true');
    badgeEl.style.display = 'none';
    sysBtn.appendChild(badgeEl);
    return badgeEl;
  }

  function updateBadge() {
    const pet = getPet();
    const badge = ensureBadge();
    if (!badge || !pet) return;
    const count = unreadMysteryIds(pet, seen).length;
    badge.textContent = count > 9 ? '9+' : String(count);
    badge.style.display = count > 0 ? 'inline-flex' : 'none';
  }

  function markCodexRead() {
    const pet = getPet();
    if (!pet) return;
    const unread = unreadMysteryIds(pet, seen);
    if (!unread.length) return;
    for (const id of unread) seen.add(id);
    saveSeen(seen);
    updateBadge();
  }

  const host = () => doc.getElementById('challengeModalContainer');
  const anyModalOpen = () => Boolean(
    doc.getElementById('tutorialContainer')?.childElementCount ||
    doc.getElementById('confirmModalContainer')?.childElementCount ||
    doc.getElementById('prongModalContainer')?.childElementCount ||
    host()?.childElementCount
  );
  const compactMode = () => ['mode-konfab-widget', 'mode-mobile-bubble', 'minimal-popout', 'canvas-focus']
    .some(c => doc.body?.classList.contains(c));

  async function flushQueue() {
    if (showing || !pendingQueue.length) return;
    if (getScreenMode() !== 'room' || isBusy() || anyModalOpen() || compactMode()) return;
    const item = pendingQueue.shift();
    showing = true;
    try {
      const { MYSTERY_COPY, CLUE_COPY } = await loadMysteryCatalog();
      if (getScreenMode() !== 'room' || anyModalOpen()) {
        pendingQueue.unshift(item);
        showing = false;
        return;
      }
      const container = host();
      if (!container) { showing = false; return; }
      if (item.kind === 'mystery') {
        const threadId = normalizeMysteryId(item.id);
        const copy = MYSTERY_COPY[threadId];
        if (!copy) { showing = false; return; }
        renderMysteryCard(container, threadId, copy);
      } else {
        const copy = CLUE_COPY[item.id];
        if (!copy) { showing = false; return; }
        renderInterceptCard(container, item.id, copy);
      }
    } catch {
      showing = false;
    }
  }

  function closeModal() {
    host()?.replaceChildren();
    showing = false;
    updateBadge();
  }

  function renderInterceptCard(container, clueId, copy) {
    container.innerHTML = `
      <div class="tutorial-modal-backdrop">
        <div class="tutorial-modal-card lore-intercept-card" role="dialog" aria-modal="true" aria-labelledby="loreInterceptTitle">
          <div class="tutorial-modal-header">
            <span class="lore-intercept-kicker">📡 STATIC INTERCEPT · NEW CLUE</span>
          </div>
          <div class="tutorial-modal-body">
            <h3 id="loreInterceptTitle" style="margin:0 0 6px;color:#fde047;">${escapeHtml(copy.title)}</h3>
            <p class="lore-intercept-prompt">${escapeHtml(copy.interceptPrompt)}</p>
            <div id="loreReplyBox"></div>
            <div class="lore-choice-stack" id="loreChoices">
              ${copy.choices.map((c, idx) => `<button type="button" class="lore-choice-btn" data-choice="${idx}">${escapeHtml(c.label)}</button>`).join('')}
            </div>
          </div>
          <div class="tutorial-modal-actions" id="loreActions" hidden>
            <button type="button" class="tutorial-btn-secondary" id="btnLoreCodex">OPEN CODEX</button>
            <button type="button" class="tutorial-btn-primary" id="btnLoreDone" data-autofocus>LOG IN JOURNAL</button>
          </div>
        </div>
      </div>`;
    try { sound?.select?.(); } catch { /* optional */ }
    announce?.(`Static intercept: ${copy.title}`);
    container.querySelectorAll('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = copy.choices[Number(btn.dataset.choice)];
        const replyBox = container.querySelector('#loreReplyBox');
        const choicesEl = container.querySelector('#loreChoices');
        const actionsEl = container.querySelector('#loreActions');
        if (replyBox && ch) replyBox.innerHTML = `<div class="lore-intercept-reply">${escapeHtml(ch.reply)}</div>`;
        if (choicesEl) choicesEl.hidden = true;
        if (actionsEl) actionsEl.hidden = false;
        seen.add(clueId);
        saveSeen(seen);
        const pet = getPet();
        pet?.addBondXp?.(12);
        if (pet) save?.(pet);
        try { sound?.victory?.(); } catch { /* optional */ }
        container.querySelector('#btnLoreDone')?.focus();
      });
    });
    container.querySelector('#btnLoreDone')?.addEventListener('click', closeModal);
    container.querySelector('#btnLoreCodex')?.addEventListener('click', () => {
      closeModal();
      openCodex?.();
    });
    activateModal(container);
  }

  function renderMysteryCard(container, threadId, copy) {
    container.innerHTML = `
      <div class="tutorial-modal-backdrop">
        <div class="tutorial-modal-card lore-intercept-card" role="dialog" aria-modal="true" aria-labelledby="loreMysteryTitle">
          <div class="tutorial-modal-header">
            <span class="lore-intercept-kicker">✦ MYSTERY THREAD SOLVED</span>
          </div>
          <div class="tutorial-modal-body">
            <h3 id="loreMysteryTitle" style="margin:0 0 8px;color:#4ade80;">${escapeHtml(copy.title)}</h3>
            <p class="lore-intercept-reply">${escapeHtml(copy.revelation)}</p>
          </div>
          <div class="tutorial-modal-actions">
            <button type="button" class="tutorial-btn-secondary" id="btnLoreCodex">VIEW IN CODEX</button>
            <button type="button" class="tutorial-btn-primary" id="btnLoreDone" data-autofocus>KEEP LISTENING</button>
          </div>
        </div>
      </div>`;
    seen.add(`mystery-${normalizeMysteryId(threadId)}`);
    saveSeen(seen);
    try { sound?.evolve?.(); } catch { /* optional */ }
    announce?.(`Mystery solved: ${copy.title}`);
    container.querySelector('#btnLoreDone')?.addEventListener('click', closeModal);
    container.querySelector('#btnLoreCodex')?.addEventListener('click', () => {
      closeModal();
      openCodex?.();
    });
    activateModal(container);
  }

  // Quietly seed existing clues already saved before boot so returning players
  // don't get flooded by a burst of old intercept cards on reload.
  try {
    const bootPet = getPet();
    if (bootPet) {
      const existing = unreadMysteryIds(bootPet, seen);
      if (seen.size === 0 && existing.length > 0) {
        for (const id of existing) seen.add(id);
        saveSeen(seen);
      }
      updateBadge();
    }
  } catch { /* ignore */ }

  function check(event) {
    const pet = getPet();
    if (!pet || pet.isDead) return;
    const ctx = { ...(getContext?.() || {}), ...(event ? { event } : {}) };
    const { newClues, newMysteries } = evaluateMysteries(pet, ctx);
    if (newClues.length || newMysteries.length) {
      save?.(pet);
      for (const m of newMysteries) pendingQueue.push({ kind: 'mystery', id: normalizeMysteryId(m) });
      for (const c of newClues) pendingQueue.push({ kind: 'clue', id: c });
      // Cap queue so a returning player sees one atmospheric beat at a time.
      if (pendingQueue.length > 3) pendingQueue.length = 3;
      if (getScreenMode() !== 'room' || isBusy()) {
        showToast?.('📡 A new Static Intercept was logged in Signal Codex.', 4500);
      }
    }
    updateBadge();
    flushQueue();
  }

  const timer = setInterval(() => check(), 10000);
  return {
    check,
    markCodexRead,
    updateBadge,
    stop: () => clearInterval(timer)
  };
}
