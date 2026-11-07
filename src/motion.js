// Device-motion tracking with iOS permission gating.
//
// Kept separate from the expedition engine so the permission flow and the
// step threshold can be tested without a browser.
export class MotionTracker {
  constructor({ onStep, win = typeof window !== 'undefined' ? window : null, now = () => Date.now() } = {}) {
    this.onStep = onStep;
    this.win = win;
    this.now = now;
    this.active = false;
    this.permission = 'prompt';
    this.lastMagnitude = 9.8;
    this.lastStepTimestamp = 0;
    this.listener = null;
  }

  get status() {
    if (this.active) return 'granted';
    if (this.permission === 'unsupported' || this.permission === 'denied') return this.permission;
    return 'prompt';
  }

  init() {
    if (this.active) return false;
    if (!this.win || !('DeviceMotionEvent' in this.win)) {
      this.permission = 'unsupported';
      return false;
    }

    // iOS 13+ requires a user-gesture permission prompt before motion events.
    if (typeof this.win.DeviceMotionEvent.requestPermission === 'function' && this.permission !== 'granted') {
      return false;
    }

    try {
      this.listener = (event) => this.handle(event);
      this.win.addEventListener('devicemotion', this.listener, true);
      this.active = true;
      this.permission = 'granted';
      return true;
    } catch {
      return false;
    }
  }

  async requestPermission() {
    if (!this.win || !('DeviceMotionEvent' in this.win)) {
      this.permission = 'unsupported';
      return 'unsupported';
    }

    const DeviceMotion = this.win.DeviceMotionEvent;
    if (typeof DeviceMotion.requestPermission !== 'function') {
      this.permission = 'granted';
      this.init();
      return 'granted';
    }

    try {
      const result = await DeviceMotion.requestPermission();
      this.permission = result;
      if (result === 'granted') this.init();
      return result;
    } catch {
      this.permission = 'denied';
      return 'denied';
    }
  }

  handle(event) {
    if (!this.active) return false;
    const acc = event.accelerationIncludingGravity || event.acceleration;
    if (!acc) return false;

    const x = acc.x || 0;
    const y = acc.y || 0;
    const z = acc.z || 0;
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    const delta = Math.abs(magnitude - this.lastMagnitude);
    this.lastMagnitude = magnitude;

    const now = this.now();
    // A human stride produces a 10.5–13.5 m/s² spike at roughly 340 ms cadence.
    if (delta > 2.8 && now - this.lastStepTimestamp > 340) {
      this.lastStepTimestamp = now;
      this.onStep?.();
      return true;
    }
    return false;
  }
}
