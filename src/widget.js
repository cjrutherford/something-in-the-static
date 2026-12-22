// Konfabulator Floating Hardware Desklet, Always-On-Top Document PiP & Android Magnetic Bubble Engine
import { spriteEngine } from './highres_sprites.js';

if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof document.createElement === 'function') {
  import('./ui/popout.css').catch(() => {});
}

export function selectPopoutStrategy({
  hasDocPiP = false,
  hasVideoPiP = false,
  isMobile = false,
  preferVideoPiP = false
} = {}) {
  if (hasDocPiP && !preferVideoPiP) return 'document-pip';
  if ((isMobile || preferVideoPiP) && hasVideoPiP) return 'video-pip';
  if (!isMobile) return 'popup';
  return 'bubble';
}

function detectMobileBrowser() {
  if (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')) {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
    } catch { /* ignore */ }
  }
  return false;
}

function detectVideoPiPSupport() {
  if (typeof document === 'undefined') return false;
  let hasCanvas = false;
  if (typeof HTMLCanvasElement !== 'undefined') {
    hasCanvas = typeof HTMLCanvasElement.prototype?.captureStream === 'function';
  } else if (typeof document.createElement === 'function') {
    try {
      hasCanvas = typeof document.createElement('canvas')?.captureStream === 'function';
    } catch { /* ignore */ }
  }
  if (!hasCanvas) return false;
  const stdPiP = Boolean(
    document.pictureInPictureEnabled &&
    typeof HTMLVideoElement !== 'undefined' &&
    typeof HTMLVideoElement.prototype?.requestPictureInPicture === 'function'
  );
  const safariPiP = Boolean(
    typeof HTMLVideoElement !== 'undefined' &&
    typeof HTMLVideoElement.prototype?.webkitSupportsPresentationMode === 'function' &&
    typeof HTMLVideoElement.prototype?.webkitSetPresentationMode === 'function'
  );
  if (stdPiP || safariPiP) return true;
  if (document.pictureInPictureEnabled && typeof document.createElement === 'function') {
    try {
      const video = document.createElement('video');
      return Boolean(
        typeof video?.requestPictureInPicture === 'function' ||
        typeof video?.webkitSetPresentationMode === 'function'
      );
    } catch { /* ignore */ }
  }
  return false;
}

export const KONFAB_SKINS = [
  {
    id: 'atomic_purple',
    name: 'Atomic Purple Translucent',
    shellBg: 'linear-gradient(145deg, rgba(109, 40, 217, 0.86), rgba(46, 16, 101, 0.92))',
    bezelBorder: '#c084fc',
    accent: '#e879f9'
  },
  {
    id: 'cyber_cyan',
    name: 'Cyber Cyan Frosted Glass',
    shellBg: 'linear-gradient(145deg, rgba(14, 116, 144, 0.86), rgba(8, 47, 73, 0.92))',
    bezelBorder: '#38bdf8',
    accent: '#00f2fe'
  },
  {
    id: 'solar_gold',
    name: 'Solar Flare Gold',
    shellBg: 'linear-gradient(145deg, rgba(180, 83, 9, 0.88), rgba(69, 26, 3, 0.94))',
    bezelBorder: '#fbbf24',
    accent: '#fde047'
  },
  {
    id: 'obsidian_stealth',
    name: 'Matte Obsidian Stealth',
    shellBg: 'linear-gradient(145deg, rgba(30, 41, 59, 0.92), rgba(7, 11, 20, 0.96))',
    bezelBorder: '#64748b',
    accent: '#38bdf8'
  }
];

export const RADIAL_PETAL_ACTIONS = [
  { id: 'feed', icon: '🍖', label: 'FEED', color: '#f97316' },
  { id: 'clean', icon: '🧹', label: 'CLEAN', color: '#10b981' },
  { id: 'train', icon: '🏋️', label: 'DRILL', color: '#38bdf8' },
  { id: 'sleep', icon: '💡', label: 'SLEEP', color: '#a855f7' },
  { id: 'evolve', icon: '🧬', label: 'EVOLVE', color: '#4ade80' },
  { id: 'status', icon: '📊', label: 'STATUS', color: '#fbbf24' }
];

export function computeMagneticEdgeSnap(x, y, viewportW = 390, viewportH = 844, orbSize = 72, margin = 12) {
  const centerX = x + orbSize / 2;
  const side = centerX < viewportW / 2 ? 'left' : 'right';
  const snappedX = side === 'left' ? margin : Math.max(margin, viewportW - orbSize - margin);
  const minY = Math.max(16, margin);
  const maxY = Math.max(minY, viewportH - orbSize - 16);
  const clampedY = Math.min(maxY, Math.max(minY, y));
  return { x: snappedX, y: clampedY, side };
}

export function computeRadialPetalPositions(count = 6, radius = 135) {
  const positions = [];
  for (let i = 0; i < count; i++) {
    const angle = (-Math.PI / 2) + (i * (Math.PI * 2)) / count;
    positions.push({
      index: i,
      angle,
      dx: Math.round(Math.cos(angle) * radius),
      dy: Math.round(Math.sin(angle) * radius)
    });
  }
  return positions;
}

