import { activateModal } from './overlays.js';
import { PRODUCT } from '../brand.js';

// Desktop widget / Android bubble launcher hub modal.
// The caller supplies the install-prompt ref and live controllers so this view
// remains independent of main.js module state.
export function showWidgetHubModal(ctx) {
  const { installPromptRef, widgetCtrl, telemetry, pet, showToast, sound } = ctx;
  const container = document.getElementById('widgetHubModalContainer');
  if (!container) return;
  sound.select();

  const hasDocPiP = 'documentPictureInPicture' in window;
  const notifState = ('Notification' in window) ? Notification.permission : 'unsupported';

  container.innerHTML = `
    <div class="link-modal-backdrop" id="widgetHubBackdrop">
      <div class="link-modal-card" style="max-width: 500px;" role="dialog" aria-modal="true" aria-label="Desktop Widget and Android Bubble Hub">
        <div class="tutorial-modal-header">
          <span class="icon">📟</span>
          <span class="tutorial-modal-title">DESKTOP WIDGET & COMPANION BUBBLE HUB</span>
        </div>
        <div class="tutorial-modal-body" style="display:flex; flex-direction:column; gap:10px;">
          <p style="font-size:0.82rem; color:#cbd5e1;">
            Run <strong>${PRODUCT.name}</strong> as an authentic 2000s <strong>Konfabulator / Yahoo! Widget desklet</strong>, an <strong>Always-On-Top OS Window</strong>, or a <strong>Mobile Companion Bubble</strong>:
          </p>

          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(56,189,248,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#38bdf8;">📟 1. Konfabulator Hardware Desklet</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Sculpted translucent Digivice shell with Radial Petal Action Wheel, 4 skins & scale toggle.</div>
            </div>
            <button class="link-connect-btn" id="hubBtnKonfab">LAUNCH</button>
          </div>

          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(16,185,129,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#6ee7b7;">📌 2. Always-On-Top OS Widget (${hasDocPiP ? 'Document PiP Ready' : 'Frameless Window'})</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Floats your live Konfabulator Digivice above all other desktop windows without browser chrome.</div>
            </div>
            <button class="link-connect-btn" id="hubBtnPiP" style="background:linear-gradient(135deg,#10b981,#059669); color:#fff;">FLOAT</button>
          </div>

          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(168,85,247,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#e9d5ff;">🫧 3. Magnetic Mobile Companion Bubble</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Edge-snapping chat-head orb with dual SVG progress rings, plus actionable care notifications when installed as a PWA (${notifState.toUpperCase()}).</div>
            </div>
            <div style="display:flex; flex-direction:column; gap:5px;">
              <button class="link-connect-btn" id="hubBtnBubble" style="background:linear-gradient(135deg,#a855f7,#7e22ce); color:#fff;">ORB MODE</button>
              <button class="tutorial-btn-secondary" id="hubBtnTestNotif" style="padding:4px 8px; font-size:0.68rem;">🔔 TEST ALERT</button>
            </div>
          </div>

          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(250,204,21,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#fde047;">💻 4. Install Borderless Desktop / Mobile App</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Installable PWA with <code>window-controls-overlay</code>. Native Android/iOS shells are experimental and not packaged; see <code>docs/native-status.md</code>.</div>
            </div>
            <button class="tutorial-btn-secondary" id="hubBtnInstallPwa">${installPromptRef.value ? 'INSTALL NOW' : 'HOW TO INSTALL'}</button>
          </div>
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
    const res = await widgetCtrl.launchAlwaysOnTopWidget();
    if (res.method === 'document-pip') {
      showToast('📌 Always-on-top Document PiP Desklet launched!');
    } else {
      showToast('🪟 Floating companion window launched!');
    }
  });

  document.getElementById('hubBtnBubble')?.addEventListener('click', () => {
    container.innerHTML = '';
    widgetCtrl.setMode('bubble');
  });

  document.getElementById('hubBtnTestNotif')?.addEventListener('click', async () => {
    const perm = await telemetry.requestNotificationPermission();
    if (perm === 'granted') {
      const sent = await telemetry.notifyTamerIfNeeded(pet, true);
      showToast(sent ? '🔔 Sent Companion Bubble Alert to OS Notification Tray!' : '🔔 Notification dispatched!');
    } else {
      showToast('⚠️ Enable browser notifications to receive background Care Bubble alerts.');
    }
  });

  document.getElementById('hubBtnInstallPwa')?.addEventListener('click', async () => {
    if (installPromptRef.value) {
      installPromptRef.value.prompt();
      await installPromptRef.value.userChoice;
      installPromptRef.value = null;
      container.innerHTML = '';
    } else {
      showToast('💡 Click the "Install App" icon in your browser address bar (or Add to Home Screen on Android) for Borderless Overlay mode!', 4500);
    }
  });

  document.getElementById('btnCloseWidgetHub')?.addEventListener('click', () => {
    container.innerHTML = '';
    sound.cancel();
  });

  activateModal(container);
}
