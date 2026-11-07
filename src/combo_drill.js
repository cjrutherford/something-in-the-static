// Three-round elemental sequence memory drill. Pure state so the sequence
// generation, input scoring and reward tiers are testable without a canvas.
export const COMBO_SYMBOLS = [
  { id: 'FIRE', label: 'FIRE', icon: '🔥', key: '1', color: '#f97316' },
  { id: 'WATER', label: 'WATER', icon: '💧', key: '2', color: '#38bdf8' },
  { id: 'EARTH', label: 'EARTH', icon: '🌿', key: '3', color: '#4ade80' },
  { id: 'CYBER', label: 'CYBER', icon: '⚡', key: '4', color: '#facc15' }
];

export class ComboDrill {
  constructor({ rounds = 3, baseLength = 3, step = 1, rng = Math.random } = {}) {
    this.rounds = rounds;
    this.baseLength = baseLength;
    this.step = step;
    this.rng = rng;
    this.round = 1;
    this.sequence = [];
    this.inputIndex = 0;
    this.showIndex = 0;
    this.phase = 'show';
    this.cleared = 0;
    this.correct = 0;
    this.total = 0;
    this.finished = false;
    this.lastResult = null;
    this.startRound();
  }

  startRound() {
    const length = this.baseLength + (this.round - 1) * this.step;
    this.sequence = Array.from(
      { length },
      () => COMBO_SYMBOLS[Math.floor(this.rng() * COMBO_SYMBOLS.length)].id
    );
    this.inputIndex = 0;
    this.showIndex = 0;
    this.phase = 'show';
    this.lastResult = null;
  }

  get showingSymbol() {
    return this.phase === 'show' ? this.sequence[this.showIndex] || null : null;
  }

  get maxRounds() {
    return this.rounds;
  }

  advanceShow() {
    if (this.phase !== 'show') return false;
    this.showIndex++;
    if (this.showIndex >= this.sequence.length) {
      this.phase = 'input';
      return true;
    }
    return false;
  }

  submit(id) {
    if (this.phase !== 'input' || this.finished) return null;
    const expected = this.sequence[this.inputIndex];
    const correct = id === expected;
    this.total++;
    if (correct) this.correct++;
    this.inputIndex++;
    this.lastResult = correct ? 'correct' : 'wrong';

    if (!correct) {
      this.phase = 'result';
      this.finished = this.round >= this.rounds;
      return { ...this.score, correct: false, complete: false, done: this.finished, round: this.round };
    }

    if (this.inputIndex >= this.sequence.length) {
      this.cleared++;
      this.phase = 'result';
      this.finished = this.round >= this.rounds;
      return { ...this.score, correct: true, complete: true, done: this.finished, round: this.round };
    }

    return { ...this.score, correct: true, complete: false, done: false, round: this.round };
  }

  nextRound() {
    if (this.finished) return false;
    this.round++;
    this.startRound();
    return true;
  }

  get score() {
    return {
      round: this.round,
      maxRounds: this.rounds,
      cleared: this.cleared,
      correct: this.correct,
      total: this.total,
      finished: this.finished
    };
  }
}

export function comboDrillReward(cleared) {
  if (cleared >= 3) {
    return { spi: 3, spd: 1, discipline: 20, bond: 40, epochMinutes: 20, label: 'PERFECT SEQUENCE +3 SPI / +1 SPD' };
  }
  if (cleared === 2) {
    return { spi: 2, spd: 0, discipline: 10, bond: 25, epochMinutes: 10, label: 'STRONG SEQUENCE +2 SPI' };
  }
  if (cleared === 1) {
    return { spi: 1, spd: 0, discipline: 5, bond: 10, epochMinutes: 5, label: 'SEQUENCE CLEARED +1 SPI' };
  }
  return { spi: 0, spd: 0, discipline: 0, bond: 5, epochMinutes: 0, label: 'KEEP PRACTICING +5 BOND' };
}
