import { repairTrust } from './trust_repair.js';
// Guard and combo training drill controllers. Keeps timers, scoring, rewards
// and screen transitions out of the app shell.
import { GuardDrill, guardDrillReward } from './guard_drill.js';
import { ComboDrill, comboDrillReward } from './combo_drill.js';
import { updateDrillMastery } from './training_mastery.js';

export function createTrainingDrills({
  getPet,
  setScreenMode,
  showToast,
  updateStageActivityUI,
  autoSave,
  sound
}) {
  let guardDrill = null;
  let guardDrillTimer = null;
  let guardDrillRewarded = false;

  let comboDrill = null;
  let comboDrillShowTimer = null;
  let comboDrillAdvanceTimer = null;
  let comboDrillRewarded = false;

  // -------------------------------------------------------------------------
  // Guard Timing Drill
  // -------------------------------------------------------------------------
  function startGuardDrill() {
    const pet = getPet();
    if (pet.isDead) {
      sound.cancel();
      showToast('💀 A deceased creature cannot train. Rebirth in Sanctuary.');
      return;
    }
    if (pet.species.stageLevel === 0) {
      sound.cancel();
      showToast('🥚 Eggs cannot train! Hatch first, then practice guard timing.');
      return;
    }
    clearTimeout(guardDrillTimer);
    guardDrillTimer = null;
    guardDrillRewarded = false;
    guardDrill = new GuardDrill();
    sound.select();
    setScreenMode('guard_drill');
  }

  function scheduleGuardAdvance() {
    if (guardDrillTimer) return;
    guardDrillTimer = setTimeout(() => {
      guardDrillTimer = null;
      if (!guardDrill) return;
      if (guardDrill.done) {
        finishGuardDrill();
        return;
      }
      guardDrill.nextRound();
    }, 900);
  }

  function pressGuardDrill() {
    if (!guardDrill) return null;
    const result = guardDrill.press();
    if (!result) return null;
    if (result.perfect) sound.victory();
    else sound.damage();
    scheduleGuardAdvance();
    return result;
  }

  function updateGuardDrill(delta = 1) {
    if (!guardDrill) return null;
    const result = guardDrill.update(delta);
    if (!result) return null;
    if (result.perfect) sound.victory();
    else sound.damage();
    scheduleGuardAdvance();
    return result;
  }

  function finishGuardDrill() {
    if (!guardDrill || guardDrillRewarded) return null;
    guardDrillRewarded = true;
    const pet = getPet();
    const perfects = guardDrill.perfects;
    const reward = guardDrillReward(perfects);

    pet.def += reward.def;
    pet.spi = (pet.spi || 0) + reward.spi;
    pet.discipline = Math.min(100, (pet.discipline || 0) + reward.discipline);
    pet.addBondXp(reward.bond);
    pet.applyCareAcceleration(reward.epochMinutes);
    pet.trainingsCount = (pet.trainingsCount || 0) + 1;
    repairTrust(pet, 'play');
    pet.drillMastery = updateDrillMastery(pet.drillMastery, 'guard', perfects, guardDrill.maxRounds);
    pet.recordCareDay?.();
    autoSave(pet);
    showToast(`🛡️ Guard Drill ${perfects}/3: ${pet.drillMastery.guard.rank} — ${reward.label}`);
    updateStageActivityUI();

    clearTimeout(guardDrillTimer);
    guardDrillTimer = setTimeout(() => {
      guardDrill = null;
      guardDrillRewarded = false;
      guardDrillTimer = null;
      setScreenMode('hub_train');
    }, 1100);
    return reward;
  }

  function cancelGuardDrill() {
    clearTimeout(guardDrillTimer);
    guardDrillTimer = null;
    guardDrill = null;
    guardDrillRewarded = false;
  }

  // -------------------------------------------------------------------------
  // Combo Sequence Drill
  // -------------------------------------------------------------------------
  function startComboShowTimer() {
    clearInterval(comboDrillShowTimer);
    comboDrillShowTimer = setInterval(() => {
      if (!comboDrill || comboDrill.phase !== 'show') return;
      const nowInput = comboDrill.advanceShow();
      if (nowInput) sound.select();
    }, 560);
  }

  function startComboDrill() {
    const pet = getPet();
    if (pet.isDead) {
      sound.cancel();
      showToast('💀 A deceased creature cannot train. Rebirth in Sanctuary.');
      return;
    }
    if (pet.species.stageLevel === 0) {
      sound.cancel();
      showToast('🥚 Eggs cannot train! Hatch first, then practice combo recall.');
      return;
    }
    clearInterval(comboDrillShowTimer);
    clearTimeout(comboDrillAdvanceTimer);
    comboDrillShowTimer = null;
    comboDrillAdvanceTimer = null;
    comboDrillRewarded = false;
    comboDrill = new ComboDrill();
    sound.select();
    setScreenMode('combo_drill');
    startComboShowTimer();
  }

  function scheduleComboAdvance() {
    clearInterval(comboDrillShowTimer);
    comboDrillShowTimer = null;
    if (comboDrillAdvanceTimer) return;
    comboDrillAdvanceTimer = setTimeout(() => {
      comboDrillAdvanceTimer = null;
      if (!comboDrill) return;
      if (comboDrill.finished) {
        finishComboDrill();
        return;
      }
      comboDrill.nextRound();
      startComboShowTimer();
    }, 950);
  }

  function submitComboDrill(symbolId) {
    if (!comboDrill) return null;
    const result = comboDrill.submit(symbolId);
    if (!result) return null;
    if (result.correct) sound.select();
    else sound.cancel();
    if (result.complete || result.correct === false) scheduleComboAdvance();
    return result;
  }

  function finishComboDrill() {
    if (!comboDrill || comboDrillRewarded) return null;
    comboDrillRewarded = true;
    const pet = getPet();
    const cleared = comboDrill.cleared;
    const reward = comboDrillReward(cleared);

    pet.spi = (pet.spi || 0) + reward.spi;
    pet.spd = (pet.spd || 0) + reward.spd;
    pet.discipline = Math.min(100, (pet.discipline || 0) + reward.discipline);
    pet.addBondXp(reward.bond);
    pet.applyCareAcceleration(reward.epochMinutes);
    pet.trainingsCount = (pet.trainingsCount || 0) + 1;
    repairTrust(pet, 'play');
    pet.drillMastery = updateDrillMastery(pet.drillMastery, 'combo', cleared, comboDrill.maxRounds);
    pet.recordCareDay?.();
    autoSave(pet);
    showToast(`🧠 Combo Drill ${cleared}/3: ${pet.drillMastery.combo.rank} — ${reward.label}`);
    updateStageActivityUI();

    clearInterval(comboDrillShowTimer);
    comboDrillShowTimer = null;
    clearTimeout(comboDrillAdvanceTimer);
    comboDrillAdvanceTimer = setTimeout(() => {
      comboDrill = null;
      comboDrillRewarded = false;
      comboDrillAdvanceTimer = null;
      setScreenMode('hub_train');
    }, 1100);
    return reward;
  }

  function cancelComboDrill() {
    clearInterval(comboDrillShowTimer);
    clearTimeout(comboDrillAdvanceTimer);
    comboDrillShowTimer = null;
    comboDrillAdvanceTimer = null;
    comboDrill = null;
    comboDrillRewarded = false;
  }

  return {
    startGuardDrill,
    pressGuardDrill,
    updateGuardDrill,
    cancelGuardDrill,
    get guardDrill() {
      return guardDrill;
    },
    startComboDrill,
    submitComboDrill,
    cancelComboDrill,
    get comboDrill() {
      return comboDrill;
    }
  };
}
