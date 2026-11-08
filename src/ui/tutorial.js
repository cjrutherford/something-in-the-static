import { activateModal } from './overlays.js';
import { PRODUCT } from '../brand.js';

const TUTORIAL_STEPS = [
  {
    title: 'Welcome, Digi-Tamer!',
    icon: '✨',
    body: `
      <p>Welcome to <strong>${PRODUCT.name}</strong>—an authentic, multi-month companion simulation!</p>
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

export function createTutorial({ sound, setSeen }) {
  let currentTutorialStep = 0;

  function showTutorialDialog(stepIndex = 0) {
    currentTutorialStep = stepIndex;
    const container = document.getElementById('tutorialContainer');
    const step = TUTORIAL_STEPS[stepIndex];
    if (!step) {
      container.innerHTML = '';
      setSeen(true);
      return;
    }

    const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
    container.innerHTML = `
      <div class="tutorial-modal-backdrop" id="tutorialBackdrop">
        <div class="tutorial-modal-card" role="dialog" aria-modal="true" aria-label="${step.title}">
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
            <button class="tutorial-btn-primary" id="btnTutorialNext" data-autofocus>${isLast ? 'START JOURNEY' : 'NEXT ▶'}</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btnTutorialSkip').addEventListener('click', () => {
      container.innerHTML = '';
      setSeen(true);
    });

    document.getElementById('btnTutorialNext').addEventListener('click', () => {
      if (isLast) {
        container.innerHTML = '';
        setSeen(true);
        sound.victory();
      } else {
        sound.select();
        showTutorialDialog(stepIndex + 1);
      }
    });

    activateModal(container);
  }

  return { show: showTutorialDialog, steps: TUTORIAL_STEPS };
}
