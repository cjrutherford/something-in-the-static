import './style.css';
import confetti from 'canvas-confetti';
import { Pet } from './pet.js';
import { LCDRenderer } from './renderer.js';
import { spriteEngine } from './highres_sprites.js';
import { sound } from './sound.js';
import { BattleEngine, NPC_CHALLENGERS } from './battle.js';
import { DeviceLink } from './link.js';
import { ALL_SPECIES, EGGS } from './creatures.js';
import {
  autoSave,
  loadSavedPet,
  getKeyMap,
  saveKeyMap,
  getSanctuaryPets,
  saveSanctuaryPets,
  getActiveSlotIndex,
  setActiveSlotIndex,
  serializePet,
  getTutorialSeen,
  setTutorialSeen,
  exportSaveBackup,
  importSaveBackup
} from './storage.js';
import { ExpeditionEngine, EXPEDITION_ZONES } from './adventure.js';
import { boutique, SHELL_THEMES, SCREEN_SHADERS, HABITAT_BIOMES } from './boutique.js';
import { CompanionTelemetry, getContextualSpeech } from './telemetry.js';
import { WidgetController, KONFAB_SKINS } from './widget.js';

// Check URL parameters for startup mode (`?mode=konfab`, `?mode=bubble`, or `?popout=minimal`)
const urlParams = new URLSearchParams(window.location.search);
const startupModeParam = urlParams.get('mode');
const initialCareParam = urlParams.get('care');
const isMinimalPopout = urlParams.get('popout') === 'minimal';
if (isMinimalPopout) {
  document.body.classList.add('minimal-popout');
}

// Track deferred PWA installation prompt for borderless desktop widget install
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

// User-configurable Keymap
let userKeyMap = getKeyMap();

// Multi-Pet Sanctuary Management
let sanctuaryList = getSanctuaryPets();
let activeSlot = getActiveSlotIndex();

if (!sanctuaryList || sanctuaryList.length === 0) {
  const initial = loadSavedPet();
  sanctuaryList = [initial || serializePet(new Pet())];
  saveSanctuaryPets(sanctuaryList);
}

if (activeSlot >= sanctuaryList.length) {
  activeSlot = 0;
  setActiveSlotIndex(0);
}

let pet = new Pet(sanctuaryList[activeSlot]);
window.pet = pet;
boutique.applyActiveCosmetics();

// Setup Fullscreen Stage DOM with Streamlined 2-Bar HUD, Glassmorphic DOM Panel Drawer, Habitat Companion Card & 6-Button Action Dock
const app = document.querySelector('#app');
app.innerHTML = `
<div class="fullscreen-stage">
  <canvas id="lcdCanvas"></canvas>
</div>

<div class="hud-layer">
  <!-- COMPACT TOP STATUS & SANCTUARY HEADER -->
  <header class="hud-top-bar">
    <div class="top-bar-meta-row">
      <div class="brand-badge">
        <span class="brand-title">AETHERIA</span>
        <span class="brand-tag">V-PET NEO</span>
      </div>

      <!-- PET SLOTS TABS -->
      <div class="pet-slots-bar" id="petSlotsBar"></div>

      <div class="top-right-deck">
        <button class="action-pill-btn" id="btnKonfabMode" title="Switch to Draggable Konfabulator Hardware Desklet" style="border-color: rgba(56, 189, 248, 0.55); color: #38bdf8;">📟 KONFAB WIDGET</button>
        <button class="action-pill-btn" id="btnBubbleMode" title="Switch to Magnetic Edge-Snapping Mobile Bubble Orb" style="border-color: rgba(168, 85, 247, 0.55); color: #e9d5ff;">🫧 BUBBLE ORB</button>
        <button class="action-pill-btn" id="btnFloatOnTop" title="Pop Out Always-On-Top Frameless OS Companion Window (Document PiP)" style="border-color: rgba(16, 185, 129, 0.55); color: #6ee7b7;">📌 FLOAT ON TOP</button>
        <button class="action-pill-btn" id="btnWidgetHub" title="Borderless Desktop App & Android Floating Bubble Setup">📲 ANDROID / APP</button>
        <div class="action-pill-btn" id="prongPort" title="Tap to Link Prongs via WebRTC">🔗 PRONG</div>
        <button class="sfx-toggle-btn" id="soundToggle" title="Toggle Sound FX">🔊 SFX</button>
        <button class="sfx-toggle-btn" id="bgmToggle" title="Toggle Procedural 8-bit Ambient BGM">🎵 BGM: OFF</button>
      </div>
    </div>

    <!-- LIVE VITALS, HOST TELEMETRY & EPOCH TRAJECTORY STRIP -->
    <div class="live-vitals-strip" id="liveVitalsStrip"></div>
  </header>

  <!-- ORGANIC HABITAT COMPANION CARD & LIVE SPEECH BUBBLE -->
  <div class="habitat-companion-card" id="habitatCompanionCard">
    <div class="companion-nameplate-pill" id="companionNameplatePill">
      <span id="companionNameText">${pet.name}</span>
      <span class="stage-chip" id="companionStageChip">${pet.species.stage}</span>
    </div>
    <div class="companion-speech-bubble" id="companionSpeechBubble">
      ✨ Synchronizing with your device telemetry...
    </div>
  </div>

  <!-- CRISP HTML/CSS GLASSMORPHIC DRAWER PANEL (CARE, TRAIN, EXPLORE, EVOLVE, STATUS, SYSTEM) -->
  <section class="hud-panel-drawer" id="hudPanelDrawer" aria-live="polite"></section>

  <!-- STREAMLINED 6-BUTTON BOTTOM DOCK & CONTROLLER TRIAD -->
  <footer class="hud-bottom-controls">
    <div class="hud-dock-wrapper">
      <div class="hud-dock" id="mainActionDock">
        <button class="dock-btn" data-act="ic-care" id="dockBtnCare" title="Meals, Hygiene, Sleep & Medicine">
          <span class="icon">🍖</span>
          <span class="label">CARE</span>
          <span class="dock-badge" id="badgeCare" style="display: none;">!</span>
        </button>
        <button class="dock-btn" data-act="ic-train" id="dockBtnTrain" title="Stage Bonding, Power Drills, Target Toss & Relic Forge">
          <span class="icon">🥊</span>
          <span class="label">TRAIN</span>
        </button>
        <button class="dock-btn" data-act="ic-explore" id="dockBtnExplore" title="Rogue-lite Dungeons, Colosseum Arena & P2P Duels">
          <span class="icon">🧭</span>
          <span class="label">EXPLORE</span>
        </button>
        <button class="dock-btn" data-act="ic-evolve" id="dockBtnEvolve" title="Interactive Evolution Tree & Live Trajectory Forecast">
          <span class="icon">🧬</span>
          <span class="label">EVOLVE</span>
          <span class="dock-badge badge-evo" id="badgeEvolve" style="display: none;">READY</span>
        </button>
        <button class="dock-btn" data-act="ic-status" id="dockBtnStatus" title="Visual RPG Attributes, Care Record & Stage Bounties">
          <span class="icon">📊</span>
          <span class="label">STATUS</span>
        </button>
        <button class="dock-btn" data-act="ic-system" id="dockBtnSystem" title="Aether-Codex, Boutique, Sanctuary, Keymap & Backups">
          <span class="icon">⚙️</span>
          <span class="label">SYSTEM</span>
        </button>
      </div>
    </div>

    <div class="bottom-meta-row">
      <div class="prompt-hint" id="statusHint" title="Click to launch current stage bonding activity" style="cursor: pointer;">
        ⏳ Synchronizing Aetheria habitat...
      </div>

      <div class="controller-triad">
        <button class="control-btn btn-a" id="btn-a" title="Key mapped to: ${userKeyMap.btnA}">A<span class="sub-key" id="subKeyA">${userKeyMap.btnA.toUpperCase()}</span></button>
        <button class="control-btn btn-b" id="btn-b" title="Key mapped to: ${userKeyMap.btnB === ' ' ? 'SPACE' : userKeyMap.btnB}">B<span class="sub-key" id="subKeyB">${userKeyMap.btnB === ' ' ? 'SPC' : userKeyMap.btnB.toUpperCase()}</span></button>
        <button class="control-btn btn-c" id="btn-c" title="Key mapped to: ${userKeyMap.btnC}">C<span class="sub-key" id="subKeyC">${userKeyMap.btnC === 'Escape' ? 'ESC' : userKeyMap.btnC.toUpperCase()}</span></button>
      </div>
    </div>
  </footer>
</div>

<!-- TUTORIAL DIALOG CONTAINER -->
<div id="tutorialContainer"></div>

<!-- IN-GAME P2P PRONG & WIDGET HUB MODAL CONTAINERS -->
<div id="prongModalContainer"></div>
<div id="challengeModalContainer"></div>
<div id="widgetHubModalContainer"></div>

<!-- IN-GAME NOTIFICATION TOAST & CONFIRM MODALS -->
<div class="hud-toast-banner" id="hudToast"></div>
<div id="confirmModalContainer"></div>
`;

const canvas = document.getElementById('lcdCanvas');
const renderer = new LCDRenderer(canvas);

// Initialize Ambient Living Telemetry (Host Battery, Network, Circadian Symbiosis)
const telemetry = new CompanionTelemetry({
  onUpdate: () => {
    updateCompanionCard();
    updateLiveBars();
  }
});
telemetry.init();

// Initialize Konfabulator Desklet + Magnetic Mobile Bubble Controller
const widgetCtrl = new WidgetController({
  getPet: () => pet,
  getTelemetry: () => telemetry.snapshot,
  onAction: (actionId) => handleWidgetCareAction(actionId),
  onModeChange: (newMode) => {
    sound.switchClick('heavy');
    if (newMode === 'konfab') {
      showToast('📟 Konfabulator Desklet Active! Drag casing, click monster for Radial Wheel, or cycle skins.');
    } else if (newMode === 'bubble') {
      showToast('🫧 Magnetic Companion Bubble Active! Drag orb to screen edges or tap to expand care tray.');
    } else {
      showToast('🏛️ Full Sanctuary View Restored.');
      setTimeout(handleResize, 40);
    }
  }
});
widgetCtrl.mountDOM(app);

// Apply startup URL mode (`?mode=konfab` or `?mode=bubble`)
if (startupModeParam === 'konfab' || startupModeParam === 'bubble') {
  widgetCtrl.setMode(startupModeParam);
}

// UI Modes & Interactive View State
let screenMode = 'room';
let menuIndex = 0;
let menuOptions = [];
let selectedCodexSpecies = null;
let selectedCodexDiscovered = false;
let returnToScreenMode = 'room';
let selectedBranchIdx = 0;
let statusTab = 0;
let hubIndex = 0;
let ceremonyState = {
  active: false,
  progress: 0,
  startTime: 0,
  duration: 3200,
  confettiFired: false,
  fromSpecies: null,
  toSpecies: null,
  statGains: null,
  isPenalty: false
};

// Cache data URLs for crisp pixel-art sprite thumbnails in DOM panels
const spriteThumbCache = {};
function getSpriteDataUrl(speciesId, element = 'FIRE') {
  const key = `${speciesId}_${element}`;
  if (!spriteThumbCache[key]) {
    try {
      const c = spriteEngine.getSprite(speciesId, 0, element);
      spriteThumbCache[key] = c.toDataURL();
    } catch {
      spriteThumbCache[key] = '';
    }
  }
  return spriteThumbCache[key];
}

function updateCompanionCard() {
  const card = document.getElementById('habitatCompanionCard');
  const nameEl = document.getElementById('companionNameText');
  const stageEl = document.getElementById('companionStageChip');
  const speechEl = document.getElementById('companionSpeechBubble');
  if (!card) return;

  // Hide floating companion card when a full-screen mini-game or DOM drawer is open
  const showCard = screenMode === 'room' && widgetCtrl.mode === 'sanctuary';
  card.style.display = showCard ? 'flex' : 'none';

  const speechObj = getContextualSpeech(pet, telemetry.snapshot);
  if (nameEl) nameEl.textContent = `${pet.name} (${pet.species.name})`;
  if (stageEl) stageEl.textContent = `${pet.species.stage} • ${speechObj.env.circadianLabel}`;
  if (speechEl) {
    speechEl.textContent = speechObj.line;
    speechEl.classList.toggle('urgent', Boolean(speechObj.urgent));
  }
}

function handleWidgetCareAction(actionId) {
  if (actionId === 'feed_meat') {
    if (pet.species.stageLevel === 0) {
      pet.warmEgg();
      sound.victory();
      showToast('🔥 Warmed DigiEgg shell! (-15m Incubation Epoch)');
    } else if (pet.feedMeat()) {
      sound.eat();
      showToast('🍖 Fed Protein Meat! (+30% Satiety, -10m Epoch)');
    } else {
      sound.cancel();
      showToast('❌ Out of Protein Meat or pet is full!');
    }
  } else if (actionId === 'feed_berry') {
    if (pet.species.stageLevel === 0) {
      pet.warmEgg();
      sound.victory();
      showToast('🔥 Warmed DigiEgg shell! (-15m Incubation Epoch)');
    } else if (pet.feedSnack()) {
      sound.eat();
      showToast('🍒 Fed Agility Berry! (+Energy & Happiness)');
    } else {
      sound.cancel();
      showToast('❌ Out of Agility Berries!');
    }
  } else if (actionId === 'clean') {
    if (pet.cleanPoop()) {
      sound.poopClean();
      showToast('✨ Habitat scrubbed sparkling clean! (+15% Happiness)');
    } else {
      sound.select();
      showToast('✨ Habitat is already spotless!');
    }
  } else if (actionId === 'bond') {
    if (pet.species.stageLevel === 0) {
      pet.warmEgg();
      sound.victory();
      showToast('🔥 Warmed DigiEgg shell! (-15m Epoch)');
    } else {
      pet.scoldOrPraise('praise');
      sound.victory();
      showToast(`💖 Bonded with ${pet.name}! (+Happiness, +Discipline & -15m Epoch)`);
    }
  } else if (actionId === 'sleep') {
    if (pet.species.stageLevel === 0) {
      showToast('🥚 Eggs rest continuously while incubating!');
    } else {
      pet.toggleSleep();
      sound.select();
      showToast(pet.isSleeping ? '🌙 Lights out! Decay slowed by 70%.' : '☀️ Lights on! Companion is awake.');
    }
  } else if (actionId === 'heal') {
    if (pet.isSick) {
      pet.heal();
      sound.victory();
      showToast('💊 Nanomedicine administered! Companion cured.');
    } else {
      sound.select();
      showToast('💚 Companion is in peak cellular health!');
    }
  }
  autoSave(pet);
  updateStageActivityUI();
  updateCompanionCard();
}

// Handle Service Worker notification action messages (e.g., Android Bubble quick actions)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'AETHERIA_NOTIFICATION_ACTION') {
      const act = event.data.action;
      if (act === 'feed') handleWidgetCareAction('feed_meat');
      else if (act === 'clean') handleWidgetCareAction('clean');
      else if (act === 'open_bubble') widgetCtrl.setMode('bubble');
    }
  });
}

if (initialCareParam === 'feed') {
  setTimeout(() => handleWidgetCareAction('feed_meat'), 300);
} else if (initialCareParam === 'clean') {
  setTimeout(() => handleWidgetCareAction('clean'), 300);
}

function setScreenMode(mode) {
  screenMode = mode;
  updateDockBadges();
  updateCompanionCard();
  renderDOMDrawer();
}

function handleResize() {
  renderer.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleResize);
handleResize();

function updateKeyLabels() {
  document.getElementById('subKeyA').textContent = userKeyMap.btnA.toUpperCase();
  document.getElementById('subKeyB').textContent = userKeyMap.btnB === ' ' ? 'SPC' : userKeyMap.btnB.toUpperCase();
  document.getElementById('subKeyC').textContent = userKeyMap.btnC === 'Escape' ? 'ESC' : userKeyMap.btnC.toUpperCase();
}

