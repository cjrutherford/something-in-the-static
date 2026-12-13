import { habitHint, bedName } from './habits.js';
import { invitation } from './finds.js';
import { observation } from './observations.js';

// Ambient Living Telemetry & Organic Companion Speech Engine
// Connects real host hardware telemetry (Battery API, Network state, Circadian Clock)
// to companion mood, symbiosis buffs, speech bubbles, and OS/PWA notifications.

export function getCircadianPhase(hourOfDay = new Date().getHours()) {
  if (hourOfDay >= 5 && hourOfDay < 9) return 'DAWN';
  if (hourOfDay >= 9 && hourOfDay < 17) return 'DAY';
  if (hourOfDay >= 17 && hourOfDay < 21) return 'DUSK';
  return 'NIGHT';
}

export function evaluateEnvironment(pet, envSnapshot = {}) {
  const batteryLevel = typeof envSnapshot.batteryLevel === 'number' ? envSnapshot.batteryLevel : 1.0;
  const isCharging = Boolean(envSnapshot.isCharging);
  const isOnline = envSnapshot.isOnline !== undefined ? Boolean(envSnapshot.isOnline) : true;
  const hourOfDay = typeof envSnapshot.hourOfDay === 'number' ? envSnapshot.hourOfDay : new Date().getHours();

  const circadianPhase = getCircadianPhase(hourOfDay);
  const elem = pet?.species?.element || 'FIRE';

  const isCyberOrAstral = elem === 'CYBER' || elem === 'ASTRAL';
  const isSupercharged = isCharging && (isCyberOrAstral || batteryLevel >= 0.5);
  const lowBatteryAlert = !isCharging && batteryLevel <= 0.20;

  const circadianMeta = {
    DAWN: { icon: '🌅', label: 'DAWN' },
    DAY: { icon: '☀️', label: 'DAY' },
    DUSK: { icon: '🌇', label: 'DUSK' },
    NIGHT: { icon: '🌙', label: 'NIGHT' }
  }[circadianPhase];

  let moodTag = 'RESONATING';
  let speechText = '';
  let energyBonusPerTick = 0;
  let accelMinutesBonus = 0;
  let buffActive = false;
  let buffLabel = '';
  let buffDescription = '';

  if (isCharging) {
    moodTag = isCyberOrAstral ? 'OVERCLOCKED' : 'CHARGING';
    energyBonusPerTick = isCyberOrAstral ? 4 : 2;
    accelMinutesBonus = isCyberOrAstral ? 2 : 1;
    buffActive = true;
    buffLabel = isCyberOrAstral ? '⚡ OVERCLOCKED' : '🔌 CHARGING';
    buffDescription = isCyberOrAstral
      ? 'Cyber/Astral core draws AC current for accelerated growth and energy.'
      : 'Host AC current grants ambient growth and energy recovery.';
    speechText = isCyberOrAstral
      ? `⚡ Feeding on host AC current (${Math.round(batteryLevel * 100)}%)! Cyber-core Energy surging!`
      : `🔌 Host power cable detected (${Math.round(batteryLevel * 100)}%). Warm current flows through the habitat!`;
  } else if (lowBatteryAlert) {
    moodTag = 'LOW POWER';
    speechText = `🪫 Host battery low (${Math.round(batteryLevel * 100)}%)... conserving Signal energy with you.`;
  } else if (!isOnline) {
    moodTag = 'OFF-GRID';
    speechText = elem === 'VOID'
      ? '🌌 Disconnected from the grid... the Void feels peaceful.'
      : '📡 Local sanctuary mode active. P2P Prongs on standby.';
  } else if (circadianPhase === 'DAWN') {
    moodTag = 'AWAKENING';
    speechText = elem === 'FIRE'
      ? '🌅 Morning solar rays are warming my core!'
      : '🌅 Dawn breaks over the Static. Ready for today\'s bounties!';
  } else if (circadianPhase === 'NIGHT') {
    moodTag = elem === 'VOID' || elem === 'ASTRAL' ? 'STARLIT' : 'DROWSY';
    speechText = elem === 'VOID' || elem === 'ASTRAL'
      ? '🌠 Nocturnal Starlight resonance peaking!'
      : '🌙 Getting late... toggle Sleep Lights before you rest to slow decay by 70%!';
  } else {
    moodTag = 'SYNCHRONIZED';
    speechText = `✨ ${pet?.species?.name || 'Companion'} is attuned to your desktop (${Math.round(batteryLevel * 100)}% PWR).`;
  }

  return {
    batteryLevel,
    isCharging,
    isOnline,
    hourOfDay,
    circadianPhase,
    circadianIcon: circadianMeta.icon,
    circadianLabel: circadianMeta.label,
    isSupercharged,
    lowBatteryAlert,
    buffActive,
    buffLabel,
    buffDescription,
    moodTag,
    speechText,
    energyBonusPerTick,
    accelMinutesBonus
  };
}

