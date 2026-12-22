import { activateModal } from './overlays.js';
import { pinHabitat } from '../companion_surface.js';
import { nativePlatform } from '../native_bridge.js';
import { PRODUCT } from '../brand.js';

// Desktop widget / Android bubble launcher hub modal.
// The caller supplies the install-prompt ref and live controllers so this view
// remains independent of main.js module state.
export function showWidgetHubModal(ctx) {
  const { installPromptRef, widgetCtrl, telemetry, pet, showToast, sound } = ctx;
  const container = document.getElementById('widgetHubModalContainer');
  if (!container) return;
  sound.select();

  const isAndroid = nativePlatform() === 'android';
  const isDesktop = Boolean(typeof window !== 'undefined' && window.desktopPet);
  const hasDocPiP = typeof window !== 'undefined' && 'documentPictureInPicture' in window;
  const hasVideoPiP = typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled);
  const notifState = ('Notification' in window) ? Notification.permission : 'unsupported';
  const floatBadge = hasDocPiP
    ? 'Always-on-top Document PiP Ready'
    : hasVideoPiP
      ? 'Always-on-top Video PiP & Pop-Out'
      : 'Pop-Out Companion Window';

  container.innerHTML = `
    <div class="link-modal-backdrop" id="widgetHubBackdrop">
      <div class="link-modal-card" style="max-width: 500px;" role="dialog" aria-modal="true" aria-label="Companion windows and installation">
        <div class="tutorial-modal-header">
          <span class="icon">📟</span>
          <span class="tutorial-modal-title">COMPANION WINDOWS & INSTALLATION</span>
        </div>
        <div class="tutorial-modal-body" style="display:flex; flex-direction:column; gap:10px;">
          <p style="font-size:0.82rem; color:#cbd5e1;">
            Keep <strong>${PRODUCT.name}</strong> floating on your screen. All windows in this session share your active companion.
          </p>

          ${isAndroid ? `
          <div style="padding:12px;border:1px solid #62dfcd;border-radius:12px">
            <strong style="color:#6ee7b7">✦ Adaptive companion</strong>
            <p>Allow “Display over other apps” for Something in the Static. Your companion wanders when things are quiet and steps aside when you tap elsewhere.</p>
            <p>Tap for the live DigiVice. Use − to collapse, Full to return to the sanctuary, or drag the roaming pet down to dismiss.</p>
            <button class="link-connect-btn" id="hubBtnPiP">FLOAT COMPANION</button>
          </div>
          <div style="padding:12px;border:1px solid #9b805d;border-radius:12px">
            <strong style="color:#ffe4a4">Twilight habitat</strong>
            <p>Watch your companion under the stars on your home screen. Tap the habitat to open the DigiVice.</p>
            <button class="tutorial-btn-secondary" id="hubBtnHabitat">ADD HABITAT</button>
          </div>` : isDesktop ? `
          <div style="padding:12px;border:1px solid #62dfcd;border-radius:12px;display:flex;flex-direction:column;gap:8px;">
            <strong style="color:#6ee7b7">✦ Floating Desktop Companion</strong>
            <p style="margin:0;font-size:0.78rem;color:#cbd5e1;">Floats transparently over all desktop windows with click-through corners. Drag anywhere across displays, click the sprite for quick care (Warm/Feed/Clean/Pet), double-click to return to Sanctuary, or use the system tray.</p>
            <button class="link-connect-btn" id="hubBtnPiP">✦ FLOAT ON DESKTOP</button>
          </div>
          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(56,189,248,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#38bdf8;">📟 In-Window Konfabulator Desklet</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Compact hardware Digivice overlay inside the sanctuary window.</div>
            </div>
            <button class="link-connect-btn" id="hubBtnKonfab">LAUNCH</button>
          </div>` : `
          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(16,185,129,0.45); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#6ee7b7;">✦ 1. Float on Screen (${floatBadge})</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Pops your animated companion out over other apps with built-in quick care controls and live feedback.</div>
            </div>
            <div style="display:flex; flex-direction:column; gap:5px; flex-shrink:0;">
              <button class="link-connect-btn" id="hubBtnPiP" style="background:linear-gradient(135deg,#10b981,#059669); color:#fff;">✦ FLOAT NOW</button>
              ${hasVideoPiP ? `<button class="tutorial-btn-secondary" id="hubBtnVideoPiP" style="padding:4px 8px; font-size:0.68rem;">📺 VIDEO PIP</button>` : ''}
            </div>
          </div>

          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(56,189,248,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#38bdf8;">📟 2. In-Tab Konfabulator Desklet</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Sculpted translucent Digivice shell with Radial Petal Action Wheel inside this tab.</div>
            </div>
            <button class="link-connect-btn" id="hubBtnKonfab">LAUNCH</button>
          </div>

          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(168,85,247,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#e9d5ff;">🫧 3. In-Tab Magnetic Companion Bubble</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Edge-snapping orb inside this tab, plus actionable care alerts when installed as a PWA (${notifState.toUpperCase()}).</div>
            </div>
            <div style="display:flex; flex-direction:column; gap:5px; flex-shrink:0;">
              <button class="link-connect-btn" id="hubBtnBubble" style="background:linear-gradient(135deg,#a855f7,#7e22ce); color:#fff;">ORB MODE</button>
              <button class="tutorial-btn-secondary" id="hubBtnTestNotif" style="padding:4px 8px; font-size:0.68rem;">🔔 TEST ALERT</button>
            </div>
          </div>

          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(250,204,21,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#fde047;">Home screen &amp; installation</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Install as a standalone app from your browser, or grab the signed Android / Linux builds for true OS roaming overlays.</div>
            </div>
            <button class="tutorial-btn-secondary" id="hubBtnInstallPwa">${installPromptRef.value ? 'INSTALL NOW' : 'HOW TO INSTALL'}</button>
          </div>
          `}
        </div>
        <div class="tutorial-modal-actions">
          <button class="tutorial-btn-secondary" id="btnCloseWidgetHub">CLOSE</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('hubBtnKonfab')?.addEventListener('click', () => {
    container.innerHTML = '';
    widgetCtrl.setMode('konfab');
  });

  document.getElementById('hubBtnPiP')?.addEventListener('click', async () => {
    container.innerHTML = '';
    await widgetCtrl.launchAlwaysOnTopWidget();
  });

  document.getElementById('hubBtnVideoPiP')?.addEventListener('click', async () => {
    container.innerHTML = '';
    await widgetCtrl.launchAlwaysOnTopWidget({ preferVideoPiP: true });
  });

  document.getElementById('hubBtnBubble')?.addEventListener('click', () => {
    container.innerHTML = '';
    widgetCtrl.setMode('bubble');
  });

  document.getElementById('hubBtnTestNotif')?.addEventListener('click', async () => {
    const perm = await telemetry.requestNotificationPermission();
    if (perm === 'granted') {
      const sent = await telemetry.notifyTamerIfNeeded(pet, true);
      showToast(sent ? 'Test alert sent.' : 'Unable to send an alert on this device.');
    } else {
      showToast('⚠️ Enable browser notifications to receive background Care Bubble alerts.');
    }
  });

  document.getElementById('hubBtnHabitat')?.addEventListener('click', async () => {
    container.innerHTML = '';
    try {
      await pinHabitat();
    } catch {
      showToast('Press and hold your home screen, choose Widgets and find Something in the Static.', 5000);
    }
  });

  document.getElementById('hubBtnInstallPwa')?.addEventListener('click', async () => {
    if (installPromptRef.value) {
      installPromptRef.value.prompt();
      await installPromptRef.value.userChoice;
      installPromptRef.value = null;
      container.innerHTML = '';
    } else {
      showToast('💡 Use Install App in your browser, or Share → Add to Home Screen on iPhone. Native overlays require the app.', 4500);
    }
  });

  document.getElementById('btnCloseWidgetHub')?.addEventListener('click', () => {
    container.innerHTML = '';
    sound.cancel();
  });

  activateModal(container);
}
