import { chooseStart } from './sync/start.js';
import { seedPlaytest } from './playtest.js';
import { moveBed } from './habits.js';
import { sitterActive } from './sitter.js';
import { bindSitter } from './ui/sitter.js';
import { bindQuietAlerts } from './quiet_alerts.js';
import { bindFloatingCare, floatCompanion, nativePlatform } from './native_bridge.js';
import { publishCompanion } from './companion_surface.js';
import { bindSill } from './ui/sill.js';
import { waitingFind } from './finds.js';
import './style.css';
import { journalMarkup } from './ui/journal.js';
import { dailyProgress } from './ui/nursery_progress.js';
import './ui/sanctuary.css';
import './ui/care_recovery.css';
import './ui/viewport_layout.css';
import { stageNotices } from './ui/stage_notices.js';
import confetti from 'canvas-confetti';
import { PRODUCT, LABELS, MUSIC_TRACKS } from './brand.js';
import { homecoming, observation } from './observations.js';
import { seasonArchive } from './ui/season_archive.js';
import { WORLD_GLOSSARY, EGG_ORIGIN_THEORIES, EGG_ORIGIN_NOTE } from './lore.js';
import { spectrumGlyph } from './ui/glyphs.js';
import { welcomeEgg, scanDrift, acceptArrival, discardArrival, driftfallCooldown } from './driftfall.js';
import { driftfallMenuOptions } from './ui/driftfall_menu.js';
import { mountDungeonTouchControls } from './ui/touch_controls.js';
import { applyRendererViewport, observeViewportLayout, setDungeonMode } from './ui/layout.js';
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
  importSaveBackup,
  initSaveCoordinator,
  getSaveCoordinatorState,
  getDriftfallState
} from './storage.js';
import { ExpeditionEngine, EXPEDITION_ZONES } from './adventure.js';
import { boutique, SHELL_THEMES, SCREEN_SHADERS, HABITAT_BIOMES } from './boutique.js';
import { CompanionTelemetry, getContextualSpeech } from './telemetry.js';
import { WidgetController, KONFAB_SKINS } from './widget.js';
import { normalizeWidgetAction } from './widget_actions.js';
import { focusFirst, trapFocus, prefersReducedMotion } from './a11y.js';
import { escapeHtml } from './ui/overlays.js';
import { createToastController } from './ui/toast.js';
import { HabitatRails } from './ui/habitat_rails.js';
import { getHubConfig as buildHubConfig } from './ui/hub_config.js';
import { showWidgetHubModal as showWidgetHubModalView } from './ui/widget_hub.js';
import { createP2PPanel } from './ui/p2p_panel.js';
import { createTrustStore } from './p2p_trust.js';
import { statusDashboardMarkup } from './ui/status_view.js';
import { codexDetailMarkup } from './ui/codex_view.js';
import { createTutorial } from './ui/tutorial.js';
import { createOnboarding } from './ui/coach.js';
import { createRuntimeStatusUI } from './ui/runtime_status.js';
import { COMBO_SYMBOLS } from './combo_drill.js';
import { createTrainingDrills } from './training_drills.js';
import { evolutionTreeMarkup } from './ui/evolution_view.js';
import { mountGoalStrip, renderGoalStrip } from './ui/goal_strip.js';
import { openRenameModal } from './ui/rename_modal.js';
import { isDevToolsEnabled, devToolsMenuOptions } from './ui/system_dev_tools.js';
import { buildAwaySummary } from './ui/away_summary.js';
import { createConfirmModal } from './ui/confirm_modal.js';
import './ui/goal_strip.css';
await spriteEngine.loadAll();

// Check URL parameters for startup mode (`?mode=konfab`, `?mode=bubble`, or `?popout=minimal`)
const urlParams = new URLSearchParams(window.location.search);
const startupModeParam = urlParams.get('mode');
const initialCareParam = urlParams.get('care');
const isMinimalPopout = urlParams.get('popout') === 'minimal';
const devToolsEnabled = isDevToolsEnabled(window.location.search);
if (isMinimalPopout) {
  document.body.classList.add('minimal-popout');
}

// Track deferred PWA installation prompt for borderless desktop widget install
let deferredInstallPrompt = null;
const installPromptRef = {
  get value() { return deferredInstallPrompt; },
  set value(next) { deferredInstallPrompt = next; }
};
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

if (import.meta.env.DEV && import.meta.env.MODE === 'playtest') seedPlaytest();
await chooseStart();
// User-configurable Keymap
let userKeyMap = getKeyMap();

// Multi-Pet Sanctuary Management
let sanctuaryList = getSanctuaryPets();
let activeSlot = getActiveSlotIndex();

if (!sanctuaryList || sanctuaryList.length === 0) {
  const initial = loadSavedPet();
  sanctuaryList = [initial || serializePet(new Pet(null, welcomeEgg()))];
  saveSanctuaryPets(sanctuaryList);
}

if (activeSlot >= sanctuaryList.length) {
  activeSlot = 0;
  setActiveSlotIndex(0);
}

const bootSlot = activeSlot;
const bootPetRecord = sanctuaryList[bootSlot];
const bootAwayMs = Math.max(0, Date.now() - (Number(bootPetRecord?.lastSimTimestamp) || Date.now()));

let pet = new Pet(sanctuaryList[activeSlot]);
window.pet = pet;
initSaveCoordinator();
boutique.applyActiveCosmetics();

