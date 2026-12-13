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
    const play = () => {
      timers.forEach(clearTimeout);
      input = [];
      line.textContent = cue + ' · ' + call.map(n => notes[n]).join(' · ');
      timers = call.map((n, i) => setTimeout(() => {
        keys.forEach((b, j) => b.classList.toggle('calling', j === n));
        chirp(n);
      }, i * 530));
      timers.push(setTimeout(() => keys.forEach(b => b.classList.remove('calling')), call.length * 530));
    };
    const keys = notes.map((label, n) => button(label, () => {
      if (getPet() !== pet || waitingFind(pet) !== find) return;
      timers.forEach(clearTimeout);
      keys.forEach(b => b.classList.remove('calling'));
      chirp(n);
      input.push(n);
      const result = signalReply(signal, input);
      if (result === 'matched') {
        shareFind(pet);
        save(pet);
        refresh();
        celebrate(find.note);
      } else if (result === 'retry') {
        input = [];
        line.textContent = 'A head tilt. Try again · ' + signal.map(i => notes[i]).join(' · ');
      } else line.textContent = 'Next · ' + signal.slice(input.length).map(i => notes[i]).join(' · ');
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