function updateDockBadges() {
  const badgeCare = document.getElementById('badgeCare');
  const badgeEvolve = document.getElementById('badgeEvolve');
  const dockBtnEvolve = document.getElementById('dockBtnEvolve');

  if (badgeCare) {
    badgeCare.style.display = pet.needsAttention ? 'inline-block' : 'none';
  }
  const evoReady = pet.evolutionReady;
  if (badgeEvolve) {
    badgeEvolve.style.display = evoReady ? 'inline-block' : 'none';
  }
  if (dockBtnEvolve) {
    dockBtnEvolve.classList.toggle('ready-pulse', evoReady);
  }

  const dockMap = {
    hub_care: 'ic-care',
    hub_train: 'ic-train',
    menu_egg_activity: 'ic-train',
    menu_baby_activities: 'ic-train',
    training: 'ic-train',
    nursery: 'ic-train',
    target_toss: 'ic-train',
    meditation: 'ic-train',
    hub_explore: 'ic-explore',
    menu_expedition_zones: 'ic-explore',
    menu_battle: 'ic-explore',
    expedition: 'ic-explore',
    battle: 'ic-explore',
    evolution_tree: 'ic-evolve',
    evolution_ceremony: 'ic-evolve',
    status_dashboard: 'ic-status',
    menu_system: 'ic-system',
    menu_codex: 'ic-system',
    codex_detail: 'ic-system',
    menu_boutique: 'ic-system',
    menu_boutique_shells: 'ic-system',
    menu_boutique_shaders: 'ic-system',
    menu_boutique_biomes: 'ic-system',
    menu_sanctuary: 'ic-system',
    menu_eggs: 'ic-system',
    menu_keymap: 'ic-system',
    menu_guide: 'ic-system'
  };
  const activeAct = dockMap[screenMode] || null;
  document.querySelectorAll('.dock-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-act') === activeAct);
  });
}

// STAGE-RELEVANT MAIN UI STATUS BARS, HOST TELEMETRY & LIVE FORECAST PILL
function updateLiveBars() {
  const strip = document.getElementById('liveVitalsStrip');
  if (!strip) return;

  updateDockBadges();

  if (pet.isDead) {
    strip.innerHTML = `
      <div class="vital-meter" style="color: #f87171; font-weight: 800;">
        <span>💀 DECEASED COMPANION: ${pet.deathReason || 'Starvation'} (Tap CARE or STATUS to Rebirth)</span>
      </div>
    `;
    return;
  }

  const stage = pet.species.stageLevel;
  const forecast = pet.getEvolutionForecast();
  const evoPct = forecast.epochProgressPct || 0;
  const projName = forecast.projectedBranch?.targetSpecies?.name || forecast.nextStageLabel;
  const isReady = forecast.canEvolveNow;
  const speechObj = getContextualSpeech(pet, telemetry.snapshot);
  const envBadge = speechObj.env.buffActive
    ? `<div class="vital-meter" title="${speechObj.env.buffDescription}" style="color: #fde047; border-color: rgba(250, 204, 21, 0.5);"><span>${speechObj.env.buffLabel}</span></div>`
    : `<div class="vital-meter" title="Real-Time Circadian Phase & Host Power"><span>${speechObj.env.circadianIcon} ${speechObj.env.circadianLabel} ${telemetry.snapshot.batteryCharging ? '⚡AC' : `🔋${Math.round(telemetry.snapshot.batteryLevel * 100)}%`}</span></div>`;

  if (stage === 0) {
    strip.innerHTML = `
      <div class="vital-meter" title="Incubation Shell Warmth Progress">
        <span>🔥 WARMTH</span>
        <div class="vital-meter-track"><div class="vital-meter-fill fill-satiety" style="width: ${evoPct}%"></div></div>
        <span style="color: #fde047;">${evoPct}%</span>
      </div>
      <div class="vital-meter" title="Remaining Incubation Time">
        <span>🥚 HATCH: ${forecast.remainingText}</span>
      </div>
      ${envBadge}
      <button class="trajectory-pill ${isReady ? 'ready' : ''}" id="topTrajectoryPill" title="Open Evolution Tree">
        ${isReady ? `✨ HATCH READY → ${projName}` : `🔮 NEXT: ${projName}`}
      </button>
    `;
  } else {
    const sat = Math.max(0, Math.min(100, Math.round((pet.satiety / pet.maxSatiety) * 100)));
    const nrg = Math.max(0, Math.min(100, Math.round((pet.energy / pet.maxEnergy) * 100)));
    const hap = Math.max(0, Math.min(100, Math.round((pet.happiness / pet.maxHappiness) * 100)));

    strip.innerHTML = `
      <div class="vital-meter" title="Satiety (Nutrition)">
        <span>🍖 FOOD</span>
        <div class="vital-meter-track"><div class="vital-meter-fill fill-satiety" style="width: ${sat}%"></div></div>
        <span>${sat}%</span>
      </div>
      <div class="vital-meter" title="Energy (Stamina)">
        <span>⚡ NRG</span>
        <div class="vital-meter-track"><div class="vital-meter-fill fill-energy" style="width: ${nrg}%"></div></div>
        <span>${nrg}%</span>
      </div>
      <div class="vital-meter" title="Happiness (Morale)">
        <span>💖 HAP</span>
        <div class="vital-meter-track"><div class="vital-meter-fill fill-happiness" style="width: ${hap}%"></div></div>
        <span>${hap}%</span>
      </div>
      <div class="vital-meter" title="Stage Epoch Progress (${forecast.remainingText})">
        <span>⏳ EPOCH</span>
        <div class="vital-meter-track"><div class="vital-meter-fill fill-evo" style="width: ${evoPct}%"></div></div>
        <span style="color: #4ade80;">${forecast.remainingText}</span>
      </div>
      ${envBadge}
      <button class="trajectory-pill ${isReady ? 'ready' : ''}" id="topTrajectoryPill" title="Click to inspect Evolution Tree & Branch Recipes">
        ${isReady ? `✨ EVOLVE READY → ${projName}` : `🔮 ${projName}`}
      </button>
    `;
  }

  const pill = document.getElementById('topTrajectoryPill');
  if (pill) {
    pill.addEventListener('click', () => {
      sound.select();
      openEvolutionTree();
    });
  }
}

function renderSanctuaryTabs() {
  const bar = document.getElementById('petSlotsBar');
  if (!bar) return;
  bar.innerHTML = '';

  sanctuaryList.forEach((pData, idx) => {
    const sp = ALL_SPECIES[pData.speciesId] || ALL_SPECIES.egg_solar;
    const tab = document.createElement('button');
    const isDeceased = pData.isDead;
    tab.className = `pet-slot-tab ${idx === activeSlot ? 'active' : ''}`;
    tab.textContent = `${idx + 1}. ${isDeceased ? '✝ ' : ''}${sp.name.substring(0, 8)}`;
    tab.addEventListener('click', () => switchPetSlot(idx));
    bar.appendChild(tab);
  });

  if (sanctuaryList.length < 4) {
    const addBtn = document.createElement('button');
    addBtn.className = 'pet-slot-tab add-slot-btn';
    addBtn.textContent = '➕ EGG';
    addBtn.title = 'Incubate a new DigiEgg in Sanctuary (Up to 4 pets)';
    addBtn.addEventListener('click', () => openMenu('menu_eggs'));
    bar.appendChild(addBtn);
  }
}

function switchPetSlot(slotIdx) {
  if (slotIdx === activeSlot || slotIdx < 0 || slotIdx >= sanctuaryList.length) return;
  sanctuaryList[activeSlot] = serializePet(pet);
  saveSanctuaryPets(sanctuaryList);

  activeSlot = slotIdx;
  setActiveSlotIndex(slotIdx);
  pet = new Pet(sanctuaryList[activeSlot]);
  window.pet = pet;
  autoSave(pet);

  sound.select();
  renderSanctuaryTabs();
  updateStageActivityUI();
  updateLiveBars();
  updateCompanionCard();
  setScreenMode('room');
}

function addNewPet(eggId) {
  const newPet = new Pet();
  newPet.reset(eggId);
  sanctuaryList.push(serializePet(newPet));
  saveSanctuaryPets(sanctuaryList);
  switchPetSlot(sanctuaryList.length - 1);
  sound.evolve();
}

// IN-GAME NOTIFICATION TOAST & CONFIRMATION HELPERS (NO BROWSER ALERTS)
let toastTimer = null;
function showToast(message, duration = 3000) {
  const toast = document.getElementById('hudToast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}

function showConfirmModal(title, message, onConfirm, confirmText = 'CONFIRM', cancelText = 'CANCEL') {
  const container = document.getElementById('confirmModalContainer');
  sound.callAlert();

  container.innerHTML = `
    <div class="confirm-modal-backdrop">
      <div class="confirm-modal-card">
        <div class="tutorial-modal-header">
          <span class="icon">⚠️</span>
          <span class="tutorial-modal-title">${title}</span>
        </div>
        <div class="tutorial-modal-body">
          <p>${message}</p>
        </div>
        <div class="tutorial-modal-actions">
          <button class="tutorial-btn-secondary" id="btnConfirmCancel">${cancelText}</button>
          <button class="tutorial-btn-primary" id="btnConfirmOk">${confirmText}</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btnConfirmCancel').addEventListener('click', () => {
    container.innerHTML = '';
    sound.cancel();
  });

  document.getElementById('btnConfirmOk').addEventListener('click', () => {
    container.innerHTML = '';
    sound.select();
    if (onConfirm) onConfirm();
  });
}

// WIDGET & ANDROID BUBBLE LAUNCHER HUB MODAL
function showWidgetHubModal() {
  const container = document.getElementById('widgetHubModalContainer');
  if (!container) return;
  sound.select();

  const hasDocPiP = 'documentPictureInPicture' in window;
  const notifState = ('Notification' in window) ? Notification.permission : 'unsupported';

  container.innerHTML = `
    <div class="link-modal-backdrop" id="widgetHubBackdrop">
      <div class="link-modal-card" style="max-width: 500px;">
        <div class="tutorial-modal-header">
          <span class="icon">📟</span>
          <span class="tutorial-modal-title">DESKTOP WIDGET & ANDROID BUBBLE HUB</span>
        </div>
        <div class="tutorial-modal-body" style="display:flex; flex-direction:column; gap:10px;">
          <p style="font-size:0.82rem; color:#cbd5e1;">
            Run <strong>Aetheria: Monster V-Pet Neo</strong> as an authentic 2000s <strong>Konfabulator / Yahoo! Widget desklet</strong>, an <strong>Always-On-Top OS Window</strong>, or a <strong>Mobile / Android Floating Bubble</strong>:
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
              <div style="font-size:0.84rem; font-weight:800; color:#e9d5ff;">🫧 3. Magnetic Mobile Bubble & Android 11+ Bubble</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Edge-snapping chat-head orb with dual SVG progress rings, plus actionable OS Care Notifications (${notifState.toUpperCase()}).</div>
            </div>
            <div style="display:flex; flex-direction:column; gap:5px;">
              <button class="link-connect-btn" id="hubBtnBubble" style="background:linear-gradient(135deg,#a855f7,#7e22ce); color:#fff;">ORB MODE</button>
              <button class="tutorial-btn-secondary" id="hubBtnTestNotif" style="padding:4px 8px; font-size:0.68rem;">🔔 TEST ALERT</button>
            </div>
          </div>

          <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(250,204,21,0.35); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:800; color:#fde047;">💻 4. Install Borderless Desktop / Mobile App</div>
              <div style="font-size:0.73rem; color:#94a3b8;">Configured with <code>window-controls-overlay</code> & Capacitor Android <code>BubbleMetadata</code>.</div>
            </div>
            <button class="tutorial-btn-secondary" id="hubBtnInstallPwa">${deferredInstallPrompt ? 'INSTALL NOW' : 'HOW TO INSTALL'}</button>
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
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      container.innerHTML = '';
    } else {
      showToast('💡 Click the "Install App" icon in your browser address bar (or Add to Home Screen on Android) for Borderless Overlay mode!', 4500);
    }
  });

  document.getElementById('btnCloseWidgetHub')?.addEventListener('click', () => {
    container.innerHTML = '';
    sound.cancel();
  });
}

function releaseCurrentPet() {
  if (sanctuaryList.length <= 1) {
    showConfirmModal(
      'RELEASE COMPANION',
      `Are you sure you want to release <strong>${pet.name}</strong> (${pet.species.name}) into the digital wilderness?<br><br>Your sanctuary habitat will hatch a fresh new DigiEgg.`,
      () => {
        pet.reset('egg_solar');
        sanctuaryList[0] = serializePet(pet);
        saveSanctuaryPets(sanctuaryList);
        sound.evolve();
        renderSanctuaryTabs();
        updateStageActivityUI();
        setScreenMode('room');
        showToast(`🕊️ Farewell, ${pet.name}! Companion peacefully released into the wild.`);
      },
      'RELEASE PET'
    );
    return;
  }

  showConfirmModal(
    'RELEASE COMPANION',
    `🕊️ Release <strong>${pet.name}</strong> (${pet.species.name}) into the wild forever?<br><br>This frees up Slot ${activeSlot + 1} in your Sanctuary.`,
    () => {
      sanctuaryList.splice(activeSlot, 1);
      activeSlot = Math.max(0, activeSlot - 1);
      setActiveSlotIndex(activeSlot);
      saveSanctuaryPets(sanctuaryList);
      pet = new Pet(sanctuaryList[activeSlot]);
      window.pet = pet;
      autoSave(pet);
      sound.evolve();
      renderSanctuaryTabs();
      updateStageActivityUI();
      setScreenMode('room');
      showToast('🕊️ Your companion returned to nature in peace.');
    },
    'RELEASE PET'
  );
}

function updateStageActivityUI() {
  const hint = document.getElementById('statusHint');
  if (hint) {
    if (pet.isDead) {
      hint.textContent = `💀 DECEASED: ${pet.deathReason || 'Starvation / Sickness'} — Click here to Rebirth DigiEgg`;
    } else if (pet.evolutionReady) {
      const forecast = pet.getEvolutionForecast();
      const nextName = forecast.projectedBranch?.targetSpecies?.name || 'Next Stage';
      hint.textContent = `✨ EVOLUTION READY! Tap EVOLVE to ascend into ${nextName}!`;
    } else {
      const stage = pet.species.stageLevel;
      const hours = pet.getHoursInCurrentStage();
      const days = pet.getDaysInCurrentStage();
      if (stage === 0) {
        hint.textContent = `🥚 INCUBATION (${hours.toFixed(1)}h/2.0h | Steps: ${pet.stepsWalked}/25) — Tap Egg or TRAIN to warm!`;
      } else if (stage === 1) {
        hint.textContent = `🧸 BABY I (${hours.toFixed(1)}h/36.0h | Peek: ${pet.nurseryGamesPlayed}/3 | Lullaby: ${pet.lullabiesSung || 0}/2) — Active care speeds growth!`;
      } else if (stage === 2) {
        hint.textContent = `🎯 IN-TRAINING (${days.toFixed(1)}d/7.0d | Bullseyes: ${pet.targetDrillsHit || 0}/5) — Train & explore to steer evolution!`;
      } else if (stage === 3) {
        hint.textContent = `🥊 ROOKIE (${days.toFixed(1)}d/35.0d | Wins: ${pet.battlesWon || 0}/12) — Check EVOLVE tree for Champion paths!`;
      } else if (stage === 4) {
        hint.textContent = `⚔️ CHAMPION (${days.toFixed(1)}d/90.0d | Wins: ${pet.battlesWon}/25) — Forge Relics & conquer Dungeons for Apex!`;
      } else {
        hint.textContent = `🔮 ASCENDANT TITAN (Meditated: ${pet.meditationCount || 0}) — Eternal Sovereign of Aetheria!`;
      }
    }
  }
  updateLiveBars();
  updateCompanionCard();
  if (isDomDrawerMode(screenMode)) {
    renderDOMDrawer();
  }
}

