import test from 'node:test';
import assert from 'node:assert/strict';
import play from '../electron/play.cjs';

test('desktop play respects display bounds, stops short of the pointer, and settles by window edges', () => {
  const area = {x: -1200, y: 50, width: 1200, height: 780};
  const bounds = {x: -600, y: 300, width: 178, height: 146};
  const settle = (mode, cursor, rect) => {
    let pos = bounds;
    for (let i=0; i<300; i++) {
      pos = {...pos,...play.step(pos, area, mode, cursor, rect)};
      assert.ok(pos.x >= -1200 && pos.x <= -178 && pos.y >= 50 && pos.y <= 684);
    }
    return pos;
  };
  const chase = settle('chase', {x:-900,y:230});
  assert.equal(chase.pose, 'watch');
  assert.ok(Math.hypot(chase.x + 89 + 900, chase.y + 52 - 230) > 120);
  assert.equal(settle('rest').y, 684);
  assert.equal(settle('perch', null, {x:-800,y:260,width:500}).y, 158);
  assert.equal(settle('perch', null, {x:-800,y:55,width:500,height:650}).pose, 'peek');
});

test('desktop roamer exports compact and expanded size constants', () => {
  assert.deepEqual(play.ROAMER_COMPACT, { width: 148, height: 156 });
  assert.deepEqual(play.ROAMER_EXPANDED, { width: 272, height: 288 });
});

test('clampBounds keeps roamer fully inside standard and negative multi-monitor work areas', () => {
  const primary = { x: 0, y: 0, width: 1920, height: 1080 };
  assert.deepEqual(
    play.clampBounds({ x: 400.4, y: 300.6, width: 148, height: 156 }, primary),
    { x: 400, y: 301, width: 148, height: 156 }
  );
  assert.deepEqual(
    play.clampBounds({ x: -80, y: -40, width: 148, height: 156 }, primary),
    { x: 0, y: 0, width: 148, height: 156 }
  );
  assert.deepEqual(
    play.clampBounds({ x: 1850, y: 1000, width: 148, height: 156 }, primary),
    { x: 1772, y: 924, width: 148, height: 156 }
  );

  // Secondary monitor to the left and above primary (negative coordinates)
  const leftMonitor = { x: -1920, y: -200, width: 1920, height: 1080 };
  assert.deepEqual(
    play.clampBounds({ x: -2000, y: -300, width: 148, height: 156 }, leftMonitor),
    { x: -1920, y: -200, width: 148, height: 156 }
  );
  assert.deepEqual(
    play.clampBounds({ x: -40, y: 800, width: 148, height: 156 }, leftMonitor),
    { x: -148, y: 724, width: 148, height: 156 }
  );

  // Gracefully handles tiny display smaller than window
  const tiny = { x: 100, y: 50, width: 100, height: 100 };
  assert.deepEqual(
    play.clampBounds({ x: 999, y: 999, width: 272, height: 288 }, tiny),
    { x: 100, y: 50, width: 272, height: 288 }
  );
});

test('resizeAnchored preserves bottom-center anchor across compact/expanded transitions and clamps edges', () => {
  const area = { x: 0, y: 0, width: 1920, height: 1080 };
  const compact = { x: 500, y: 500, width: play.ROAMER_COMPACT.width, height: play.ROAMER_COMPACT.height };

  const expanded = play.resizeAnchored(compact, play.ROAMER_EXPANDED, area);
  assert.deepEqual(expanded, { x: 438, y: 368, width: 272, height: 288 });
  assert.equal(expanded.x + expanded.width / 2, compact.x + compact.width / 2);
  assert.equal(expanded.y + expanded.height, compact.y + compact.height);

  const collapsed = play.resizeAnchored(expanded, play.ROAMER_COMPACT, area);
  assert.deepEqual(collapsed, compact);

  // Top-left edge expansion clamps cleanly inside area
  const nearTopLeft = { x: 10, y: 20, width: 148, height: 156 };
  const clampedTopLeft = play.resizeAnchored(nearTopLeft, play.ROAMER_EXPANDED, area);
  assert.deepEqual(clampedTopLeft, { x: 0, y: 0, width: 272, height: 288 });

  // Bottom-right edge on negative multi-monitor clamps cleanly inside area
  const leftMonitor = { x: -1200, y: 50, width: 1200, height: 780 };
  const nearRight = { x: -160, y: 660, width: 148, height: 156 };
  const clampedRight = play.resizeAnchored(nearRight, play.ROAMER_EXPANDED, leftMonitor);
  assert.deepEqual(clampedRight, { x: -272, y: 528, width: 272, height: 288 });
  assert.ok(clampedRight.x >= leftMonitor.x);
  assert.ok(clampedRight.x + clampedRight.width <= leftMonitor.x + leftMonitor.width);
  assert.ok(clampedRight.y >= leftMonitor.y);
  assert.ok(clampedRight.y + clampedRight.height <= leftMonitor.y + leftMonitor.height);
});
