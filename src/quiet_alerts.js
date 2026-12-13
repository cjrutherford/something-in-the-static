import { sitterActive } from './sitter.js';
import { FIND_DELAY } from './finds.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { isNativeApp, nativePlatform } from './native_bridge.js';

const setting = 'static.quietAlerts';
const last = 'static.lastQuietAlert';
const id = 4207;
const channelId = 'sill_discoveries';
export function alertsEnabled() {
  try { return localStorage.getItem(setting) === 'yes'; } catch { return false; }
}
export function setAlerts(enabled) {
  localStorage.setItem(setting, enabled ? 'yes' : 'no');
  if (!enabled && isNativeApp()) cancelReminder();
}
export function reminderTime(now, previous) {
  const at = new Date(now + FIND_DELAY);
  if (at.getHours() < 9 || at.getHours() >= 20 || at.getTime() - previous < 86400000) return null;
  return at;
}
async function cancelReminder() {
  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
    const time = Number(localStorage.getItem(last));
    if (time > Date.now()) localStorage.removeItem(last);
  } catch { /* A missing reminder needs no further action. */ }
}
export function bindQuietAlerts(getPet) {
  let timer, hidden = document.hidden;
  const handle = async () => {
    clearTimeout(timer);
    if (!alertsEnabled()) return;
    if (!hidden || sitterActive()) {
      if (isNativeApp()) await cancelReminder();
      return;
    }
    const pet = getPet();
    if (!pet.species.stageLevel || pet.isDead || pet.isSleeping || pet.sill.pending) return;
    const at = reminderTime(Date.now(), Number(localStorage.getItem(last)));
    if (!at) return;
    const title = pet.name + ' · At the window';
    const body = 'A glint on the sill. Something to look at together when you’re ready.';
    if (isNativeApp()) {
      if (nativePlatform() === 'android') {
        await LocalNotifications.createChannel({ id: channelId, name: 'Quiet discoveries', importance: 2, vibration: false });
      }
      if (!hidden || sitterActive() || !alertsEnabled()) return;
      await LocalNotifications.schedule({ notifications: [{ id, title, body, channelId, silent: true, schedule: { at } }] });
      localStorage.setItem(last, String(at.getTime()));
      if (!hidden || sitterActive() || !alertsEnabled()) await cancelReminder();
      return;
    }
    timer = setTimeout(async () => {
      if (!hidden || sitterActive() || !alertsEnabled() || getPet() !== pet || pet.isDead || pet.isSleeping ||
          !reminderTime(Date.now() - FIND_DELAY, Number(localStorage.getItem(last))) ||
          window.Notification?.permission !== 'granted') return;
      const options = { body, silent: true, tag: 'sill', data: { sanctuary: true } };
      try {
        const registration = await navigator.serviceWorker?.getRegistration();
        if (registration) await registration.showNotification(title, options);
        else new Notification(title, options);
        localStorage.setItem(last, String(Date.now()));
      } catch { /* Permissions may have changed while away. */ }
    }, FIND_DELAY);
  };
  const sync = () => handle().catch(error => console.warn('Quiet alert unavailable', error.message));
  if (window.desktopPet) window.desktopPet.onAway(away => {
    if (away === hidden) return;
    hidden = away;
    sync();
  });
  else document.addEventListener('visibilitychange', () => { hidden = document.hidden; sync(); });
  sync();
}