const statusHintEl = document.getElementById('statusHint');
if (statusHintEl) {
  statusHintEl.addEventListener('click', () => {
    sound.select();
    if (pet.evolutionReady) {
      openEvolutionTree();
    } else {
      triggerStageActivity();
    }
  });
}

// EVOLUTION TREE & LIVE ASCENSION CEREMONY WORKFLOW
function openEvolutionTree() {
  selectedBranchIdx = 0;
  setScreenMode('evolution_tree');
}

function startEvolutionCeremony(ceremonyPayload) {
  if (!ceremonyPayload) return;
  ceremonyState = {
    active: true,
    progress: 0,
    startTime: performance.now(),
    duration: 3200,
    confettiFired: false,
    fromSpecies: ceremonyPayload.fromSpecies,
    toSpecies: ceremonyPayload.toSpecies,
    statGains: ceremonyPayload.statGains,
    isPenalty: ceremonyPayload.isPenalty
  };
  setScreenMode('evolution_ceremony');
  sound.evolve();
  renderSanctuaryTabs();
  updateStageActivityUI();
}

function triggerEvolutionNow() {
  const evolved = pet.evolveNow();
  if (evolved && pet.lastEvolutionCeremony) {
    sanctuaryList[activeSlot] = serializePet(pet);
    saveSanctuaryPets(sanctuaryList);
    startEvolutionCeremony(pet.lastEvolutionCeremony);
  } else {
    sound.cancel();
    showToast('⏳ Epoch or branch requirements not yet complete!');
  }
}

function promptRetryStage() {
  showConfirmModal(
    'RETRY STAGE EPOCH',
    `Acknowledge stage failure? This rewinds <strong>${pet.name}</strong> to its previous stage checkpoint so you can raise it with proper care standards.`,
    () => {
      pet.rewindToLastStage();
      sanctuaryList[activeSlot] = serializePet(pet);
      saveSanctuaryPets(sanctuaryList);
      renderSanctuaryTabs();
      updateStageActivityUI();
      setScreenMode('room');
      showToast('🔄 Companion restored to stage checkpoint! Care mistakes cleared.');
    },
    'REWIND STAGE'
  );
}

// QUICK HUB OVERLAY BUILDERS (CARE, TRAIN, EXPLORE)
function getHubConfig(mode) {
  if (mode === 'hub_care') {
    const meatCount = pet.inventory?.meat || 0;
    const berryCount = pet.inventory?.energyBerries || 0;
    return {
      title: '🍖 SANCTUARY CARE & HYGIENE HUB',
      subtitle: `${pet.name} • Satiety: ${Math.round(pet.satiety)}% • Energy: ${Math.round(pet.energy)}% • Weight: ${pet.weight}g`,
      cards: [
        {
          icon: '🍖',
          title: 'PROTEIN MEAT',
          subtitle: '+30% Satiety, +2g Weight, +Bond XP & -10m Epoch',
          badge: `x${meatCount}`,
          badgeColor: '#f97316',
          action: () => {
            if (pet.species.stageLevel === 0) {
              showToast('🥚 Eggs absorb warmth! Tap shell or use TRAIN to incubate.');
              return;
            }
            if (pet.feedMeat()) {
              showToast('🍖 Fed Protein Meat! (+30% Satiety, -10m Epoch Boost)');
              updateStageActivityUI();
              setScreenMode('room');
            }
          }
        },
        {
          icon: '🍒',
          title: 'AGILITY BERRY',
          subtitle: '+15% Satiety, +20% Energy, +25% Happiness',
          badge: `x${berryCount}`,
          badgeColor: '#ec4899',
          action: () => {
            if (pet.species.stageLevel === 0) {
              showToast('🥚 Eggs absorb warmth! Tap shell or use TRAIN to incubate.');
              return;
            }
            if (pet.feedSnack()) {
              showToast('🍒 Fed Agility Berry! (+Energy & Happiness)');
              updateStageActivityUI();
              setScreenMode('room');
            }
          }
        },
        {
          icon: '🧹',
          title: 'CLEAN HABITAT',
          subtitle: 'Flush droppings & prevent bacterial sickness',
          badge: pet.poopCount > 0 ? `${pet.poopCount} MESS` : 'CLEAN',
          badgeColor: pet.poopCount > 0 ? '#ef4444' : '#4ade80',
          alert: pet.poopCount > 0,
          action: () => {
            if (pet.cleanPoop()) {
              sound.poopClean();
              showToast('✨ Habitat scrubbed sparkling clean! (+15% Happiness)');
            } else {
              sound.select();
              showToast('✨ Habitat is already spotless!');
            }
            updateStageActivityUI();
            setScreenMode('room');
          }
        },
        {
          icon: '💡',
          title: pet.isSleeping ? 'WAKE COMPANION' : 'SLEEP / LIGHTS OUT',
          subtitle: 'Slows metabolic decay by 70% while resting',
          badge: pet.isSleeping ? 'SLEEPING' : 'AWAKE',
          badgeColor: pet.isSleeping ? '#a855f7' : '#38bdf8',
          action: () => {
            pet.toggleSleep();
            showToast(pet.isSleeping ? '🌙 Lights out! Metabolic decay slowed by 70%.' : '☀️ Lights on! Companion is awake.');
            updateStageActivityUI();
            setScreenMode('room');
          }
        },
        {
          icon: '💉',
          title: 'MEDICAL TREATMENT',
          subtitle: 'Cure sickness & restore cellular health',
          badge: pet.isSick ? 'URGENT!' : 'HEALTHY',
          badgeColor: pet.isSick ? '#ef4444' : '#4ade80',
          alert: pet.isSick,
          action: () => {
            if (pet.isSick) {
              pet.heal();
              showToast('💊 Administered nanomedicine! Companion cured.');
            } else {
              sound.select();
              showToast('💚 Companion is in peak health!');
            }
            updateStageActivityUI();
            setScreenMode('room');
          }
        },
        {
          icon: '🏠',
          title: 'RETURN TO HABITAT',
          subtitle: 'Close Care Hub and watch companion',
          badge: 'ESC / C',
          action: () => {
            setScreenMode('room');
          }
        }
      ]
    };
  }

  if (mode === 'hub_train') {
    const stage = pet.species.stageLevel;
    const stageLabels = ['Warm Egg Shell', 'Nursery Bonding', 'Target Toss Drill', 'Sparring Bout', 'Colosseum Trial', 'Cosmic Meditation'];
    const shards = pet.inventory?.elementalShards || 0;
    const runes = pet.inventory?.ancientRunes || 0;
    return {
      title: '🥊 TRAINING & GROWTH ACCELERATION HUB',
      subtitle: 'Active training builds RPG stats and shaves hours off your stage evolution epoch!',
      cards: [
        {
          icon: '✨',
          title: 'STAGE BONDING',
          subtitle: stageLabels[stage] || 'Interactive Bonding',
          badge: stage === 0 ? '-15m EPOCH' : '-30m EPOCH',
          badgeColor: '#fde047',
          action: () => {
            triggerStageActivity();
          }
        },
        {
          icon: '🏋️',
          title: 'HEAVY POWER DRILL',
          subtitle: 'Timing meter strike (+ATK/SPD/DEF, -2g Weight)',
          badge: '-45m EPOCH',
          badgeColor: '#38bdf8',
          action: () => {
            startTraining();
          }
        },
        {
          icon: '🎯',
          title: 'TARGET TOSS DRILL',
          subtitle: 'Moving bullseye reflex game (+SPD & Discipline)',
          badge: `${pet.targetDrillsHit || 0} HITS`,
          badgeColor: '#4ade80',
          action: () => {
            if (pet.species.stageLevel === 0) {
              showToast('🥚 Hatch your DigiEgg first before Target Toss!');
              return;
            }
            startTargetTossActivity();
          }
        },
        {
          icon: '🔨',
          title: 'ANCIENT AETHER FORGE',
          subtitle: 'Combine 5 Shards + 1 Rune (+2 All Stats & Relic)',
          badge: `${shards}💎 / ${runes}📜`,
          badgeColor: shards >= 5 && runes >= 1 ? '#4ade80' : '#94a3b8',
          action: () => {
            if (pet.forgeRelic()) {
              showToast('✨ Ancient Relic Forged! +2 All Stats, +100 Bond XP & -2h Epoch!');
              updateStageActivityUI();
            } else {
              sound.cancel();
              showToast(`❌ Need 5 Elemental Shards & 1 Ancient Rune (Have: ${shards}💎, ${runes}📜). Explore Dungeons!`);
            }
          }
        },
        {
          icon: '🧸',
          title: 'NURSERY & LULLABY',
          subtitle: 'Peek-a-boo, Lullaby & Crawl exercises',
          badge: '+DISCIPLINE',
          badgeColor: '#f472b6',
          action: () => {
            openMenu('menu_baby_activities');
          }
        },
        {
          icon: '🏠',
          title: 'RETURN TO HABITAT',
          subtitle: 'Close Training Hub',
          badge: 'ESC / C',
          action: () => {
            setScreenMode('room');
          }
        }
      ]
    };
  }

  if (mode === 'hub_explore') {
    return {
      title: '🧭 EXPEDITIONS & COLOSSEUM ARENA HUB',
      subtitle: `Zone: ${expedition.currentZone.name} • Record: ${pet.battlesWon}W - ${pet.battlesLost}L • Steps: ${pet.stepsWalked}`,
      cards: [
        {
          icon: '🗺️',
          title: 'DUNGEON EXPEDITION',
          subtitle: `Explore ${expedition.currentZone.name} for Shards & Runes`,
          badge: '-2h / FLOOR',
          badgeColor: '#4ade80',
          action: () => {
            if (pet.isDead) {
              showToast('💀 Rebirth your companion first.');
              return;
            }
            setScreenMode('expedition');
          }
        },
        {
          icon: '🌍',
          title: 'SELECT BIOME ZONE',
          subtitle: 'Choose from 5 elemental expedition regions',
          badge: '5 ZONES',
          badgeColor: '#38bdf8',
          action: () => {
            openMenu('menu_expedition_zones');
          }
        },
        {
          icon: '⚔️',
          title: 'COLOSSEUM ARENA',
          subtitle: 'Duel NPC Champions (+Wins, +Bond & -1h Epoch)',
          badge: `${pet.battlesWon} WINS`,
          badgeColor: '#f59e0b',
          action: () => {
            openMenu('menu_battle');
          }
        },
        {
          icon: '🔗',
          title: 'P2P PRONG DUEL',
          subtitle: 'Link devices via WebRTC code or QR scan',
          badge: deviceLink.conn?.open ? 'LINKED' : 'ONLINE',
          badgeColor: '#a855f7',
          action: () => {
            showProngLinkModal();
          }
        }
      ]
    };
  }

  return null;
}

// ============================================================================
// CRISP HTML/CSS DOM DRAWER RENDERER (REPLACING CANVAS OVERLAY MENUS)
// ============================================================================
function isDomDrawerMode(mode) {
  return (
    mode.startsWith('hub_') ||
    mode === 'evolution_tree' ||
    mode === 'status_dashboard' ||
    mode === 'codex_detail' ||
    mode.startsWith('menu_')
  );
}