export class WidgetController {
  constructor(options = {}) {
    this.launchOverlay = options.launchOverlay;
    this.onQuickAction = options.onQuickAction || options.onAction || (() => {});
    this.onModeChange = options.onModeChange || (() => {});
    this.onToast = options.onToast || (() => {});
    this.getPet = options.getPet || null;
    this.getSpeech = options.getSpeech || null;
    this.onPopoutStateChange = options.onPopoutStateChange || (() => {});
    this.onPopoutTick = options.onPopoutTick || null;
    this.mode = options.initialMode || 'sanctuary'; // 'sanctuary' | 'konfab' | 'bubble'
    this.skinIndex = 0;
    this.skinId = KONFAB_SKINS[0].id;
    this.scales = [1.0, 1.15, 0.85];
    this.scaleIndex = 0;
    this.scale = 1.0;
    this.locked = false;
    this.radialOpen = true;
    this.bubbleTrayOpen = false;
    this.pipWindow = null;
    this.videoPipSession = null;
    this.deferredInstallPrompt = null;

    this._popoutRafId = null;
    this._popoutIntervalId = null;
    this._popoutToastTimer = null;
    this._cleanupPopout = null;
    this._lastPopoutAnimFrame = -1;
    this._lastPopoutRenderAt = 0;
    this._lastPopoutTickAt = 0;

    // Positions
    this.konfabPos = { x: null, y: null };
    this.bubblePos = { x: 16, y: 180, side: 'right' };

    this.konfabContainer = null;
    this.bubbleContainer = null;
  }

  get isPoppedOut() {
    return Boolean((this.pipWindow && !this.pipWindow.closed) || this.videoPipSession);
  }

  setMode(newMode) {
    if (!['sanctuary', 'konfab', 'bubble'].includes(newMode)) return;
    this.mode = newMode;

    if (typeof document !== 'undefined') {
      document.body.classList.toggle('mode-konfab-widget', newMode === 'konfab');
      document.body.classList.toggle('mode-mobile-bubble', newMode === 'bubble');
      this.syncDOMVisibility();
    }

    this.onModeChange(this.mode);
  }

  cycleSkin() {
    this.skinIndex = (this.skinIndex + 1) % KONFAB_SKINS.length;
    const skin = KONFAB_SKINS[this.skinIndex];
    this.skinId = skin.id;
    this.applySkinToDOM();
    return skin;
  }

  cycleScale() {
    this.scaleIndex = (this.scaleIndex + 1) % this.scales.length;
    this.scale = this.scales[this.scaleIndex];
    if (this.konfabContainer) {
      this.konfabContainer.style.setProperty('--konfab-scale', String(this.scale));
    }
    return this.scale;
  }

  toggleLock() {
    this.locked = !this.locked;
    if (this.konfabContainer) {
      this.konfabContainer.classList.toggle('locked', this.locked);
    }
    return this.locked;
  }

  toggleRadialMenu() {
    this.radialOpen = !this.radialOpen;
    if (this.konfabContainer) {
      this.konfabContainer.classList.toggle('radial-open', this.radialOpen);
      const ring = this.konfabContainer.querySelector('.konfab-radial-ring');
      if (ring) {
        ring.inert = !this.radialOpen;
        ring.setAttribute('aria-hidden', this.radialOpen ? 'false' : 'true');
      }
      const toggle = this.konfabContainer.querySelector('#btnKonfabRadial');
      if (toggle) toggle.setAttribute('aria-expanded', this.radialOpen ? 'true' : 'false');
    }
    return this.radialOpen;
  }

  toggleBubbleTray() {
    this.bubbleTrayOpen = !this.bubbleTrayOpen;
    if (this.bubbleContainer) {
      this.bubbleContainer.classList.toggle('tray-open', this.bubbleTrayOpen);
      const orb = this.bubbleContainer.querySelector('#bubbleOrbCore');
      if (orb) orb.setAttribute('aria-expanded', this.bubbleTrayOpen ? 'true' : 'false');
    }
    return this.bubbleTrayOpen;
  }

  triggerAction(actionId) {
    if (this.pipWindow && !this.pipWindow.closed) {
      if (['status', 'evolve', 'system', 'hw_a', 'hw_b', 'hw_c'].includes(actionId)) {
        try { window.focus?.(); } catch { /* ignore */ }
      }
    }
    this.onQuickAction(actionId);
    if (this.pipWindow && !this.pipWindow.closed && this.getPet) {
      const pet = this.getPet();
      if (pet) {
        const now = Date.now();
        const frame = Math.floor(now / 400) % 2;
        this._lastPopoutAnimFrame = frame;
        this._lastPopoutRenderAt = now;
        this.renderFrame(pet, frame, this.getSpeech?.() || null);
      }
    }
  }

