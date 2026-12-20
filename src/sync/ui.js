import { auth } from './start.js';
import { sound } from '../sound.js';
import { ALL_SPECIES } from '../creatures.js';
import { activateModal, escapeHtml } from '../ui/overlays.js';
import { AUDIO, audioSettings, snapshot } from './snapshot.js';
import { synchronizer, progress } from './engine.js';
import './ui.css';

function localProgress() {
  try { return progress(snapshot()); } catch { return null; }
}
const before = localProgress();

function card(title, save, action, label) {
  const pets = save.sanctuary.map((p, i) => `<li>${i === save.activeSlot ? '★ ' : ''}${escapeHtml(p.name)}
    · ${escapeHtml(ALL_SPECIES[p.speciesId].name)} · Bond ${Number(p.tamerBondLevel) || 0}
    · ${Number(p.battlesWon) || 0} wins · ${Number(p.eggWarmthTaps) || 0} warms
    · ${Number(p.inventory.meat) || 0} meat · ${Number(p.inventory.energyBerries) || 0} berries</li>`).join('');
  return `<section><strong>${title}</strong><ul>${pets}</ul>
    <small>${new Date(save.savedAt).toLocaleString()} · ${Object.keys(save.codex).length} discoveries</small>
    <button data-sync="${action}">${label}</button></section>`;
}

function bindSound() {
  const initial = audioSettings();
  sound.muted = initial.muted;
  sound.hapticsEnabled = initial.haptics;
  sound.bgmPatternIndex = initial.track % sound.bgmTracks.length;
  if (sound.muted) document.getElementById('soundToggle').textContent = '🔇 MUTED';
  if (initial.music && !initial.muted) {
    window.addEventListener('pointerdown', () => {
      if (!sound.muted) {
        sound.startBGM();
        document.getElementById('bgmToggle').textContent = '🎵 BGM: ON';
      }
    }, { once: true });
  }
  document.addEventListener('click', () => setTimeout(() => {
    const value = { muted: sound.muted, haptics: sound.hapticsEnabled, music: sound.bgmPlaying, track: sound.bgmPatternIndex };
    try {
      if (JSON.stringify(value) !== JSON.stringify(audioSettings())) localStorage.setItem(AUDIO, JSON.stringify(value));
    } catch { /* Storage may be disabled. Audio still works. */ }
  }), true);
}