function renderDOMDrawer() {
  const drawer = document.getElementById('hudPanelDrawer');
  if (!drawer) return;

  if (!isDomDrawerMode(screenMode)) {
    drawer.classList.remove('open');
    drawer.innerHTML = '';
    return;
  }

  drawer.classList.add('open');

  // 1. QUICK HUB OVERLAYS (CARE, TRAIN, EXPLORE)
  if (screenMode.startsWith('hub_')) {
    const cfg = getHubConfig(screenMode);
    if (!cfg) return;
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">${cfg.title}</div>
          <div class="drawer-subtitle">${cfg.subtitle}</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">✕ CLOSE</button>
      </div>
      <div class="drawer-body">
        <div class="dom-card-grid">
          ${cfg.cards.map((c, idx) => `
            <button class="dom-action-card ${idx === hubIndex ? 'selected' : ''} ${c.alert ? 'alert-card' : ''}" data-card-idx="${idx}">
              <div class="dom-card-top">
                <span class="dom-card-icon">${c.icon}</span>
                ${c.badge ? `<span class="dom-card-badge" style="color:${c.badgeColor || '#38bdf8'}; border-color:${c.badgeColor || '#38bdf8'}55;">${c.badge}</span>` : ''}
              </div>
              <div>
                <div class="dom-card-title">${c.title}</div>
                <div class="dom-card-desc">${c.subtitle || ''}</div>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    document.getElementById('drawerCloseBtn')?.addEventListener('click', () => {
      sound.cancel();
      setScreenMode('room');
    });

    drawer.querySelectorAll('[data-card-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-card-idx'));
        hubIndex = idx;
        sound.select();
        if (cfg.cards[idx]?.action) cfg.cards[idx].action();
      });
    });
    return;
  }

  // 2. INTERACTIVE EVOLUTION TREE & LIVE FORECAST
  if (screenMode === 'evolution_tree') {
    const forecast = pet.getEvolutionForecast();
    const branches = forecast.branches || [];
    const safeIdx = Math.min(Math.max(0, selectedBranchIdx), Math.max(0, branches.length - 1));
    const sel = branches[safeIdx] || forecast.projectedBranch;
    const proj = forecast.projectedBranch;
    const curThumb = getSpriteDataUrl(pet.speciesId, pet.species.element);

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">🧬 EVOLUTION WEB & LIVE FORECAST</div>
          <div class="drawer-subtitle">${pet.name} (${pet.species.name}) • Stage ${forecast.stage} → ${forecast.nextStageLabel}</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">✕ CLOSE</button>
      </div>
      <div class="drawer-body">
        <div class="evo-epoch-banner">
          <div class="evo-epoch-top">
            <div style="display:flex; align-items:center; gap:10px;">
              <img class="evo-sprite-thumb" src="${curThumb}" alt="${pet.species.name}" />
              <div>
                <div class="evo-stage-tag">${pet.species.name.toUpperCase()} (${pet.species.stage})</div>
                <div style="font-size:0.74rem; color:#94a3b8;">
                  ${forecast.stage >= 5
                    ? 'Eternal Ascendant Stage Reached'
                    : `Epoch Elapsed: ${forecast.epochHours.toFixed(1)}h / ${forecast.targetEpochHours}h (${forecast.remainingText})`
                  }
                </div>
              </div>
            </div>
            ${proj ? `
              <div class="evo-trajectory-tag ${proj.isPenalty ? 'penalty' : ''}">
                ${proj.isPenalty ? '⚠️ PENALTY TRAJECTORY:' : '🔮 CURRENT TRAJECTORY:'} ${proj.targetSpecies?.name || proj.targetId}
              </div>
            ` : ''}
          </div>
          <div class="evo-progress-track">
            <div class="evo-progress-fill" style="width: ${forecast.epochProgressPct || 0}%"></div>
          </div>
        </div>

        ${branches.length > 0 ? `
          <div style="font-size:0.74rem; font-weight:800; color:#38bdf8; letter-spacing:0.6px;">
            SELECT AN EVOLUTION BRANCH TO INSPECT REQUIREMENTS (${branches.length} PATHS):
          </div>
          <div class="evo-branch-strip">
            ${branches.map((b, idx) => {
              const sp = b.targetSpecies || { name: b.targetId, element: pet.species.element };
              const thumb = getSpriteDataUrl(b.targetId, sp.element);
              const isProj = proj && proj.targetId === b.targetId;
              return `
                <button class="evo-branch-node ${idx === safeIdx ? 'selected' : ''} ${isProj ? 'projected' : ''}" data-branch-idx="${idx}">
                  <img class="evo-sprite-thumb" src="${thumb}" alt="${sp.name}" />
                  <div class="evo-branch-meta">
                    <div class="evo-branch-name">${sp.name}</div>
                    <div class="evo-branch-arch">${b.archetype}</div>
                    <div class="evo-branch-match" style="color:${b.isPenalty ? '#f87171' : b.met ? '#4ade80' : '#fbbf24'};">
                      ${isProj ? '★ PROJECTED • ' : ''}${b.matchPercent}% Match
                    </div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${sel ? `
          <div class="evo-recipe-card">
            <div class="evo-recipe-header">
              <div>
                <div style="font-size:0.92rem; font-weight:900; color:#fff;">
                  📋 ${sel.targetSpecies?.name?.toUpperCase() || sel.targetId} — ${sel.archetype.toUpperCase()} RECIPE
                </div>
                <div style="font-size:0.73rem; color:#94a3b8;">
                  Element: ${sel.targetSpecies?.element || pet.species.element} • Ability: ${sel.targetSpecies?.ability || 'Awakened Power'}
                </div>
              </div>
              <span class="dom-card-badge" style="color:${sel.met ? '#4ade80' : '#fbbf24'}; border-color:${sel.met ? '#4ade80' : '#fbbf24'};">
                ${sel.metCount} / ${sel.totalCount} CRITERIA MET
              </span>
            </div>
            <div class="evo-criteria-grid">
              ${sel.criteria.map(c => `
                <div class="evo-criterion-item ${c.met ? 'met' : ''}">
                  <div class="evo-criterion-row">
                    <span style="color:${c.met ? '#4ade80' : '#e2e8f0'};">${c.met ? '✅' : '⏳'} ${c.label}</span>
                    <span style="color:${c.met ? '#4ade80' : '#38bdf8'};">${c.currentText}</span>
                  </div>
                  <div class="meter-bar-bg">
                    <div class="meter-bar-fill" style="width:${c.progressPct}%; background:${c.met ? '#10b981' : '#38bdf8'};"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${forecast.canEvolveNow ? `
          <button class="evo-cta-btn ready" id="btnDomEvolveNow">
            ✨ ASCEND NOW INTO ${(proj?.targetSpecies?.name || 'NEXT STAGE').toUpperCase()}!
          </button>
        ` : pet.hasFailedStage ? `
          <button class="evo-cta-btn retry" id="btnDomRetryStage">
            🔄 RETRY STAGE CHECKPOINT (REWIND PENALTY FORM)
          </button>
        ` : ''}
      </div>
    `;

    document.getElementById('drawerCloseBtn')?.addEventListener('click', () => {
      sound.cancel();
      setScreenMode('room');
    });

    drawer.querySelectorAll('[data-branch-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedBranchIdx = Number(btn.getAttribute('data-branch-idx'));
        sound.select();
        renderDOMDrawer();
      });
    });

    document.getElementById('btnDomEvolveNow')?.addEventListener('click', () => {
      sound.select();
      triggerEvolutionNow();
    });

    document.getElementById('btnDomRetryStage')?.addEventListener('click', () => {
      sound.select();
      promptRetryStage();
    });
    return;
  }

  // 3. VISUAL STATUS & LINEAGE DASHBOARD
  if (screenMode === 'status_dashboard') {
    const sp = pet.species;
    const thumb = getSpriteDataUrl(pet.speciesId, sp.element);
    const sat = Math.round(pet.satiety);
    const nrg = Math.round(pet.energy);
    const hap = Math.round(pet.happiness);
    const dsc = Math.round(pet.discipline);
    const quests = pet.dailyQuests || [];
    const speechObj = getContextualSpeech(pet, telemetry.snapshot);

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">📊 COMPANION STATUS & TAMER RECORD</div>
          <div class="drawer-subtitle">${pet.name} (${sp.name}) • Age: ${pet.ageDays.toFixed(1)} Days • Weight: ${pet.weight}g</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">✕ CLOSE</button>
      </div>
      <div class="drawer-body">
        <div class="status-tabs-row">
          <button class="status-tab-btn ${statusTab === 0 ? 'active' : ''}" data-status-tab="0">⚡ VITALS & RPG ATTRIBUTES</button>
          <button class="status-tab-btn ${statusTab === 1 ? 'active' : ''}" data-status-tab="1">📜 DAILY BOUNTIES & TELEMETRY</button>
        </div>

        <div class="status-hero-banner">
          <img class="evo-sprite-thumb" style="width:56px; height:56px;" src="${thumb}" alt="${sp.name}" />
          <div style="flex:1;">
            <div style="font-size:1rem; font-weight:900; color:#fff;">${pet.name} — ${sp.name} (${sp.stage})</div>
            <div style="font-size:0.76rem; color:#38bdf8; font-weight:700;">
              Element: ${sp.element}${sp.secondaryElement ? ` / ${sp.secondaryElement}` : ''} • Trait: ${pet.trait.name} ${pet.trait.tag}
            </div>
            <div style="font-size:0.74rem; color:#fde047; margin-top:2px;">
              Passive Ability: [${sp.ability || 'Aether Resonance'}] • Tamer Bond Lv.${pet.tamerBondLevel} (${pet.tamerBondXp} XP)
            </div>
          </div>
        </div>

        ${statusTab === 0 ? `
          <div class="status-two-col">
            <div class="status-panel-box">
              <div class="status-box-title">💓 BIO-VITALS & CARE QUALITY</div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🍖 Satiety</span><span>${sat}%</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${sat}%; background:#f97316;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>⚡ Energy</span><span>${nrg}%</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${nrg}%; background:#38bdf8;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>💖 Happiness</span><span>${hap}%</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${hap}%; background:#ec4899;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🛡️ Discipline</span><span>${dsc}%</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${dsc}%; background:#10b981;"></div></div>
              </div>
              <div style="font-size:0.75rem; font-weight:800; color:${pet.careMistakes === 0 ? '#4ade80' : '#f87171'}; margin-top:4px;">
                Care Mistakes (This Stage): ${pet.careMistakes} ${pet.careMistakes === 0 ? '★ Perfect Care' : '⚠️ Watch Vitals'}
              </div>
            </div>

            <div class="status-panel-box">
              <div class="status-box-title">⚔️ COMBAT ATTRIBUTES & INVENTORY</div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🔥 Attack (ATK)</span><span>${pet.atk}</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${Math.min(100, (pet.atk / 120) * 100)}%; background:#ef4444;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🛡️ Defense (DEF)</span><span>${pet.def}</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${Math.min(100, (pet.def / 120) * 100)}%; background:#3b82f6;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>💨 Speed (SPD)</span><span>${pet.spd}</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${Math.min(100, (pet.spd / 120) * 100)}%; background:#10b981;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🔮 Spirit (SPI)</span><span>${pet.spi}</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${Math.min(100, (pet.spi / 120) * 100)}%; background:#a855f7;"></div></div>
              </div>
              <div style="font-size:0.75rem; font-weight:700; color:#cbd5e1; margin-top:4px;">
                💎 ${pet.inventory?.elementalShards || 0} Shards • 📜 ${pet.inventory?.ancientRunes || 0} Runes • 🏆 ${pet.battlesWon}W / ${pet.battlesLost}L
              </div>
            </div>
          </div>
        ` : `
          <div class="status-two-col">
            <div class="status-panel-box">
              <div class="status-box-title">🎯 DAILY TAMER BOUNTIES</div>
              ${quests.map(q => {
                const qPct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
                return `
                  <div class="meter-row">
                    <div class="meter-label-line">
                      <span>${q.completed ? '✅' : '⏳'} ${q.text}</span>
                      <span>${q.current}/${q.target}</span>
                    </div>
                    <div class="meter-bar-bg">
                      <div class="meter-bar-fill" style="width:${qPct}%; background:${q.completed ? '#10b981' : '#38bdf8'};"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="status-panel-box">
              <div class="status-box-title">🧬 LINEAGE & HOST SYMBIOSIS</div>
              <div style="font-size:0.78rem; color:#e2e8f0;">
                <strong>Evolution History:</strong> ${(pet.lineageHistory || [pet.speciesId]).map(id => ALL_SPECIES[id]?.name || id).join(' → ')}
              </div>
              <div style="font-size:0.78rem; color:#fde047;">
                <strong>Host Symbiosis:</strong> ${speechObj.env.buffActive ? `${speechObj.env.buffLabel} — ${speechObj.env.buffDescription}` : `${speechObj.env.circadianIcon} ${speechObj.env.circadianLabel} (${Math.round(telemetry.snapshot.batteryLevel * 100)}% Battery)`}
              </div>
              <div style="font-size:0.78rem; color:#cbd5e1;">
                <strong>Codex Discovered:</strong> ${Object.keys(pet.discoveredSpecies || {}).length} / ${Object.keys(ALL_SPECIES).length} Species
              </div>
              <div style="font-size:0.78rem; color:#4ade80;">
                <strong>Care Acceleration Earned:</strong> ${(pet.stageAccelMinutesUsed || 0)} mins shaved off current stage
              </div>
            </div>
          </div>
        `}
      </div>
    `;

    document.getElementById('drawerCloseBtn')?.addEventListener('click', () => {
      sound.cancel();
      setScreenMode('room');
    });

    drawer.querySelectorAll('[data-status-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        statusTab = Number(btn.getAttribute('data-status-tab'));
        sound.select();
        renderDOMDrawer();
      });
    });
    return;
  }

  // 4. AETHER-CODEX GRID & SPECIES DETAIL
  if (screenMode === 'menu_codex') {
    const speciesList = Object.values(ALL_SPECIES);
    const discCount = Object.keys(pet.discoveredSpecies || {}).length;
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">📖 AETHER-CODEX ENCYCLOPEDIA</div>
          <div class="drawer-subtitle">Discovered ${discCount} / ${speciesList.length} Virtual Monsters</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">◀ SYSTEM</button>
      </div>
      <div class="drawer-body">
        <div class="codex-grid">
          ${speciesList.map(sp => {
            const isDisc = !!pet.discoveredSpecies[sp.id];
            const thumb = isDisc ? getSpriteDataUrl(sp.id, sp.element) : '';
            return `
              <button class="codex-card ${isDisc ? '' : 'undiscovered'}" data-codex-id="${sp.id}">
                ${isDisc
                  ? `<img class="evo-sprite-thumb" src="${thumb}" alt="${sp.name}" />`
                  : `<div class="evo-sprite-thumb" style="display:flex;align-items:center;justify-content:center;font-weight:900;color:#64748b;">???</div>`
                }
                <div style="font-size:0.78rem; font-weight:800; color:#fff;">${isDisc ? sp.name : '???'}</div>
                <div style="font-size:0.65rem; color:#38bdf8;">${sp.stage} • ${sp.element}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    document.getElementById('drawerCloseBtn')?.addEventListener('click', () => {
      sound.cancel();
      openMenu('menu_system');
    });

    drawer.querySelectorAll('[data-codex-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const spId = btn.getAttribute('data-codex-id');
        selectedCodexSpecies = ALL_SPECIES[spId];
        selectedCodexDiscovered = !!pet.discoveredSpecies[spId];
        sound.select();
        setScreenMode('codex_detail');
      });
    });
    return;
  }

  if (screenMode === 'codex_detail' && selectedCodexSpecies) {
    const sp = selectedCodexSpecies;
    const isDisc = selectedCodexDiscovered;
    const thumb = isDisc ? getSpriteDataUrl(sp.id, sp.element) : '';
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">📖 CODEX ENTRY: ${isDisc ? sp.name.toUpperCase() : 'UNKNOWN SPECIMEN'}</div>
          <div class="drawer-subtitle">${sp.stage} Stage • ${sp.element} Element</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">◀ BACK TO CODEX</button>
      </div>
      <div class="drawer-body">
        <div class="status-hero-banner">
          ${isDisc
            ? `<img class="evo-sprite-thumb" style="width:72px;height:72px;" src="${thumb}" alt="${sp.name}" />`
            : `<div class="evo-sprite-thumb" style="width:72px;height:72px;display:flex;align-items:center;justify-content:center;font-size:1.5rem;color:#64748b;">???</div>`
          }
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:1.1rem;font-weight:900;color:#fff;">${isDisc ? sp.name : '??? (Undiscovered Species)'}</div>
            <div style="font-size:0.8rem;color:#38bdf8;font-weight:700;">Passive Ability: ${isDisc ? (sp.ability || 'Battle Focus') : '???'}</div>
            <div style="font-size:0.82rem;color:#cbd5e1;line-height:1.45;">
              ${isDisc ? (sp.lore || 'An enigmatic creature native to the Aetheria digital frontier.') : 'Raise and evolve your companions through different stat, diet, and expedition paths to unlock this entry.'}
            </div>
          </div>
        </div>
      </div>
    `;
    document.getElementById('drawerCloseBtn')?.addEventListener('click', () => {
      sound.cancel();
      openMenu('menu_codex');
    });
    return;
  }

  // 5. ALL SYSTEM, BOUTIQUE, SANCTUARY & SUB-MENUS RENDERED AS CRISP DOM CARDS
  let title = '⚙️ SYSTEM & TAMER SETTINGS';
  if (screenMode === 'menu_sanctuary') title = '🏛️ SANCTUARY MULTI-PET MANAGER';
  if (screenMode === 'menu_guide') title = '❓ TAMER FIELD MANUAL';
  if (screenMode === 'menu_keymap') title = '⌨️ CUSTOM KEYBINDINGS';
  if (screenMode === 'menu_egg_activity') title = '🥚 EGG INCUBATION & WARMTH';
  if (screenMode === 'menu_baby_activities') title = '🧸 BABY I NURSERY ACTIVITIES';
  if (screenMode === 'menu_battle') title = '⚔️ COLOSSEUM ARENA CHALLENGERS';
  if (screenMode === 'menu_eggs') title = '🥚 PRIMORDIAL HEARTH INCUBATOR';
  if (screenMode === 'menu_expedition_zones') title = '🌍 EXPEDITION BIOME DESTINATIONS';
  if (screenMode === 'menu_boutique') title = '💎 THE CYBER BOUTIQUE';
  if (screenMode === 'menu_boutique_shells') title = '🎨 DEVICE SHELL CASINGS';
  if (screenMode === 'menu_boutique_shaders') title = '📺 LCD SCREEN MATRIX FILTERS';
  if (screenMode === 'menu_boutique_biomes') title = '🌌 DYNAMIC HABITAT BIOMES';

  drawer.innerHTML = `
    <div class="drawer-header">
      <div class="drawer-title-group">
        <div class="drawer-title">${title}</div>
        <div class="drawer-subtitle">Select any card below or press [ESC] to close</div>
      </div>
      <button class="drawer-close-btn" id="drawerCloseBtn">✕ CLOSE</button>
    </div>
    <div class="drawer-body">
      <div class="dom-card-grid">
        ${menuOptions.map((opt, idx) => {
          const isHeader = !opt.action && opt.text.startsWith('---');
          if (isHeader) return '';
          return `
            <button class="dom-action-card ${idx === menuIndex ? 'selected' : ''}" data-menu-idx="${idx}">
              <div class="dom-card-title">${opt.text}</div>
              ${opt.subtext ? `<div class="dom-card-desc">${opt.subtext}</div>` : ''}
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  document.getElementById('drawerCloseBtn')?.addEventListener('click', () => {
    sound.cancel();
    setScreenMode('room');
  });

  drawer.querySelectorAll('[data-menu-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-menu-idx'));
      menuIndex = idx;
      const selected = menuOptions[idx];
      sound.select();
      if (selected && selected.action) {
        selected.action();
      } else {
        setScreenMode('room');
      }
    });
  });
}

// IN-GAME MINI-GAME ACTIVITY STATES (NO NATIVE ALERTS)
const nurseryState = {
  active: false,
  isPeeking: false,
  bannerText: '🧸 TAP BABY OR PRESS [B] TO PEEK-A-BOO!',
  timer: null
};

