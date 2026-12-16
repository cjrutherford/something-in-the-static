export const REPAIR_MS = 24 * 60 * 60 * 1000;

export function readRepair(data) {
  return {
    ms: Number.isFinite(data?.ms) ? Math.min(REPAIR_MS, Math.max(0, data.ms)) : 0,
    care: data?.care === true,
    play: data?.play === true,
    bond: data?.bond === true
  };
}

export function repairTrust(pet, action, elapsed = 0) {
  if (pet.isDead || !pet.careMistakes || !pet.species.stageLevel) return;
  const progress = pet.trustRepair;
  if (action) progress[action] = true;
  if (pet.isSick || !pet.satiety || pet.poopCount >= 4) return;
  progress.ms = Math.min(REPAIR_MS, progress.ms + elapsed);
  if (progress.ms === REPAIR_MS && progress.care && progress.play && progress.bond) {
    pet.careMistakes--;
    pet.trustRepair = readRepair();
    pet.trustRepairNotice = true;
  }
}
