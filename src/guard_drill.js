// Three-round guard timing drill. Pure state so the scoring and round flow can
// be tested without a canvas.
export class GuardDrill {
  constructor({ rounds = 3, speed = 0.012, windowStart = 0.55, windowEnd = 0.78 } = {}) {
    this.maxRounds = rounds;
    this.speed = speed;
    this.windowStart = windowStart;
    this.windowEnd = windowEnd;
    this.round = 1;
    this.progress = 0;
    this.phase = 'incoming';
    this.perfects = 0;
    this.misses = 0;
    this.lastResult = null;
    this.finished = false;
  }

  get done() {
    return this.finished;
  }

  update(delta = 1) {
    if (this.phase !== 'incoming' || this.finished) return null;
    this.progress += this.speed * Math.max(0, delta);
    if (this.progress >= 1) {
      this.progress = 1;
      return this.resolve(false);
    }
    return null;
  }

  press() {
    if (this.phase !== 'incoming' || this.finished) return null;
    const inWindow = this.progress >= this.windowStart && this.progress <= this.windowEnd;
    return this.resolve(inWindow);
  }

  resolve(perfect) {
    if (perfect) {
      this.perfects++;
      this.lastResult = 'perfect';
    } else {
      this.misses++;
      this.lastResult = 'miss';
    }
    this.phase = 'result';
    if (this.round >= this.maxRounds) this.finished = true;
    return {
      perfect,
      done: this.finished,
      round: this.round,
      perfects: this.perfects,
      misses: this.misses,
      lastResult: this.lastResult
    };
  }

  nextRound() {
    if (this.finished) return false;
    this.round++;
    this.progress = 0;
    this.phase = 'incoming';
    this.lastResult = null;
    return true;
  }

  get score() {
    return {
      perfects: this.perfects,
      misses: this.misses,
      round: this.round,
      maxRounds: this.maxRounds
    };
  }
}

export function guardDrillReward(perfects) {
  if (perfects >= 3) {
    return { def: 2, spi: 1, discipline: 20, bond: 40, epochMinutes: 20, label: 'FLAWLESS GUARD +2 DEF / +1 SPI' };
  }
  if (perfects === 2) {
    return { def: 1, spi: 0, discipline: 10, bond: 25, epochMinutes: 10, label: 'STRONG GUARD +1 DEF' };
  }
  return { def: 0, spi: 0, discipline: 5, bond: 10, epochMinutes: 5, label: 'GOOD EFFORT +5 DISCIPLINE' };
}
