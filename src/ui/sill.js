import { visit, guest } from '../friends.js';
import { waitingFind, shareFind, duet, signalReply, bringHome, FIND_DELAY } from '../finds.js';
import { sound } from '../sound.js';

const notes = ['Low', 'Mid', 'High'];
const chirp = n => sound.beep([392, 523, 659][n], 0.11, 'sine');

export function bindSill({ getSlots, getIndex, getPet, refresh, save, celebrate }) {
  const box = document.getElementById('sill');
  let current, pending, input, timers = [];
  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    box.replaceChildren();
  }
  function button(text, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = fn;
    box.appendChild(b);
    return b;
  }
  function open() {
    const pet = getPet();
    const find = waitingFind(pet);
    if (!find) return;
    reset();
    const { call, answer: signal, cue } = duet(pet);
    const line = document.createElement('span');
    line.setAttribute('role', 'status');
    box.appendChild(line);
    // A memory game: the notes are played and lit, never written out. Each
    // miss earns one more hint so the round can't dead-end.
    let listening = false;
    let misses = 0;
    const progress = () => signal.map((_, i) => (i < input.length ? '●' : '○')).join(' ');
    const hint = () => {
      if (misses < 2) return '';
      const shown = misses === 2 ? 1 : Math.ceil(signal.length / 2);
      return ' · It begins ' + signal.slice(0, shown).map(n => notes[n]).join(', ') + '…';
    };
    const play = () => {
      timers.forEach(clearTimeout);
      input = [];
      listening = true;
      line.textContent = cue + ' · Listen…';
      timers = call.map((n, i) => setTimeout(() => {
        keys.forEach((b, j) => b.classList.toggle('calling', j === n));
        chirp(n);
      }, 300 + i * 530));
      timers.push(setTimeout(() => {
        keys.forEach(b => b.classList.remove('calling'));
        listening = false;
        line.textContent = cue + ' · Your turn ' + progress() + hint();
      }, 300 + call.length * 530));
    };
    const keys = notes.map((label, n) => button(label, () => {
      if (listening || getPet() !== pet || waitingFind(pet) !== find) return;
      chirp(n);
      input.push(n);
      const result = signalReply(signal, input);
      if (result === 'matched') {
        shareFind(pet);
        save(pet);
        refresh();
        celebrate(find.note);
      } else if (result === 'retry') {
        misses++;
        input = [];
        line.textContent = 'A head tilt. Listen again…';
        timers.push(setTimeout(play, 900));
      } else line.textContent = cue + ' · ' + progress() + hint();
    }));
    button('Replay', play);
    button('Later', () => { pending = null; sync(); box.firstChild?.focus(); });
    keys[0].focus();
    play();
  }
  function sync() {
    const pet = getPet();
    const find = waitingFind(pet);
    if (current === pet && pending === find) return;
    current = pet;
    pending = find;
    reset();
    if (find) {
      visit(pet, getSlots(), getIndex(), save);
      const friend = guest(pet);
      button('✧ Inspect ' + find.name + (friend ? ' with ' + friend.name : ''), open);
    }
  }
  let away, trip;
  function checkWindow() {
    if (away?.pet === getPet() && bringHome(getPet(), Date.now() - away.time)) {
      save(getPet());
      refresh();
    }
  }
  function change(hidden) {
    if (hidden) {
      if (away) return;
      away = { pet: getPet(), time: Date.now() };
      trip = setTimeout(checkWindow, FIND_DELAY);
    } else {
      clearTimeout(trip);
      checkWindow();
      away = null;
    }
  }
  if (window.desktopPet) window.desktopPet.onAway(change);
  else document.addEventListener('visibilitychange', () => change(document.hidden));
  return { sync, open };
}
