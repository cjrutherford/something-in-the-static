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
