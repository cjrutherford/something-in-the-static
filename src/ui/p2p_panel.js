import { escapeHtml, activateModal } from './overlays.js';

// P2P link and challenge modals. The panel receives live controllers through
// getters so it can be constructed before DeviceLink/BattleEngine exist.
export function createP2PPanel({ getDeviceLink, getBattleEngine, pet, sound, setScreenMode }) {
  function showProngLinkModal() {
      const deviceLink = getDeviceLink();
    const container = document.getElementById('prongModalContainer');
    const code = deviceLink.myPeerId || 'GENERATING...';
    const isLinked = deviceLink.conn && deviceLink.conn.open;

    container.innerHTML = `
      <div class="link-modal-backdrop" id="linkBackdrop">
        <div class="link-modal-card" role="dialog" aria-modal="true" aria-label="P2P Prong Communicator">
          <div class="tutorial-modal-header">
            <span class="icon">🔗</span>
            <span class="tutorial-modal-title">P2P PRONG COMMUNICATOR</span>
          </div>
          <div class="tutorial-modal-body">
            <p>Your Device Prong Link Code:</p>
            <div class="link-code-box" id="copyCodeBox" role="button" tabindex="0" title="Click to copy code">${code}</div>
            <p style="font-size: 0.76rem; color: #94a3b8; text-align: center; margin-top: 4px;">(Click code to copy. Both devices must be online.)</p>

            <p style="margin-top: 10px;">Link to a rival device:</p>
            <label class="sr-only" for="remoteCodeInput">Rival link code</label>
            <div class="link-input-row">
              <input type="text" class="link-input-field" id="remoteCodeInput" data-autofocus placeholder="Enter rival's DIGI-XXXXXX code" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" />
              <button class="link-connect-btn" id="btnConnectProng">LINK</button>
            </div>
            <div id="linkFeedback" role="status" aria-live="polite" style="font-size: 0.8rem; margin-top: 6px; text-align: center; color: #38bdf8;">
              ${isLinked ? `⚡ LINKED TO: ${String(deviceLink.conn.peer).replace(/[<>&"']/g, '')}` : 'Waiting for connection...'}
            </div>
          </div>
          <div class="tutorial-modal-actions">
            <button class="tutorial-btn-secondary" id="btnCloseProngModal">CLOSE</button>
          </div>
        </div>
      </div>
    `;

    const copyCode = () => {
      if (code && code !== 'GENERATING...') {
        navigator.clipboard.writeText(code).catch(() => {});
        document.getElementById('linkFeedback').textContent = '📋 Link Code copied to clipboard!';
        sound.click();
      }
    };
    const copyBox = document.getElementById('copyCodeBox');
    copyBox.addEventListener('click', copyCode);
    copyBox.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        copyCode();
      }
    });

    const connectProng = () => {
      const input = document.getElementById('remoteCodeInput');
      const remote = input.value.trim();
      if (remote) {
        document.getElementById('linkFeedback').textContent = `📡 Transmitting prong wave to ${remote}...`;
        deviceLink.connectToPet(remote);
        sound.click();
      }
    };
    document.getElementById('btnConnectProng').addEventListener('click', connectProng);
    document.getElementById('remoteCodeInput').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        connectProng();
      }
    });

    document.getElementById('btnCloseProngModal').addEventListener('click', () => {
      container.innerHTML = '';
    });

    activateModal(container);
  }

  function showIncomingChallengeModal(challenger) {
      const deviceLink = getDeviceLink();
      const battleEngine = getBattleEngine();
    const container = document.getElementById('challengeModalContainer');
    sound.callAlert();

    container.innerHTML = `
      <div class="link-modal-backdrop">
        <div class="link-modal-card" style="border-color: #ef4444; box-shadow: 0 16px 40px rgba(0,0,0,0.8), 0 0 24px rgba(239, 68, 68, 0.4);" role="dialog" aria-modal="true" aria-label="Incoming P2P Challenge">
          <div class="tutorial-modal-header">
            <span class="icon">⚔️</span>
            <span class="tutorial-modal-title" style="color: #ef4444;">INCOMING P2P CHALLENGE</span>
          </div>
          <div class="tutorial-modal-body">
            <p>A rival Tamer has beamed a battle challenge across the digital prongs!</p>
            <div style="background: rgba(15,23,42,0.8); border: 1px solid #ef4444; border-radius: 8px; padding: 10px; margin: 8px 0; text-align: center;">
              <div style="font-size: 1.1rem; font-weight: bold; color: #ffffff;">${escapeHtml(challenger.name)}</div>
              <div style="font-size: 0.82rem; color: #f87171;">${escapeHtml(challenger.speciesName)} (${escapeHtml(challenger.element)})</div>
              <div style="font-size: 0.78rem; color: #94a3b8; margin-top: 4px;">HP: ${escapeHtml(challenger.hp)} | ATK: ${escapeHtml(challenger.atk)} | DEF: ${escapeHtml(challenger.def)}</div>
            </div>
            <p>Accept this duel to test your companion's mettle?</p>
          </div>
          <div class="tutorial-modal-actions">
            <button class="tutorial-btn-secondary" id="btnDeclineChallenge">DECLINE</button>
            <button class="tutorial-btn-primary" id="btnAcceptChallenge" data-autofocus style="background: linear-gradient(135deg, #ef4444, #b91c1c); color: #fff;">ACCEPT DUEL</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btnDeclineChallenge').addEventListener('click', () => {
      container.innerHTML = '';
      deviceLink.send({ type: 'battle_decline' });
      sound.cancel();
    });

    document.getElementById('btnAcceptChallenge').addEventListener('click', () => {
      container.innerHTML = '';
      deviceLink.send({ type: 'battle_accept', fighter: pet.getBattleStats() });
      sound.victory();
      setScreenMode('battle');
      battleEngine.startBattle(pet.getBattleStats(), challenger, true);
    });

    activateModal(container);
  }

  // P2P PRONG WEBRTC LINK

  return { showProngLinkModal, showIncomingChallengeModal };
}