function startNurseryActivity() {
  nurseryState.active = true;
  nurseryState.isPeeking = false;
  nurseryState.bannerText = '🧸 TAP BABY OR PRESS [B] TO PEEK-A-BOO!';
  setScreenMode('nursery');
}

function triggerPeekABoo() {
  if (!nurseryState.active) return;
  nurseryState.isPeeking = true;
  pet.playNurseryGame();
  renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.4);
  nurseryState.bannerText = `🎉 PEEK-A-BOO! +15 HAP, +6 DISCIPLINE & -30m EPOCH! (${pet.nurseryGamesPlayed}/3)`;
  sound.victory();
  updateStageActivityUI();

  if (nurseryState.timer) clearTimeout(nurseryState.timer);
  nurseryState.timer = setTimeout(() => {
    nurseryState.isPeeking = false;
    nurseryState.bannerText = '🧸 TAP AGAIN OR PRESS [C] TO RETURN TO ROOM';
  }, 1800);
}

const tossState = {
  active: false,
  targetY: 160,
  targetDir: 2.8,
  ballActive: false,
  ballX: 0,
  ballY: 0,
  isThrowing: false,
  bannerText: '🎯 PRESS [B] OR CLICK TO LAUNCH TARGET ORB!',
  bannerColor: '#00f0ff'
};

function startTargetTossActivity() {
  tossState.active = true;
  tossState.targetY = window.innerHeight * 0.4;
  tossState.targetDir = 3.2;
  tossState.ballActive = false;
  tossState.isThrowing = false;
  tossState.bannerText = '🎯 PRESS [B] OR CLICK TO LAUNCH TARGET ORB!';
  tossState.bannerColor = '#00f0ff';
  setScreenMode('target_toss');
}

function launchTargetOrb() {
  if (!tossState.active || tossState.ballActive) return;
  tossState.ballActive = true;
  tossState.isThrowing = true;
  tossState.ballX = Math.floor(window.innerWidth * 0.25);
  tossState.ballY = Math.floor(window.innerHeight * 0.5);
  sound.damage();

  const targetX = Math.floor(window.innerWidth * 0.75);
  const interval = setInterval(() => {
    tossState.ballX += 18;
    if (tossState.ballX >= targetX) {
      clearInterval(interval);
      tossState.ballActive = false;
      tossState.isThrowing = false;

      const diff = Math.abs(tossState.ballY - tossState.targetY);
      const isHit = diff <= 32;
      pet.playTargetToss(isHit);
      if (isHit) {
        renderer.triggerShake(5, 200);
      }
      updateStageActivityUI();

      if (isHit) {
        sound.victory();
        tossState.bannerColor = '#4ade80';
        tossState.bannerText = `🎯 BULLSEYE! +1 SPEED, +6 DISCIPLINE & -45m EPOCH! (${pet.targetDrillsHit || 0}/5)`;
      } else {
        sound.cancel();
        tossState.bannerColor = '#f87171';
        tossState.bannerText = `💨 MISSED! TRY AGAIN OR PRESS [C] TO RETURN`;
      }
    }
  }, 30);
}

const medState = {
  active: false,
  progress: 0,
  bannerText: '🔮 HOLD [B] OR PRESS REPEATEDLY TO CHANNEL CELESTIAL ENERGY'
};

function startMeditationActivity() {
  medState.active = true;
  medState.progress = 0;
  medState.bannerText = '🔮 HOLD [B] OR CLICK REPEATEDLY TO CHANNEL CELESTIAL ENERGY';
  setScreenMode('meditation');
}

function channelCelestialEnergy() {
  if (!medState.active) return;
  medState.progress = Math.min(100, medState.progress + 20);
  renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.5);
  sound.click();

  if (medState.progress >= 100) {
    pet.meditateAether();
    updateStageActivityUI();
    sound.evolve();
    medState.bannerText = '✨ HARMONIZATION COMPLETE! FULL CONDITION RESTORED!';
  } else {
    medState.bannerText = `🔮 CHANNELING... ${medState.progress}%`;
  }
}

function triggerStageActivity() {
  if (pet.isDead) {
    openMenu('menu_eggs');
    return;
  }

  const stage = pet.species.stageLevel;
  if (stage === 0) {
    openMenu('menu_egg_activity');
  } else if (stage === 1) {
    openMenu('menu_baby_activities');
  } else if (stage === 2) {
    startTargetTossActivity();
  } else if (stage === 3) {
    setScreenMode('battle');
    battleEngine.startBattle(pet.getBattleStats(), NPC_CHALLENGERS[0], false);
  } else if (stage === 4) {
    openMenu('menu_battle');
  } else {
    startMeditationActivity();
  }
}

// INTERACTIVE STEP-BY-STEP TUTORIAL DIALOG TOOLING
const TUTORIAL_STEPS = [
  {
    title: 'Welcome, Digi-Tamer!',
    icon: '✨',
    body: `
      <p>Welcome to <strong>Aetheria: Monster V-Pet Neo</strong>—an authentic, multi-month companion simulation!</p>
      <p>Your creature's life cycle spans real-world epochs: <strong>2h Egg → 36h Baby → 7d In-Training → 35d Rookie → 90d Champion → Eternal Ascendant</strong>.</p>
    `
  },
  {
    title: 'Konfabulator Widget & Mobile Bubble',
    icon: '📟',
    body: `
      <p>Use the top bar at any time to switch between <strong>📟 KONFAB WIDGET</strong> (a draggable 2000s-style hardware desklet with a Radial Petal Wheel), <strong>🫧 BUBBLE ORB</strong> (a magnetic chat-head companion), or <strong>📌 FLOAT ON TOP</strong>!</p>
      <p>Your monster also senses your device's real battery & AC charging state for live elemental buffs.</p>
    `
  },
  {
    title: 'Interactive Evolution Tree',
    icon: '🧬',
    body: `
      <p>Open <strong>🧬 EVOLVE</strong> in the bottom dock at any time to inspect your pet's <strong>branching Evolution Web</strong>, exact stat/diet recipes, and live trajectory forecast.</p>
      <p>When your epoch completes, trigger the <strong>Ascension Ceremony</strong> directly from the Evolution screen!</p>
    `
  },
  {
    title: 'Streamlined 6-Button Dock',
    icon: '🛡️',
    body: `
      <p>Use the 6-button dock at the bottom: <strong>CARE</strong>, <strong>TRAIN</strong>, <strong>EXPLORE</strong>, <strong>EVOLVE</strong>, <strong>STATUS</strong>, and <strong>SYSTEM</strong>.</p>
      <p>Turn off the lights inside <strong>🍖 CARE</strong> before stepping away to slow metabolic decay by <strong>70%</strong>!</p>
    `
  }
];

let currentTutorialStep = 0;

function showTutorialDialog(stepIndex = 0) {
  currentTutorialStep = stepIndex;
  const container = document.getElementById('tutorialContainer');
  const step = TUTORIAL_STEPS[stepIndex];
  if (!step) {
    container.innerHTML = '';
    setTutorialSeen(true);
    return;
  }

  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
  container.innerHTML = `
    <div class="tutorial-modal-backdrop" id="tutorialBackdrop">
      <div class="tutorial-modal-card">
        <div class="tutorial-modal-header">
          <span class="icon">${step.icon}</span>
          <span class="tutorial-modal-title">${step.title}</span>
          <span class="tutorial-modal-step-badge">${stepIndex + 1} / ${TUTORIAL_STEPS.length}</span>
        </div>
        <div class="tutorial-modal-body">
          ${step.body}
        </div>
        <div class="tutorial-modal-actions">
          <button class="tutorial-btn-secondary" id="btnTutorialSkip">CLOSE</button>
          <button class="tutorial-btn-primary" id="btnTutorialNext">${isLast ? 'START JOURNEY' : 'NEXT ▶'}</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btnTutorialSkip').addEventListener('click', () => {
    container.innerHTML = '';
    setTutorialSeen(true);
  });

  document.getElementById('btnTutorialNext').addEventListener('click', () => {
    if (isLast) {
      container.innerHTML = '';
      setTutorialSeen(true);
      sound.victory();
    } else {
      sound.select();
      showTutorialDialog(stepIndex + 1);
    }
  });
}

if (!getTutorialSeen() && !startupModeParam) {
  setTimeout(() => showTutorialDialog(0), 400);
}

// Expedition Engine
let expeditionLog = '';
const expedition = new ExpeditionEngine(pet, (event) => {
  if (event) {
    pet.updateQuestProgress('expedition', 1);
    if (event.type === 'item') {
      expeditionLog = `Found ${event.count || 1}x ${event.item}!`;
      sound.victory();
    } else if (event.type === 'shards') {
      expeditionLog = `Mined ${event.count}x Elemental Shards!`;
      sound.victory();
    } else if (event.type === 'path_fork') {
      expeditionLog = '🧭 Fork in the road! Select a route.';
      sound.callAlert();
    } else if (event.type === 'fork_resolved') {
      expeditionLog = event.text;
    } else if (event.type === 'wild_choice') {
      expeditionLog = event.text;
    } else if (event.type === 'befriended') {
      expeditionLog = event.text;
    } else if (event.type === 'fled') {
      expeditionLog = event.text;
    } else if (event.type === 'egg_warmth') {
      expeditionLog = event.text;
      sound.victory();
    } else if (event.type === 'step') {
      expeditionLog = event.text;
    } else if (event.type === 'relic') {
      expeditionLog = `✨ Unearthed an Ancient ${event.relic}!`;
      sound.evolve();
    } else if (event.type === 'dungeon_start' || event.type === 'floor_advanced' || event.type === 'extraction_complete' || event.type === 'accel_step' || event.type === 'boss_immune') {
      expeditionLog = event.text;
      if (event.type === 'floor_advanced' || event.type === 'extraction_complete') {
        pet.applyCareAcceleration(120);
      }
      if (event.type === 'extraction_complete') {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      }
    }
    updateStageActivityUI();
    updateLiveBars();
  }
});
expedition.initAccelerometer();

let soundEnabled = true;
const soundToggle = document.getElementById('soundToggle');
soundToggle.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  sound.muted = !soundEnabled;
  soundToggle.textContent = soundEnabled ? '🔊 SFX' : '🔇 MUTED';
  sound.switchClick('light');
  if (sound.muted && sound.bgmPlaying) {
    sound.stopBGM();
    const bgmBtn = document.getElementById('bgmToggle');
    if (bgmBtn) bgmBtn.textContent = '🎵 BGM: OFF';
  }
});

const bgmToggle = document.getElementById('bgmToggle');
if (bgmToggle) {
  bgmToggle.addEventListener('click', () => {
    sound.switchClick('light');
    if (sound.muted) {
      sound.muted = false;
      soundEnabled = true;
      soundToggle.textContent = '🔊 SFX';
    }
    const isPlaying = sound.toggleBGM();
    const trackNames = ['AETHERIA DAWN', 'STARLIT SANCTUARY', 'BITSTREAM PULSE'];
    const currentTrackName = trackNames[sound.bgmPatternIndex] || 'CHIPTUNE';
    bgmToggle.textContent = isPlaying ? `🎵 ${currentTrackName}` : '🎵 BGM: OFF';
    showToast(isPlaying ? `🎶 Ambient Track: ${currentTrackName}` : '🔇 Ambient BGM Paused');
  });
}

// Top-bar Widget & Bubble Mode Launchers
document.getElementById('btnKonfabMode')?.addEventListener('click', () => {
  widgetCtrl.setMode(widgetCtrl.mode === 'konfab' ? 'sanctuary' : 'konfab');
});

document.getElementById('btnBubbleMode')?.addEventListener('click', () => {
  widgetCtrl.setMode(widgetCtrl.mode === 'bubble' ? 'sanctuary' : 'bubble');
});

document.getElementById('btnFloatOnTop')?.addEventListener('click', async () => {
  sound.select();
  const res = await widgetCtrl.launchAlwaysOnTopWidget();
  if (res.method === 'document-pip') {
    showToast('📌 Always-on-top Document PiP Desklet launched!');
  } else {
    showToast('🪟 Floating companion window launched!');
  }
});

document.getElementById('btnWidgetHub')?.addEventListener('click', () => {
  showWidgetHubModal();
});

// BATTLE ENGINE
let battleActionP1 = 'idle';
let battleActionP2 = 'idle';
let battleEffect = { active: false, progress: 0 };

const battleEngine = new BattleEngine(
  (msg) => console.log(msg),
  () => {},
  (winner) => {
    if (winner === 'p1') {
      pet.recordSparringWin();
      if (battleEngine.isPVP) pet.pvpWins++;
    } else if (winner === 'p2') {
      pet.battlesLost++;
      pet.discipline = Math.max(0, pet.discipline - 5);
      pet.happiness = Math.max(0, pet.happiness - 10);
    }
    updateStageActivityUI();
    autoSave(pet);
    setTimeout(() => {
      if (returnToScreenMode === 'expedition' && expedition.inDungeonRun) {
        setScreenMode('expedition');
        returnToScreenMode = 'room';
        if (winner === 'p1') {
          expedition.lootCollected.shards += 5;
          expedition.lootCollected.runes += 1;
          pet.inventory.elementalShards = (pet.inventory.elementalShards || 0) + 5;
          pet.inventory.ancientRunes = (pet.inventory.ancientRunes || 0) + 1;
          expedition.showRewardCard('⚔️ VICTORY IN COMBAT!', 'Wild opponent vanquished in honourable duel!', [
            { name: 'Elemental Shards', count: 5, icon: '💎' },
            { name: 'Ancient Runes', count: 1, icon: '📜' },
            { name: 'Epoch Acceleration', count: '-1.0h', icon: '⚡' }
          ], true);
          if (expedition.dungeonMap) {
            const r = expedition.dungeonMap.getCurrentRoom();
            if (r) r.isCleared = true;
            if (r?.type === 'boss') {
              expedition.advanceFloor('👑 Guardian defeated! Descending to next floor.');
            }
          } else {
            expedition.advanceFloor('⚔️ Won duel! +5 Shards & +1 Rune.');
          }
        } else {
          expedition.showRewardCard('⚔️ COMBAT RETREAT', 'Companion was battered in combat. Recovered on next floor.', [
            { name: 'Discipline', count: '-5%', icon: '🛡️' }
          ], false);
          expedition.advanceFloor('⚔️ Duel lost: retreated to next floor.');
        }
      } else {
        setScreenMode('room');
        returnToScreenMode = 'room';
      }
    }, 2800);
  }
);

function runBattleTurn(p1Action, p1Multiplier = 1.0) {
  if (!battleEngine.inProgress || pet.isDead) return;
  battleActionP1 = 'lunge';
  battleActionP2 = 'lunge';
  battleEffect = { active: true, progress: 0.5 };
  const p2Action = Math.random() < 0.35 ? 'special' : 'attack';

  setTimeout(() => {
    battleActionP1 = 'idle';
    battleActionP2 = 'idle';
    battleEffect.active = false;
    battleEngine.executeTurn(p1Action, p2Action, p1Multiplier);
  }, 400);
}

// TRAINING MINI-GAME
let trainingActive = false;
let needlePos = 0;
let needleDir = 3.5;
let trainingPunch = 0;

function startTraining() {
  if (pet.isDead) {
    sound.cancel();
    showToast('💀 A deceased creature cannot train. Rebirth in Sanctuary.');
    return;
  }
  if (pet.species.stageLevel === 0) {
    sound.cancel();
    showToast('🥚 Eggs cannot train! Tap shell or use Stage Bonding to warm.');
    return;
  }
  trainingActive = true;
  needlePos = 0;
  needleDir = 3.5;
  trainingPunch = 0;
  setScreenMode('training');
}

function hitTrainingTarget() {
  if (!trainingActive) return;
  trainingActive = false;
  const isSuccess = needlePos >= 60 && needlePos <= 85;
  trainingPunch = 2;
  if (isSuccess) {
    pet.train(true);
    showToast('🏋️ Perfect Strike! +RPG Stats & -45m Epoch Acceleration!');
  } else {
    pet.train(false);
    showToast('💪 Good Effort! +1 Stat & -15m Epoch Acceleration!');
  }
  updateStageActivityUI();
  setTimeout(() => {
    trainingPunch = 0;
    setScreenMode('room');
  }, 1200);
}

// IN-GAME P2P PRONG MODAL DIALOGS (NO BROWSER ALERTS)
function showProngLinkModal() {
  const container = document.getElementById('prongModalContainer');
  const code = deviceLink.myPeerId || 'GENERATING...';
  const isLinked = deviceLink.conn && deviceLink.conn.open;

  container.innerHTML = `
    <div class="link-modal-backdrop" id="linkBackdrop">
      <div class="link-modal-card">
        <div class="tutorial-modal-header">
          <span class="icon">🔗</span>
          <span class="tutorial-modal-title">P2P PRONG COMMUNICATOR</span>
        </div>
        <div class="tutorial-modal-body">
          <p>Your Device Prong Link Code:</p>
          <div class="link-code-box" id="copyCodeBox" title="Click to copy code">${code}</div>
          <p style="font-size: 0.76rem; color: #94a3b8; text-align: center; margin-top: 4px;">(Click code to copy to clipboard)</p>
          
          <div style="text-align: center; margin: 10px 0;">
            <canvas id="qrCanvas" width="120" height="120" style="background: #ffffff; border-radius: 8px; padding: 4px; box-shadow: 0 4px 14px rgba(0,242,254,0.3);"></canvas>
            <p style="font-size: 0.72rem; color: #38bdf8; margin-top: 4px;">📱 Scan on another phone or camera to pair instantly</p>
          </div>

          <p style="margin-top: 6px;">Link to a rival device:</p>
          <div class="link-input-row">
            <input type="text" class="link-input-field" id="remoteCodeInput" placeholder="Enter rival's code or camera scan..." />
            <button class="link-connect-btn" id="btnConnectProng">LINK</button>
          </div>
          <div id="linkFeedback" style="font-size: 0.8rem; margin-top: 6px; text-align: center; color: #38bdf8;">
            ${isLinked ? `⚡ LINKED TO: ${deviceLink.conn.peer}` : 'Waiting for connection...'}
          </div>
        </div>
        <div class="tutorial-modal-actions">
          <button class="tutorial-btn-secondary" id="btnCloseProngModal">CLOSE</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('copyCodeBox').addEventListener('click', () => {
    if (code && code !== 'GENERATING...') {
      navigator.clipboard.writeText(code).catch(() => {});
      document.getElementById('linkFeedback').textContent = '📋 Link Code copied to clipboard!';
      sound.click();
    }
  });

  setTimeout(() => {
    const qrCanvas = document.getElementById('qrCanvas');
    if (qrCanvas && code && code !== 'GENERATING...') {
      const qctx = qrCanvas.getContext('2d');
      qctx.fillStyle = '#ffffff';
      qctx.fillRect(0, 0, 120, 120);
      qctx.fillStyle = '#0f172a';
      const drawFinder = (fx, fy) => {
        qctx.fillRect(fx, fy, 28, 28);
        qctx.fillStyle = '#ffffff';
        qctx.fillRect(fx + 4, fy + 4, 20, 20);
        qctx.fillStyle = '#0f172a';
        qctx.fillRect(fx + 8, fy + 8, 12, 12);
      };
      drawFinder(10, 10);
      drawFinder(82, 10);
      drawFinder(10, 82);
      let seed = 0;
      for (let i = 0; i < code.length; i++) seed = (seed * 31 + code.charCodeAt(i)) & 0xffffff;
      for (let row = 0; row < 12; row++) {
        for (let col = 0; col < 12; col++) {
          const px = 14 + col * 8;
          const py = 14 + row * 8;
          if ((px < 42 && py < 42) || (px > 78 && py < 42) || (px < 42 && py > 78)) continue;
          seed = (seed * 1664525 + 1013904223) & 0xffffff;
          if (seed % 2 === 0) {
            qctx.fillRect(px, py, 6, 6);
          }
        }
      }
    }
  }, 50);

  document.getElementById('btnConnectProng').addEventListener('click', () => {
    const input = document.getElementById('remoteCodeInput');
    const remote = input.value.trim();
    if (remote) {
      document.getElementById('linkFeedback').textContent = `📡 Transmitting prong wave to ${remote}...`;
      deviceLink.connectToPet(remote);
      sound.click();
    }
  });

  document.getElementById('btnCloseProngModal').addEventListener('click', () => {
    container.innerHTML = '';
  });
}