  showPopoutFeedback(message) {
    if (!this.pipWindow || this.pipWindow.closed) return;
    const toastEl =
      this.pipWindow.document?.getElementById?.('konfabPopoutToast') ||
      this.konfabContainer?.querySelector?.('#konfabPopoutToast');
    if (!toastEl) return;

    toastEl.textContent = String(message || '');
    toastEl.classList?.add?.('visible');

    if (this._popoutToastTimer) {
      clearTimeout(this._popoutToastTimer);
      this._popoutToastTimer = null;
    }
    this._popoutToastTimer = setTimeout(() => {
      toastEl.classList?.remove?.('visible');
      this._popoutToastTimer = null;
    }, 3200);
    this._popoutToastTimer?.unref?.();
  }

  applySkinToDOM() {
    if (!this.konfabContainer) return;
    const skin = KONFAB_SKINS[this.skinIndex] || KONFAB_SKINS[0];
    const shell = this.konfabContainer.querySelector('.konfab-hardware-casing');
    if (shell) {
      shell.style.background = skin.shellBg;
      shell.style.borderColor = skin.bezelBorder;
      shell.style.setProperty('--konfab-accent', skin.accent);
    }
  }

  mountDOM(rootElement) {
    if (typeof document === 'undefined' || !rootElement) return;

    // Capture PWA beforeinstallprompt event if fired
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
    });

    // 1. Create Konfabulator Floating Hardware Widget DOM
    const konfab = document.createElement('div');
    konfab.className = 'konfab-widget-root radial-open';
    konfab.id = 'konfabWidgetRoot';
    konfab.style.setProperty('--konfab-scale', String(this.scale));

    const petals = computeRadialPetalPositions(RADIAL_PETAL_ACTIONS.length, 185);

    konfab.innerHTML = `
      <div class="konfab-radial-ring">
        ${RADIAL_PETAL_ACTIONS.map((act, i) => `
          <button
            class="konfab-petal-btn"
            data-widget-act="${act.id}"
            style="--petal-dx: ${petals[i].dx}px; --petal-dy: ${petals[i].dy}px; --petal-color: ${act.color};"
            title="${act.label}"
            aria-label="${act.label}"
          >
            <span class="petal-icon">${act.icon}</span>
            <span class="petal-label">${act.label}</span>
          </button>
        `).join('')}
      </div>

      <div class="konfab-hardware-casing" id="konfabHardwareCasing">
        <div class="konfab-top-bezel" id="konfabDragHandle" title="Drag to move Konfabulator Widget">
          <span class="konfab-model-tag">SIGNAL-DIGIVICE // NEO</span>
          <div class="konfab-micro-controls">
            <button class="konfab-mini-btn" id="btnKonfabSkin" aria-label="Cycle hardware casing skin" title="Cycle Hardware Casing Skin"><span aria-hidden="true">🎨</span></button>
            <button class="konfab-mini-btn" id="btnKonfabScale" aria-label="Cycle desklet size" title="Cycle Desklet Size"><span aria-hidden="true">🔍</span></button>
            <button class="konfab-mini-btn" id="btnKonfabRadial" aria-label="Toggle radial action wheel" aria-expanded="true" title="Toggle Radial Action Wheel"><span aria-hidden="true">💠</span></button>
            <button class="konfab-mini-btn" id="btnKonfabPiP" aria-label="Float always-on-top window" title="Float Always-On-Top Window (Document PiP)"><span aria-hidden="true">📌</span></button>
            <button class="konfab-mini-btn" id="btnKonfabClose" aria-label="Return to fullscreen sanctuary" title="Return to Fullscreen Sanctuary"><span aria-hidden="true">⛶</span></button>
          </div>
        </div>

        <div class="konfab-lcd-viewport">
          <div class="konfab-scanline-overlay"></div>
          <div class="konfab-lcd-header">
            <span id="konfabPetName">SOLAR EGG</span>
            <span id="konfabEpochBadge">2.0h</span>
          </div>
          <canvas id="konfabMiniCanvas" width="160" height="160"></canvas>
          <div class="konfab-speech-ticker" id="konfabSpeechTicker">✨ Attuned to desktop...</div>
        </div>

        <div class="konfab-led-bar">
          <div class="konfab-led-item" title="Satiety"><span class="led-dot led-food"></span><span id="konfabFoodVal">100%</span></div>
          <div class="konfab-led-item" title="Energy"><span class="led-dot led-nrg"></span><span id="konfabNrgVal">100%</span></div>
          <div class="konfab-led-item" title="Happiness"><span class="led-dot led-hap"></span><span id="konfabHapVal">100%</span></div>
          <div class="konfab-led-item" title="Evolution Progress"><span class="led-dot led-evo"></span><span id="konfabEvoVal">0%</span></div>
        </div>

        <div id="konfabPopoutToast" class="konfab-popout-toast" role="status" aria-live="polite"></div>

        <div id="konfabPopoutCareBar" class="konfab-popout-care-bar" aria-label="Pop-out quick care">
          <button class="konfab-popout-btn" id="btnPopoutPrimaryCare" data-popout-act="feed" type="button" title="Feed companion">🍖 FEED</button>
          <button class="konfab-popout-btn" data-popout-act="clean" type="button" title="Clean habitat">🧹 CLEAN</button>
          <button class="konfab-popout-btn" data-popout-act="train" type="button" title="Quick drill">🏋️ DRILL</button>
          <button class="konfab-popout-btn" data-popout-act="sleep" type="button" title="Toggle sleep">💤 SLEEP</button>
          <button class="konfab-popout-btn" data-popout-act="pet_tap" type="button" title="Pet companion">💖 PET</button>
        </div>

        <div class="konfab-triad-deck">
          <button class="konfab-hw-btn hw-a" data-hw-btn="a" title="Button A (Cycle / Status)">A</button>
          <button class="konfab-hw-btn hw-b" data-hw-btn="b" title="Button B (Confirm / Evolve)">B</button>
          <button class="konfab-hw-btn hw-c" data-hw-btn="c" title="Button C (System / Back)">C</button>
        </div>
      </div>
    `;

    rootElement.appendChild(konfab);
    this.konfabContainer = konfab;
    konfab.classList.toggle('radial-open', this.radialOpen);
    const initialRing = konfab.querySelector('.konfab-radial-ring');
    if (initialRing) {
      initialRing.inert = !this.radialOpen;
      initialRing.setAttribute('aria-hidden', this.radialOpen ? 'false' : 'true');
    }
    this.applySkinToDOM();

    // 2. Create Mobile / Android Floating Bubble Orb DOM
    const bubble = document.createElement('div');
    bubble.className = 'mobile-bubble-root side-right';
    bubble.id = 'mobileBubbleRoot';
    this.bubblePos = computeMagneticEdgeSnap(window.innerWidth - 88, 170, window.innerWidth, window.innerHeight, 72, 12);
    bubble.style.left = `${this.bubblePos.x}px`;
    bubble.style.top = `${this.bubblePos.y}px`;

    bubble.innerHTML = `
      <div class="bubble-orb-Core" id="bubbleOrbCore" role="button" tabindex="0" aria-label="Toggle companion quick care tray" aria-expanded="false" aria-controls="bubbleQuickTray" title="Drag to snap to screen edge, tap for quick care">
        <svg class="bubble-progress-svg" viewBox="0 0 80 80">
          <circle class="bubble-ring-bg" cx="40" cy="40" r="35"></circle>
          <circle class="bubble-ring-evo" id="bubbleRingEvo" cx="40" cy="40" r="35" stroke-dasharray="220" stroke-dashoffset="110"></circle>
        </svg>
        <canvas id="bubbleMiniCanvas" width="64" height="64"></canvas>
        <span class="bubble-alert-dot" id="bubbleAlertDot" style="display: none;">!</span>
      </div>

      <div class="bubble-quick-tray" id="bubbleQuickTray">
        <div class="bubble-tray-header">
          <span id="bubbleTrayTitle">COMPANION</span>
          <span id="bubbleTrayVitals">🍖100% ⚡100%</span>
        </div>
        <div class="bubble-tray-actions">
          <button class="bubble-act-btn" data-bubble-act="feed" aria-label="Feed meat" title="Feed Meat"><span aria-hidden="true">🍖</span></button>
          <button class="bubble-act-btn" data-bubble-act="clean" aria-label="Clean habitat" title="Clean Habitat"><span aria-hidden="true">🧹</span></button>
          <button class="bubble-act-btn" data-bubble-act="train" aria-label="Quick drill" title="Quick Drill"><span aria-hidden="true">🏋️</span></button>
          <button class="bubble-act-btn" data-bubble-act="sleep" aria-label="Toggle sleep" title="Toggle Sleep"><span aria-hidden="true">💡</span></button>
          <button class="bubble-act-btn" data-bubble-act="evolve" aria-label="Open evolution tree" title="Evolution Tree"><span aria-hidden="true">🧬</span></button>
          <button class="bubble-act-btn expand-btn" data-bubble-act="expand" aria-label="Expand full sanctuary" title="Expand Full Sanctuary"><span aria-hidden="true">⛶</span></button>
        </div>
      </div>
    `;

    rootElement.appendChild(bubble);
    this.bubbleContainer = bubble;

    this.bindInteractions();
    this.syncDOMVisibility();
  }

  syncDOMVisibility() {
    if (this.konfabContainer) {
      this.konfabContainer.style.display = this.mode === 'konfab' || (this.pipWindow && !this.pipWindow.closed) ? 'flex' : 'none';
    }
    if (this.bubbleContainer) {
      this.bubbleContainer.style.display = this.mode === 'bubble' ? 'flex' : 'none';
    }
  }

  bindInteractions() {
    if (!this.konfabContainer || !this.bubbleContainer) return;

    // Konfabulator micro-controls
    this.konfabContainer.querySelector('#btnKonfabSkin')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const s = this.cycleSkin();
      this.onToast(`🎨 Hardware Skin: ${s.name}`);
    });

    this.konfabContainer.querySelector('#btnKonfabScale')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const sc = this.cycleScale();
      this.onToast(`🔍 Desklet Scale: ${Math.round(sc * 100)}%`);
    });

    this.konfabContainer.querySelector('#btnKonfabRadial')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleRadialMenu();
    });

    this.konfabContainer.querySelector('#btnKonfabPiP')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.launchAlwaysOnTopWidget();
    });

    this.konfabContainer.querySelector('#btnKonfabClose')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.pipWindow) {
        try { window.focus?.(); } catch { /* ignore */ }
        this.pipWindow.close();
      } else {
        this.setMode('sanctuary');
      }
    });

    this.konfabContainer.querySelectorAll('[data-widget-act]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.triggerAction(btn.getAttribute('data-widget-act'));
      });
    });

    this.konfabContainer.querySelectorAll('[data-popout-act]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        let act = btn.getAttribute('data-popout-act');
        if (btn.id === 'btnPopoutPrimaryCare' && this.getPet?.()?.species?.stageLevel === 0) {
          act = 'pet_tap';
        }
        if (act) this.triggerAction(act);
      });
    });

    this.konfabContainer.querySelectorAll('[data-hw-btn]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.triggerAction(`hw_${btn.getAttribute('data-hw-btn')}`);
      });
    });

    // Tap on mini-canvas pets/warms the creature
    this.konfabContainer.querySelector('#konfabMiniCanvas')?.addEventListener('click', () => {
      this.triggerAction('pet_tap');
    });

    // Dragging the Konfabulator casing
    const dragHandle = this.konfabContainer.querySelector('#konfabDragHandle');
    let isDraggingKonfab = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    const startKonfabDrag = (clientX, clientY) => {
      if (this.locked || this.pipWindow) return;
      isDraggingKonfab = true;
      const rect = this.konfabContainer.getBoundingClientRect();
      dragOffsetX = clientX - rect.left;
      dragOffsetY = clientY - rect.top;
      this.konfabContainer.style.transform = 'none';
      this.konfabContainer.style.left = `${rect.left}px`;
      this.konfabContainer.style.top = `${rect.top}px`;
    };

    const moveKonfabDrag = (clientX, clientY) => {
      if (!isDraggingKonfab) return;
      const nx = Math.max(10, Math.min(window.innerWidth - 260, clientX - dragOffsetX));
      const ny = Math.max(10, Math.min(window.innerHeight - 300, clientY - dragOffsetY));
      this.konfabContainer.style.left = `${nx}px`;
      this.konfabContainer.style.top = `${ny}px`;
    };

    dragHandle?.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      startKonfabDrag(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', (e) => moveKonfabDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', () => { isDraggingKonfab = false; });

    dragHandle?.addEventListener('touchstart', (e) => {
      if (e.target.closest('button') || !e.touches[0]) return;
      startKonfabDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (isDraggingKonfab && e.touches[0]) {
        moveKonfabDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });
    window.addEventListener('touchend', () => { isDraggingKonfab = false; });

    // Mobile Bubble Dragging & Magnetic Edge Snapping
    const orbCore = this.bubbleContainer.querySelector('#bubbleOrbCore');
    let isDraggingBubble = false;
    let bubbleMovedDist = 0;
    let bStartX = 0;
    let bStartY = 0;

    const startBubbleDrag = (clientX, clientY) => {
      isDraggingBubble = true;
      bubbleMovedDist = 0;
      bStartX = clientX - this.bubblePos.x;
      bStartY = clientY - this.bubblePos.y;
      this.bubbleContainer.classList.add('dragging');
    };

    const moveBubbleDrag = (clientX, clientY) => {
      if (!isDraggingBubble) return;
      const nx = clientX - bStartX;
      const ny = clientY - bStartY;
      bubbleMovedDist += Math.hypot(nx - this.bubblePos.x, ny - this.bubblePos.y);
      this.bubblePos.x = nx;
      this.bubblePos.y = ny;
      this.bubbleContainer.style.left = `${nx}px`;
      this.bubbleContainer.style.top = `${ny}px`;
    };

    const endBubbleDrag = () => {
      if (!isDraggingBubble) return;
      isDraggingBubble = false;
      this.bubbleContainer.classList.remove('dragging');
      const snapped = computeMagneticEdgeSnap(
        this.bubblePos.x,
        this.bubblePos.y,
        window.innerWidth,
        window.innerHeight,
        72,
        12
      );
      this.bubblePos = snapped;
      this.bubbleContainer.style.left = `${snapped.x}px`;
      this.bubbleContainer.style.top = `${snapped.y}px`;
      this.bubbleContainer.classList.toggle('side-left', snapped.side === 'left');
      this.bubbleContainer.classList.toggle('side-right', snapped.side === 'right');

      if (bubbleMovedDist < 12) {
        this.toggleBubbleTray();
      }
    };

    orbCore?.addEventListener('mousedown', (e) => startBubbleDrag(e.clientX, e.clientY));
    orbCore?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.toggleBubbleTray();
      }
    });
    window.addEventListener('mousemove', (e) => moveBubbleDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', endBubbleDrag);

    orbCore?.addEventListener('touchstart', (e) => {
      if (e.touches[0]) startBubbleDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (isDraggingBubble && e.touches[0]) moveBubbleDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchend', endBubbleDrag);

    this.bubbleContainer.querySelectorAll('[data-bubble-act]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.getAttribute('data-bubble-act');
        if (act === 'expand') {
          this.setMode('sanctuary');
        } else {
          this.triggerAction(act);
        }
      });
    });
  }

  // Render live monster sprite & telemetry into Konfabulator LCD & Mobile Bubble Orb
  renderFrame(pet, animFrame = 0, speechObj = null) {
    if (this.pipWindow?.closed) this._cleanupPopout?.();
    if (!pet || typeof document === 'undefined') return;

    const elem = pet.species?.element || 'FIRE';
    const spriteCanvas = spriteEngine.getSprite(pet.speciesId, animFrame, elem);
    const forecast = pet.getEvolutionForecast ? pet.getEvolutionForecast() : { epochProgressPct: 0, remainingText: '' };
    const sat = Math.round(pet.satiety);
    const nrg = Math.round(pet.energy);
    const hap = Math.round(pet.happiness);
    const evoPct = forecast.epochProgressPct || 0;

    // 1. Update Konfabulator LCD if active or in PiP
    if (this.mode === 'konfab' || this.pipWindow) {
      const docRef = this.pipWindow ? this.pipWindow.document : document;
      const miniCanvas = docRef?.getElementById?.('konfabMiniCanvas');
      if (miniCanvas) {
        const ctx = miniCanvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);

        // Retro backlit LCD grid background
        ctx.fillStyle = '#09131c';
        ctx.fillRect(0, 0, miniCanvas.width, miniCanvas.height);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        for (let x = 0; x < miniCanvas.width; x += 16) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, miniCanvas.height); ctx.stroke();
        }
        for (let y = 0; y < miniCanvas.height; y += 16) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(miniCanvas.width, y); ctx.stroke();
        }

        const bobY = animFrame === 1 ? -4 : 0;
        ctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, 24, 22 + bobY, 112, 112);
      }

      const nameEl = docRef?.getElementById?.('konfabPetName');
      const epochEl = docRef?.getElementById?.('konfabEpochBadge');
      const speechEl = docRef?.getElementById?.('konfabSpeechTicker');
      const foodEl = docRef?.getElementById?.('konfabFoodVal');
      const nrgEl = docRef?.getElementById?.('konfabNrgVal');
      const hapEl = docRef?.getElementById?.('konfabHapVal');
      const evoEl = docRef?.getElementById?.('konfabEvoVal');
      const primaryBtn = docRef?.getElementById?.('btnPopoutPrimaryCare');

      if (nameEl) nameEl.textContent = `${pet.name} (${pet.species.name})`;
      if (epochEl) epochEl.textContent = forecast.remainingText || 'MAX';
      if (speechEl && speechObj) speechEl.textContent = `${speechObj.icon} ${speechObj.text}`;
      if (foodEl) foodEl.textContent = `${sat}%`;
      if (nrgEl) nrgEl.textContent = `${nrg}%`;
      if (hapEl) hapEl.textContent = `${hap}%`;
      if (evoEl) evoEl.textContent = `${evoPct}%`;
      if (primaryBtn) {
        const isEgg = pet.species?.stageLevel === 0;
        primaryBtn.textContent = isEgg ? '🔥 WARM' : '🍖 FEED';
        primaryBtn.setAttribute?.('data-popout-act', isEgg ? 'pet_tap' : 'feed');
        primaryBtn.title = isEgg ? 'Warm egg' : 'Feed companion';
      }
    }

    // 2. Update Mobile Bubble Orb if active
    if (this.mode === 'bubble' && this.bubbleContainer) {
      const bCanvas = document.getElementById('bubbleMiniCanvas');
      if (bCanvas) {
        const bctx = bCanvas.getContext('2d');
        bctx.imageSmoothingEnabled = false;
        bctx.clearRect(0, 0, 64, 64);
        bctx.drawImage(spriteCanvas, 0, 0, spriteCanvas.width, spriteCanvas.height, 6, 6 + (animFrame === 1 ? -2 : 0), 52, 52);
      }

      const ringEvo = document.getElementById('bubbleRingEvo');
      if (ringEvo) {
        const circumference = 220;
        const offset = circumference - (evoPct / 100) * circumference;
        ringEvo.style.strokeDashoffset = String(offset);
      }

      const alertDot = document.getElementById('bubbleAlertDot');
      if (alertDot) {
        alertDot.style.display = (pet.needsAttention || pet.evolutionReady) ? 'inline-block' : 'none';
      }

      const trayTitle = document.getElementById('bubbleTrayTitle');
      const trayVitals = document.getElementById('bubbleTrayVitals');
      if (trayTitle) trayTitle.textContent = `${pet.name} • ${forecast.remainingText}`;
      if (trayVitals) trayVitals.textContent = `🍖${sat}% ⚡${nrg}% 💖${hap}%`;
    }
  }

  _stopPopoutLoop(pipWin = this.pipWindow) {
    if (this._popoutRafId !== null) {
      try {
        (pipWin?.cancelAnimationFrame || globalThis.cancelAnimationFrame)?.(this._popoutRafId);
      } catch { /* ignore */ }
      this._popoutRafId = null;
    }
    if (this._popoutIntervalId !== null) {
      clearInterval(this._popoutIntervalId);
      this._popoutIntervalId = null;
    }
  }

  _startPopoutLoop(pipWin, cleanup) {
    this._stopPopoutLoop(pipWin);
    this._lastPopoutAnimFrame = -1;
    this._lastPopoutRenderAt = 0;
    this._lastPopoutTickAt = Date.now();

    const step = (forceRender = false) => {
      if (this.pipWindow !== pipWin) return false;
      if (pipWin.closed) {
        cleanup();
        return false;
      }

      const now = Date.now();
      if (typeof document !== 'undefined' && document.hidden && this.onPopoutTick && (now - this._lastPopoutTickAt >= 15000)) {
        this._lastPopoutTickAt = now;
        try { this.onPopoutTick(); } catch { /* ignore */ }
      }

      if (this.getPet) {
        const frame = Math.floor(now / 400) % 2;
        if (forceRender || frame !== this._lastPopoutAnimFrame || (now - this._lastPopoutRenderAt >= 250)) {
          this._lastPopoutAnimFrame = frame;
          this._lastPopoutRenderAt = now;
          const pet = this.getPet();
          if (pet) {
            this.renderFrame(pet, frame, this.getSpeech?.() || null);
          }
        }
      }
      return true;
    };

    step(true);

    if (typeof pipWin.requestAnimationFrame === 'function') {
      const rafTick = () => {
        this._popoutRafId = null;
        if (!step(false)) return;
        if (this.pipWindow === pipWin && !pipWin.closed) {
          this._popoutRafId = pipWin.requestAnimationFrame(rafTick);
        }
      };
      this._popoutRafId = pipWin.requestAnimationFrame(rafTick);
    } else {
      this._popoutIntervalId = setInterval(() => {
        step(false);
      }, 400);
      this._popoutIntervalId?.unref?.();
    }
  }

  async _launchVideoPiPFallback() {
    try {
      const mod = await import('./popout_video_pip.js');
      const session = await mod.launchVideoPiP({
        getPet: () => this.getPet?.() || null,
        getSpeech: () => this.getSpeech?.() || null,
        getSprite: (pet, frame) => {
          if (!pet) return null;
          return spriteEngine.getSprite(pet.speciesId, frame, pet.species?.element || 'FIRE');
        },
        onCare: (action) => this.triggerAction(action),
        onStateChange: (active) => {
          if (!active) this.videoPipSession = null;
          this.onPopoutStateChange(active);
        },
        onToast: (msg) => this.onToast(msg)
      });
      if (session) {
        this.videoPipSession = session;
        this.onPopoutStateChange(true);
        this.onToast('Always-on-top Picture-in-Picture opened.');
        return { method: 'video-pip' };
      }
    } catch { /* Fall back gracefully when Video PiP cannot open. */ }
    return null;
  }

  // Share the desklet with Document PiP, lazy Video PiP, or an ordinary browser window.
  async launchAlwaysOnTopWidget({ preferVideoPiP = false } = {}) {
    if (this.launchOverlay) return this.launchOverlay();
    if (typeof window === 'undefined') return false;

    if (this.pipWindow?.closed) this._cleanupPopout?.();

    if (this.pipWindow) {
      this.pipWindow.close();
      if (this.pipWindow?.closed) this._cleanupPopout?.();
      return { method: 'closed' };
    }

    if (this.videoPipSession) {
      const session = this.videoPipSession;
      this.videoPipSession = null;
      await session.close();
      return { method: 'closed' };
    }

    const hasDocPiP = Boolean(window.documentPictureInPicture?.requestWindow);
    const hasVideoPiP = detectVideoPiPSupport();
    const isMobile = detectMobileBrowser();
    const strategy = selectPopoutStrategy({ hasDocPiP, hasVideoPiP, isMobile, preferVideoPiP });

    if (strategy === 'bubble') {
      this.setMode('bubble');
      this.onToast('Floating bubble enabled.');
      return { method: 'bubble' };
    }

    if (strategy === 'video-pip') {
      const videoRes = await this._launchVideoPiPFallback();
      if (videoRes) return videoRes;
      if (isMobile) {
        this.setMode('bubble');
        this.onToast('Floating bubble enabled.');
        return { method: 'bubble' };
      }
    }

    let pipWin = null;
    let method = 'popup';
    if (strategy === 'document-pip' && hasDocPiP) {
      try {
        pipWin = await window.documentPictureInPicture.requestWindow({
          width: 320,
          height: 470,
          disallowReturnToOpener: false
        });
        if (pipWin) method = 'document-pip';
      } catch { /* Windows without PiP can use an ordinary pop-out. */ }
    }

    // Move the live controls, never boot a second simulation against the save.
    if (!pipWin) {
      pipWin = window.open('about:blank', '_blank', 'popup,width=340,height=490');
      method = 'popup';
    }

    if (!pipWin) {
      if (hasVideoPiP) {
        const videoRes = await this._launchVideoPiPFallback();
        if (videoRes) return videoRes;
      }
      this.onToast('Pop-out blocked. Allow pop-ups or use the in-game desklet.');
      return { method: 'blocked' };
    }

    this.pipWindow = pipWin;
    if (pipWin.document) pipWin.document.title = 'Companion';

    const docCreator = typeof pipWin.document?.createElement === 'function' ? pipWin.document : document;
    if (document.baseURI && pipWin.document?.head && typeof docCreator?.createElement === 'function') {
      const baseEl = docCreator.createElement('base');
      baseEl.href = document.baseURI;
      pipWin.document.head.appendChild(baseEl);
    }

    // Copy all stylesheets into the borderless PiP window
    if (pipWin.document?.head && document.styleSheets) {
      [...document.styleSheets].forEach((styleSheet) => {
        try {
          const cssRules = [...styleSheet.cssRules].map((r) => r.cssText).join('');
          const style = docCreator.createElement('style');
          style.textContent = cssRules;
          pipWin.document.head.appendChild(style);
        } catch {
          if (styleSheet.href) {
            const link = docCreator.createElement('link');
            link.rel = 'stylesheet';
            link.href = styleSheet.href;
            pipWin.document.head.appendChild(link);
          }
        }
      });
    }

    if (pipWin.document?.body?.style) {
      pipWin.document.body.style.background = '#07090e';
      pipWin.document.body.style.margin = '0';
      pipWin.document.body.style.display = 'flex';
      pipWin.document.body.style.alignItems = 'center';
      pipWin.document.body.style.justifyContent = 'center';
      pipWin.document.body.style.overflow = 'hidden';
      pipWin.document.body.style.minHeight = '100vh';
    }

    const casing = this.konfabContainer;
    const position = casing.style.cssText;
    const wasRadialOpen = this.radialOpen;
    this.setMode('sanctuary');
    this.radialOpen = false;
    casing.classList?.remove?.('radial-open');
    casing.classList?.add?.('popout-mode');

    const ring = casing.querySelector?.('.konfab-radial-ring');
    if (ring) {
      ring.inert = true;
      ring.setAttribute?.('aria-hidden', 'true');
    }
    const radialToggle = casing.querySelector?.('#btnKonfabRadial');
    if (radialToggle) radialToggle.setAttribute?.('aria-expanded', 'false');

    Object.assign(casing.style, { display: 'flex', left: '', top: '', transform: '' });
    pipWin.document.body.appendChild(casing);

    let cleaned = false;
    const close = () => {
      try { pipWin.close(); } catch { /* ignore */ }
    };
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      window.removeEventListener('pagehide', close);
      pipWin.removeEventListener?.('pagehide', cleanup);
      pipWin.removeEventListener?.('unload', cleanup);
      this._stopPopoutLoop(pipWin);
      if (this._popoutToastTimer) {
        clearTimeout(this._popoutToastTimer);
        this._popoutToastTimer = null;
      }
      if (this.pipWindow === pipWin) this.pipWindow = null;
      if (this._cleanupPopout === cleanup) this._cleanupPopout = null;

      const toastEl = casing.querySelector?.('#konfabPopoutToast');
      toastEl?.classList?.remove?.('visible');
      casing.classList?.remove?.('popout-mode');
      this.radialOpen = wasRadialOpen;
      if (wasRadialOpen) casing.classList?.add?.('radial-open');
      else casing.classList?.remove?.('radial-open');
      if (ring) {
        ring.inert = !wasRadialOpen;
        ring.setAttribute?.('aria-hidden', wasRadialOpen ? 'false' : 'true');
      }
      if (radialToggle) radialToggle.setAttribute?.('aria-expanded', wasRadialOpen ? 'true' : 'false');

      document.getElementById('app')?.appendChild(casing);
      casing.style.cssText = position;
      this.syncDOMVisibility();
      this.onPopoutStateChange(false);
    };

    this._cleanupPopout = cleanup;
    window.addEventListener('pagehide', close, { once: true });
    pipWin.addEventListener('pagehide', cleanup, { once: true });
    pipWin.addEventListener('unload', cleanup, { once: true });

    this._startPopoutLoop(pipWin, cleanup);
    this.onPopoutStateChange(true);
    this.onToast(method === 'popup' ? 'Companion window opened.' : 'Floating desklet opened.');
    return { method };
  }

  async promptInstallPWA() {
    if (this.deferredInstallPrompt) {
      this.deferredInstallPrompt.prompt();
      const choice = await this.deferredInstallPrompt.userChoice;
      this.deferredInstallPrompt = null;
      return choice.outcome === 'accepted';
    }
    return false;
  }
}
