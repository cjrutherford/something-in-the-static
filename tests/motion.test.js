// Device-motion permission gating and step detection.
import test from 'node:test';
import assert from 'node:assert/strict';

import { MotionTracker } from '../src/motion.js';

function fakeWindow({ requestPermission } = {}) {
  const listeners = [];
  const win = {
    DeviceMotionEvent: function DeviceMotionEvent() {},
    addEventListener(type, listener) {
      listeners.push({ type, listener });
    },
    listeners
  };
  if (requestPermission) win.DeviceMotionEvent.requestPermission = requestPermission;
  return win;
}

test('unsupported environments report unsupported instead of pretending to track', async () => {
  const tracker = new MotionTracker({ win: null });
  assert.equal(tracker.init(), false);
  assert.equal(await tracker.requestPermission(), 'unsupported');
  assert.equal(tracker.status, 'unsupported');
});

test('non-iOS browsers attach immediately and detect a walking spike', () => {
  const win = fakeWindow();
  let steps = 0;
  const tracker = new MotionTracker({ win, onStep: () => steps++, now: () => 1000 });

  assert.equal(tracker.init(), true);
  assert.equal(tracker.status, 'granted');
  assert.equal(win.listeners.length, 1);
  assert.equal(win.listeners[0].type, 'devicemotion');

  tracker.handle({ accelerationIncludingGravity: { x: 0, y: 0, z: 9.8 } });
  assert.equal(steps, 0);
  tracker.handle({ accelerationIncludingGravity: { x: 0, y: 0, z: 20 } });
  assert.equal(steps, 1);
});

test('step detection respects the 340 ms stride cooldown', () => {
  const win = fakeWindow();
  let steps = 0;
  let now = 1000;
  const tracker = new MotionTracker({ win, onStep: () => steps++, now: () => now });
  tracker.init();

  tracker.handle({ accelerationIncludingGravity: { x: 0, y: 0, z: 9.8 } });
  tracker.handle({ accelerationIncludingGravity: { x: 0, y: 0, z: 20 } });
  assert.equal(steps, 1);

  now = 1100;
  tracker.handle({ accelerationIncludingGravity: { x: 0, y: 0, z: 9.8 } });
  tracker.handle({ accelerationIncludingGravity: { x: 0, y: 0, z: 20 } });
  assert.equal(steps, 1, 'a second spike inside the cooldown must not count');

  now = 1500;
  tracker.handle({ accelerationIncludingGravity: { x: 0, y: 0, z: 9.8 } });
  tracker.handle({ accelerationIncludingGravity: { x: 0, y: 0, z: 20 } });
  assert.equal(steps, 2);
});

test('iOS permission gates listener attachment until the user grants motion', async () => {
  const win = fakeWindow({ requestPermission: async () => 'granted' });
  const tracker = new MotionTracker({ win });

  assert.equal(tracker.init(), false, 'the listener must wait for a user gesture');
  assert.equal(win.listeners.length, 0);
  assert.equal(tracker.status, 'prompt');

  assert.equal(await tracker.requestPermission(), 'granted');
  assert.equal(tracker.status, 'granted');
  assert.equal(win.listeners.length, 1);
});

test('denied or throwing permission requests stay denied and unattached', async () => {
  const deniedWindow = fakeWindow({ requestPermission: async () => 'denied' });
  const denied = new MotionTracker({ win: deniedWindow });
  assert.equal(await denied.requestPermission(), 'denied');
  assert.equal(denied.status, 'denied');
  assert.equal(deniedWindow.listeners.length, 0);

  const throwingWindow = fakeWindow({ requestPermission: async () => { throw new Error('no gesture'); } });
  const throwing = new MotionTracker({ win: throwingWindow });
  assert.equal(await throwing.requestPermission(), 'denied');
  assert.equal(throwing.status, 'denied');
  assert.equal(throwingWindow.listeners.length, 0);
});
