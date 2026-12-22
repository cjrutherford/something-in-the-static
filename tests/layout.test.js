import test from 'node:test';
import assert from 'node:assert/strict';

import { computeSafeInsets, computeStageRect } from '../src/ui/layout.js';
import { computeDungeonLayout } from '../src/render/dungeon.js';
import { computeBattleLayout } from '../src/render/combat.js';

const VIEWPORTS = [
  { name: 'desktop 1280x800', width: 1280, height: 800, safeTop: 48, safeBottom: 56 },
  { name: 'narrow desktop 800x600', width: 800, height: 600, safeTop: 48, safeBottom: 56 },
  { name: 'portrait phone 390x844', width: 390, height: 844, safeTop: 48, safeBottom: 112 },
  { name: 'small phone 360x640', width: 360, height: 640, safeTop: 48, safeBottom: 112 },
  { name: 'landscape phone 844x390', width: 844, height: 390, safeTop: 42, safeBottom: 92 }
];

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function inside(box, bounds) {
  return box.x >= bounds.x - 0.5 &&
    box.y >= bounds.y - 0.5 &&
    box.x + box.width <= bounds.x + bounds.width + 0.5 &&
    box.y + box.height <= bounds.y + bounds.height + 0.5;
}

test('computeSafeInsets measures the full bottom controls including care dock', () => {
  const insets = computeSafeInsets(
    { width: 1280, height: 800 },
    {
      topBarRect: { top: 0, bottom: 52, height: 52 },
      bottomControlsRect: { top: 690, bottom: 794, height: 104 },
      touchBarRect: null
    }
  );
  assert.equal(insets.safeTop, 52);
  assert.equal(insets.safeBottom, 110);
  assert.equal(insets.hudBottom, 110);
});

test('computeSafeInsets includes visible mobile touch bar above bottom dock', () => {
  const insets = computeSafeInsets(
    { width: 390, height: 844 },
    {
      topBarRect: { top: 0, bottom: 48, height: 48 },
      bottomControlsRect: { top: 790, bottom: 840, height: 50 },
      touchBarRect: { top: 710, bottom: 786, height: 76 }
    }
  );
  assert.equal(insets.safeTop, 48);
  assert.equal(insets.hudBottom, 54);
  assert.equal(insets.safeBottom, 134);
});

test('computeSafeInsets ignores hidden or zero-height rects safely', () => {
  const insets = computeSafeInsets(
    { width: 360, height: 640 },
    {
      topBarRect: { top: 0, bottom: 0, height: 0 },
      bottomControlsRect: null,
      touchBarRect: { top: 0, bottom: 0, height: 0 }
    }
  );
  assert.equal(insets.safeTop, 0);
  assert.equal(insets.safeBottom, 0);
  assert.equal(insets.hudBottom, 0);
});

test('computeStageRect clamps positive bounds strictly between safeTop and safeBottom', () => {
  const stage = computeStageRect(390, 844, 48, 134, 6);
  assert.equal(stage.top, 54);
  assert.equal(stage.bottom, 704);
  assert.equal(stage.height, 650);
  assert.equal(stage.compact, true);
  assert.equal(stage.short, false);

  const landscape = computeStageRect(844, 390, 42, 118, 6);
  assert.equal(landscape.top, 48);
  assert.equal(landscape.bottom, 266);
  assert.equal(landscape.height, 218);
  assert.equal(landscape.short, true);
});

test('computeDungeonLayout fits strictly inside safe stage with zero overlap across all 5 viewports', () => {
  for (const vp of VIEWPORTS) {
    const stage = computeStageRect(vp.width, vp.height, vp.safeTop, vp.safeBottom, 6);
    const layout = computeDungeonLayout(stage);
    const stageBox = { x: 0, y: stage.top, width: vp.width, height: stage.height };

    assert.ok(inside(layout.header, stageBox), `${vp.name}: header outside stage`);
    assert.ok(inside(layout.resource, stageBox), `${vp.name}: resource outside stage`);
    assert.ok(inside(layout.arena, stageBox), `${vp.name}: arena outside stage`);
    assert.ok(inside(layout.panel, stageBox), `${vp.name}: panel outside stage`);
    assert.ok(inside(layout.minimap, layout.panel), `${vp.name}: minimap overflows panel`);
    assert.ok(layout.legendY <= layout.panel.y + layout.panel.height - 2, `${vp.name}: minimap legend overflows panel`);
    assert.ok(inside(layout.exitBtn, layout.panel), `${vp.name}: descend button overflows panel`);
    assert.ok(inside(layout.extractBtn, layout.panel), `${vp.name}: extract button overflows panel`);

    assert.equal(overlaps(layout.header, layout.arena), false, `${vp.name}: header overlaps arena`);
    assert.equal(overlaps(layout.resource, layout.arena), false, `${vp.name}: resource overlaps arena`);
    assert.equal(overlaps(layout.arena, layout.panel), false, `${vp.name}: arena overlaps panel`);
    assert.equal(overlaps(layout.minimap, layout.exitBtn), false, `${vp.name}: minimap overlaps exitBtn`);
    assert.equal(overlaps(layout.minimap, layout.extractBtn), false, `${vp.name}: minimap overlaps extractBtn`);
    assert.equal(overlaps(layout.exitBtn, layout.extractBtn), false, `${vp.name}: exitBtn overlaps extractBtn`);
    assert.ok(layout.arena.height >= 72, `${vp.name}: arena too short (${layout.arena.height})`);
    assert.ok(layout.minimap.width >= 36, `${vp.name}: minimap too small (${layout.minimap.width})`);
  }
});

test('computeBattleLayout fits HP bars, intent banner, fighters and action bar strictly inside stage across all 5 viewports', () => {
  for (const vp of VIEWPORTS) {
    const stage = computeStageRect(vp.width, vp.height, vp.safeTop, vp.safeBottom, 6);
    const layout = computeBattleLayout(stage, vp.width);
    const stageBox = { x: 0, y: stage.top, width: vp.width, height: stage.height };

    assert.ok(inside(layout.p1Bar, stageBox), `${vp.name}: p1Bar outside stage`);
    assert.ok(inside(layout.p2Bar, stageBox), `${vp.name}: p2Bar outside stage`);
    assert.ok(inside(layout.intentBar, stageBox), `${vp.name}: intentBar outside stage`);
    assert.ok(inside(layout.actionBar, stageBox), `${vp.name}: actionBar outside stage`);
    assert.ok(layout.hintY <= stage.bottom + 0.5, `${vp.name}: footer hint below stage`);
    assert.equal(overlaps(layout.p1Bar, layout.p2Bar), false, `${vp.name}: HP bars overlap`);
    assert.equal(overlaps(layout.p1Bar, layout.intentBar), false, `${vp.name}: HP bar overlaps intent`);
    assert.equal(overlaps(layout.intentBar, layout.actionBar), false, `${vp.name}: intent overlaps action bar`);
    assert.ok(layout.spriteSize >= 48, `${vp.name}: sprite too small (${layout.spriteSize})`);
  }
});
