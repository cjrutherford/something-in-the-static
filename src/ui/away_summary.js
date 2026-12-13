// Short "while you were away" line for the habitat log and toast. Kept pure so
// the formatter can be unit-tested without a DOM.

const MIN_REPORT_MS = 10 * 60 * 1000;

export function formatAwayDuration(ms) {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 60) return `${minutes}m`;
  const hours = minutes / 60;
  if (hours < 48) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

function delta(before, after) {
  const a = Math.round(Number(before) || 0);
  const b = Math.round(Number(after) || 0);
  return a === b ? `${b}%` : `${a}%→${b}%`;
}

export function buildAwaySummary(previous, pet, elapsedMs) {
  if (!previous || !pet || !Number.isFinite(elapsedMs) || elapsedMs < MIN_REPORT_MS) {
    return null;
  }

  const parts = [
    `⏳ Away ${formatAwayDuration(elapsedMs)}`,
    `🍖 ${delta(previous.satiety, pet.satiety)}`,
    `⚡ ${delta(previous.energy, pet.energy)}`
  ];

  if (pet.isDead) {
    parts.push('💀 companion lost');
  } else if (pet.evolutionReady) {
    parts.push('✨ EVOLVE READY');
  } else {
    const hours = elapsedMs / 3600000;
    parts.push(`🔥 +${hours < 48 ? `${hours.toFixed(1)}h` : `${(hours / 24).toFixed(1)}d`} epoch`);
  }

  return parts.join(' · ');
}
