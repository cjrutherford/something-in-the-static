// Persistent training mastery ranks for the Guard and Combo drills.
export const DRILL_RANKS = ['NONE', 'BRONZE', 'SILVER', 'GOLD'];

export function createDrillMastery() {
  return {
    guard: { best: 0, runs: 0, rank: 'NONE' },
    combo: { best: 0, runs: 0, rank: 'NONE' }
  };
}

export function rankForScore(score, max = 3) {
  const value = Number(score) || 0;
  if (max > 0 && value >= max) return 'GOLD';
  if (value >= 2) return 'SILVER';
  if (value >= 1) return 'BRONZE';
  return 'NONE';
}

export function updateDrillMastery(current, drill, score, max = 3) {
  const base = current && typeof current === 'object' ? current : createDrillMastery();
  const previous = base[drill] || { best: 0, runs: 0, rank: 'NONE' };
  const clamped = Math.max(0, Math.min(max, Number(score) || 0));
  const best = Math.max(Number(previous.best) || 0, clamped);
  const runs = (Number(previous.runs) || 0) + 1;
  return {
    ...base,
    [drill]: {
      best,
      runs,
      rank: rankForScore(best, max)
    }
  };
}
