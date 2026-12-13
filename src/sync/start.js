import { Capacitor, registerPlugin } from '@capacitor/core';
import { sound } from '../sound.js';
import { SANCTUARY_KEY, SAVE_KEY } from '../storage.js';
import { session } from './oauth.js';
import { firstDownload } from './engine.js';
import './start.css';

const native = window.sanctuaryAuth || (Capacitor.getPlatform() === 'android' ? registerPlugin('SanctuaryAuth') : null);
export const auth = session(native);

function existingSave() {
  try { return !!(localStorage.getItem(SANCTUARY_KEY) || localStorage.getItem(SAVE_KEY)); }
  catch { return false; }
}

// Wait before constructing a Pet. Even a newly constructed egg writes to storage.
export async function chooseStart() {
  if (existingSave()) return;
  const app = document.getElementById('app');
  app.innerHTML = `<main id="firstSignal" aria-labelledby="signalTitle">
    <section>
      <img src="${import.meta.env.BASE_URL}pwa-192x192.png" width="88" height="88" alt="">
      <h1 id="signalTitle">Something in the Static</h1>
      <p>A tiny tap against the glass. Then another.</p>
      <button id="startLocal" type="button" disabled>
        <strong>Start a new sanctuary</strong>
        <span>Raise an egg on this device only. No account needed.</span>
      </button>
      <button id="startAccount" type="button" disabled>
        <strong>Sign in with Optimistic Tanuki</strong>
        <span>Bring back your sanctuary or start one that syncs across devices.</span>
      </button>
      <p role="status">You can sign in later from Tools → Sanctuary Sync.</p>
    </section>
  </main>`;
  const local = document.getElementById('startLocal');
  const account = document.getElementById('startAccount');
  const status = app.querySelector('[role=status]');
  let finish;
  const ready = new Promise(resolve => { finish = resolve; });
  let done = false, connecting = false;
  function busy(value) { local.disabled = account.disabled = value; }
  function enter() {
    done = true;
    busy(true);
    finish();
  }
  function failed() {
    status.textContent = auth.connected
      ? 'Couldn’t load your sanctuary. Retry or start locally without changing the account save.'
      : 'Sign-in didn’t finish. Try again or start on this device.';
    account.querySelector('strong').textContent = auth.connected ? 'Retry sanctuary download' : 'Sign in with Optimistic Tanuki';
    busy(false);
  }
  async function connect(complete) {
    if (done || connecting) return;
    connecting = true;
    busy(true);
    try {
      status.textContent = 'Looking for your sanctuary…';
      if (complete) await complete();
      await firstDownload(auth, existingSave);
      enter();
    } catch { failed(); } finally { connecting = false; }
  }
  local.onclick = () => {
    busy(true);
    sound.select();
    // Cancel an outstanding browser round trip before allowing local play.
    auth.logout().catch(() => {});
    enter();
  };
  account.onclick = async () => {
    sound.select();
    if (auth.connected) return connect();
    busy(true);
    status.textContent = 'Continue in your browser to sign in.';
    try { await auth.login(); if (!connecting && !done) busy(false); } catch { failed(); }
  };
  try {
    await auth.init(connect);
    if (auth.connected) await connect();
    else if (!done && !connecting) busy(false);
  } catch { failed(); }
  await ready;
}
