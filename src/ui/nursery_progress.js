// Bounty counters reset daily. Lifetime totals belong to the evolution recipe.
export function dailyProgress(pet, id) {
  const quest = pet.dailyQuests?.find(q => q.id === id);
  if (!quest) return '—';
  return quest.completed ? '✓' : `${quest.current}/${quest.target}`;
}
