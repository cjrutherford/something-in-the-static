import { visit, guest } from '../friends.js';
import { waitingFind, shareFind, duet, bringHome, FIND_DELAY } from '../finds.js';
import { createSillSession, SILL_NOTES, SILL_FREQS } from '../sill_session.js';
import { sound } from '../sound.js';

const chirp = n => sound.beep(SILL_FREQS[n], 0.12, 'sine');

export function bindSill({ getSlots, getIndex, getPet, refresh, save, celebrate }) {
  const box = document.getElementById('sill');
  let current, pending, timers = [];

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function reset() {
    clearTimers();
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
    // Lock current/pending so background sync() calls never wipe an active round.
    current = pet;
    pending = find;
    reset();

    const { call, answer, cue } = duet(pet);
    const session = createSillSession({ call, answer, cue });
    const line = document.createElement('span');
    line.setAttribute('role', 'status');
    box.appendChild(line);

    const setKeysEnabled = (enabled) => {
      keys.forEach((b) => {
        b.disabled = !enabled;
        b.setAttribute('aria-disabled', enabled ? 'false' : 'true');
      });
    };

    const flashPress = (btn) => {
      btn.classList.add('pressed');
      timers.push(setTimeout(() => btn.classList.remove('pressed'), 180));
    };

    const play = () => {
      clearTimers();
      session.beginCalling();
      setKeysEnabled(false);
      keys.forEach(b => b.classList.remove('calling', 'pressed'));
      line.textContent = session.statusText();

      for (const ev of session.playbackSchedule()) {
        timers.push(setTimeout(() => {
          if (ev.type === 'on') {
            keys.forEach((b, j) => b.classList.toggle('calling', j === ev.note));
            chirp(ev.note);
          } else if (ev.type === 'off') {
            keys.forEach(b => b.classList.remove('calling'));
          } else if (ev.type === 'ready') {
            keys.forEach(b => b.classList.remove('calling'));
            session.beginInput();
            setKeysEnabled(true);
            line.textContent = session.statusText();
          }
        }, ev.at));
      }
    };

    const keys = SILL_NOTES.map((label, n) => button(label, () => {
      if (getPet() !== pet || waitingFind(pet) !== find) return;
      const res = session.press(n);
      if (res.status === 'ignored') return;
      chirp(n);
      flashPress(keys[n]);
      line.textContent = res.text;

      if (res.status === 'matched') {
        clearTimers();
        setKeysEnabled(false);
        shareFind(pet);
        save(pet);
        refresh();
        celebrate(find.note);
      } else if (res.status === 'retry') {
        clearTimers();
        setKeysEnabled(false);
        timers.push(setTimeout(play, 900));
      }
    }));

    button('Replay', play);
    button('Later', () => { pending = null; sync(); box.firstChild?.focus(); });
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
