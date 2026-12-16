export function stageNotices(pet, inRoom, celebrate) {
  const milestoneNotices = pet.consumeMilestoneNotices?.() || [];
  const streakNotice = pet.consumeStreakNotice?.();
  const notices = [];

  if (pet.trustRepairNotice && !pet.isDead && inRoom) {
    pet.trustRepairNotice = false;
    celebrate();
    notices.push(`💗 ${pet.name} leans into your hand. One care mistake forgiven.`);
  }

  if (milestoneNotices.length) {
    const labels = milestoneNotices.map((notice) => `${notice.milestone}%`).join(', ');
    const latest = milestoneNotices[milestoneNotices.length - 1].reward;
    notices.push(`🏁 Stage milestone${milestoneNotices.length > 1 ? 's' : ''} ${labels}! ${latest.label}`);
  }

  if (streakNotice) {
    const reward = streakNotice.reward || {};
    const parts = [];
    if (reward.meat) parts.push(`+${reward.meat} Meat`);
    if (reward.berries) parts.push(`+${reward.berries} Berries`);
    if (reward.shards) parts.push(`+${reward.shards} Shards`);
    if (reward.runes) parts.push(`+${reward.runes} Runes`);
    const rewardText = parts.length ? ` · ${parts.join(', ')}` : '';
    notices.push(`🔥 Day ${streakNotice.days} care streak! Best: ${streakNotice.best} days${rewardText}`);
  }

  return notices;
}
