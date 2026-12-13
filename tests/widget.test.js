import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMagneticEdgeSnap,
  computeRadialPetalPositions,
  KONFAB_SKINS,
  WidgetController
} from '../src/widget.js';
import { normalizeWidgetAction } from '../src/widget_actions.js';

test('computeMagneticEdgeSnap snaps bubble to nearest left or right screen edge within bounds', () => {
  const leftSnap = computeMagneticEdgeSnap(80, 220, 390, 844, 68, 12);
  assert.equal(leftSnap.side, 'left');
  assert.equal(leftSnap.x, 12);
  assert.equal(leftSnap.y, 220);

  const rightSnap = computeMagneticEdgeSnap(290, 900, 390, 844, 68, 12);
  assert.equal(rightSnap.side, 'right');
  assert.equal(rightSnap.x, 390 - 68 - 12);
  assert.ok(rightSnap.y <= 844 - 68 - 16, 'Clamps Y inside bottom safe area');
});

test('computeRadialPetalPositions calculates non-overlapping circular petal coordinates', () => {
  const petals = computeRadialPetalPositions(6, 130);
  assert.equal(petals.length, 6);
  for (let i = 0; i < petals.length; i++) {
    for (let j = i + 1; j < petals.length; j++) {
      const dist = Math.hypot(petals[i].dx - petals[j].dx, petals[i].dy - petals[j].dy);
      assert.ok(dist > 45, `Expected petals ${i} and ${j} to be spaced apart, got ${dist}`);
    }
  }
});

test('WidgetController switches between sanctuary, konfab, and bubble modes and cycles skins/scales', () => {
  const actionsTriggered = [];
  const ctrl = new WidgetController({
    onQuickAction: (act) => actionsTriggered.push(act)
  });
  assert.equal(ctrl.mode, 'sanctuary');
  ctrl.setMode('konfab');
  assert.equal(ctrl.mode, 'konfab');

  const initialSkin = ctrl.skinId;
  ctrl.cycleSkin();
  assert.notEqual(ctrl.skinId, initialSkin);
  assert.ok(KONFAB_SKINS.some(s => s.id === ctrl.skinId));

  ctrl.cycleScale();
  assert.equal(ctrl.scale, 1.15);

  ctrl.setMode('bubble');
  assert.equal(ctrl.mode, 'bubble');
  ctrl.toggleBubbleTray();
  assert.equal(ctrl.bubbleTrayOpen, true);

  ctrl.triggerAction('feed');
  assert.deepEqual(actionsTriggered, ['feed']);
});

test('WidgetController accepts the legacy onAction alias', () => {
  const actionsTriggered = [];
  const ctrl = new WidgetController({ onAction: (act) => actionsTriggered.push(act) });
  ctrl.triggerAction('clean');
  assert.deepEqual(actionsTriggered, ['clean']);
});

test('widget action vocabulary maps desklet, bubble and hardware IDs', () => {
  assert.equal(normalizeWidgetAction('feed'), 'feed_meat');
  assert.equal(normalizeWidgetAction('feed_meat'), 'feed_meat');
  assert.equal(normalizeWidgetAction('hw_b'), 'evolve');
  assert.equal(normalizeWidgetAction('hw_c'), 'system');
  assert.equal(normalizeWidgetAction('pet_tap'), 'pet_tap');
  assert.equal(normalizeWidgetAction('unknown_action'), 'unknown_action');
  assert.equal(normalizeWidgetAction(null), '');
});



test('browser fallback moves the live controls, reports a blocked window and restores on close', async () => {
  const original = [globalThis.window, globalThis.document];
  const notices = [];
  const widget = new WidgetController({ onToast: message => notices.push(message) });
  const casing = { style: { cssText: '' }, classList: { remove() {} } };
  widget.konfabContainer = casing;
  let owner, cleanup;
  const root = { appendChild: node => { owner = ['app', node]; } };
  globalThis.document = { styleSheets: [], body: { classList: { toggle() {} } }, getElementById: () => root };
  globalThis.window = { open: () => null, addEventListener() {}, removeEventListener() {} };
  try {
    assert.equal((await widget.launchAlwaysOnTopWidget()).method, 'blocked');
    assert.match(notices[0], /blocked/);
    window.open = url => {
      assert.equal(url, 'about:blank');
      return {
        document: { body: { style: {}, appendChild: node => { owner = ['popup', node]; } } },
        addEventListener: (_, fn) => { cleanup = fn; },
        close: () => cleanup()
      };
    };
    assert.equal((await widget.launchAlwaysOnTopWidget()).method, 'popup');
    assert.deepEqual(owner, ['popup', casing]);
    assert.equal((await widget.launchAlwaysOnTopWidget()).method, 'closed');
    assert.deepEqual(owner, ['app', casing]);
    assert.equal(widget.pipWindow, null);
  } finally {
    [globalThis.window, globalThis.document] = original;
  }
});

test('Android overlay owns pop-out even if permission is declined', async () => {
  let calls = 0;
  const ctrl = new WidgetController({ launchOverlay: async () => ++calls === 1 ? false : { method: 'android-overlay' } });
  assert.equal(await ctrl.launchAlwaysOnTopWidget(), false);
  assert.deepEqual(await ctrl.launchAlwaysOnTopWidget(), { method: 'android-overlay' });
  assert.equal(ctrl.pipWindow, null);
});
