import { mountSync } from '../sync/ui.js';
import { alertsEnabled, setAlerts } from '../quiet_alerts.js';
import { isNativeApp, nativePlatform, requestNativeNotificationPermission, checkNativeNotificationPermission } from '../native_bridge.js';
import './runtime_status.css';

// Runtime HUD: tools menu, save status, permission prompts and persistent
// run/save banners. Kept out of main.js so the app shell stays a coordinator
// rather than a second rendering layer.
export function createRuntimeStatusUI({
  getExpedition,
  isRunPaused,
  setScreenMode,
  telemetry,
  showToast,
  getSaveCoordinatorState
}) {
  const toolsMenu = document.getElementById('toolsMenu');
  const toolsToggle = document.getElementById('btnToolsMenu');
  const toolsPanel = document.getElementById('toolsMenuPanel');
  if (nativePlatform() === 'android') {
    for (const id of ['btnKonfabMode', 'btnBubbleMode']) document.getElementById(id).style.display = 'none';
    const launch = document.getElementById('btnFloatOnTop');
    launch.textContent = '✦ FLOAT COMPANION';
    launch.title = 'Allow display over other apps to keep your companion nearby';
  }
  if (nativePlatform() === 'android' || window.desktopPet) {
    const shortcut = document.createElement('button');
    shortcut.id = 'floatCompanion';
    shortcut.className = 'action-pill-btn';
    shortcut.textContent = '✦ FLOAT';
    shortcut.title = 'Float your roaming companion over other apps';
    shortcut.addEventListener('click', () => {
      document.getElementById(window.desktopPet ? 'btnRoam' : 'btnFloatOnTop').click();
    });
    document.getElementById('petSlotsBar').after(shortcut);
  }
  let nativeAlertStatus = 'prompt';
  mountSync(() => {
    const { conflict, knownRevision, revision } = getSaveCoordinatorState();
    return getExpedition()?.inDungeonRun || conflict || (knownRevision !== null && revision > knownRevision);
  }, () => setToolsMenuOpen(false), showToast);

  function setToolsMenuOpen(open) {
    if (!toolsPanel || !toolsToggle) return;
    toolsPanel.hidden = !open;
    toolsToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toolsMenu?.classList.toggle('open', open);
    if (open) {
      updatePermissionStatus();
      updateNativeStatus();
      refreshNativeAlertStatus();
      updateSaveStatusPill(getSaveCoordinatorState());
    }
  }

  function updatePermissionStatus() {
    const expedition = getExpedition();
    const native = isNativeApp();
    const motion = expedition?.motionStatus || 'prompt';
    const alerts = native
      ? nativeAlertStatus
      : (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
    const motionBtn = document.getElementById('btnMotionPermission');
    const alertsBtn = document.getElementById('btnNotificationPermission');
    const status = document.getElementById('permissionStatus');

    if (motionBtn) {
      motionBtn.textContent = motion === 'granted'
        ? '📱 MOTION: ON'
        : motion === 'denied'
          ? '📱 MOTION: BLOCKED'
          : motion === 'unsupported'
            ? '📱 MOTION: N/A'
            : '📱 ENABLE MOTION';
    }
    if (alertsBtn) {
      alertsBtn.textContent = alerts === 'granted'
        ? (alertsEnabled() ? '🔔 QUIET ALERTS ON · DISABLE' : '🔔 ENABLE QUIET ALERTS')
        : alerts === 'denied'
          ? '🔔 ALERTS: BLOCKED'
          : alerts === 'unsupported'
            ? '🔔 ALERTS: N/A'
            : '🔔 ENABLE ALERTS';
    }
    if (status) {
      status.textContent = `MOTION: ${motion.toUpperCase()} · ALERTS: ${native ? `NATIVE ${alerts.toUpperCase()}` : alerts.toUpperCase()}`;
    }
  }

  async function refreshNativeAlertStatus() {
    const result = await checkNativeNotificationPermission();
    if (!result) return;
    nativeAlertStatus = result;
    updatePermissionStatus();
  }

  function updateNativeStatus() {
    const el = document.getElementById('nativeStatus');
    if (!el) return;
    const platform = nativePlatform();
    el.textContent = platform === 'web'
      ? 'NATIVE: WEB / PWA'
      : `NATIVE: ${String(platform).toUpperCase()} APP`;
  }

  function updateSaveStatusPill(state = {}) {
    const el = document.getElementById('saveStatus');
    if (!el) return;
    el.classList.remove('save-status-ok', 'save-status-warn', 'save-status-error');
    if (state.conflict) {
      el.textContent = '⚠️ SYNC NEEDED';
      el.classList.add('save-status-warn');
      el.title = 'Another tab saved newer progress. Reload to sync before saving again.';
    } else if (state.ok === false) {
      el.textContent = '⚠️ SAVE FAILED';
      el.classList.add('save-status-error');
      el.title = state.error || 'Storage may be full or blocked.';
    } else {
      el.textContent = '💾 SAVED';
      el.classList.add('save-status-ok');
      el.title = state.at ? `Last saved ${new Date(state.at).toLocaleTimeString()}` : 'Progress is saved locally.';
    }
  }

  function syncRuntimeBannerLayout() {
    const stack = document.getElementById('runtimeBannerStack');
    const hasBanner = Boolean(stack?.querySelector('.runtime-banner'));
    document.body.classList.toggle('has-runtime-banner', hasBanner);

    requestAnimationFrame(() => {
      if (!hasBanner) {
        document.documentElement.style.removeProperty('--drawer-top');
        return;
      }
      const header = document.querySelector('.hud-top-bar');
      const bottom = header?.getBoundingClientRect().bottom || 78;
      document.documentElement.style.setProperty('--drawer-top', `${Math.ceil(bottom + 10)}px`);
    });
  }

  function ensureRuntimeBanner(id, tone, message, actionLabel, action) {
    const stack = document.getElementById('runtimeBannerStack');
    if (!stack) return null;

    let banner = document.getElementById(id);
    if (!banner) {
      banner = document.createElement('div');
      banner.id = id;
      banner.className = `runtime-banner runtime-banner-${tone}`;
      banner.setAttribute('role', 'status');
      const text = document.createElement('span');
      text.className = 'runtime-banner-text';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'runtime-banner-action';
      banner.append(text, button);
      stack.append(banner);
    }

    banner.querySelector('.runtime-banner-text').textContent = message;
    const button = banner.querySelector('.runtime-banner-action');
    button.textContent = actionLabel;
    button.onclick = () => action?.();
    syncRuntimeBannerLayout();
    return banner;
  }

  function removeRuntimeBanner(id) {
    document.getElementById(id)?.remove();
    syncRuntimeBannerLayout();
  }

  function updateRunResumeBanner() {
    const expedition = getExpedition();
    const active = Boolean(expedition?.inDungeonRun && isRunPaused());
    if (!active) {
      removeRuntimeBanner('runResumeBanner');
      return;
    }

    const floor = (expedition.floorIndex || 0) + 1;
    const total = expedition.totalFloors || 5;
    const map = expedition.dungeonMap;
    const objective = map?.getObjective?.() || 'Continue the run';
    const bearing = map?.getObjectiveBearing?.();
    const bearingText = bearing && bearing.distance > 0 ? ` · ★ ${bearing.distance} ${bearing.label}` : '';
    ensureRuntimeBanner(
      'runResumeBanner',
      'run',
      `🧭 RUN IN PROGRESS — FLOOR ${floor}/${total} · ${objective}${bearingText}`,
      'RESUME',
      () => setScreenMode('expedition')
    );
  }

  function showSyncConflictBanner() {
    ensureRuntimeBanner(
      'syncConflictBanner',
      'conflict',
      '⚠️ SAVING PAUSED — another tab saved newer progress. Reload to sync.',
      'RELOAD',
      () => window.location.reload()
    );
  }

  toolsToggle?.addEventListener('click', () => {
    setToolsMenuOpen(toolsPanel?.hidden !== false);
  });

  document.addEventListener('click', (event) => {
    if (!toolsMenu || toolsMenu.contains(event.target)) return;
    setToolsMenuOpen(false);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !toolsPanel || toolsPanel.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    setToolsMenuOpen(false);
    toolsToggle?.focus();
  }, true);

  // Mode actions close the menu; permission buttons stay open to show results.
  ['btnSitter', 'btnRoam', 'btnKonfabMode', 'btnBubbleMode', 'btnFloatOnTop', 'btnWidgetHub'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', () => setToolsMenuOpen(false));
  });

  document.getElementById('btnMotionPermission')?.addEventListener('click', async () => {
    const result = await getExpedition()?.requestMotionPermission?.();
    updatePermissionStatus();
    if (result === 'granted') showToast('📱 Device motion enabled — walking can warm the egg and advance expeditions.');
    else if (result === 'denied') showToast('📱 Motion permission denied. Enable it in browser settings to use step tracking.');
    else if (result === 'unsupported') showToast('📱 This browser does not expose device motion; tap/step buttons still work.');
    else showToast('📱 Motion permission was not granted.');
  });

  document.getElementById('btnNotificationPermission')?.addEventListener('click', async () => {
    if (alertsEnabled()) {
      setAlerts(false);
      updatePermissionStatus();
      showToast('Quiet discoveries turned off.');
      return;
    }
    const nativeResult = await requestNativeNotificationPermission();
    if (nativeResult) nativeAlertStatus = nativeResult;
    const result = nativeResult || await telemetry.requestNotificationPermission();
    setAlerts(result === 'granted');
    updatePermissionStatus();
    if (result === 'granted') showToast('Quiet discoveries on · 9 am to 8 pm · at most one per day.');
    else if (result === 'denied') showToast('🔔 Alerts blocked. Enable notifications in browser settings.');
    else if (result === 'unsupported') showToast('🔔 This browser does not support notifications.');
    else showToast('🔔 Alert permission was not granted.');
  });

  window.addEventListener('aetheria-save-status', (event) => {
    const detail = event.detail || {};
    updateSaveStatusPill(detail);
    if (detail.conflict) showSyncConflictBanner();
    else if (detail.ok === false) showToast('❌ Save failed — storage may be full or blocked.');
  });

  window.addEventListener('aetheria-save-conflict', showSyncConflictBanner);
  window.addEventListener('resize', syncRuntimeBannerLayout);

  const initialSave = getSaveCoordinatorState();
  if (initialSave.revision > 0) updateSaveStatusPill({ ok: true });
  updatePermissionStatus();
  updateNativeStatus();
  refreshNativeAlertStatus();

  return {
    setToolsMenuOpen,
    updatePermissionStatus,
    updateSaveStatusPill,
    updateRunResumeBanner,
    showSyncConflictBanner
  };
}