export function getContextualSpeech(pet, envSnapshot = {}) {
  if (!pet) {
    return {
      icon: '✨',
      text: 'Synchronizing the Static...',
      priority: 'normal',
      moodTag: 'IDLE',
      env: null
    };
  }

  // Always expose the ambient environment so the HUD can render a telemetry badge
  // regardless of which speech branch wins. Urgent states used to omit `env`,
  // which crashed `updateLiveBars()` and aborted app startup.
  const env = evaluateEnvironment(pet, envSnapshot);

  if (pet.isDead) {
    return {
      icon: '💀',
      text: `In Memoriam: ${pet.deathReason || 'Neglect'}. Tap the memorial to welcome another egg.`,
      priority: 'urgent',
      moodTag: 'DECEASED',
      env
    };
  }

  const forecast = pet.getEvolutionForecast ? pet.getEvolutionForecast() : null;
  if (forecast && forecast.canEvolveNow) {
    const nextName = forecast.projectedBranch?.targetSpecies?.name || forecast.nextStageLabel;
    return {
      icon: '🧬',
      text: `✨ Ready to Ascend into ${nextName}! Tap [EVOLVE] to begin the ceremony!`,
      priority: 'evolution',
      moodTag: 'ASCENSION READY',
      env
    };
  }

  if (pet.isSick) {
    return {
      icon: '💉',
      text: '🤒 Cellular corruption detected! Administer Medical Treatment in [CARE]!',
      priority: 'urgent',
      moodTag: 'SICK',
      env
    };
  }

  if (pet.poopCount >= 2) {
    return {
      icon: '🧹',
      text: `💩 Habitat hygiene critical (${pet.poopCount} droppings)! Flush the habitat before sickness sets in!`,
      priority: 'urgent',
      moodTag: 'HYGIENE ALERT',
      env
    };
  }

  if (pet.satiety <= 20 && pet.species.stageLevel > 0) {
    return {
      icon: '🍖',
      text: `🍖 Stomach rumbling (${Math.round(pet.satiety)}% Satiety)... hungry for Protein Meat!`,
      priority: 'urgent',
      moodTag: 'HUNGRY',
      env
    };
  }

  if (pet.isSleeping) {
    return {
      icon: '💤',
      text: 'Curled up by ' + bedName(pet) + '. Tap to move the bed.',
      priority: 'calm',
      moodTag: 'SLEEPING',
      env
    };
  }

  if (pet.species.stageLevel === 0) {
    return {
      icon: '🥚',
      text: pet.eggWarmthTaps ? 'A little tap answers yours. Keep warming the shell or try First Light.' : 'The shell stirs. Tap it gently to share some warmth.',
      priority: 'normal',
      moodTag: 'INCUBATING',
      env
    };
  }

  const found = invitation(pet);
  if (found) return { icon: '✧', text: found, priority: 'normal', moodTag: 'FOUND SOMETHING', env };

  if (env.lowBatteryAlert || !env.isOnline) {
    return {
      icon: env.isCharging ? '⚡' : env.lowBatteryAlert ? '🪫' : '📡',
      text: env.speechText,
      priority: 'telemetry',
      moodTag: env.moodTag,
      env
    };
  }

  const quietMoment = habitHint(pet) || observation(pet.species);
  return {
    icon: '✨',
    text: quietMoment || env.speechText,
    priority: 'normal',
    moodTag: env.moodTag,
    env
  };
}