// Setup Fullscreen Stage DOM with Streamlined 2-Bar HUD, Glassmorphic DOM Panel Drawer, Habitat Companion Card & 6-Button Action Dock
const app = document.querySelector('#app');
app.innerHTML = `
<div class="fullscreen-stage">
  <canvas id="lcdCanvas" tabindex="0" role="img" aria-label="${LABELS.habitatCanvas}" aria-describedby="canvasHelp" aria-keyshortcuts="1 2 3 4"></canvas>
  <p id="canvasHelp" class="sr-only">The habitat canvas shows your companion and its elemental environment. Use the CARE, TRAIN, EXPLORE, EVOLVE, STATUS and SYSTEM buttons, or the A, B and C keys, to interact. Tap or click the companion to bond or warm an egg.</p>
</div>

<div class="hud-layer">
  <a class="skip-link" href="#mainActionDock">Skip to action controls</a>
  <h1 class="sr-only">${PRODUCT.name}</h1>
  <!-- COMPACT TOP STATUS & SANCTUARY HEADER -->
  <header class="hud-top-bar" aria-label="Companion status">
    <div class="top-bar-meta-row">
      <div class="brand-badge">
        <span class="brand-title">${PRODUCT.hudTitle}</span>
        <span class="brand-tag">${PRODUCT.hudTag}</span>
      </div>

      <!-- PET SLOTS TABS -->
      <div class="pet-slots-bar" id="petSlotsBar"></div>

      <div class="top-right-deck">
        <div class="tools-menu" id="toolsMenu">
          <button class="action-pill-btn tools-toggle" id="btnToolsMenu" aria-expanded="false" aria-controls="toolsMenuPanel" title="Companion modes, sensors and install options">🛠️ TOOLS</button>
          <div class="tools-panel" id="toolsMenuPanel" hidden>
            <div class="tools-panel-title">COMPANION MODES</div>
            <button class="action-pill-btn tools-wide" id="btnKonfabMode" title="Switch to Draggable Konfabulator Hardware Desklet">📟 KONFAB WIDGET</button>
            <button class="action-pill-btn tools-wide" id="btnBubbleMode" title="Switch to Magnetic Edge-Snapping Mobile Bubble Orb">🫧 BUBBLE ORB</button>
            <button class="action-pill-btn tools-wide" id="btnRoam" hidden>✦ DESKTOP PET</button>
            <button class="action-pill-btn tools-wide" id="btnFloatOnTop" title="Pop Out Always-On-Top Frameless OS Companion Window (Document PiP)">📌 FLOAT ON TOP</button>
            <button class="action-pill-btn tools-wide" id="btnSitter">ARRANGE A SITTER</button>
            <button class="action-pill-btn tools-wide" id="btnWidgetHub" title="Widget, Desktop Install & Companion Bubble Setup">📲 INSTALL / WIDGET HUB</button>
            <button class="action-pill-btn tools-wide" id="toggleReadings" aria-pressed="false">HABITAT READINGS</button>
            <div class="tools-panel-title">SENSORS &amp; ALERTS</div>
            <button class="action-pill-btn tools-wide" id="btnMotionPermission" title="Request device-motion access (required by iOS)">📱 ENABLE MOTION</button>
            <button class="action-pill-btn tools-wide" id="btnNotificationPermission" title="Toggle quiet discoveries, at most once a day between 9 am and 8 pm">🔔 ENABLE ALERTS</button>
            <div class="tools-status" id="permissionStatus">MOTION: PROMPT · ALERTS: DEFAULT</div>
            <div class="tools-panel-title">NATIVE APP</div>
            <div class="tools-status" id="nativeStatus">NATIVE: WEB / PWA</div>
          </div>
        </div>
        <span class="save-status-pill" id="saveStatus" role="status" aria-live="polite" title="Save status">💾 READY</span>
        <button class="action-pill-btn" id="prongPort" title="Tap to Link Prongs via WebRTC" aria-label="Open P2P Prong link">🔗 PRONG</button>
        <button class="sfx-toggle-btn" id="soundToggle" title="Toggle Sound FX">🔊 SFX</button>
        <button class="sfx-toggle-btn" id="bgmToggle" title="Toggle Procedural 8-bit Ambient BGM">🎵 BGM: OFF</button>
      </div>
    </div>

    <!-- LIVE VITALS, HOST TELEMETRY & EPOCH TRAJECTORY STRIP -->
    <div class="live-vitals-strip" id="liveVitalsStrip"></div>

    <!-- NEXT GOAL / BOUNTY / SUPPLY RAIL -->
    <div class="daily-goal-strip" id="dailyGoalStrip" aria-label="Next goals and care supplies"></div>

    <!-- RUN RESUME / SAVE CONFLICT BANNERS -->
    <div class="runtime-banner-stack" id="runtimeBannerStack" aria-live="polite"></div>
  </header>

  <!-- DESKTOP HABITAT TELEMETRY RAIL -->
  <aside class="habitat-rail habitat-rail-left" id="habitatTelemetryRail" aria-label="Habitat readings">
    <div class="rail-kicker">HABITAT READINGS</div>
    <div class="rail-row"><span>STAGE</span><strong id="railStage">EGG</strong></div>
    <div class="rail-row"><span>ELEMENT</span><strong id="railElement">FIRE</strong></div>
    <div class="rail-row"><span>BOND</span><strong id="railBond">LV.1</strong></div>
    <div class="rail-row"><span>CIRCADIAN</span><strong id="railCircadian">DAY</strong></div>
    <div class="rail-row"><span>HOST</span><strong id="railHost">AC</strong></div>
    <div class="rail-divider"></div>
    <div class="rail-meter-label"><span>STAGE EPOCH</span><span id="railEpochPct">0%</span></div>
    <div class="rail-meter-track"><div class="rail-meter-fill" id="railEpochFill"></div></div>
    <div class="rail-foot" id="railFoot">SECTOR 07 // ONLINE</div>
  </aside>

  <!-- DESKTOP SANCTUARY ACTIVITY LOG -->
  <aside class="habitat-log-rail" id="habitatLogRail" aria-label="Sanctuary activity log">
    <div class="rail-kicker">SANCTUARY LOG</div>
    <div class="rail-log-lines" id="habitatLogLines"></div>
    <div class="rail-foot">${LABELS.cast} // LIVE</div>
  </aside>

  <!-- ORGANIC HABITAT COMPANION CARD & LIVE SPEECH BUBBLE -->
  <div class="habitat-companion-card" id="habitatCompanionCard">
    <div class="companion-nameplate-pill" id="companionNameplatePill">
      <span id="sitterBadge" hidden>☕ Sitter on</span>
      <span id="companionNameText">${pet.name}</span>
      <span class="stage-chip" id="companionStageChip">${pet.species.stage}</span>
    </div>
    <div class="companion-speech-bubble" id="companionSpeechBubble">
      ✨ Listening for a sound in the Static…
    </div>
    <div id="sill"></div>
  </div>

  <!-- CRISP HTML/CSS GLASSMORPHIC DRAWER PANEL (CARE, TRAIN, EXPLORE, EVOLVE, STATUS, SYSTEM) -->
  <section class="hud-panel-drawer" id="hudPanelDrawer" role="dialog" aria-modal="false" aria-labelledby="drawerTitle"></section>

  <!-- STREAMLINED 6-BUTTON BOTTOM DOCK & CONTROLLER TRIAD -->
  <footer class="hud-bottom-controls" aria-label="Action controls">
    <div class="hud-dock-wrapper">
      <div class="hud-dock" id="mainActionDock">
        <button class="dock-btn" data-act="ic-care" id="dockBtnCare" aria-label="CARE" title="Meals, Hygiene, Sleep & Medicine">
          <span class="icon" aria-hidden="true">🍖</span>
          <span class="label">CARE</span>
          <span class="dock-badge" id="badgeCare" aria-hidden="true" style="display: none;">!</span>
        </button>
        <button class="dock-btn" data-act="ic-train" id="dockBtnTrain" aria-label="TRAIN" title="Stage Bonding, Power Drills, Target Toss & Relic Forge">
          <span class="icon" aria-hidden="true">🥊</span>
          <span class="label">TRAIN</span>
        </button>
        <button class="dock-btn" data-act="ic-explore" id="dockBtnExplore" aria-label="EXPLORE" title="Rogue-lite Dungeons, Colosseum Arena & P2P Duels">
          <span class="icon" aria-hidden="true">🧭</span>
          <span class="label">EXPLORE</span>
        </button>
        <button class="dock-btn" data-act="ic-evolve" id="dockBtnEvolve" aria-label="EVOLVE" title="Interactive Evolution Tree & Live Trajectory Forecast">
          <span class="icon" aria-hidden="true">🧬</span>
          <span class="label">EVOLVE</span>
          <span class="dock-badge badge-evo" id="badgeEvolve" aria-hidden="true" style="display: none;">READY</span>
        </button>
        <button class="dock-btn" data-act="ic-status" id="dockBtnStatus" aria-label="STATUS" title="Visual RPG Attributes, Care Record & Stage Bounties">
          <span class="icon" aria-hidden="true">📊</span>
          <span class="label">STATUS</span>
        </button>
        <button class="dock-btn" data-act="ic-system" id="dockBtnSystem" aria-label="SYSTEM" title="${LABELS.codex}, Boutique, Sanctuary, Keymap & Backups">
          <span class="icon" aria-hidden="true">⚙️</span>
          <span class="label">SYSTEM</span>
        </button>
      </div>
    </div>

    <div class="bottom-meta-row">
      <button type="button" class="prompt-hint" id="statusHint" title="Launch current stage bonding activity">
        ⏳ Synchronizing ${PRODUCT.name} habitat...
      </button>

      <div class="controller-triad">
        <button class="control-btn btn-a" id="btn-a" aria-label="Button A — next" title="Key mapped to: ${userKeyMap.btnA}">A<span class="sub-key" aria-hidden="true" id="subKeyA">${userKeyMap.btnA.toUpperCase()}</span></button>
        <button class="control-btn btn-b" id="btn-b" aria-label="Button B — select" title="Key mapped to: ${userKeyMap.btnB === ' ' ? 'SPACE' : userKeyMap.btnB}">B<span class="sub-key" aria-hidden="true" id="subKeyB">${userKeyMap.btnB === ' ' ? 'SPC' : userKeyMap.btnB.toUpperCase()}</span></button>
        <button class="control-btn btn-c" id="btn-c" aria-label="Button C — back" title="Key mapped to: ${userKeyMap.btnC}">C<span class="sub-key" aria-hidden="true" id="subKeyC">${userKeyMap.btnC === 'Escape' ? 'ESC' : userKeyMap.btnC.toUpperCase()}</span></button>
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
<div class="hud-toast-banner" id="hudToast" aria-hidden="true"></div>
<div class="sr-only" id="toastLive" role="status" aria-live="polite" aria-atomic="true"></div>
<div class="sr-only" id="gameStatus" role="status" aria-live="polite" aria-atomic="true"></div>
<div id="confirmModalContainer"></div>
`;

const habitatRails = new HabitatRails();
const readings = document.getElementById('toggleReadings');
readings.onclick = () => {
  const enabled = readings.getAttribute('aria-pressed') !== 'true';
  readings.setAttribute('aria-pressed', String(enabled));
  sound.select();
  updateCompanionCard();
};
const { showToast } = createToastController({ onLog: (message) => habitatRails.push(message) });

const canvas = document.getElementById('lcdCanvas');
const renderer = new LCDRenderer(canvas);
const sill = bindSill({
  getSlots: () => sanctuaryList, getIndex: () => activeSlot,
  getPet: () => pet, refresh: updateCompanionCard, save: autoSave,
  celebrate: note => {
    renderer.addPetHeart(canvas.width / 2, canvas.height * 0.45);
    showToast(note, 6500);
    sound.victory();
  }
});

// Initialize Ambient Living Telemetry (Host Battery, Network, Circadian Symbiosis)
const telemetry = new CompanionTelemetry({
  onUpdate: () => {
    updateCompanionCard();
    updateLiveBars();
  }
});
telemetry.init();
bindQuietAlerts(() => pet);

