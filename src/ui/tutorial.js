import { activateModal } from './overlays.js';
import { PRODUCT } from '../brand.js';

const TUTORIAL_STEPS = [
  {
    title: 'Life in the Static',
    icon: '✨',
    body: `
      <p>In <strong>${PRODUCT.name}</strong>, the Drift carries eggs through the Static. Open Sanctuary to listen for another arrival.</p>
      <p>Your creature's life cycle spans real-world epochs: <strong>2h Egg → 36h Baby → 7d In-Training → 35d Rookie → 90d Champion → Eternal Ascendant</strong>.</p>
    `
  },
  {
    title: 'Konfabulator Widget & Mobile Bubble',
    icon: '📟',
    body: `
      <p>Open Tools to switch between <strong>📟 KONFAB WIDGET</strong> (a draggable 2000s-style hardware desklet with a Radial Petal Wheel), <strong>🫧 BUBBLE ORB</strong> (a magnetic chat-head companion), or <strong>📌 FLOAT ON TOP</strong>!</p>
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
      <p>✨ <strong>First Light</strong> is available once per companion: hatch the egg immediately instead of waiting two hours.</p>
      <p>✏️ Rename your companion any time with the pencil in <strong>STATUS</strong>.</p>
    `
  }
];

export function createTutorial({ sound, setSeen, canFirstLight, onFirstLight }) {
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
    const canHatchNow = isLast && canFirstLight?.() === true;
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
            <button class="tutorial-btn-primary" id="btnTutorialNext" data-autofocus>${canHatchNow ? '✨ HATCH NOW' : isLast ? 'START JOURNEY' : 'NEXT ▶'}</button>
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
        if (canHatchNow) onFirstLight?.();
      } else {
        sound.select();
        showTutorialDialog(stepIndex + 1);
      }
    });

    activateModal(container);
  }

  function arrival(species, sprite, onWarm) {
    const container = document.getElementById('tutorialContainer');
    container.innerHTML = `
      <div class="tutorial-modal-backdrop" id="tutorialBackdrop">
        <div class="tutorial-modal-card" role="dialog" aria-modal="true" aria-labelledby="arrivalTitle">
          <div class="tutorial-modal-header"><span class="tutorial-modal-title" id="arrivalTitle">A ripple in the Static</span></div>
          <div class="tutorial-modal-body">
            <img src="${sprite}" alt="${species.name}" width="96" height="96" style="display:block;margin:auto;image-rendering:pixelated">
            <p>The hum of the screen skips a beat. Something small has drifted ashore.</p>
            <p>The <strong>${species.name}</strong> rests in your sanctuary. When you lean closer, it stirs. Will it answer a little warmth?</p>
          </div>
          <div class="tutorial-modal-actions">
            <button class="tutorial-btn-secondary" id="btnTutorialSkip">LET IT REST</button>
            <button class="tutorial-btn-primary" id="btnTutorialNext" data-autofocus>WARM THE SHELL</button>
          </div>
        </div>
      </div>`;
    const close = () => {
      container.replaceChildren();
      setSeen(true);
    };
    document.getElementById('btnTutorialSkip').onclick = close;
    document.getElementById('btnTutorialNext').onclick = () => {
      close();
      onWarm();
    };
    activateModal(container);
  }

  return { arrival, show: showTutorialDialog, steps: TUTORIAL_STEPS };
}