export class CompanionTelemetry {
  constructor(options = null) {
    const onUpdate = typeof options === 'function'
      ? options
      : options && typeof options === 'object'
        ? options.onUpdate
        : null;
    this.onUpdate = typeof onUpdate === 'function' ? onUpdate : null;
    this.snapshot = {
      batteryLevel: 1.0,
      isCharging: false,
      isOnline: typeof navigator !== 'undefined' && 'onLine' in navigator ? navigator.onLine : true,
      hourOfDay: new Date().getHours()
    };
    this.lastNotificationTimestamp = 0;
    this.batteryManager = null;
  }

  async init() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return this.snapshot;
    }

    window.addEventListener('online', () => {
      this.snapshot.isOnline = true;
      if (this.onUpdate) this.onUpdate(this.snapshot);
    });
    window.addEventListener('offline', () => {
      this.snapshot.isOnline = false;
      if (this.onUpdate) this.onUpdate(this.snapshot);
    });

    if (typeof navigator.getBattery === 'function') {
      try {
        const battery = await navigator.getBattery();
        this.batteryManager = battery;
        const syncBattery = () => {
          this.snapshot.batteryLevel = typeof battery.level === 'number' ? battery.level : 1.0;
          this.snapshot.isCharging = Boolean(battery.charging);
          this.snapshot.hourOfDay = new Date().getHours();
          if (this.onUpdate) this.onUpdate(this.snapshot);
        };
        syncBattery();
        battery.addEventListener('chargingchange', syncBattery);
        battery.addEventListener('levelchange', syncBattery);
      } catch {
        // Ignore on browsers that block Battery Status API
      }
    }

    return this.snapshot;
  }

  applySymbiosisBuff(pet) {
    if (!pet || pet.isDead) return { buffApplied: false };
    this.snapshot.hourOfDay = new Date().getHours();
    const env = evaluateEnvironment(pet, this.snapshot);

    if (env.energyBonusPerTick > 0) {
      pet.energy = Math.min(pet.maxEnergy || 100, pet.energy + env.energyBonusPerTick);
      if (env.accelMinutesBonus > 0 && typeof pet.applyCareAcceleration === 'function') {
        pet.applyCareAcceleration(env.accelMinutesBonus);
      }
      return { buffApplied: true, env };
    }

    return { buffApplied: false, env };
  }

  // Heartbeat alias used by the main simulation loop.
  applySymbiosisTick(pet) {
    return this.applySymbiosisBuff(pet);
  }

  async requestNotificationPermission() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    try {
      return await Notification.requestPermission();
    } catch {
      return 'denied';
    }
  }

  async notifyTamerIfNeeded(pet, forceTest = false) {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }

    const now = Date.now();
    if (!forceTest && now - this.lastNotificationTimestamp < 15 * 60 * 1000) {
      return false;
    }

    const isEvoReady = Boolean(pet?.evolutionReady);
    const isCritical = Boolean(pet?.needsAttention);
    if (!forceTest && !isEvoReady && !isCritical) {
      return false;
    }

    if (Notification.permission === 'default' && forceTest) {
      try {
        await Notification.requestPermission();
      } catch {
        return false;
      }
    }

    if (Notification.permission !== 'granted') {
      return false;
    }

    this.lastNotificationTimestamp = now;
    const title = isEvoReady
      ? `🧬 ${pet.name} is Ready to Evolve!`
      : isCritical
      ? `🍖 ${pet.name} Needs Sanctuary Care!`
      : `🫧 ${pet.name} (${pet.species.name}) Bubble Active`;

    const body = isEvoReady
      ? `Stage epoch complete! Open the Static or tap the Bubble to ascend.`
      : isCritical
      ? `Satiety: ${Math.round(pet.satiety)}% | Mess: ${pet.poopCount}. Tap an action below to care!`
      : `${pet.name} is floating on your screen (${Math.round(pet.satiety)}% Food, ${Math.round(pet.energy)}% Energy).`;

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: 'aetheria-companion-bubble',
            silent: true,
            actions: [
              { action: 'feed', title: '🍖 Feed Meat' },
              { action: 'clean', title: '🧹 Clean Habitat' },
              { action: 'open_bubble', title: '🫧 Open Bubble' }
            ]
          });
          return true;
        }
      }
      new Notification(title, { body, silent: true, icon: '/pwa-192x192.png', tag: 'aetheria-companion-bubble' });
      return true;
    } catch {
      return false;
    }
  }
}