// Initialize Konfabulator Desklet + Magnetic Mobile Bubble Controller
const androidOverlay = nativePlatform() === 'android';
const widgetCtrl = new WidgetController({
  launchOverlay: androidOverlay ? () => floatCompanion(showToast) : null,
  getPet: () => pet,
  getTelemetry: () => telemetry.snapshot,
  onQuickAction: (actionId) => handleWidgetCareAction(actionId),
  onToast: (message) => showToast(message),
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

// Drawer focus management: keep keyboard focus inside the open panel and
// restore it to the triggering dock button when the panel closes.
const drawerElement = document.getElementById('hudPanelDrawer');
if (drawerElement) {
  trapFocus(drawerElement);
  new MutationObserver(() => {
    if (!drawerElement.classList.contains('open')) return;
    const title = drawerElement.querySelector('.drawer-title');
    if (title && title.id !== 'drawerTitle') {
      title.id = 'drawerTitle';
      title.setAttribute('role', 'heading');
      title.setAttribute('aria-level', '2');
    }
    if (drawerElement.contains(document.activeElement)) return;
    const selector = pendingDrawerFocusSelector;
    pendingDrawerFocusSelector = null;
    const preferred = selector ? drawerElement.querySelector(selector) : null;
    requestAnimationFrame(() => {
      if (preferred && preferred.isConnected) preferred.focus({ preventScroll: true });
      else focusFirst(drawerElement);
    });
  }).observe(drawerElement, { childList: true });
}

const viewportLayout = observeViewportLayout(renderer, () => touchControls, () => positionCompanionCard());

// Apply startup URL mode (`?mode=konfab` or `?mode=bubble`)
if (startupModeParam === 'konfab' || startupModeParam === 'bubble') {
  widgetCtrl.setMode(startupModeParam);
}

// UI Modes & Interactive View State
let screenMode = 'room';
let touchControls = null;
let runtimeStatus = null;
let lastFocusedBeforeDrawer = null;
let pendingDrawerFocusSelector = null;
let lastAnnouncement = '';
let lastAnnouncedMood = '';
let p2pPanel = null;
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

function positionCompanionCard() {
  const card = document.getElementById('habitatCompanionCard');
  const headerEl = document.querySelector('.hud-top-bar');
  if (!card || !headerEl) return;
  card.style.top = `${Math.ceil(headerEl.getBoundingClientRect().bottom + 10)}px`;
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
  positionCompanionCard();
  sill.sync();
  const showRails = showCard && window.innerWidth >= 1200 && readings.getAttribute('aria-pressed') === 'true';
  habitatRails.setVisible(showRails);

  const speechObj = getContextualSpeech(pet, telemetry.snapshot);
  publishCompanion(pet, speechObj);
  if (nameEl) nameEl.textContent = `${pet.name} (${pet.species.name})`;
  if (stageEl) stageEl.textContent = `${pet.species.stage} • ${speechObj.env?.circadianLabel || PRODUCT.hudTitle}`;
  if (speechEl) {
    speechEl.textContent = speechObj.text;
    speechEl.classList.toggle('urgent', Boolean(speechObj.urgent || speechObj.priority === 'urgent'));
    speechEl.classList.toggle('evolution', speechObj.priority === 'evolution');
  }

  // Announce only transitions into a critical/evolution state, never each tick.
  const isImportantSpeech = speechObj.priority === 'urgent' || speechObj.priority === 'evolution';
  if (isImportantSpeech && lastAnnouncedMood !== speechObj.moodTag) {
    lastAnnouncedMood = speechObj.moodTag;
    announce(speechObj.text);
  } else if (!isImportantSpeech) {
    lastAnnouncedMood = '';
  }
}

function handleWidgetCareAction(actionId) {
  // Widget / bubble actions use short IDs (`feed`, `train`, `evolve`) while
  // notifications and legacy callers use care IDs (`feed_meat`, `heal`).
  // A pure mapping module normalises them so every entry point shares one path.
  const action = normalizeWidgetAction(actionId);

  if (action === 'feed_meat') {
    if (pet.species.stageLevel === 0) {
      pet.warmEgg();
      sound.victory();
      showToast('🔥 Warmed egg shell! (-30s Incubation Epoch)');
    } else if ((pet.inventory?.meat || 0) <= 0) {
      sound.cancel();
      showToast('❌ Out of Protein Meat! Forage in a dungeon or wait for the daily supply drop.');
    } else if (pet.feedMeat()) {
      sound.eat();
      showToast(`🍖 Fed Protein Meat! (${pet.inventory.meat} left, -10m Epoch)`);
    } else {
      sound.cancel();
      showToast('❌ Companion is asleep or already full!');
    }
  } else if (action === 'feed_berry') {
    if (pet.species.stageLevel === 0) {
      pet.warmEgg();
      sound.victory();
      showToast('🔥 Warmed egg shell! (-30s Incubation Epoch)');
    } else if ((pet.inventory?.energyBerries || 0) <= 0) {
      sound.cancel();
      showToast('❌ Out of Agility Berries! Forage in a dungeon or wait for the daily supply drop.');
    } else if (pet.feedSnack()) {
      sound.eat();
      showToast(`🍒 Fed Agility Berry! (${pet.inventory.energyBerries} left, +Energy & Happiness)`);
    } else {
      sound.cancel();
      showToast('❌ Companion is asleep or already full!');
    }
  } else if (action === 'clean') {
    if (pet.cleanPoop()) {
      sound.poopClean();
      showToast('✨ Habitat scrubbed sparkling clean! (+15% Happiness)');
    } else {
      sound.select();
      showToast('✨ Habitat is already spotless!');
    }
  } else if (action === 'train') {
    if (pet.species.stageLevel === 0) {
      pet.warmEgg();
      sound.victory();
      showToast('🔥 Warmed egg shell! (-30s Incubation Epoch)');
    } else if (pet.train(true)) {
      showToast('🏋️ Quick power drill complete! +ATK/SPD & -30m Epoch');
    } else {
      sound.cancel();
      showToast('⚡ Not enough energy for a drill. Feed an Agility Berry!');
    }
  } else if (action === 'bond') {
    if (pet.species.stageLevel === 0) {
      pet.warmEgg();
      sound.victory();
      showToast('🔥 Warmed egg shell! (-30s Epoch)');
    } else {
      pet.scoldOrPraise('praise');
      pet.applyCareAcceleration(15);
      sound.victory();
      showToast(`💖 Bonded with ${pet.name}! (+Happiness, +Discipline & -15m Epoch)`);
    }
  } else if (action === 'sleep') {
    if (pet.species.stageLevel === 0) {
      showToast('🥚 Eggs rest continuously while incubating!');
    } else {
      pet.toggleSleep();
      sound.select();
      showToast(pet.isSleeping ? '🌙 Lights out! Decay slowed by 70%.' : '☀️ Lights on! Companion is awake.');
    }
  } else if (action === 'heal') {
    if (pet.isSick) {
      pet.heal();
      sound.victory();
      showToast('💊 Nanomedicine administered! Companion cured.');
    } else {
      sound.select();
      showToast('💚 Companion is in peak cellular health!');
    }
  } else if (action === 'pet_tap') {
    if (pet.species.stageLevel === 0) {
      pet.warmEgg();
      sound.victory();
      showToast('🔥 Warmed egg shell! (-30s Epoch)');
    } else {
      pet.scoldOrPraise('praise');
      sound.select();
      showToast(`💖 ${pet.name} nuzzles your cursor! (+Happiness)`);
    }
  } else if (action === 'evolve') {
    widgetCtrl.setMode('sanctuary');
    openEvolutionTree();
    return;
  } else if (action === 'status') {
    widgetCtrl.setMode('sanctuary');
    statusTab = 0;
    setScreenMode('status_dashboard');
    return;
  } else if (action === 'system') {
    widgetCtrl.setMode('sanctuary');
    openMenu('menu_system');
    return;
  }
  autoSave(pet);
  updateStageActivityUI();
  updateCompanionCard();
}

// Handle Service Worker notification action messages (e.g., Android Bubble quick actions)
if ('serviceWorker' in navigator) {
  const swBase = import.meta.env.BASE_URL || '/';
  if (!window.location.host.includes('localhost:5173')) {
    navigator.serviceWorker.register(`${swBase}sw.js`, { scope: swBase }).catch(() => {});
  }

  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'AETHERIA_NOTIFICATION_ACTION') {
      const act = event.data.action;
      if (act === 'feed') handleWidgetCareAction('feed_meat');
      else if (act === 'clean') handleWidgetCareAction('clean');
      else if (act === 'sanctuary') widgetCtrl.setMode('sanctuary');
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
  if (screenMode === 'nursery' && mode !== 'nursery') {
    clearTimeout(nurseryState.timer);
    nurseryState.active = false;
  }
  if (screenMode === 'evolution_ceremony' && mode === 'room' && ceremonyState.fromSpecies?.stageLevel === 0) {
    showToast(`The shell opens. ${pet.name} hears you. ${observation(pet.species)}`, 6000);
  }
  const wasDrawer = isDomDrawerMode(screenMode);
  const willDrawer = isDomDrawerMode(mode);
  if (!wasDrawer && willDrawer) {
    lastFocusedBeforeDrawer = document.activeElement;
  }
  screenMode = mode;
  updateDockBadges();
  updateCompanionCard();
  renderDOMDrawer();
  if (typeof onboarding !== 'undefined') onboarding.render();
  announce(describeScreen());
  updateTouchControls();
  runtimeStatus?.updateRunResumeBanner();
  const isGameCanvasMode = ['expedition', 'battle', 'nursery', 'target_toss', 'meditation', 'training', 'guard_drill', 'combo_drill', 'evolution_ceremony'].includes(mode);
  const wasCanvasMode = document.body.classList.contains('canvas-focus');
  if (wasCanvasMode !== isGameCanvasMode) {
    document.body.classList.toggle('canvas-focus', isGameCanvasMode);
    requestAnimationFrame(handleResize);
  }
  if (isGameCanvasMode) {
    lastFocusedBeforeDrawer = null;
    canvas.focus({ preventScroll: true });
  } else if (wasDrawer && !willDrawer) {
    const returnTarget = lastFocusedBeforeDrawer;
    lastFocusedBeforeDrawer = null;
    requestAnimationFrame(() => returnTarget?.focus?.({ preventScroll: true }));
  }
}
function handleResize() {
  applyRendererViewport(renderer, touchControls); updateCompanionCard();
}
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
    menu_keymap: 'ic-system',
    menu_guide: 'ic-system'
  };
  const activeAct = dockMap[screenMode] || null;
  document.querySelectorAll('.dock-btn').forEach(btn => {
    const isActive = btn.getAttribute('data-act') === activeAct;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-controls', 'hudPanelDrawer');
    btn.setAttribute('aria-expanded', isActive ? 'true' : 'false');
  });
}

