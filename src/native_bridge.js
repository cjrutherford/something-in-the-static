import { LocalNotifications as NativeLocalNotifications } from '@capacitor/local-notifications';
// Thin bridge to the packaged Capacitor shell. On the web these helpers are
// inert; in the native app they talk to the registered Android bubble plugin
// and LocalNotifications plugin through Capacitor.
import { Capacitor, registerPlugin } from '@capacitor/core';

const AetheriaBubble = registerPlugin('AetheriaBubble');

export function nativePlatform() {
  if (!Capacitor?.isNativePlatform?.()) return 'web';
  return Capacitor.getPlatform?.() || 'native';
}

export function isNativeApp() {
  return nativePlatform() !== 'web';
}

export async function showNativeCompanionBubble({ name, status, autoExpand = false } = {}) {
  if (!isNativeApp()) {
    return { supported: false, reason: 'not-native' };
  }
  try {
    const result = await AetheriaBubble.show({ name, status, autoExpand });
    return { supported: true, ...result };
  } catch (error) {
    return { supported: true, error: error?.message || String(error) };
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
