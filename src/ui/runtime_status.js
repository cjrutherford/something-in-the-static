import { mountSync } from '../sync/ui.js';
import { alertsEnabled, setAlerts } from '../quiet_alerts.js';
import { isNativeApp, nativePlatform, requestNativeNotificationPermission, checkNativeNotificationPermission } from '../native_bridge.js';
import { activateModal, escapeHtml } from './overlays.js';
import './runtime_status.css';
const appVersion = typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : '0.0.0';
const updatePlatform = () => (nativePlatform() === 'android' ? 'android' : window.desktopPet ? 'desktop' : 'web');
const RELEASES_PAGE_URL = 'https://github.com/cjrutherford/something-in-the-static/releases/latest';
// Snapshot before main.js writes a fresh save on first visit so returning v1.0–v1.2.1
// web players see the post-upgrade What's New banner while brand-new players don't.
const HAD_PREEXISTING_SAVE = (() => {
  try {
    return ['AETHERIA_SANCTUARY_V2', 'AETHERIA_SANCTUARY_PETS', 'AETHERIA_TUTORIAL_SEEN', 'AETHERIA_ONBOARDING']
      .some((k) => Boolean(globalThis.localStorage?.getItem?.(k)?.trim()));
  } catch {
    return false;
  }
})();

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
  const floatBtn = document.getElementById('btnFloatOnTop');
  if (nativePlatform() === 'android') {
    for (const id of ['btnKonfabMode', 'btnBubbleMode']) document.getElementById(id).style.display = 'none';
    if (floatBtn) {
      floatBtn.textContent = '✦ FLOAT COMPANION';
      floatBtn.title = 'Allow display over other apps to keep your companion nearby';
    }
  } else if (window.desktopPet) {
    if (floatBtn) {
      floatBtn.textContent = '✦ FLOAT COMPANION';
      floatBtn.title = 'Float your transparent companion over other desktop windows';
    }
  } else if (floatBtn) {
    floatBtn.textContent = '✦ FLOAT ON SCREEN';
    floatBtn.title = 'Pop out a live floating companion window over other apps';
  }
  const shortcut = document.createElement('button');
  shortcut.type = 'button';
  shortcut.id = 'floatCompanion';
  shortcut.className = 'action-pill-btn';
  shortcut.textContent = '✦ FLOAT';
  shortcut.setAttribute('aria-pressed', 'false');
  shortcut.title = window.desktopPet || nativePlatform() === 'android'
    ? 'Float your roaming companion over other apps'
    : 'Pop out your live companion onto your screen';
  shortcut.addEventListener('click', () => {
    document.getElementById(window.desktopPet ? 'btnRoam' : 'btnFloatOnTop')?.click();
  });
  document.getElementById('petSlotsBar')?.after(shortcut);
  window.addEventListener('aetheria-popout-state', (event) => {
    const active = Boolean(event.detail?.active);
    shortcut.setAttribute('aria-pressed', String(active));
    shortcut.classList.toggle('floating-active', active);
    shortcut.textContent = active ? '✦ FLOATING' : '✦ FLOAT';
  });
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
    const target = updatePlatform();
    const label = target === 'android' ? 'ANDROID APP' : target === 'desktop' ? 'DESKTOP APP' : 'WEB / PWA';
    el.textContent = `v${appVersion} · ${label}`;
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
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }

  function ensureRuntimeBanner(id, tone, message, actionLabel, action, onDismiss = null) {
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

    let dismissBtn = banner.querySelector('.runtime-banner-dismiss');
    if (onDismiss) {
      if (!dismissBtn) {
        dismissBtn = document.createElement('button');
        dismissBtn.type = 'button';
        dismissBtn.className = 'runtime-banner-dismiss';
        dismissBtn.textContent = '×';
        dismissBtn.setAttribute('aria-label', 'Dismiss notice');
        banner.append(dismissBtn);
      }
      dismissBtn.onclick = () => onDismiss();
    } else if (dismissBtn) {
      dismissBtn.remove();
    }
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

  let updatesMod = null;
  const loadUpdates = () => (updatesMod ||= import('../updates.js'));
  let whatsNewMod = null;
  const loadWhatsNew = () => (whatsNewMod ||= import('../whats_new.js'));

  async function openWhatsNewModal(evalResult = null) {
    const mod = await loadWhatsNew();
    const { RELEASE_NOTES } = await mod.loadReleaseNotes();
    mod.markVersionSeen(appVersion);
    removeRuntimeBanner('whatsNewBanner');

    let container = document.getElementById('whatsNewModalContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'whatsNewModalContainer';
      document.body.appendChild(container);
    }

    const platform = updatePlatform();
    const upgradedFrom = evalResult?.upgradedFromLegacy
      ? 'Upgraded from an earlier sanctuary build'
      : evalResult?.lastSeen && evalResult.lastSeen !== appVersion
        ? `Upgraded from v${evalResult.lastSeen} to v${appVersion}`
        : `Running v${appVersion}`;

    const items = RELEASE_NOTES.highlights
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join('');
    const platformHint = platform === 'android'
      ? RELEASE_NOTES.upgradeNotes.android
      : platform === 'desktop'
        ? RELEASE_NOTES.upgradeNotes.linux
        : RELEASE_NOTES.upgradeNotes.web;

    container.innerHTML = `
      <div class="link-modal-backdrop" id="whatsNewBackdrop">
        <div class="link-modal-card whats-new-card" role="dialog" aria-modal="true" aria-label="What is new in version ${escapeHtml(appVersion)}">
          <div class="tutorial-modal-header">
            <span class="icon">✨</span>
            <span class="tutorial-modal-title">WHAT'S NEW · v${escapeHtml(appVersion)}</span>
          </div>
          <div class="tutorial-modal-body whats-new-body">
            <p class="whats-new-meta">${escapeHtml(upgradedFrom)} · ${escapeHtml(RELEASE_NOTES.headline)}</p>
            <p class="whats-new-summary">${escapeHtml(RELEASE_NOTES.summary)}</p>
            <ul class="whats-new-list">${items}</ul>
            <div class="whats-new-nudge">
              <strong>📡 On another device (Android / Linux)?</strong>
              <p>${escapeHtml(RELEASE_NOTES.upgradeNotes.crossDevice)}</p>
              <p class="whats-new-platform-hint">${escapeHtml(platformHint)}</p>
            </div>
          </div>
          <div class="tutorial-modal-actions whats-new-actions">
            <button type="button" class="link-connect-btn" id="btnWhatsNewReleases">DOWNLOAD FOR ANDROID / LINUX</button>
            <button type="button" class="tutorial-btn-secondary" id="btnCloseWhatsNew" data-autofocus>GOT IT</button>
          </div>
        </div>
      </div>
    `;

    const closeModal = () => { container.innerHTML = ''; };
    container.querySelector('#btnCloseWhatsNew')?.addEventListener('click', closeModal);
    container.querySelector('#whatsNewBackdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'whatsNewBackdrop') closeModal();
    });
    container.querySelector('#btnWhatsNewReleases')?.addEventListener('click', () => {
      window.open(RELEASES_PAGE_URL, '_blank', 'noopener');
    });
    const dialog = container.querySelector('[role="dialog"]');
    dialog?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    });
    activateModal(container);
  }

  async function checkWhatsNewBanner() {
    const mod = await loadWhatsNew();
    const res = mod.evaluateWhatsNew({
      currentVersion: appVersion,
      hadPreexistingSave: HAD_PREEXISTING_SAVE
    });
    if (!res.show) return;
    ensureRuntimeBanner(
      'whatsNewBanner',
      'whatsnew',
      `✨ Sanctuary updated to v${appVersion} — see what's new & update your other devices.`,
      "WHAT'S NEW",
      () => openWhatsNewModal(res).catch(() => {}),
      () => {
        mod.markVersionSeen(appVersion);
        removeRuntimeBanner('whatsNewBanner');
      }
    );
  }

  function showUpdateBanner(res, mod) {
    const verText = res.latestVersion ? `v${res.latestVersion}` : 'a new version';
    const target = updatePlatform();
    const message = target === 'web'
      ? `✨ Update ready (${verText}) — reload to load the latest sanctuary build.`
      : `✨ Update available: ${verText} (running v${appVersion}).`;
    ensureRuntimeBanner(
      'updateAvailableBanner',
      'update',
      message,
      res.actionLabel || (res.reload ? 'RELOAD' : 'VIEW RELEASE'),
      () => {
        if (res.reload || !res.actionUrl) window.location.reload();
        else window.open(res.actionUrl, '_blank', 'noopener');
      },
      () => {
        if (res.latestVersion) mod?.dismissUpdate?.(res.latestVersion);
        removeRuntimeBanner('updateAvailableBanner');
      }
    );
  }

  async function runUpdateCheck({ force = false } = {}) {
    const mod = await loadUpdates();
    const res = await mod.checkForUpdates({ force });
    if (res.status === 'available') {
      showUpdateBanner(res, mod);
      if (force) showToast(`✨ Update available: v${res.latestVersion}`);
    } else if (force) {
      if (res.status === 'up-to-date') showToast(`✓ Up to date (v${res.currentVersion}).`);
      else if (res.status === 'offline') showToast('📴 Offline — connect to check for updates.');
      else showToast('⚠️ Could not check for updates right now.');
    }
    return res;
  }

  const nativeStatusEl = document.getElementById('nativeStatus');
  if (nativeStatusEl && !document.getElementById('btnCheckUpdates')) {
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.id = 'btnCheckUpdates';
    checkBtn.className = 'action-pill-btn tools-wide';
    checkBtn.textContent = '🔄 CHECK FOR UPDATES';
    checkBtn.title = 'Check for a newer sanctuary release';
    checkBtn.addEventListener('click', async () => {
      checkBtn.disabled = true;
      checkBtn.textContent = '⏳ CHECKING…';
      try { await runUpdateCheck({ force: true }); }
      finally {
        checkBtn.disabled = false;
        checkBtn.textContent = '🔄 CHECK FOR UPDATES';
      }
    });
    nativeStatusEl.after(checkBtn);
  }

  const checkUpdatesBtn = document.getElementById('btnCheckUpdates');
  if (checkUpdatesBtn && !document.getElementById('btnWhatsNew')) {
    const notesBtn = document.createElement('button');
    notesBtn.type = 'button';
    notesBtn.id = 'btnWhatsNew';
    notesBtn.className = 'action-pill-btn tools-wide';
    notesBtn.textContent = "📜 WHAT'S NEW";
    notesBtn.title = "View release highlights and cross-device upgrade notes";
    notesBtn.addEventListener('click', () => {
      setToolsMenuOpen(false);
      openWhatsNewModal({ lastSeen: appVersion }).catch(() => {});
    });
    checkUpdatesBtn.after(notesBtn);
  }

  if (navigator.serviceWorker) {
    loadUpdates().then((mod) => {
      mod.watchServiceWorkerUpdate(() => {
        showUpdateBanner({ latestVersion: null, actionLabel: 'RELOAD', reload: true }, mod);
      });
    }).catch(() => {});
  }
  setTimeout(() => runUpdateCheck({ force: false }).catch(() => {}), 3500);
  setTimeout(() => checkWhatsNewBanner().catch(() => {}), 1400);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) runUpdateCheck({ force: false }).catch(() => {});
  });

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