// STAGE-RELEVANT MAIN UI STATUS BARS, HOST TELEMETRY & LIVE FORECAST PILL
function updateLiveBars() {
  const strip = document.getElementById('liveVitalsStrip');
  if (!strip) return;
  const hadTrajectoryFocus = document.activeElement?.id === 'topTrajectoryPill';

  updateDockBadges();
  renderGoalStrip(pet);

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
  const milestoneState = pet.getStageMilestoneState?.();
  const milestoneHint = milestoneState?.next ? ` · Next milestone ${milestoneState.next}%` : '';
  const projName = forecast.projectedBranch?.targetSpecies?.name || forecast.nextStageLabel;
  const isReady = forecast.canEvolveNow;
  const speechObj = getContextualSpeech(pet, telemetry.snapshot);
  const env = speechObj.env || {};
  habitatRails.update(pet, forecast, env, telemetry.snapshot);
  const envBadge = env.buffActive
    ? `<div class="vital-meter" title="${env.buffDescription}" style="color: #fde047; border-color: rgba(250, 204, 21, 0.5);"><span>${env.buffLabel}</span></div>`
    : `<div class="vital-meter" title="Real-Time Circadian Phase & Host Power"><span>${env.circadianIcon || '✨'} ${env.circadianLabel || 'SYNC'} ${telemetry.snapshot.isCharging ? '⚡AC' : `🔋${Math.round(telemetry.snapshot.batteryLevel * 100)}%`}</span></div>`;

  if (stage === 0) {
    strip.innerHTML = `
      <div class="vital-meter" title="Incubation Shell Warmth Progress${milestoneHint}">
        <span>🔥 WARMTH</span>
        <div class="vital-meter-track"><div class="vital-meter-fill fill-satiety" style="width: ${evoPct}%"></div></div>
        <span style="color: #fde047;">${evoPct}%</span>
      </div>
      <div class="vital-meter" title="Remaining Incubation Time">
        <span>🥚 HATCH: ${forecast.remainingText}</span>
      </div>
      ${envBadge}
      ${pet.canUseFirstLight
        ? '<button class="trajectory-pill first-light-pill" id="topFirstLightPill" title="One-time First Light ritual: finish the first incubation immediately">✨ FIRST LIGHT · HATCH</button>'
        : ''}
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
      <div class="vital-meter" title="Stage Epoch Progress (${forecast.remainingText})${milestoneHint}">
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
    if (hadTrajectoryFocus) pill.focus({ preventScroll: true });
  }
  document.getElementById('topFirstLightPill')?.addEventListener('click', activateFirstLight);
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
    tab.setAttribute('aria-current', idx === activeSlot ? 'true' : 'false');
    const label = sanctuaryList.length > 1 && pData.name ? pData.name : (sp.name.length > 10 ? sp.name.split(' ')[0] : sp.name);
    const shortName = label.length > 10 ? label.slice(0, 9) + '…' : label;
    tab.textContent = `${idx + 1}. ${isDeceased ? '✝ ' : ''}${shortName}`;
    tab.title = `${pData.name} · ${sp.name}${isDeceased ? ' (deceased)' : ''} — switch to sanctuary slot ${idx + 1}`;
    tab.addEventListener('click', () => switchPetSlot(idx));
    bar.appendChild(tab);
  });

  if (sanctuaryList.length < 4) {
    const addBtn = document.createElement('button');
    addBtn.className = 'pet-slot-tab add-slot-btn';
    addBtn.textContent = '➕ EGG';
    addBtn.title = 'Scan the Drift or welcome a waiting egg';
    addBtn.addEventListener('click', () => openMenu('menu_sanctuary'));
    bar.appendChild(addBtn);
  }
}

function canChangeCompanion() {
  if (!expedition.inDungeonRun && !battleEngine.inProgress && screenMode !== 'battle') return true;
  sound.cancel();
  showToast('Finish the battle or leave the expedition before changing companions.');
  return false;
}

function switchPetSlot(slotIdx) {
  if (!canChangeCompanion()) return;
  if (slotIdx === activeSlot || slotIdx < 0 || slotIdx >= sanctuaryList.length) return;
  sanctuaryList[activeSlot] = serializePet(pet);
  saveSanctuaryPets(sanctuaryList);

  activeSlot = slotIdx;
  setActiveSlotIndex(slotIdx);
  pet = new Pet(sanctuaryList[activeSlot]);
  window.pet = pet;
  expedition.pet = pet;
  autoSave(pet);

  sound.select();
  renderSanctuaryTabs();
  updateStageActivityUI();
  updateLiveBars();
  updateCompanionCard();
  setScreenMode('room');
}

// Screen-reader mirror of canvas-only game state.
function announce(message) {
  const live = document.getElementById('gameStatus');
  const clean = String(message ?? '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (!live || !clean || clean === lastAnnouncement) return;
  lastAnnouncement = clean;
  live.textContent = '';
  requestAnimationFrame(() => { live.textContent = clean; });
}

function describeScreen() {
  if (screenMode === 'expedition') {
    const parts = [];
    if (expedition.currentZone) parts.push(`Expedition zone: ${expedition.currentZone.name}.`);
    if (expedition.activePuzzle) {
      const p = expedition.activePuzzle;
      const choices = Array.isArray(p.options) ? p.options.map((o, i) => `${i + 1}: ${o}`).join('; ') : '';
      parts.push(`${p.title}. ${p.prompt}. ${choices}`);
    }
    if (expedition.timingMinigame) {
      parts.push('Timing minigame active. Press B or click when the needle is in the target zone.');
    }
    if (expedition.activeEncounter) {
      const e = expedition.activeEncounter;
      parts.push(`Wild ${e.speciesName || 'creature'} appeared. Press A to befriend, B to fight, C to flee.`);
    }
    if (expedition.inDungeonRun && expedition.dungeonMap) {
      const room = expedition.dungeonMap.getCurrentRoom();
      if (room) {
        const exits = Object.keys(room.doors || {}).filter(k => room.doors[k]);
        parts.push(`Room: ${room.name}. Exits: ${exits.join(', ') || 'none'}.`);
      }
    }
    if (expedition.nodeResult) {
      parts.push(`${expedition.nodeResult.title}. ${expedition.nodeResult.subtitle}`);
    }
    return parts.join(' ');
  }
  if (screenMode === 'battle' && battleEngine.p1) {
    return `Battle. ${battleEngine.p1.name} at ${battleEngine.p1.hp} HP versus ${battleEngine.p2?.name || 'rival'} at ${battleEngine.p2?.hp || 0} HP. Press B to attack, A for special when 3 Focus is ready, G to guard, C to retreat. Watch the rival intent for hex and heavy strikes.`;
  }
  if (screenMode === 'training') {
    return 'Power drill timing minigame. Press B or click when the needle is in the green zone.';
  }
  if (screenMode === 'guard_drill') {
    return 'Guard timing drill. Press A or B, or tap, when the strike enters the green window.';
  }
  if (screenMode === 'combo_drill') {
    return 'Combo sequence drill. Watch the elemental sequence, then repeat it with keys 1 to 4 or the rune buttons.';
  }
  if (screenMode === 'nursery') return nurseryState.bannerText;
  if (screenMode === 'target_toss') return tossState.bannerText;
  if (screenMode === 'meditation') return medState.bannerText;
  if (screenMode === 'evolution_tree') {
    const forecast = pet.getEvolutionForecast();
    return `Evolution tree. ${forecast.branches?.length || 0} paths. Current trajectory: ${forecast.projectedBranch?.targetSpecies?.name || 'unavailable'}. ${forecast.remainingText}.`;
  }
  if (screenMode === 'evolution_ceremony') return 'Evolution ceremony in progress.';
  return '';
}

const showConfirmModal = createConfirmModal({ sound });
bindSitter(() => pet, showConfirmModal, showToast, updateStageActivityUI);

// WIDGET & ANDROID BUBBLE LAUNCHER HUB MODAL
function showWidgetHubModal() {
  showWidgetHubModalView({ installPromptRef, widgetCtrl, telemetry, pet, showToast, sound });
}

function releaseCurrentPet() {
  if (!canChangeCompanion()) return;
  if (sanctuaryList.length <= 1) {
    showConfirmModal(
      'RELEASE COMPANION',
      `Are you sure you want to release <strong>${pet.name}</strong> (${pet.species.name}) into the digital wilderness?<br><br>The Drift will bring a new egg to this slot.`,
      () => {
        const departedName = pet.name;
        pet.reset(welcomeEgg());
        sanctuaryList[0] = serializePet(pet);
        saveSanctuaryPets(sanctuaryList);
        sound.evolve();
        renderSanctuaryTabs();
        updateStageActivityUI();
        setScreenMode('room');
        showToast(`🕊️ Farewell, ${departedName}! Companion peacefully released into the wild.`);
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
      expedition.pet = pet;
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

function activateFirstLight() {
  if (!pet.useFirstLight()) {
    sound.cancel();
    showToast('✨ First Light was already spent. This egg must finish its epoch.');
    return;
  }
  sanctuaryList[activeSlot] = serializePet(pet);
  saveSanctuaryPets(sanctuaryList);
  renderSanctuaryTabs();
  updateStageActivityUI();
  showToast('✨ The shell is ready. Choose Ascend Now to meet your companion.');
  openEvolutionTree();
}

function updateStageActivityUI() {
  const notices = stageNotices(pet, screenMode === 'room', () => {
    autoSave(pet);
    renderer.addPetHeart(canvas.width / 2, canvas.height * 0.45);
    sound.victory();
  });
  notices.forEach((message, index) => {
    if (index === 0) showToast(message);
    else setTimeout(() => showToast(message), index * 3200);
  });

  const hint = document.getElementById('statusHint');
  if (hint) {
    if (pet.isDead) {
      hint.textContent = `💀 DECEASED: ${pet.deathReason || 'Starvation / Sickness'} — Click here to Rebirth egg`;
    } else if (pet.hasFailedStage) {
      hint.textContent = '↶ Stage checkpoint available. Tap here to review your options.';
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
        hint.textContent = `🧸 BABY I (${hours.toFixed(1)}h/36.0h | Peek: ${dailyProgress(pet, 'nursery_peek')} | Lullaby: ${dailyProgress(pet, 'baby_lullaby')}) — Active care speeds growth!`;
      } else if (stage === 2) {
        hint.textContent = `🎯 IN-TRAINING (${days.toFixed(1)}d/7.0d | Bullseyes: ${pet.targetDrillsHit || 0}/5) — Train & explore to steer evolution!`;
      } else if (stage === 3) {
        hint.textContent = `🥊 ROOKIE (${days.toFixed(1)}d/35.0d | Wins: ${pet.battlesWon || 0}/12) — Check EVOLVE tree for Champion paths!`;
      } else if (stage === 4) {
        hint.textContent = `⚔️ CHAMPION (${days.toFixed(1)}d/90.0d | Wins: ${pet.battlesWon}/25) — Forge Relics & conquer Dungeons for Apex!`;
      } else {
        hint.textContent = `🔮 ASCENDANT TITAN (Meditated: ${pet.meditationCount || 0}) — Eternal Sovereign of ${PRODUCT.name}!`;
      }
    }
  }
  updateLiveBars();
  updateCompanionCard();
  runtimeStatus?.updateRunResumeBanner();
  if (isDomDrawerMode(screenMode)) {
    renderDOMDrawer();
  }
}

const statusHintEl = document.getElementById('statusHint');
if (statusHintEl) {
  statusHintEl.addEventListener('click', () => {
    sound.select();
    if (pet.hasFailedStage || pet.evolutionReady) {
      openEvolutionTree();
    } else {
      triggerStageActivity();
    }
  });
}

// EVOLUTION TREE & LIVE ASCENSION CEREMONY WORKFLOW
function openEvolutionTree() {
  selectedBranchIdx = 0;
  onboarding.note('evolve_view');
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
  if (!pet.hasFailedStage || pet.isDead) return;
  showConfirmModal(
    'RETRY STAGE EPOCH',
    `Return <strong>${escapeHtml(pet.name)}</strong> to the previous stage? This restarts the stage timer and clears all care mistakes.`,
    () => {
      if (!pet.rewindToLastStage()) return;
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
  return buildHubConfig(mode, {
    pet,
    expedition,
    deviceLink,
    showToast,
    updateStageActivityUI,
    setScreenMode,
    triggerStageActivity,
    startTraining,
    startTargetTossActivity,
    startGuardDrill: () => trainingDrills.startGuardDrill(),
    startComboDrill: () => trainingDrills.startComboDrill(),
    openMenu,
    showProngLinkModal,
    sound
  });
}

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

  // Preserve keyboard focus across innerHTML re-renders.
  const activeInDrawer = document.activeElement;
  if (drawer.contains(activeInDrawer)) {
    const menuIdx = activeInDrawer.closest?.('[data-menu-idx]')?.getAttribute('data-menu-idx');
    const hubIdx = activeInDrawer.closest?.('[data-card-idx]')?.getAttribute('data-card-idx');
    if (menuIdx !== undefined && menuIdx !== null) pendingDrawerFocusSelector = `[data-menu-idx="${menuIdx}"]`;
    else if (hubIdx !== undefined && hubIdx !== null) pendingDrawerFocusSelector = `[data-card-idx="${hubIdx}"]`;
    else if (activeInDrawer.id) pendingDrawerFocusSelector = `#${activeInDrawer.id}`;
  }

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
        ${typeof onboarding !== 'undefined' ? onboarding.drawerBannerMarkup(screenMode) : ''}
        <div class="dom-card-grid">
          ${cfg.cards.map((c, idx) => {
            const gs = typeof onboarding !== 'undefined' ? onboarding.cardState(screenMode, c) : { spotlight: false, laterStage: false };
            return `
            <button class="dom-action-card ${idx === hubIndex ? 'selected' : ''} ${c.alert ? 'alert-card' : ''} ${gs.spotlight ? 'coach-spotlight-card' : ''} ${gs.laterStage ? 'stage-later-card' : ''}" data-card-idx="${idx}">
              <div class="dom-card-top">
                <span class="dom-card-icon">${c.icon}</span>
                ${c.badge ? `<span class="dom-card-badge" style="color:${c.badgeColor || '#38bdf8'}; border-color:${c.badgeColor || '#38bdf8'}55;">${c.badge}</span>` : ''}
              </div>
              <div>
                <div class="dom-card-title">${c.title}${gs.spotlight ? '<span class="coach-next-pill">NEXT STEP</span>' : ''}</div>
                <div class="dom-card-desc">${c.subtitle || ''}</div>
              </div>
            </button>`;
          }).join('')}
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

    drawer.innerHTML = evolutionTreeMarkup({ pet, forecast, branches, safeIdx, sel, proj, curThumb, getSpriteDataUrl });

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

    drawer.querySelector('#btnDomRetryStage')?.addEventListener('click', promptRetryStage);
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
    const env = speechObj.env || {};

    drawer.innerHTML = statusDashboardMarkup({
      pet, sp, thumb, sat, nrg, hap, dsc, quests, speechObj, env,
      statusTab, telemetrySnapshot: telemetry.snapshot, ALL_SPECIES
    });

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

    drawer.querySelector('#btnDomRetryStage')?.addEventListener('click', promptRetryStage);
    document.getElementById('btnRenamePet')?.addEventListener('click', nameCompanion);
    return;
  }

  // 4. SIGNAL CODEX GRID & SPECIES DETAIL
  if (screenMode === 'menu_codex') {
    const speciesList = Object.values(ALL_SPECIES);
    const discCount = Object.keys(pet.discoveredSpecies || {}).length;
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">📖 ${LABELS.codexUpper} ENCYCLOPEDIA</div>
          <div class="drawer-subtitle">Discovered ${discCount} / ${speciesList.length} Virtual Monsters</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">◀ SYSTEM</button>
      </div>
      <div class="drawer-body">
        ${journalMarkup(pet)}
        <details class="codex-egg-origins">
          <summary class="codex-egg-origins-title">Field guide · Words from the Static</summary>
          <dl>${WORLD_GLOSSARY.map(({ term, text }) => `<dt><strong>${term}</strong></dt><dd>${text}</dd>`).join('')}</dl>
        </details>
        <section class="codex-egg-origins" aria-labelledby="eggOriginsTitle">
          <div class="codex-egg-origins-head">
            <div class="codex-egg-origins-title" id="eggOriginsTitle">🥚 EGG ORIGINS // THREE ACCOUNTS</div>
            <div class="codex-egg-origins-note">${EGG_ORIGIN_NOTE}</div>
          </div>
          <div class="codex-egg-origins-grid">
            ${EGG_ORIGIN_THEORIES.map((theory) => `
              <article class="codex-egg-theory" data-theory="${theory.id}">
                <h3>${theory.title}</h3>
                <p>${theory.summary}</p>
              </article>
            `).join('')}
          </div>
        </section>
        ${seasonArchive(pet)}
        <div class="codex-grid">
          ${speciesList.map(sp => {
            const isDisc = !!pet.discoveredSpecies[sp.id];
            const thumb = isDisc ? getSpriteDataUrl(sp.id, sp.element) : '';
            return `
              <button class="codex-card ${isDisc ? '' : 'undiscovered'}" data-codex-id="${sp.id}">
                ${isDisc
                  ? `<img class="evo-sprite-thumb" src="${thumb}" alt="" />`
                  : `<div class="evo-sprite-thumb" style="display:flex;align-items:center;justify-content:center;font-weight:900;color:#94a3b8;">???</div>`
                }
                <div style="font-size:0.78rem; font-weight:800; color:#fff;">${isDisc ? sp.name : '???'}</div>
                <div style="font-size:0.65rem; color:#38bdf8;">${sp.stage} • ${spectrumGlyph(sp.element, 12)}${sp.element}</div>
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
    drawer.innerHTML = codexDetailMarkup({ sp, isDisc, thumb });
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
  if (pet.species.stageLevel !== 1) {
    showToast('🧸 Nursery bonding unlocks at Baby I.');
    setScreenMode('hub_train');
    return;
  }
  nurseryState.active = true;
  nurseryState.isPeeking = false;
  nurseryState.bannerText = '🧸 TAP BABY OR PRESS [B] TO PEEK-A-BOO!';
  setScreenMode('nursery');
}

function triggerPeekABoo() {
  if (!nurseryState.active || nurseryState.isPeeking) return;
  nurseryState.isPeeking = true;
  pet.playNurseryGame();
  renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.4);
  nurseryState.bannerText = pet.nurseryGamesPlayed === 3
    ? 'Two taps! A new memory is in Signal Codex.'
    : 'Peek-a-boo! +15 happiness · +6 discipline';
  announce(nurseryState.bannerText);
  sound.victory();
  updateStageActivityUI();

  if (nurseryState.timer) clearTimeout(nurseryState.timer);
  nurseryState.timer = setTimeout(() => {
    nurseryState.isPeeking = false;
    nurseryState.bannerText = '🧸 TAP AGAIN OR PRESS [C] TO RETURN TO ROOM';
    announce(nurseryState.bannerText);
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
  if (pet.species.stageLevel < 2) {
    showToast('🎯 Target Toss unlocks at In-Training.');
    setScreenMode('hub_train');
    return;
  }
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
      if (isHit && !prefersReducedMotion()) {
        renderer.triggerShake(5, 200);
      }
      updateStageActivityUI();

      if (isHit) {
        sound.victory();
        tossState.bannerColor = '#4ade80';
        tossState.bannerText = `🎯 BULLSEYE! +1 SPEED, +6 DISCIPLINE & -30m EPOCH! (${pet.targetDrillsHit || 0}/5)`;
      } else {
        sound.cancel();
        tossState.bannerColor = '#f87171';
        tossState.bannerText = `💨 MISSED! TRY AGAIN OR PRESS [C] TO RETURN`;
      }
      announce(tossState.bannerText);
    }
  }, 30);
}

const medState = {
  active: false,
  progress: 0,
  bannerText: '🔮 HOLD [B] OR PRESS REPEATEDLY TO CHANNEL CELESTIAL ENERGY'
};

function startMeditationActivity() {
  if (pet.species.stageLevel < 5) {
    showToast('🔮 Cosmic Harmonization unlocks at Ascendant.');
    setScreenMode('hub_train');
    return;
  }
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
  announce(medState.bannerText);
}

function triggerStageActivity() {
  if (pet.isDead) {
    releaseCurrentPet();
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

function nameCompanion() {
  sound.select();
  openRenameModal({
    container: document.getElementById('confirmModalContainer'),
    currentName: pet.name,
    sound,
    onSave: (name) => {
      pet.name = name;
      sanctuaryList[activeSlot] = serializePet(pet);
      saveSanctuaryPets(sanctuaryList);
      autoSave(pet);
      renderSanctuaryTabs();
      updateCompanionCard();
      if (isDomDrawerMode(screenMode)) renderDOMDrawer();
      onboarding.note('name');
      showToast(`✏️ Companion renamed to ${name}.`);
    }
  });
}

const tutorial = createTutorial({
  sound,
  setSeen: setTutorialSeen,
  canFirstLight: () => pet.canUseFirstLight,
  onFirstLight: () => activateFirstLight()
});
function showTutorialDialog(stepIndex = 0) { tutorial.show(stepIndex); }

const onboarding = createOnboarding({
  Pet, ExpeditionEngine, getPet: () => pet, getScreenMode: () => screenMode, sound, showToast, announce, tutorialSeen: getTutorialSeen(),
  eggSprite: () => spriteEngine.getSprite(pet.speciesId, 0, pet.species.element),
  onSillReady: () => { sill.sync(); updateCompanionCard(); },
  actions: {
    warm: () => { if (pet.warmEgg()) { sound.select(); updateLiveBars(); updateStageActivityUI(); } },
    name: nameCompanion, hatch: () => activateFirstLight(),
    feed: () => setScreenMode('hub_care'), play: () => setScreenMode('hub_train'),
    clean: () => setScreenMode('hub_care'), sleep: () => setScreenMode('hub_care'),
    wake: () => { if (pet.isSleeping) { pet.toggleSleep(); updateStageActivityUI(); } },
    train: () => setScreenMode('hub_train'), evolve: () => openEvolutionTree(), expedition: () => setScreenMode('hub_explore')
  }
});
if (!getTutorialSeen() && !startupModeParam) {
  onboarding.prologue(() => {
    if (pet.species.stageLevel > 0 || pet.isDead) return showTutorialDialog(0);
    tutorial.arrival(pet.species, spriteEngine.getSprite(pet.speciesId, 0, pet.species.element).toDataURL(), () => {
      pet.warmEgg();
      updateLiveBars();
      showToast('The shell answers with a tiny pulse. Two more taps, gently.');
    });
  });
}

// Expedition Engine
let expeditionLog = '';
const expedition = new ExpeditionEngine(pet, (event) => {
  if (event) {
    pet.updateQuestProgress('expedition', 1);
    if (event.discovery) showToast(event.discovery + ' · Signal Codex', 5500);
    if (event.dossierTitle) {
      showToast(`🎼 The passage keeps humming. Open Signal Codex to read ${event.dossierTitle}.`, 6500);
      sound.victory();
    }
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
      if (event.type === 'extraction_complete' && !prefersReducedMotion()) {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      }
    }
    updateStageActivityUI();
    updateLiveBars();
    announce(event.text || describeScreen());
  }
});
touchControls = mountDungeonTouchControls({
  getExpedition: () => expedition, getScreenMode: () => screenMode,
  onVisibilityChange: () => viewportLayout.schedule()
});
viewportLayout.observeTouchBar();
function updateTouchControls() {
  if (setDungeonMode(Boolean(screenMode === 'expedition' && expedition.inDungeonRun))) handleResize(); else touchControls?.refresh();
}
expedition.initAccelerometer();

// Optional read-only debug handle for automated visual/E2E inspection.
if (urlParams.get('debug') === '1') {
  window.__AETHERIA_DEBUG__ = {
    get expedition() { return expedition; },
    get pet() { return pet; },
    get renderer() { return renderer; },
    get screenMode() { return screenMode; },
    get guardDrill() { return trainingDrills.guardDrill; },
    get comboDrill() { return trainingDrills.comboDrill; },
    get battleEngine() { return battleEngine; },
    refreshUi: () => updateStageActivityUI()
  };
}

const soundToggle = document.getElementById('soundToggle');
soundToggle.addEventListener('click', () => {
  sound.muted = !sound.muted;
  soundToggle.textContent = sound.muted ? '🔇 MUTED' : '🔊 SFX';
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
      soundToggle.textContent = '🔊 SFX';
    }
    const isPlaying = sound.toggleBGM();
    const trackNames = MUSIC_TRACKS;
    const currentTrackName = trackNames[sound.bgmPatternIndex] || 'CHIPTUNE';
    bgmToggle.textContent = isPlaying ? `🎵 ${currentTrackName}` : '🎵 BGM: OFF';
    showToast(isPlaying ? `🎶 Ambient Track: ${currentTrackName}` : '🔇 Ambient BGM Paused');
  });
}

if (androidOverlay) bindFloatingCare(() => pet, () => { updateStageActivityUI(); updateCompanionCard(); });

// Top-bar Widget & Bubble Mode Launchers
document.getElementById('btnKonfabMode')?.addEventListener('click', () => {
  widgetCtrl.setMode(widgetCtrl.mode === 'konfab' ? 'sanctuary' : 'konfab');
});

document.getElementById('btnBubbleMode')?.addEventListener('click', () => {
  widgetCtrl.setMode(widgetCtrl.mode === 'bubble' ? 'sanctuary' : 'bubble');
});

if (window.desktopPet) {
  const roam = document.getElementById('btnRoam');
  roam.hidden = false;
  roam.onclick = async () => {
    sound.select();
    const visible = await window.desktopPet.toggle();
    showToast(visible ? 'Hover to pin or close. Tap your companion to return.' : 'Back in the sanctuary.');
  };
}
document.getElementById('btnFloatOnTop').onclick = () => {
  sound.select();
  widgetCtrl.launchAlwaysOnTopWidget();
};

document.getElementById('btnWidgetHub')?.addEventListener('click', () => {
  showWidgetHubModal();
});

// Runtime HUD controller: tools menu, save status, permission prompts, banners.
runtimeStatus = createRuntimeStatusUI({
  getExpedition: () => expedition,
  getPet: () => pet,
  isRunPaused: () => screenMode === 'room' || isDomDrawerMode(screenMode),
  setScreenMode,
  telemetry,
  showToast,
  getSaveCoordinatorState
});

// Home goal rail: route each chip to the matching STATUS dashboard tab.
mountGoalStrip({
  openBounties: () => { statusTab = 1; setScreenMode('status_dashboard'); },
  openMilestones: () => { statusTab = 0; setScreenMode('status_dashboard'); },
  openStatus: () => setScreenMode('status_dashboard')
});

const awaySummary = buildAwaySummary(bootPetRecord, pet, bootAwayMs);
if (awaySummary && getTutorialSeen()) {
  const greeting = pet.isDead || pet.needsAttention ? '' : homecoming(pet);
  setTimeout(() => {
    if (pet.speciesId === bootPetRecord.speciesId && activeSlot === bootSlot) {
      showToast([greeting, awaySummary].filter(Boolean).join(' '), 6500);
    }
  }, 900);
}

// BATTLE ENGINE
let battleActionP1 = 'idle';
let battleActionP2 = 'idle';
let battleEffect = { active: false, progress: 0 };

const battleEngine = new BattleEngine(
  (msg) => { console.log(msg); announce(msg); },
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
          const currentRoom = expedition.dungeonMap?.getCurrentRoom();
          const isBoss = Boolean(currentRoom?.isBoss);
          const isElite = Boolean(currentRoom?.entity?.isElite);
          const shards = isBoss ? 10 : isElite ? 8 : 5;
          const runes = isBoss ? 2 : isElite ? 2 : 1;
          expedition.addLoot('shards', shards);
          expedition.addLoot('runes', runes);
          expedition.showRewardCard(
            isBoss ? '👑 GUARDIAN DEFEATED!' : isElite ? '💀 ELITE DEFEATED!' : '⚔️ VICTORY IN COMBAT!',
            isBoss
              ? 'The Warden Gate falls. Descend or extract with your haul.'
              : isElite
                ? 'The elite beast falls and its rich cache is yours.'
                : 'Wild opponent vanquished in honourable duel!',
            [
              { name: 'Elemental Shards', count: shards, icon: '💎' },
              { name: 'Ancient Runes', count: runes, icon: '📜' },
              { name: 'Epoch Acceleration', count: '-1.0h', icon: '⚡' }
            ],
            true
          );
          expedition.completeBattle('p1');
        } else {
          expedition.completeBattle('p2');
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
  if (p1Action === 'special' && !battleEngine.canUseSpecial()) {
    sound.cancel();
    showToast('⚡ Special needs 3 Focus. Attack or guard to build pips.');
    return;
  }

  battleActionP1 = p1Action === 'guard' ? 'guard' : 'lunge';
  battleActionP2 = battleEngine.enemyIntent === 'charge' ? 'idle' : 'lunge';
  battleEffect = p1Action === 'guard' ? { active: false, progress: 0 } : { active: true, progress: 0.5 };

  setTimeout(() => {
    battleActionP1 = 'idle';
    battleActionP2 = 'idle';
    battleEffect.active = false;
    battleEngine.executeTurn(p1Action, p1Multiplier);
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
    showToast('🏋️ Perfect Strike! +RPG Stats & -30m Epoch Acceleration!');
  } else {
    pet.train(false);
    showToast('💪 Good Effort! +1 Stat & -10m Epoch Acceleration!');
  }
  updateStageActivityUI();
  setTimeout(() => {
    trainingPunch = 0;
    setScreenMode('room');
  }, 1200);
}

// TRAINING DRILL CONTROLLERS
const trainingDrills = createTrainingDrills({
  getPet: () => pet,
  setScreenMode,
  showToast,
  updateStageActivityUI,
  autoSave,
  sound
});

// IN-GAME P2P PRONG MODAL DIALOGS (NO BROWSER ALERTS)
function getP2PPanel() {
  if (!p2pPanel) {
    p2pPanel = createP2PPanel({
      getDeviceLink: () => deviceLink,
      getBattleEngine: () => battleEngine,
      pet,
      sound,
      setScreenMode
    });
  }
  return p2pPanel;
}

function showProngLinkModal() { getP2PPanel().showProngLinkModal(); }
function showIncomingChallengeModal(challenger) { getP2PPanel().showIncomingChallengeModal(challenger); }

const deviceLink = new DeviceLink(
  (status) => {
    const port = document.getElementById('prongPort');
    if (status.state === 'ready') {
      port.textContent = `🔗 ${status.peerId}`;
      port.setAttribute('aria-label', `Open P2P Prong link. Your code is ${status.peerId}`);
    } else if (status.state === 'trusted') {
      showToast(`🔐 Trusted prong ${status.peerId} re-linked automatically.`);
    } else if (status.state === 'connected') {
      port.textContent = status.trusted ? `🔐 LINKED: ${status.peerId}` : `⚡ LINKED: ${status.peerId}`;
      port.setAttribute('aria-label', `P2P Prong linked to ${status.peerId}${status.trusted ? ' (trusted)' : ''}`);
      sound.victory();
      const fb = document.getElementById('linkFeedback');
      if (fb) fb.textContent = `⚡ LINKED TO: ${status.peerId}`;
    } else if (status.state === 'disconnected') {
      port.textContent = '🔗 PRONG';
      port.setAttribute('aria-label', 'Open P2P Prong link');
      const fb = document.getElementById('linkFeedback');
      if (fb) fb.textContent = 'Disconnected.';
    }
  },
  (data) => {
    if (pet.isDead || !data || typeof data !== 'object') return;
    if (data.type === 'battle_challenge') {
      if (!data.challenger || typeof data.challenger !== 'object') return;
      const c = data.challenger;
      showIncomingChallengeModal({
        name: String(c.name || 'Rival').slice(0, 32),
        speciesName: String(c.speciesName || 'Unknown').slice(0, 32),
        element: String(c.element || 'CYBER').slice(0, 16),
        hp: Number(c.hp) || 100,
        atk: Number(c.atk) || 20,
        def: Number(c.def) || 15,
        spd: Number(c.spd) || 15,
        speciesKey: ALL_SPECIES[c.speciesKey] ? c.speciesKey : 'voltstrike'
      });
    } else if (data.type === 'battle_accept') {
      if (!data.fighter || typeof data.fighter !== 'object') return;
      const f = data.fighter;
      sound.victory();
      setScreenMode('battle');
      battleEngine.startBattle(pet.getBattleStats(), {
        name: String(f.name || 'Rival').slice(0, 32),
        speciesKey: ALL_SPECIES[f.speciesKey] ? f.speciesKey : 'voltstrike',
        speciesName: String(f.speciesName || 'Rival').slice(0, 32),
        element: String(f.element || 'CYBER').slice(0, 16),
        hp: Number(f.hp) || 100,
        maxHp: Number(f.maxHp) || 100,
        atk: Number(f.atk) || 20,
        def: Number(f.def) || 15,
        spd: Number(f.spd) || 15
      }, true);
    }
  }
);

// Persistent allowlist: approved peers re-link without the modal for 90 days.
deviceLink.setTrustStore(createTrustStore({ maxAgeDays: 90 }));

// Require an explicit in-game confirmation before accepting an unknown link.
deviceLink.setApprovalHandler(({ peerId, accept, reject, trusted }) => {
  if (trusted) {
    accept();
    return;
  }
  showConfirmModal(
    'INCOMING PRONG LINK',
    `Accept a P2P link from <strong>${escapeHtml(peerId)}</strong>? Approved peers are remembered for 90 days. Only approve a tamer you trust.`,
    () => accept({ trust: true, label: 'Tamer peer' }),
    'TRUST & LINK',
    'DECLINE'
  );
  document.getElementById('btnConfirmCancel')?.addEventListener('click', reject, { once: true });
});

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
    pet.updateQuestProgress('field_manual', 1);
    menuOptions = [
      { text: '⏳ Multi-Month Real-Time Pacing', subtext: '2h Egg → 36h Baby → 7d In-Training → 35d Rookie → 90d Champion → Eternal Ascendant.' },
      { text: '📟 Konfabulator & Bubble Modes', subtext: 'Switch between Full Sanctuary, Draggable Hardware Desklet, Document PiP, or Magnetic Bubble!' },
      { text: '⚡ Host Battery & Circadian Symbiosis', subtext: 'Your pet reacts to your real device battery, AC charging, and time of day with elemental buffs.' },
      { text: '🧬 Interactive Evolution Tree', subtext: 'Inspect every species recipe and live trajectory inside the [EVOLVE] dock.' },
      { text: '🗺️ Warden Dungeon Loop', subtext: 'Find the Warden Sigil → unseal the guardian → defeat it → descend deeper or extract with your loot. Each move burns lantern fuel; campfires and springs refill it.' },
      { text: '🛠️ Tools, Sensors & Save Status', subtext: 'Companion modes live in TOOLS. Enable Motion for step tracking (required on iOS) and quiet discovery alerts. The 💾 SAVED pill confirms local writes; a sync banner appears if another tab saves newer progress.' },
      { text: '🌙 Sleep Mode Protection', subtext: 'Turning off the lights in [CARE] slows satiety decay by 70% while you are away.' },
      { text: '🔄 Stage Checkpoints', subtext: 'If neglect triggers a penalty mutation, you can rewind and retry the stage!' },
      { text: '🏠 Return to Habitat', subtext: 'Close manual and return to your companion', action: () => setScreenMode('room') }
    ];
  } else if (type === 'menu_sanctuary') {
    menuOptions = [
      ...driftfallMenuOptions({
        getDriftfallState, driftfallCooldown, scanDrift: onboarding.track(scanDrift, 'scan', r => r?.ok), acceptArrival, discardArrival,
        getSanctuaryPets, allSpecies: ALL_SPECIES, eggs: EGGS, sound, showToast, openMenu,
        onSanctuaryChange: () => { sanctuaryList = getSanctuaryPets(); renderSanctuaryTabs(); }
      }),
      ...sanctuaryList.map((pData, idx) => {
        const sp = ALL_SPECIES[pData.speciesId] || ALL_SPECIES.egg_solar;
        return {
          text: `${idx === activeSlot ? '▶ ' : ''}Slot ${idx + 1}: ${pData.isDead ? '✝ DECEASED ' : ''}${pData.name} (${sp.name})`,
          subtext: `Stage: ${sp.stage} • Element: ${sp.element}`,
          action: () => switchPetSlot(idx)
        };
      }),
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
    if (pet.species.stageLevel !== 0) {
      showToast('🥚 Incubation actions are only available while still an egg.');
      setScreenMode('hub_train');
      return;
    }
    menuOptions = [
      { text: '🔥 Gentle Hearth Warmth Tap', subtext: 'Warm the egg shell (-30s Incubation Epoch)', action: () => {
        pet.warmEgg();
        renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.44);
        updateStageActivityUI();
        showToast('🔥 Gentle warmth tap applied! (-30s Incubation Epoch)');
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
    if (pet.species.stageLevel !== 1) {
      showToast('🧸 Nursery activities unlock at Baby I.');
      setScreenMode('hub_train');
      return;
    }
    menuOptions = [
      { text: `🧸 Peek-a-Boo Bonding (${dailyProgress(pet, 'nursery_peek')})`, subtext: '+15% Happiness, +6 Discipline & -15m Epoch', action: () => startNurseryActivity() },
      { text: `🎶 Gentle Lullaby Rocking (${dailyProgress(pet, 'baby_lullaby')})`, subtext: '+20% Energy, +Bond XP & -15m Epoch', action: () => {
        pet.singLullaby();
        renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.44);
        updateStageActivityUI();
        showToast(pet.lullabiesSung === 2
          ? '🎶 A little voice finishes your song. A new memory is in Signal Codex.'
          : '🎶 Your companion settles into the tune. +20 energy · 15 minutes of growth.');
        setScreenMode('room');
      }},
      { text: `🚼 Tummy Crawl Drill (${dailyProgress(pet, 'crawl_exercise')})`, subtext: '+1 Speed, +Discipline & -15m Epoch', action: () => {
        pet.performCrawlExercise();
        renderer.addPetHeart(window.innerWidth / 2, window.innerHeight * 0.44);
        updateStageActivityUI();
        showToast('🚼 Guided crawl exercise complete! +1 Speed & -15m Epoch!');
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
      subtext: zone.guardianScale
        ? 'Astral · Champion to Ascendant · Keep the lantern lit through extraction.'
        : `Element: ${zone.element} • Difficulty Tier ${zone.difficulty}`,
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
      { text: `🔐 Trusted Prong Peers (${deviceLink.trustStore?.list?.().length || 0})`, subtext: 'Manage persistent P2P link approvals (90-day expiry)', action: () => {
        const peers = deviceLink.trustStore?.list?.() || [];
        if (peers.length === 0) {
          showToast('🔐 No trusted prong peers yet. Approve a link to remember it.');
          return;
        }
        showConfirmModal(
          'FORGET TRUSTED PEERS',
          `Forget all ${peers.length} remembered P2P peer(s)? They will require approval again.`,
          () => {
            deviceLink.trustStore?.clear?.();
            showToast('🔐 Trusted prong peer list cleared.');
            openMenu('menu_system');
          },
          'FORGET ALL',
          'CANCEL'
        );
      }},
      { text: `📖 ${LABELS.codex} Encyclopedia`, subtext: `View all ${Object.keys(ALL_SPECIES).length} virtual monster species (${Object.keys(pet.discoveredSpecies || {}).length} discovered)`, action: () => openMenu('menu_codex') },
      { text: '💎 The Cyber Boutique', subtext: 'Unlock custom shells, LCD shaders & habitat biomes', action: () => openMenu('menu_boutique') },
      { text: '🏛️ Sanctuary Multi-Pet Manager', subtext: 'Switch between up to 4 active pet slots or incubate eggs', action: () => openMenu('menu_sanctuary') },
      { text: "📖 Caretaker's Ledger", subtext: 'Your story so far, what to try next, and the prologue', action: () => onboarding.ledger() },
      { text: '❓ Tamer Field Manual', subtext: 'Guide to epochs, care acceleration, sleep & checkpoints', action: () => openMenu('menu_guide') },
      { text: '🎵 Chiptune Ambient Soundtrack', subtext: 'Toggle or cycle procedural 8-bit background tracks', action: () => {
        if (!sound.bgmPlaying) {
          sound.startBGM();
        } else {
          sound.cycleBGMTrack();
        }
        const trackNames = MUSIC_TRACKS;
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
      { text: '💾 Export Save Backup (.aether)', subtext: 'Download a checksum-verified backup file of your Sanctuary', action: () => {
        if (exportSaveBackup()) {
          showToast('💾 Tamper-verified .aether backup downloaded!');
        } else {
          showToast('❌ Backup export failed.');
        }
      }},
      { text: '📥 Restore Save Backup (.aether)', subtext: 'Import a previously saved .aether Sanctuary file', action: () => openBackupRestoreDialog() },
      ...devToolsMenuOptions({
        enabled: devToolsEnabled,
        getPet: () => pet,
        showToast,
        updateStageActivityUI,
        openEvolutionTree
      }),
      { text: '🕊️ Release Active Companion', subtext: 'Peacefully release current pet into the wild', action: () => releaseCurrentPet() },
      { text: '🥚 Reset / Rebirth Active Pet', subtext: 'Reset current slot back to a fresh egg', action: () => {
        if (!canChangeCompanion()) return;
        showConfirmModal(
          'WELCOME ANOTHER EGG',
          'Replace this companion with an unexpected egg from the Drift?',
          () => {
            pet.reset(welcomeEgg());
            sanctuaryList[activeSlot] = serializePet(pet);
            renderSanctuaryTabs();
            updateStageActivityUI();
            setScreenMode('room');
            showToast('🥚 A new egg drifted ashore.');
          },
          'REBIRTH'
        );
      }}
    ];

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
  } else if (screenMode === 'nursery' || screenMode === 'target_toss' || screenMode === 'meditation' || screenMode === 'guard_drill') {
    isClickable = true;
  } else if (screenMode === 'combo_drill') {
    for (let index = 0; index < COMBO_SYMBOLS.length; index++) {
      if (pointInRect(mx, my, renderer.hitboxes[`comboRune${index + 1}`])) isClickable = true;
    }
  } else if (screenMode === 'battle') {
    const boxes = [
      renderer.hitboxes.battleP2,
      renderer.hitboxes.battleAttackBtn,
      renderer.hitboxes.battleSpecialBtn,
      renderer.hitboxes.battleGuardBtn,
      renderer.hitboxes.battleFleeBtn
    ];
    if (boxes.some((box) => pointInRect(mx, my, box))) isClickable = true;
  }

  canvas.style.cursor = isClickable ? 'pointer' : 'default';
});

function handleCanvasClickCoords(mx, my) {
  if (screenMode === 'room') {
    if (waitingFind(pet) && pointInRect(mx, my, renderer.hitboxes.find)) {
      sill.open();
      return;
    }
    if (pointInRect(mx, my, renderer.hitboxes.pet)) {
      if (pet.isDead) {
        releaseCurrentPet();
        return;
      }
      renderer.addPetHeart(mx, my);
      if (pet.species.stageLevel === 0) {
        pet.warmEgg();
        showToast('🔥 Warmed egg shell! (-30s Incubation Epoch)');
        updateStageActivityUI();
      } else {
        if (pet.isSleeping) {
          showToast('Nestled by ' + moveBed(pet) + '.');
          autoSave(pet);
        } else {
          pet.scoldOrPraise('praise');
          showToast(homecoming(pet));
        }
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
      if (expedition.activeEncounter.isBoss) {
        const rival = expedition.activeEncounter;
        expedition.activeEncounter = null;
        returnToScreenMode = 'expedition';
        setScreenMode('battle');
        battleEngine.startBattle(pet.getBattleStats(), rival, false);
        return;
      }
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
      if (renderer.hitboxes.dungeonExit && pointInRect(mx, my, renderer.hitboxes.dungeonExit)) {
        expedition.descendFloor();
        return;
      }
      if (renderer.hitboxes.dungeonExtract && pointInRect(mx, my, renderer.hitboxes.dungeonExtract)) {
        expedition.extractRun('🏆 Extracted early with your current haul.');
        return;
      }
      if (renderer.hitboxes.dungeonDoors) {
        for (const door of renderer.hitboxes.dungeonDoors) {
          if (pointInRect(mx, my, door)) {
            expedition.moveRoom(door.dir);
            return;
          }
        }
      }
      if (renderer.hitboxes.dungeonEntity && pointInRect(mx, my, renderer.hitboxes.dungeonEntity)) {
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
    if (pointInRect(mx, my, renderer.hitboxes.battleGuardBtn)) {
      runBattleTurn('guard');
      return;
    }
    if (pointInRect(mx, my, renderer.hitboxes.battleSpecialBtn)) {
      runBattleTurn('special');
      return;
    }
    if (pointInRect(mx, my, renderer.hitboxes.battleFleeBtn)) {
      handleButtonC();
      return;
    }
    if (pointInRect(mx, my, renderer.hitboxes.battleAttackBtn) ||
        pointInRect(mx, my, renderer.hitboxes.battleP2)) {
      runBattleTurn('attack');
      return;
    }
  } else if (screenMode === 'combo_drill') {
    for (let index = 0; index < COMBO_SYMBOLS.length; index++) {
      if (pointInRect(mx, my, renderer.hitboxes[`comboRune${index + 1}`])) {
        trainingDrills.submitComboDrill(COMBO_SYMBOLS[index].id);
        return;
      }
    }
    return;
  } else if (screenMode === 'training' && trainingActive) {
    hitTrainingTarget();
    return;
  } else if (screenMode === 'guard_drill') {
    trainingDrills.pressGuardDrill();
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
    if (!prefersReducedMotion()) renderer.triggerShake(8, 300);
  } else if (screenMode === 'guard_drill') {
    trainingDrills.pressGuardDrill();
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
      if (currentRoom && !currentRoom.isCleared && currentRoom.entity) {
        expedition.interactCurrentRoom();
      } else if (expedition.dungeonMap.bossDefeated) {
        expedition.descendFloor();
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
  if (screenMode === 'guard_drill') {
    trainingDrills.pressGuardDrill();
    return;
  }
  if (screenMode === 'battle' && battleEngine.inProgress) {
    runBattleTurn('attack');
    return;
  }
  if (screenMode === 'guard_drill') {
    trainingDrills.cancelGuardDrill();
    setScreenMode('hub_train');
    return;
  }
  if (screenMode === 'combo_drill') {
    trainingDrills.cancelComboDrill();
    setScreenMode('hub_train');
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
      if (expedition.dungeonMap.bossDefeated && currentRoom?.isBoss) {
        expedition.descendFloor();
        return;
      }
      if (currentRoom && !currentRoom.isCleared && currentRoom.entity) {
        expedition.interactCurrentRoom();
        return;
      }
      showToast('🧭 Use WASD/arrow keys or tap a door to move. Find the Warden Sigil.');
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
      if (expedition.activeEncounter.isBoss) {
        expedition.activeEncounter = null;
        expedition.retreatRun('🏳️ You retreated from the guardian with half of your loot.');
        setScreenMode('expedition');
      } else {
        expedition.fleeEncounter();
      }
      return;
    }
    if (expedition.inDungeonRun) {
      showConfirmModal(
        'RETREAT FROM DUNGEON',
        'Leave now and salvage half of your current shards and runes? The floor objective will be lost.',
        () => {
          expedition.retreatRun('💨 You retreated from the dungeon.');
          setScreenMode('expedition');
        },
        'RETREAT',
        'STAY'
      );
      return;
    }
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
  const target = e.target;
  const typing = target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
  if (typing) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  // Native controls own Enter/Space; never hijack their activation.
  if ((e.key === 'Enter' || e.key === ' ') && target?.closest?.('button, a, [role="button"], input, select, textarea')) {
    return;
  }

  if (screenMode === 'expedition' && expedition.activePuzzle && /^[1-4]$/.test(e.key)) {
    e.preventDefault();
    expedition.solvePuzzleChoice(Number(e.key) - 1);
    return;
  }

  if (screenMode === 'expedition' && expedition.inDungeonRun && expedition.dungeonMap &&
      !expedition.activePuzzle && !expedition.timingMinigame && !expedition.activeEncounter) {
    if (e.key === 'ArrowUp' || k === 'w') { expedition.moveRoom('N'); return; }
    if (e.key === 'ArrowDown' || k === 's') { expedition.moveRoom('S'); return; }
    if (e.key === 'ArrowLeft' || k === 'a') { expedition.moveRoom('W'); return; }
    if (e.key === 'ArrowRight' || k === 'd') { expedition.moveRoom('E'); return; }
    if (k === 'e' || e.key === 'Enter') {
      const currentRoom = expedition.dungeonMap.getCurrentRoom();
      if (expedition.dungeonMap.bossDefeated && currentRoom?.isBoss) {
        expedition.descendFloor();
      } else if (currentRoom && !currentRoom.isCleared) {
        expedition.interactCurrentRoom();
      }
      return;
    }
    if (k === 'x' && expedition.dungeonMap.bossDefeated && !expedition.nodeResult) {
      expedition.extractRun('🏆 Extracted early with your current haul.');
      return;
    }
  }
  if (screenMode === 'expedition' && expedition.currentFork) {
    if (e.key === '1') { expedition.choosePathFork('ancient_shrine'); return; }
    if (e.key === '2') { expedition.choosePathFork('wild_grove'); return; }
    if (e.key === '3') { expedition.choosePathFork('beast_lair'); return; }
  }
  if (screenMode === 'combo_drill' && /^[1-4]$/.test(e.key)) {
    e.preventDefault();
    trainingDrills.submitComboDrill(COMBO_SYMBOLS[Number(e.key) - 1].id);
    return;
  }
  if (screenMode === 'battle' && battleEngine.inProgress && k === 'g') {
    e.preventDefault();
    runBattleTurn('guard');
    return;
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
  animFrame = prefersReducedMotion() ? 0 : 1 - animFrame;
  renderer.animationTick++;
  if ((screenMode === 'room' || isDomDrawerMode(screenMode)) && pet.species.stageLevel > 0 && !pet.isSleeping && !pet.isDead && !prefersReducedMotion()) {
    petWalkOffset += petWalkDir * 1.5;
    if (petWalkOffset > 15) petWalkDir = -1;
    if (petWalkOffset < -15) petWalkDir = 1;
  }
}, 400);

// Deterministic simulation heartbeat tick (every 15 seconds)
let notifiedEvoReady = false;
setInterval(() => {
  const res = pet.tick();
  if (pet.supplyDropPending) {
    pet.supplyDropPending = false;
    autoSave(pet);
    showToast('📦 Daily supply drop: +4 Protein Meat, +4 Agility Berries.');
  }
  if (!sitterActive()) telemetry.applySymbiosisTick(pet);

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
    renderer.biome = boutique.data.activeBiome;
    const curious = waitingFind(pet) && !prefersReducedMotion();
    renderer.renderPet(pet, animFrame, curious ? 18 + petWalkOffset * 0.6 : petWalkOffset, curious && animFrame ? -4 : 0);
  } else if (screenMode === 'evolution_ceremony') {
    const elapsed = performance.now() - ceremonyState.startTime;
    ceremonyState.progress = Math.min(1, elapsed / ceremonyState.duration);
    if (ceremonyState.progress >= 0.48 && !ceremonyState.confettiFired) {
      ceremonyState.confettiFired = true;
      if (!prefersReducedMotion()) confetti({ particleCount: 85, spread: 70, origin: { y: 0.55 } });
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
  } else if (screenMode === 'guard_drill') {
    trainingDrills.updateGuardDrill(1);
    renderer.renderGuardDrillScene(pet, trainingDrills.guardDrill);
  } else if (screenMode === 'combo_drill') {
    renderer.renderComboDrillScene(pet, trainingDrills.comboDrill);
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
      renderer.renderBattleScene(battleEngine.p1, battleEngine.p2, battleActionP1, battleActionP2, battleEffect, returnToScreenMode === 'expedition' ? expedition.currentZone?.element : null, battleEngine);
    }
  } else if (screenMode === 'expedition') {
    if (expedition.timingMinigame) {
      expedition.updateTimingMinigame();
    }
    renderer.renderExpeditionScene(pet, expedition.currentZone, expeditionLog, animFrame, expedition.isStepping, expedition);
  }

  updateTouchControls();
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
app.dataset.booted = 'true';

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
        showToast(`🎉 Checksum-verified restore successful! (${res.count} pets loaded). Reloading...`);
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