function showIncomingChallengeModal(challenger) {
  const container = document.getElementById('challengeModalContainer');
  sound.callAlert();

  container.innerHTML = `
    <div class="link-modal-backdrop">
      <div class="link-modal-card" style="border-color: #ef4444; box-shadow: 0 16px 40px rgba(0,0,0,0.8), 0 0 24px rgba(239, 68, 68, 0.4);">
        <div class="tutorial-modal-header">
          <span class="icon">⚔️</span>
          <span class="tutorial-modal-title" style="color: #ef4444;">INCOMING P2P CHALLENGE</span>
        </div>
        <div class="tutorial-modal-body">
          <p>A rival Tamer has beamed a battle challenge across the digital prongs!</p>
          <div style="background: rgba(15,23,42,0.8); border: 1px solid #ef4444; border-radius: 8px; padding: 10px; margin: 8px 0; text-align: center;">
            <div style="font-size: 1.1rem; font-weight: bold; color: #ffffff;">${challenger.name}</div>
            <div style="font-size: 0.82rem; color: #f87171;">${challenger.speciesName} (${challenger.element})</div>
            <div style="font-size: 0.78rem; color: #94a3b8; margin-top: 4px;">HP: ${challenger.hp} | ATK: ${challenger.atk} | DEF: ${challenger.def}</div>
          </div>
          <p>Accept this duel to test your companion's mettle?</p>
        </div>
        <div class="tutorial-modal-actions">
          <button class="tutorial-btn-secondary" id="btnDeclineChallenge">DECLINE</button>
          <button class="tutorial-btn-primary" id="btnAcceptChallenge" style="background: linear-gradient(135deg, #ef4444, #b91c1c); color: #fff;">ACCEPT DUEL</button>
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
}

// P2P PRONG WEBRTC LINK
const deviceLink = new DeviceLink(
  (status) => {
    const port = document.getElementById('prongPort');
    if (status.state === 'ready') {
      port.textContent = `🔗 ${status.peerId}`;
    } else if (status.state === 'connected') {
      port.textContent = `⚡ LINKED: ${status.peerId}`;
      sound.victory();
      const fb = document.getElementById('linkFeedback');
      if (fb) fb.textContent = `⚡ LINKED TO: ${status.peerId}`;
    } else if (status.state === 'disconnected') {
      port.textContent = '🔗 PRONG';
      const fb = document.getElementById('linkFeedback');
      if (fb) fb.textContent = 'Disconnected.';
    }
  },
  (data) => {
    if (pet.isDead) return;
    if (data.type === 'battle_challenge') {
      showIncomingChallengeModal(data.challenger);
    } else if (data.type === 'battle_accept') {
      sound.victory();
      setScreenMode('battle');
      battleEngine.startBattle(pet.getBattleStats(), data.fighter, true);
    }
  }
);
deviceLink.init();

document.getElementById('prongPort').addEventListener('click', () => {
  showProngLinkModal();
});

// KEY REMAPPING INTERFACE (NO BROWSER PROMPTS/ALERTS)
function startRemapKey(buttonKey, label) {
  showToast(`⌨️ Press any key on your keyboard to bind [${label}]...`, 4000);
  const handleKeyOnce = (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.removeEventListener('keydown', handleKeyOnce, true);
    userKeyMap[buttonKey] = e.key;
    saveKeyMap(userKeyMap);
    updateKeyLabels();
    sound.select();
    showToast(`✅ Button [${label}] bound to key: "${e.key === ' ' ? 'SPACE' : e.key.toUpperCase()}"`);
    openMenu('menu_keymap');
  };
  window.addEventListener('keydown', handleKeyOnce, true);
}

// MENUS & DOCK INTERACTIONS
function openMenu(type) {
  menuIndex = 0;

  if (type === 'menu_guide') {
    menuOptions = [
      { text: '⏳ Multi-Month Real-Time Pacing', subtext: '2h Egg → 36h Baby → 7d In-Training → 35d Rookie → 90d Champion → Eternal Ascendant.' },
      { text: '📟 Konfabulator & Bubble Modes', subtext: 'Switch between Full Sanctuary, Draggable Hardware Desklet, Document PiP, or Magnetic Bubble!' },
      { text: '⚡ Host Battery & Circadian Symbiosis', subtext: 'Your pet reacts to your real device battery, AC charging, and time of day with elemental buffs.' },
      { text: '🧬 Interactive Evolution Tree', subtext: 'Inspect every species recipe and live trajectory inside the [EVOLVE] dock.' },
      { text: '🌙 Sleep Mode Protection', subtext: 'Turning off the lights in [CARE] slows satiety decay by 70% while you are away.' },
      { text: '🔄 Stage Checkpoints', subtext: 'If neglect triggers a penalty mutation, you can rewind and retry the stage!' },
      { text: '🏠 Return to Habitat', subtext: 'Close manual and return to your companion', action: () => setScreenMode('room') }
    ];
  } else if (type === 'menu_sanctuary') {
    menuOptions = [
      ...sanctuaryList.map((pData, idx) => {
        const sp = ALL_SPECIES[pData.speciesId] || ALL_SPECIES.egg_solar;
        return {
          text: `${idx === activeSlot ? '▶ ' : ''}Slot ${idx + 1}: ${pData.isDead ? '✝ DECEASED ' : ''}${pData.name} (${sp.name})`,
          subtext: `Stage: ${sp.stage} • Element: ${sp.element}`,
          action: () => switchPetSlot(idx)
        };
      }),
      ...(sanctuaryList.length < 4 ? [{
        text: '➕ Incubate New DigiEgg (New Slot)',
        subtext: 'Raise up to 4 companions simultaneously in your Sanctuary',
        action: () => openMenu('menu_eggs')
      }] : []),
      {
        text: '🕊️ Release Active Companion',
        subtext: 'Peacefully return current creature to the digital wild',
        action: () => releaseCurrentPet()
      },
      { text: '◀ Back to System', subtext: 'Return to System settings', action: () => openMenu('menu_system') }
    ];
  } else if (type === 'menu_keymap') {
    menuOptions = [
      { text: `Remap [A NEXT] (${userKeyMap.btnA.toUpperCase()})`, subtext: 'Click to bind a new keyboard key for Button A', action: () => startRemapKey('btnA', 'A NEXT') },
      { text: `Remap [B SELECT] (${userKeyMap.btnB === ' ' ? 'SPACE' : userKeyMap.btnB.toUpperCase()})`, subtext: 'Click to bind a new keyboard key for Button B', action: () => startRemapKey('btnB', 'B SELECT') },
      { text: `Remap [C BACK] (${userKeyMap.btnC === 'Escape' ? 'ESC' : userKeyMap.btnC.toUpperCase()})`, subtext: 'Click to bind a new keyboard key for Button C', action: () => startRemapKey('btnC', 'C BACK') },
      { text: '🔄 Reset Default Keys (A / SPACE / ESC)', subtext: 'Restore factory keyboard bindings', action: () => {
        userKeyMap = { btnA: 'a', btnB: ' ', btnC: 'Escape' };
        saveKeyMap(userKeyMap);
        updateKeyLabels();
        sound.select();
        showToast('✅ Restored default keybindings!');
        openMenu('menu_keymap');
      }},
      { text: '◀ Back to System', subtext: 'Return to System settings', action: () => openMenu('menu_system') }
    ];
  } else if (type === 'menu_egg_activity') {
    menuOptions = [
      { text: '🔥 Gentle Hearth Warmth Tap', subtext: 'Warm the DigiEgg shell (-15m Incubation Epoch)', action: () => {
        pet.warmEgg();
        renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.44);
        updateStageActivityUI();
        showToast('🔥 Gentle warmth tap applied! (-15m Incubation Epoch)');
        setScreenMode('room');
      }},
      { text: '🎒 Carry Egg on Expedition', subtext: 'Walk steps in the dungeon to fulfill hatch requirements', action: () => {
        expeditionLog = `Carrying ${pet.species.name} through ${expedition.currentZone.name}`;
        setScreenMode('expedition');
      }},
      { text: '🧬 View Hatch Trajectory Tree', subtext: 'Inspect Baby I species requirements', action: () => openEvolutionTree() },
      { text: '🏠 Return to Habitat', subtext: 'Close menu', action: () => setScreenMode('room') }
    ];
  } else if (type === 'menu_baby_activities') {
    menuOptions = [
      { text: `🧸 Peek-a-Boo Bonding (${pet.nurseryGamesPlayed}/3)`, subtext: '+15% Happiness, +6 Discipline & -30m Epoch', action: () => startNurseryActivity() },
      { text: `🎶 Gentle Lullaby Rocking (${pet.lullabiesSung || 0}/2)`, subtext: '+20% Energy, +Bond XP & -30m Epoch', action: () => {
        pet.singLullaby();
        renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.44);
        updateStageActivityUI();
        showToast('🎶 Soft lullaby sang! Energy restored & -30m Epoch!');
        setScreenMode('room');
      }},
      { text: `🚼 Tummy Crawl Drill (${pet.crawlsCompleted || 0}/2)`, subtext: '+1 Speed, +Discipline & -30m Epoch', action: () => {
        pet.performCrawlExercise();
        renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.44);
        updateStageActivityUI();
        showToast('🚼 Guided crawl exercise complete! +1 Speed & -30m Epoch!');
        setScreenMode('room');
      }},
      { text: '◀ Back to Train Hub', subtext: 'Return to Training Hub', action: () => setScreenMode('hub_train') }
    ];
  } else if (type === 'menu_boutique') {
    menuOptions = [
      { text: `🎨 Hardware Device Shells`, subtext: `Active: ${boutique.data.activeShell} • Gems: ${boutique.data.aetherGems}💎`, action: () => openMenu('menu_boutique_shells') },
      { text: `📺 LCD Screen Matrix Shaders`, subtext: `Active: ${boutique.data.activeShader}`, action: () => openMenu('menu_boutique_shaders') },
      { text: `🌌 Dynamic Habitat Biomes`, subtext: `Active: ${boutique.data.activeBiome}`, action: () => openMenu('menu_boutique_biomes') },
      { text: '◀ Back to System', subtext: 'Return to System settings', action: () => openMenu('menu_system') }
    ];
  } else if (type === 'menu_boutique_shells') {
    menuOptions = SHELL_THEMES.map(shell => {
      const isUnlocked = boutique.isUnlocked(shell.id);
      const isEquipped = boutique.data.activeShell === shell.id;
      const status = isEquipped ? 'EQUIPPED' : isUnlocked ? 'UNLOCKED' : `${shell.cost} Shards / ${shell.priceGems}💎`;
      return {
        text: `🎨 ${shell.name}`,
        subtext: `Status: ${status}`,
        action: () => {
          if (isUnlocked) {
            boutique.equipShell(shell.id);
            showToast(`🎨 Equipped shell: ${shell.name}!`);
            openMenu('menu_boutique_shells');
          } else if (pet.inventory.elementalShards >= shell.cost) {
            boutique.purchaseItemWithShards(shell, pet);
            showToast(`💎 Purchased & equipped ${shell.name}!`);
            openMenu('menu_boutique_shells');
          } else if (boutique.data.aetherGems >= shell.priceGems) {
            boutique.purchaseItemWithGems(shell);
            showToast(`💎 Purchased & equipped ${shell.name}!`);
            openMenu('menu_boutique_shells');
          } else {
            showToast(`❌ Need ${shell.cost} Shards or ${shell.priceGems} Gems!`);
          }
        }
      };
    });
    menuOptions.push({ text: '◀ Back to Boutique', subtext: 'Return to Cyber Boutique', action: () => openMenu('menu_boutique') });
  } else if (type === 'menu_boutique_shaders') {
    menuOptions = SCREEN_SHADERS.map(shader => {
      const isUnlocked = boutique.isUnlocked(shader.id);
      const isEquipped = boutique.data.activeShader === shader.id;
      const status = isEquipped ? 'EQUIPPED' : isUnlocked ? 'UNLOCKED' : `${shader.cost} Shards / ${shader.priceGems}💎`;
      return {
        text: `📺 ${shader.name}`,
        subtext: `Status: ${status}`,
        action: () => {
          if (isUnlocked) {
            boutique.equipShader(shader.id);
            showToast(`📺 Applied LCD filter: ${shader.name}!`);
            openMenu('menu_boutique_shaders');
          } else if (pet.inventory.elementalShards >= shader.cost) {
            boutique.purchaseItemWithShards(shader, pet);
            showToast(`💎 Purchased & applied ${shader.name}!`);
            openMenu('menu_boutique_shaders');
          } else if (boutique.data.aetherGems >= shader.priceGems) {
            boutique.purchaseItemWithGems(shader);
            showToast(`💎 Purchased & applied ${shader.name}!`);
            openMenu('menu_boutique_shaders');
          } else {
            showToast(`❌ Need ${shader.cost} Shards or ${shader.priceGems} Gems!`);
          }
        }
      };
    });
    menuOptions.push({ text: '◀ Back to Boutique', subtext: 'Return to Cyber Boutique', action: () => openMenu('menu_boutique') });
  } else if (type === 'menu_boutique_biomes') {
    menuOptions = HABITAT_BIOMES.map(biome => {
      const isUnlocked = boutique.isUnlocked(biome.id);
      const isEquipped = boutique.data.activeBiome === biome.id;
      const status = isEquipped ? 'EQUIPPED' : isUnlocked ? 'UNLOCKED' : `${biome.cost} Shards / ${biome.priceGems}💎`;
      return {
        text: `🌌 ${biome.name}`,
        subtext: `Status: ${status}`,
        action: () => {
          if (isUnlocked) {
            boutique.equipBiome(biome.id);
            showToast(`🌌 Equipped habitat: ${biome.name}!`);
            openMenu('menu_boutique_biomes');
          } else if (pet.inventory.elementalShards >= biome.cost) {
            boutique.purchaseItemWithShards(biome, pet);
            showToast(`💎 Purchased & equipped ${biome.name}!`);
            openMenu('menu_boutique_biomes');
          } else if (boutique.data.aetherGems >= biome.priceGems) {
            boutique.purchaseItemWithGems(biome);
            showToast(`💎 Purchased & equipped ${biome.name}!`);
            openMenu('menu_boutique_biomes');
          } else {
            showToast(`❌ Need ${biome.cost} Shards or ${biome.priceGems} Gems!`);
          }
        }
      };
    });
    menuOptions.push({ text: '◀ Back to Boutique', subtext: 'Return to Cyber Boutique', action: () => openMenu('menu_boutique') });
  } else if (type === 'menu_expedition_zones') {
    if (pet.isDead) {
      sound.cancel();
      showToast('💀 A deceased creature cannot embark on expeditions.');
      setScreenMode('room');
      return;
    }
    menuOptions = EXPEDITION_ZONES.map((zone, idx) => ({
      text: `🗺️ ${idx + 1}. ${zone.name}`,
      subtext: `Element: ${zone.element} • Difficulty Tier ${zone.difficulty}`,
      action: () => {
        expedition.setZone(idx);
        expeditionLog = `Arrived at ${zone.name}!`;
        setScreenMode('expedition');
      }
    }));
    menuOptions.push({ text: '◀ Back to Explore Hub', subtext: 'Return to Explore Hub', action: () => setScreenMode('hub_explore') });
  } else if (type === 'menu_battle') {
    if (pet.isDead) {
      sound.cancel();
      showToast('💀 A deceased creature cannot battle.');
      setScreenMode('room');
      return;
    }
    menuOptions = NPC_CHALLENGERS.map((npc) => ({
      text: `⚔️ ${npc.name} (${npc.speciesName})`,
      subtext: `Element: ${npc.element} • HP: ${npc.hp} • ATK: ${npc.atk} • DEF: ${npc.def}`,
      action: () => {
        setScreenMode('battle');
        battleEngine.startBattle(pet.getBattleStats(), npc, false);
      }
    }));
    menuOptions.push({ text: '◀ Back to Explore Hub', subtext: 'Return to Explore Hub', action: () => setScreenMode('hub_explore') });
  } else if (type === 'menu_system') {
    menuOptions = [
      { text: '📟 Desktop Widget & Android Bubble Hub', subtext: 'Launch Konfabulator Desklet, Document PiP, or Mobile Bubble', action: () => {
        setScreenMode('room');
        showWidgetHubModal();
      }},
      { text: '📖 Aether-Codex Encyclopedia', subtext: `View all 113 virtual monster species (${Object.keys(pet.discoveredSpecies || {}).length} discovered)`, action: () => openMenu('menu_codex') },
      { text: '💎 The Cyber Boutique', subtext: 'Unlock custom shells, LCD shaders & habitat biomes', action: () => openMenu('menu_boutique') },
      { text: '🏛️ Sanctuary Multi-Pet Manager', subtext: 'Switch between up to 4 active pet slots or incubate eggs', action: () => openMenu('menu_sanctuary') },
      { text: '🎓 Replay Interactive Tutorial', subtext: 'Step-by-step introduction to Aetheria V-Pet Neo', action: () => showTutorialDialog(0) },
      { text: '❓ Tamer Field Manual', subtext: 'Guide to epochs, care acceleration, sleep & checkpoints', action: () => openMenu('menu_guide') },
      { text: '🎵 Chiptune Ambient Soundtrack', subtext: 'Toggle or cycle procedural 8-bit background tracks', action: () => {
        if (!sound.bgmPlaying) {
          sound.startBGM();
        } else {
          sound.cycleBGMTrack();
        }
        const trackNames = ['AETHERIA DAWN', 'STARLIT SANCTUARY', 'BITSTREAM PULSE'];
        const name = trackNames[sound.bgmPatternIndex] || 'CHIPTUNE';
        const bgmBtn = document.getElementById('bgmToggle');
        if (bgmBtn) bgmBtn.textContent = `🎵 ${name}`;
        showToast(`🎶 Now Playing: ${name}`);
        sound.switchClick('heavy');
      }},
      { text: `📳 Tactile Haptics: ${sound.hapticsEnabled ? 'ENABLED' : 'DISABLED'}`, subtext: 'Toggle micro-switch vibration feedback', action: () => {
        sound.hapticsEnabled = !sound.hapticsEnabled;
        if (sound.hapticsEnabled) sound.hapticPulse(30);
        showToast(sound.hapticsEnabled ? '📳 Micro-switch haptics enabled' : '📴 Micro-switch haptics disabled');
        openMenu('menu_system');
      }},
      { text: '⌨️ Custom Key Bindings', subtext: 'Remap physical keyboard keys for A, B, and C buttons', action: () => openMenu('menu_keymap') },
      { text: '💾 Export Save Backup (.aether)', subtext: 'Download a tamper-verified backup file of your Sanctuary', action: () => {
        if (exportSaveBackup()) {
          showToast('💾 Tamper-verified .aether backup downloaded!');
        } else {
          showToast('❌ Backup export failed.');
        }
      }},
      { text: '📥 Restore Save Backup (.aether)', subtext: 'Import a previously saved .aether Sanctuary file', action: () => openBackupRestoreDialog() },
      { text: '⏩ Dev Fast-Forward (+2 Hours)', subtext: 'Advance current stage epoch by 2 hours (+25 steps)', action: () => {
        pet.stageStartedTimestamp -= (2 * 3600 * 1000);
        pet.ageDays += 2 / 24;
        pet.stepsWalked += 25;
        pet.tick();
        updateStageActivityUI();
        showToast('⏩ Fast-forwarded +2 Hours! Check EVOLVE tree.');
        openEvolutionTree();
      }},
      { text: '⏩ Dev Fast-Forward (+1 Day)', subtext: 'Advance current stage epoch by 24 hours', action: () => {
        pet.stageStartedTimestamp -= (24 * 3600 * 1000);
        pet.ageDays += 1.0;
        pet.tick();
        updateStageActivityUI();
        showToast('⏩ Fast-forwarded +1 Day!');
        openEvolutionTree();
      }},
      { text: '⏩ Dev Fast-Forward (+7 Days)', subtext: 'Advance current stage epoch by 7 days (168 hours)', action: () => {
        pet.stageStartedTimestamp -= (7 * 24 * 3600 * 1000);
        pet.ageDays += 7.0;
        pet.tick();
        updateStageActivityUI();
        showToast('⏩ Fast-forwarded +7 Days!');
        openEvolutionTree();
      }},
      { text: '🕊️ Release Active Companion', subtext: 'Peacefully release current pet into the wild', action: () => releaseCurrentPet() },
      { text: '🥚 Reset / Rebirth Active Pet', subtext: 'Reset current slot back to a fresh DigiEgg', action: () => {
        showConfirmModal(
          'REBIRTH DIGIEGG',
          'Rebirth current habitat slot as a brand new DigiEgg?',
          () => {
            pet.reset();
            updateStageActivityUI();
            setScreenMode('room');
            showToast('🥚 Primordial Hearth reset! New DigiEgg incubating.');
          },
          'REBIRTH'
        );
      }}
    ];
  } else if (type === 'menu_eggs') {
    menuOptions = EGGS.map(egg => ({
      text: `🥚 ${egg.name}`,
      subtext: `Elemental Lineage: ${egg.element} • ${egg.lore || 'Primordial DigiEgg'}`,
      action: () => {
        if (sanctuaryList.length < 4 && !pet.isDead) {
          addNewPet(egg.id);
        } else {
          pet.reset(egg.id);
          sanctuaryList[activeSlot] = serializePet(pet);
          saveSanctuaryPets(sanctuaryList);
          renderSanctuaryTabs();
          sound.evolve();
          updateStageActivityUI();
          setScreenMode('room');
        }
      }
    }));
  }

  setScreenMode(type);
}

renderSanctuaryTabs();
updateStageActivityUI();

// 6-Button Action Dock Listeners
document.querySelectorAll('.dock-btn').forEach(btn => {
  const fireAction = (e) => {
    if (e.type === 'touchstart') e.preventDefault();
    const act = btn.getAttribute('data-act');
    sound.select();
    executeAction(act);
  };
  btn.addEventListener('click', fireAction);
  btn.addEventListener('touchstart', fireAction, { passive: false });
});

function executeAction(actId) {
  switch (actId) {
    case 'ic-care':
      hubIndex = 0;
      setScreenMode(screenMode === 'hub_care' ? 'room' : 'hub_care');
      break;
    case 'ic-train':
      hubIndex = 0;
      setScreenMode(screenMode === 'hub_train' ? 'room' : 'hub_train');
      break;
    case 'ic-explore':
      hubIndex = 0;
      setScreenMode(screenMode === 'hub_explore' ? 'room' : 'hub_explore');
      break;
    case 'ic-evolve':
      if (screenMode === 'evolution_tree') {
        setScreenMode('room');
      } else {
        openEvolutionTree();
      }
      break;
    case 'ic-status':
      if (screenMode === 'status_dashboard') {
        setScreenMode('room');
      } else {
        statusTab = 0;
        setScreenMode('status_dashboard');
      }
      break;
    case 'ic-system':
      if (screenMode === 'menu_system') {
        setScreenMode('room');
      } else {
        openMenu('menu_system');
      }
      break;
  }
}

// DIRECT MOUSE & TOUCH CONTROLS ON CANVAS
function pointInRect(px, py, rect) {
  if (!rect) return false;
  return px >= rect.x && px <= (rect.x + rect.width) && py >= rect.y && py <= (rect.y + rect.height);
}

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  let isClickable = false;

  if (screenMode === 'room') {
    if (pointInRect(mx, my, renderer.hitboxes.pet)) isClickable = true;
    for (const p of renderer.hitboxes.poop) {
      if (pointInRect(mx, my, p)) isClickable = true;
    }
  } else if (screenMode === 'evolution_ceremony') {
    if (pointInRect(mx, my, renderer.hitboxes.ceremonyContinueBtn)) isClickable = true;
  } else if (screenMode === 'nursery' || screenMode === 'target_toss' || screenMode === 'meditation') {
    isClickable = true;
  } else if (screenMode === 'battle') {
    if (pointInRect(mx, my, renderer.hitboxes.battleP2)) isClickable = true;
  }

  canvas.style.cursor = isClickable ? 'pointer' : 'default';
});

function handleCanvasClickCoords(mx, my) {
  if (screenMode === 'room') {
    if (pointInRect(mx, my, renderer.hitboxes.pet)) {
      if (pet.isDead) {
        openMenu('menu_eggs');
        return;
      }
      renderer.addPetHeart(mx, my);
      if (pet.species.stageLevel === 0) {
        pet.warmEgg();
        showToast('🔥 Warmed DigiEgg shell! (-15m Incubation Epoch)');
        updateStageActivityUI();
      } else {
        pet.scoldOrPraise('praise');
        updateStageActivityUI();
      }
      sound.select();
      return;
    }

    for (const pBox of renderer.hitboxes.poop) {
      if (pointInRect(mx, my, pBox)) {
        pet.cleanPoop();
        sound.poopClean();
        updateStageActivityUI();
        return;
      }
    }
  } else if (screenMode === 'evolution_ceremony') {
    if (pointInRect(mx, my, renderer.hitboxes.ceremonyContinueBtn) || ceremonyState.progress >= 0.85) {
      sound.select();
      ceremonyState.active = false;
      setScreenMode('room');
      return;
    }
  } else if (screenMode === 'expedition') {
    if (expedition.nodeResult) {
      expedition.dismissRewardCard();
      return;
    }
    if (expedition.activePuzzle && renderer.hitboxes.puzzleOptions) {
      for (const opt of renderer.hitboxes.puzzleOptions) {
        if (pointInRect(mx, my, opt)) {
          expedition.solvePuzzleChoice(opt.index);
          return;
        }
      }
      return;
    }
    if (expedition.timingMinigame) {
      expedition.pressTimingAction();
      return;
    }
    if (expedition.activeEncounter) {
      const boxW = Math.min(480, renderer.width * 0.86);
      const bx = (renderer.width - boxW) / 2;
      const by = renderer.height * 0.60;
      if (mx >= bx && mx <= bx + boxW * 0.33 && my >= by + 75 && my <= by + 120) {
        expedition.befriendEncounter();
        return;
      }
      if (mx >= bx + boxW * 0.33 && mx <= bx + boxW * 0.66 && my >= by + 75 && my <= by + 120) {
        const rival = expedition.activeEncounter;
        expedition.activeEncounter = null;
        returnToScreenMode = 'expedition';
        setScreenMode('battle');
        battleEngine.startBattle(pet.getBattleStats(), rival, false);
        return;
      }
      if (mx >= bx + boxW * 0.66 && mx <= bx + boxW && my >= by + 75 && my <= by + 120) {
        expedition.fleeEncounter();
        return;
      }
      const rival = expedition.activeEncounter;
      expedition.activeEncounter = null;
      returnToScreenMode = 'expedition';
      setScreenMode('battle');
      battleEngine.startBattle(pet.getBattleStats(), rival, false);
      return;
    }
    if (expedition.inDungeonRun && expedition.dungeonMap) {
      if (renderer.hitboxes.dungeonDoors) {
        for (const door of renderer.hitboxes.dungeonDoors) {
          if (pointInRect(mx, my, door)) {
            expedition.moveRoom(door.dir);
            return;
          }
        }
      }
      if (renderer.hitboxes.dungeonEntity && pointInRect(mx, my, renderer.hitboxes.dungeonEntity)) {
        const currentRoom = expedition.dungeonMap.getCurrentRoom();
        if (currentRoom) currentRoom.isCleared = true;
        expedition.interactCurrentRoom();
        return;
      }
    }
    if (expedition.inDungeonRun && renderer.hitboxes.expeditionNodes) {
      for (const nodeBox of renderer.hitboxes.expeditionNodes) {
        if (pointInRect(mx, my, nodeBox)) {
          expedition.chooseNode(nodeBox.index);
          return;
        }
      }
    }
    if (!expedition.inDungeonRun) {
      const cardW = Math.min(440, renderer.width * 0.84);
      const by = renderer.height * 0.62;
      const bx = (renderer.width - cardW) / 2;
      if (mx >= bx && mx <= bx + cardW && my >= by && my <= by + 110) {
        expedition.startDungeonRun();
        return;
      }
    }
  } else if (screenMode === 'nursery') {
    triggerPeekABoo();
    return;
  } else if (screenMode === 'target_toss') {
    launchTargetOrb();
    return;
  } else if (screenMode === 'meditation') {
    channelCelestialEnergy();
    return;
  } else if (screenMode === 'battle' && battleEngine.inProgress) {
    if (pointInRect(mx, my, renderer.hitboxes.battleP2)) {
      runBattleTurn('attack');
      return;
    }
  } else if (screenMode === 'training' && trainingActive) {
    hitTrainingTarget();
    return;
  }
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;
  handleCanvasClickCoords(mx, my);
});

// PHYSICAL / VIRTUAL BUTTON LOGIC (A, B, C)
function handleButtonA() {
  sound.click();
  if (screenMode === 'room') {
    statusTab = 0;
    setScreenMode('status_dashboard');
  } else if (screenMode === 'evolution_tree') {
    const branches = pet.getEvolutionForecast().branches || [];
    if (branches.length > 0) {
      selectedBranchIdx = (selectedBranchIdx + 1) % branches.length;
      renderDOMDrawer();
    }
  } else if (screenMode === 'status_dashboard') {
    statusTab = statusTab === 0 ? 1 : 0;
    renderDOMDrawer();
  } else if (screenMode.startsWith('hub_')) {
    const cfg = getHubConfig(screenMode);
    if (cfg && cfg.cards.length > 0) {
      hubIndex = (hubIndex + 1) % cfg.cards.length;
      renderDOMDrawer();
    }
  } else if (screenMode === 'battle' && battleEngine.inProgress) {
    runBattleTurn('special');
    renderer.triggerShake(8, 300);
  } else if (screenMode === 'expedition') {
    if (expedition.nodeResult) {
      expedition.dismissRewardCard();
      return;
    }
    if (expedition.activePuzzle) {
      expedition.solvePuzzleChoice(0);
      return;
    }
    if (expedition.timingMinigame) {
      expedition.pressTimingAction();
    } else if (expedition.activeEncounter) {
      expedition.befriendEncounter();
    } else if (expedition.inDungeonRun && expedition.dungeonMap) {
      const currentRoom = expedition.dungeonMap.getCurrentRoom();
      if (currentRoom && !currentRoom.isCleared) {
        currentRoom.isCleared = true;
        expedition.interactCurrentRoom();
      } else {
        if (currentRoom?.doors.N) expedition.moveRoom('N');
        else if (currentRoom?.doors.E) expedition.moveRoom('E');
        else if (currentRoom?.doors.S) expedition.moveRoom('S');
        else if (currentRoom?.doors.W) expedition.moveRoom('W');
      }
    } else if (expedition.inDungeonRun && expedition.floorNodes.length > 0) {
      expedition.chooseNode(0);
    }
  } else if (screenMode.startsWith('menu_') && menuOptions.length > 0) {
    menuIndex = (menuIndex + 1) % menuOptions.length;
    renderDOMDrawer();
  }
}

function handleButtonB() {
  sound.select();
  if (screenMode === 'room') {
    openEvolutionTree();
    return;
  }
  if (screenMode === 'evolution_tree') {
    if (pet.evolutionReady) {
      triggerEvolutionNow();
    } else if (pet.hasFailedStage) {
      promptRetryStage();
    } else {
      showToast('⏳ Continue caring and training to complete this stage epoch!');
    }
    return;
  }
  if (screenMode === 'evolution_ceremony') {
    if (ceremonyState.progress >= 0.85) {
      ceremonyState.active = false;
      setScreenMode('room');
    }
    return;
  }
  if (screenMode === 'status_dashboard') {
    statusTab = statusTab === 0 ? 1 : 0;
    renderDOMDrawer();
    return;
  }
  if (screenMode.startsWith('hub_')) {
    const cfg = getHubConfig(screenMode);
    if (cfg && cfg.cards[hubIndex] && cfg.cards[hubIndex].action) {
      cfg.cards[hubIndex].action();
    }
    return;
  }
  if (screenMode === 'nursery') {
    triggerPeekABoo();
    return;
  }
  if (screenMode === 'target_toss') {
    launchTargetOrb();
    return;
  }
  if (screenMode === 'meditation') {
    channelCelestialEnergy();
    return;
  }
  if (screenMode === 'codex_detail') {
    openMenu('menu_codex');
    return;
  }
  if (screenMode === 'training') {
    hitTrainingTarget();
    return;
  }
  if (screenMode === 'battle' && battleEngine.inProgress) {
    runBattleTurn('attack');
    return;
  }
  if (screenMode === 'expedition') {
    if (expedition.nodeResult) {
      expedition.dismissRewardCard();
      return;
    }
    if (expedition.activePuzzle) {
      expedition.solvePuzzleChoice(1);
      return;
    }
    if (expedition.timingMinigame) {
      expedition.pressTimingAction();
      return;
    }
    if (expedition.activeEncounter) {
      const rival = expedition.activeEncounter;
      expedition.activeEncounter = null;
      returnToScreenMode = 'expedition';
      setScreenMode('battle');
      battleEngine.startBattle(pet.getBattleStats(), rival, false);
      return;
    }
    if (!expedition.inDungeonRun) {
      expedition.startDungeonRun();
      return;
    }
    if (expedition.inDungeonRun && expedition.dungeonMap) {
      const currentRoom = expedition.dungeonMap.getCurrentRoom();
      if (currentRoom?.doors.E) { expedition.moveRoom('E'); return; }
      if (currentRoom?.doors.S) { expedition.moveRoom('S'); return; }
      return;
    }
    if (expedition.floorNodes.length > 1) {
      expedition.chooseNode(1);
      return;
    }
    return;
  }
  if (screenMode.startsWith('menu_')) {
    const selected = menuOptions[menuIndex];
    if (selected && selected.action) {
      selected.action();
    } else {
      setScreenMode('room');
    }
    return;
  }
}

function handleButtonC() {
  sound.cancel();
  if (screenMode === 'room') {
    openMenu('menu_system');
    return;
  }
  if (screenMode === 'evolution_ceremony') {
    ceremonyState.active = false;
    setScreenMode('room');
    return;
  }
  if (screenMode === 'codex_detail') {
    openMenu('menu_codex');
    return;
  }
  if (screenMode === 'expedition') {
    if (expedition.nodeResult) {
      expedition.dismissRewardCard();
      return;
    }
    if (expedition.activePuzzle) {
      expedition.solvePuzzleChoice(2);
      return;
    }
    if (expedition.activeEncounter) {
      expedition.fleeEncounter();
      return;
    }
    if (expedition.inDungeonRun && expedition.floorNodes.length > 2) {
      expedition.chooseNode(2);
      return;
    }
    expedition.inDungeonRun = false;
    setScreenMode('room');
    return;
  }
  setScreenMode('room');
}

function bindMobileButton(elementId, handler) {
  const btn = document.getElementById(elementId);
  if (!btn) return;
  btn.addEventListener('click', (e) => {
    handler(e);
  });
  btn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    btn.classList.add('active');
    handler(e);
  }, { passive: false });
  btn.addEventListener('touchend', (e) => {
    e.preventDefault();
    btn.classList.remove('active');
  }, { passive: false });
  btn.addEventListener('touchcancel', () => {
    btn.classList.remove('active');
  });
}

bindMobileButton('btn-a', handleButtonA);
bindMobileButton('btn-b', handleButtonB);
bindMobileButton('btn-c', handleButtonC);

// Keyboard controls with Dynamic User Remapping
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (screenMode === 'expedition' && expedition.inDungeonRun && expedition.dungeonMap) {
    if (e.key === 'ArrowUp' || k === 'w') { expedition.moveRoom('N'); return; }
    if (e.key === 'ArrowDown' || k === 's') { expedition.moveRoom('S'); return; }
    if (e.key === 'ArrowLeft' || k === 'a') { expedition.moveRoom('W'); return; }
    if (e.key === 'ArrowRight' || k === 'd') { expedition.moveRoom('E'); return; }
    if (k === 'e' || e.key === 'Enter') {
      const currentRoom = expedition.dungeonMap.getCurrentRoom();
      if (currentRoom && !currentRoom.isCleared) {
        currentRoom.isCleared = true;
        expedition.interactCurrentRoom();
      }
      return;
    }
  }
  if (screenMode === 'expedition' && expedition.currentFork) {
    if (e.key === '1') { expedition.choosePathFork('ancient_shrine'); return; }
    if (e.key === '2') { expedition.choosePathFork('wild_grove'); return; }
    if (e.key === '3') { expedition.choosePathFork('beast_lair'); return; }
  }
  if (screenMode.startsWith('menu_') && menuOptions.length > 0) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      menuIndex = (menuIndex + 1) % menuOptions.length;
      sound.wheelScroll(1);
      renderDOMDrawer();
      return;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      menuIndex = (menuIndex - 1 + menuOptions.length) % menuOptions.length;
      sound.wheelScroll(-1);
      renderDOMDrawer();
      return;
    }
  }

  if (k === userKeyMap.btnA.toLowerCase() || (userKeyMap.btnA === 'ArrowUp' && e.key === 'ArrowUp')) {
    handleButtonA();
  } else if (k === userKeyMap.btnB.toLowerCase() || (userKeyMap.btnB === ' ' && e.key === ' ') || e.key === 'Enter') {
    e.preventDefault();
    handleButtonB();
  } else if (k === userKeyMap.btnC.toLowerCase() || (userKeyMap.btnC === 'Escape' && e.key === 'Escape')) {
    handleButtonC();
  }
});

// ANIMATION AND RENDER LOOP
let animFrame = 0;
let petWalkOffset = 0;
let petWalkDir = 1;

setInterval(() => {
  animFrame = (animFrame === 0) ? 1 : 0;
  renderer.animationTick++;
  if ((screenMode === 'room' || isDomDrawerMode(screenMode)) && pet.species.stageLevel > 0 && !pet.isSleeping && !pet.isDead) {
    petWalkOffset += petWalkDir * 1.5;
    if (petWalkOffset > 15) petWalkDir = -1;
    if (petWalkOffset < -15) petWalkDir = 1;
  }
}, 400);

// Deterministic simulation heartbeat tick (every 15 seconds)
let notifiedEvoReady = false;
setInterval(() => {
  const res = pet.tick();
  telemetry.applySymbiosisTick(pet);
  telemetry.notifyTamerIfNeeded(pet, false);
  updateStageActivityUI();
  if (res && res.event === 'evolution_ready' && !notifiedEvoReady) {
    notifiedEvoReady = true;
    showToast('✨ Evolution Epoch Complete! Open 🧬 EVOLVE to ascend!');
  } else if (!pet.evolutionReady) {
    notifiedEvoReady = false;
  }
}, 15000);

function render() {
  const speechObj = getContextualSpeech(pet, telemetry.snapshot);

  // Render Konfabulator hardware desklet / Document PiP / Magnetic Bubble frames when active
  if (widgetCtrl.mode !== 'sanctuary' || widgetCtrl.pipWindow) {
    widgetCtrl.renderFrame(pet, animFrame, speechObj);
  }

  if (screenMode === 'room' || isDomDrawerMode(screenMode)) {
    // Keep the animated pet & habitat alive behind the glassmorphic DOM drawer!
    renderer.clear();
    renderer.renderPet(pet, animFrame, petWalkOffset, 0);
  } else if (screenMode === 'evolution_ceremony') {
    const elapsed = performance.now() - ceremonyState.startTime;
    ceremonyState.progress = Math.min(1, elapsed / ceremonyState.duration);
    if (ceremonyState.progress >= 0.48 && !ceremonyState.confettiFired) {
      ceremonyState.confettiFired = true;
      confetti({ particleCount: 85, spread: 70, origin: { y: 0.55 } });
    }
    renderer.renderEvolutionCeremony(ceremonyState);
  } else if (screenMode === 'nursery') {
    renderer.renderNurseryScene(pet, nurseryState);
  } else if (screenMode === 'target_toss') {
    tossState.targetY += tossState.targetDir;
    const minY = renderer.height * 0.25;
    const maxY = renderer.height * 0.65;
    if (tossState.targetY <= minY) tossState.targetDir = Math.abs(tossState.targetDir);
    if (tossState.targetY >= maxY) tossState.targetDir = -Math.abs(tossState.targetDir);
    renderer.renderTargetTossScene(pet, tossState);
  } else if (screenMode === 'meditation') {
    renderer.renderMeditationScene(pet, medState);
  } else if (screenMode === 'training') {
    renderer.clear();
    renderer.renderPet(pet, animFrame, -20, trainingPunch);

    if (trainingActive) {
      needlePos += needleDir;
      if (needlePos >= 100 || needlePos <= 0) needleDir *= -1;
    }

    const barW = Math.min(260, renderer.width * 0.6);
    const barH = 16;
    const barX = (renderer.width - barW) / 2;
    const barY = renderer.height * 0.22;

    renderer.ctx.fillStyle = '#0f172a';
    renderer.ctx.fillRect(barX - 4, barY - 4, barW + 8, barH + 8);
    renderer.ctx.strokeStyle = '#38bdf8';
    renderer.ctx.lineWidth = 2;
    renderer.ctx.strokeRect(barX - 4, barY - 4, barW + 8, barH + 8);

    renderer.ctx.fillStyle = '#1e293b';
    renderer.ctx.fillRect(barX, barY, barW, barH);
    renderer.ctx.fillStyle = 'rgba(16, 185, 129, 0.6)';
    renderer.ctx.fillRect(barX + barW * 0.6, barY, barW * 0.25, barH);
    renderer.ctx.fillStyle = '#f43f5e';
    renderer.ctx.fillRect(barX + (barW * needlePos) / 100, barY - 3, 5, barH + 6);
  } else if (screenMode === 'battle') {
    if (battleEngine.inProgress) {
      renderer.renderBattleScene(battleEngine.p1, battleEngine.p2, battleActionP1, battleActionP2, battleEffect, returnToScreenMode === 'expedition' ? expedition.currentZone?.element : null);
    }
  } else if (screenMode === 'expedition') {
    if (expedition.timingMinigame) {
      expedition.updateTimingMinigame();
    }
    renderer.renderExpeditionScene(pet, expedition.currentZone, expeditionLog, animFrame, expedition.isStepping, expedition);
  }

  requestAnimationFrame(render);
}
requestAnimationFrame(render);

function openBackupRestoreDialog() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.aether,.json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      const res = importSaveBackup(content);
      if (res.success) {
        sound.victory();
        showToast(`🎉 Verified restore successful! (${res.count} pets loaded). Reloading...`);
        setTimeout(() => window.location.reload(), 1200);
      } else {
        sound.cancel();
        showToast(`❌ Restore failed: ${res.reason}`);
      }
    };
    reader.readAsText(file);
  };
  input.click();
}
