import { LocalNotifications as NativeLocalNotifications } from '@capacitor/local-notifications';
// Thin bridge to the packaged Capacitor shell. On the web these helpers are
// inert; in the native app they talk to the registered Android bubble plugin
// and LocalNotifications plugin through Capacitor.
import { Capacitor, registerPlugin } from '@capacitor/core';

import { applyFloatingCare } from './floating_care.js';

const AetheriaBubble = registerPlugin('AetheriaBubble');

export function nativePlatform() {
  if (!Capacitor?.isNativePlatform?.()) return 'web';
  return Capacitor.getPlatform?.() || 'native';
}

export function isNativeApp() {
  return nativePlatform() !== 'web';
}

export async function bindFloatingCare(getPet, refresh) {
  if (nativePlatform() !== 'android') return;
  await AetheriaBubble.addListener('care', async request => {
    let message = 'Check your save';
    try {
      message = applyFloatingCare(getPet(), request);
      refresh();
    } finally {
      await AetheriaBubble.finishCare({ id: request.id, message });
    }
  });
  await AetheriaBubble.careReady();
}

export async function floatCompanion(showToast) {
  try {
    await AetheriaBubble.show();
    showToast('Drag to move · Tap for DigiVice · Double-tap to return');
    return { method: 'android-overlay' };
  } catch (error) {
    showToast(error.message || 'Could not start the floating companion.');
    return false;
  }
}

export async function requestNativeNotificationPermission() {
  if (!isNativeApp()) return null;
  try {
    const result = await NativeLocalNotifications.requestPermissions();
    return result?.display || (result?.notifications === 'granted' ? 'granted' : 'denied');
  } catch {
    return 'denied';
  }
}


export async function checkNativeNotificationPermission() {
  if (!isNativeApp()) return null;
  try {
    const result = await NativeLocalNotifications.checkPermissions();
    return result?.display || 'prompt';
  } catch {
    return 'prompt';
  }
}
