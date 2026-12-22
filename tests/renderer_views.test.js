import test from 'node:test';
import assert from 'node:assert/strict';
import { LCDRenderer } from '../src/renderer.js';
import { Pet } from '../src/pet.js';

function createMockCanvas(width = 800, height = 600) {
  const ctx = {
    imageSmoothingEnabled: false,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    globalAlpha: 1,
    setTransform() {},
    translate() {},
    scale() {},
    save() {},
    restore() {},
    createLinearGradient() {
      return { addColorStop() {} };
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
    fillRect() {},
    strokeRect() {},
    fillText() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    drawImage() {}
  };
  return {
    width,
    height,
    getContext() {
      return ctx;
    }
  };
}

test('renderEvolutionTreeScreen populates branch node hitboxes and action button hitbox when ready', () => {
  // Stub document.createElement for spriteEngine offscreen canvas
  globalThis.document = {
    createElement() {
      return createMockCanvas(32, 32);
    }
  };

  const canvas = createMockCanvas(800, 600);
  const renderer = new LCDRenderer(canvas);
  const pet = new Pet();
  pet.speciesId = 'puffil';
  pet.stageStartedTimestamp = Date.now() - (36 * 3600 * 1000);
  pet.nurseryGamesPlayed = 3;
  pet.lullabiesSung = 2;
  pet.crawlsCompleted = 2;
  pet.discipline = 60;
  pet.dietMeat = 5;

  const forecast = pet.getEvolutionForecast();
  renderer.renderEvolutionTreeScreen(pet, forecast, 0);

  assert.equal(renderer.hitboxes.evoBranches.length, forecast.branches.length);
  assert.ok(renderer.hitboxes.evoActionBtn, 'Should populate evoActionBtn hitbox when evolutionReady is true');
  assert.equal(renderer.hitboxes.evoActionBtn.action, 'evolve_now');
});

test('renderStatusDashboard and renderQuickHubOverlay populate interactive hitboxes cleanly', () => {
  const canvas = createMockCanvas(800, 600);
  const renderer = new LCDRenderer(canvas);
  const pet = new Pet();
  pet.speciesId = 'puffil';

  renderer.renderStatusDashboard(pet, 0);
  assert.equal(renderer.hitboxes.statusTabs.length, 2);

  const cards = [
    { icon: '🍖', title: 'Feed Meat', subtitle: '+25 Satiety', badge: 'x6' },
    { icon: '⚡', title: 'Feed Berry', subtitle: '+20 Energy', badge: 'x6' },
    { icon: '🧹', title: 'Clean Habitat', subtitle: 'Flush droppings', badge: '' },
    { icon: '💡', title: 'Sleep Lights', subtitle: 'Rest mode', badge: 'AWAKE' }
  ];
  renderer.renderQuickHubOverlay('CARE & NURTURE HUB', 'Select a care action', cards, 0);
  assert.equal(renderer.hitboxes.hubCards.length, 4);
});

test('getTargetTossBounds shares safe-stage coordinates across landscape viewports', () => {
  const canvas = createMockCanvas(844, 390);
  const renderer = new LCDRenderer(canvas);
  renderer.safeTop = 42;
  renderer.safeBottom = 92;
  const bounds = renderer.getTargetTossBounds();

  assert.ok(bounds.playTop >= 42 + 6, 'play area must clear top safe inset and banner');
  assert.ok(bounds.playBottom <= 390 - 92 - 6, 'play area must clear bottom safe inset and footer');
  assert.ok(bounds.minY >= bounds.playTop + bounds.targetR);
  assert.ok(bounds.maxY <= bounds.playBottom - bounds.targetR);
  assert.ok(bounds.centerY >= bounds.minY && bounds.centerY <= bounds.maxY, 'ball launch centerY must lie inside target sweep range');
});
