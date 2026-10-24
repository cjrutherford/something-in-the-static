import { sound } from './sound.js';

// Pendulum / Battle Shake System
// Allows players to rapidly tap Button A or Space during a 2.5 second charge window
// to increase battle power multiplier (up to 1.5x) with visual power meters.

export class BattleCharge {
  constructor(onUpdate, onComplete) {
    this.onUpdate = onUpdate || (() => {});
    this.onComplete = onComplete || (() => {});
    this.active = false;
    this.taps = 0;
    this.maxTaps = 16;
    this.timeLeft = 2.5; // seconds
    this.timerId = null;
  }

  start() {
    this.active = true;
    this.taps = 0;
    this.timeLeft = 2.5;
    sound.callAlert();

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      this.timeLeft = Math.max(0, 2.5 - elapsed);
      this.onUpdate(this.getChargePercent(), this.timeLeft);

      if (this.timeLeft <= 0) {
        clearInterval(interval);
        this.active = false;
        sound.victory();
        this.onComplete(this.getMultiplier());
      }
    }, 50);
  }

  tap() {
    if (!this.active) return;
    this.taps++;
    sound.click();
    this.onUpdate(this.getChargePercent(), this.timeLeft);
  }

  getChargePercent() {
    return Math.min(100, Math.floor((this.taps / this.maxTaps) * 100));
  }

  getMultiplier() {
    // Range from 0.85 (0 taps) to 1.45 (max taps)
    const pct = this.getChargePercent() / 100;
    return 0.85 + pct * 0.6;
  }
}