export function mountSync(blocked, closeTools, toast) {
  bindSound();
  const sync = synchronizer(auth, blocked, undefined, before && { before, after: localProgress() });
  const entry = document.createElement('button');
  entry.className = 'action-pill-btn tools-wide';
  entry.id = 'sanctuarySync';
  document.getElementById('btnSitter').after(entry);
  const layer = document.createElement('div');
  layer.id = 'syncLayer';
  layer.hidden = true;
  document.body.append(layer);
  let busy = false, state = {}, timer, queued = false, lastProgress;
  function render() {
    const { status, remote, local, changed } = state;
    const choose = status === 'choose';
    entry.textContent = choose ? '⚠ CHOOSE A SAVE' : '☁ SANCTUARY SYNC';
    if (layer.hidden) return;
    const messages = {
      choose: 'Choose the whole sanctuary to keep. The other save becomes your recovery copy. Choosing the account save remembers your preference on this device and automatically uses its latest save for future conflicts.',
      current: 'Your sanctuary is synced. You can keep playing offline.',
      retry: 'Your save changed. Checking again…',
      installed: 'Sanctuary restored. Reopening…',
      paused: 'Finish your expedition or resolve the local save warning to resume sync.',
      invalid: 'This save is damaged or uses an unsupported format. Sync paused. Your local save is unchanged.',
      full: 'There isn’t enough space to restore this save. Free some storage and try again.',
      offline: 'Couldn’t sync. Your local save is safe. Try again when connected.',
      login: 'Finish signing in with Optimistic Tanuki in your browser.',
      expired: 'Couldn’t connect. Please sign in again.',
      signedout: 'Signed out. Your sanctuary stays on this device.',
      revocation: 'Signed out locally. OT could not confirm revocation.'
    };
    const intro = 'Carry your companions, discoveries and settings between devices. This device keeps its own permissions. Signing in is optional.';
    let body = '';
    if (choose) {
      body = card('THIS DEVICE', local, 'local', remote.snapshot ? 'Keep this device’s save' : 'Copy to this account');
      if (remote.snapshot) body += card('OPTIMISTIC TANUKI', remote.snapshot, 'cloud', 'Use account save');
      else body += '<p>This is a different account with no save. Sign out to leave it empty.</p>';
    } else if (status === 'current' && remote?.recovery) {
      body = '<details><summary>Recovery copy · swap with current save</summary>' +
        card('PREVIOUS SANCTUARY', remote.recovery, 'restore', 'Restore and keep current as recovery') + '</details>';
    }
    layer.innerHTML = `<article role="dialog" aria-modal="true" aria-label="Sanctuary sync">
      <header>☁ SANCTUARY SYNC <button data-sync="close" aria-label="Close" data-autofocus>×</button></header>
      <p role="status">${busy ? 'Connecting…' : (changed ? 'The saves changed. Please review again. ' : '') + (messages[status] || intro)}</p>
      <fieldset ${busy ? 'disabled' : ''}>${body}${auth.connected ?
        '<button data-sync="now">Sync now</button><button data-sync="logout">Sign out</button>' :
        '<button data-sync="login">Sign in with Optimistic Tanuki</button>'}</fieldset></article>`;
    activateModal(layer);
  }
  function schedule(delay = 2400) {
    if (!auth.connected || state.status === 'choose') return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (state.status !== 'current' || lastProgress !== localProgress()) run('auto');
    }, delay);
  }
  async function run(action, callback) {
    if (busy) {
      if (callback) queued = callback;
      else queued ||= true;
      return;
    }
    busy = true;
    clearTimeout(timer);
    if (action !== 'auto') render();
    try {
      if (action === 'init') {
        if (await auth.init(fn => run('callback', fn))) layer.hidden = false;
      }
      if (callback) { layer.hidden = false; await callback(); }
      if (action === 'login') {
        if (blocked()) { state = { status: 'paused' }; return; }
        await auth.login();
        state = { status: 'login' };
      } else if (action === 'logout') {
        await auth.logout();
        state = { status: 'signedout' };
      } else if (auth.connected) {
        const choice = ['local', 'cloud', 'restore'].includes(action) ? action : undefined;
        state = await sync(choice);
        if (state.status === 'current') lastProgress = progress(state.local);
        if (state.status === 'choose') { layer.hidden = false; sound.select(); }
        if (state.status === 'retry') schedule(600);
        if (choice && state.status === 'current' && !state.changed) toast('Sanctuary synced');
      }
    } catch (error) {
      if (action === 'init' && error.callback) layer.hidden = false;
      if (error.name === 'QuotaExceededError') state = { status: 'full' };
      else if (error.message === 'Invalid sanctuary save' || error.status === 400) state = { status: 'invalid' };
      else if (error.status === 409) { state = { status: 'retry' }; schedule(200); }
      else state = { status: action === 'logout' ? 'revocation' : auth.connected ? 'offline' : 'expired' };
    } finally {
      busy = false;
      render();
      const next = queued;
      queued = false;
      if (typeof next === 'function') run('callback', next);
      else if (next) schedule();
    }
  }
  entry.onclick = () => {
    closeTools();
    layer.hidden = false;
    render();
    if (auth.connected) run('now');
  };
  layer.onclick = event => {
    const action = event.target.dataset.sync;
    if (!action) return;
    sound.switchClick('light');
    if (action === 'close') { layer.hidden = true; document.getElementById('btnToolsMenu').focus(); }
    else run(action);
  };
  layer.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') layer.querySelector('[data-sync="close"]').click();
  });
  window.addEventListener('aetheria-save-status', e => { if (e.detail.ok && e.detail.reason !== 'sync') schedule(); });
  function onReturn() { lastProgress = null; schedule(0); }
  window.addEventListener('online', onReturn);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) onReturn(); });
  document.addEventListener('click', e => { if (!layer.contains(e.target)) schedule(); }, true);
  window.addEventListener('keydown', () => schedule());
  run('init');
}
