// Driftfall inbox menu options.
//
// Kept out of main.js so the app shell stays a coordinator. Callers supply the
// live services; this module only builds menu entries and handles their
// toast/re-render flow.

export function driftfallMenuOptions(ctx) {
  const {
    getDriftfallState,
    driftfallCooldown,
    scanDrift,
    acceptArrival,
    discardArrival,
    getSanctuaryPets,
    allSpecies,
    eggs,
    sound,
    showToast,
    openMenu
  } = ctx;

  const state = getDriftfallState();
  const cooldownMs = driftfallCooldown();
  const cooldownText = cooldownMs > 0
    ? `Next scan in ${Math.ceil(cooldownMs / 60000)} min`
    : 'The Drift is listening';
  const options = [];

  for (const arrival of state.pending) {
    const egg = allSpecies[arrival.eggId] || eggs.find((entry) => entry.id === arrival.eggId);
    options.push({
      text: `🌫️ Pending Arrival: ${egg?.name || arrival.eggId}`,
      subtext: 'Accept this egg into a free Sanctuary slot (max 4)',
      action: () => {
        const result = acceptArrival(arrival.id);
        if (result.ok) {
          ctx.onSanctuaryChange?.();
          sound.victory();
          showToast(`🥚 ${egg?.name || 'Egg'} accepted into the Sanctuary!`);
        } else {
          sound.cancel();
          showToast(result.reason === 'sanctuary-full'
            ? '🏛️ Sanctuary is full — release a companion first.'
            : '❌ That arrival is no longer available.');
        }
        openMenu('menu_sanctuary');
      }
    });
  }

  if (state.pending.length > 0) {
    options.push({
      text: '🗑️ Clear Pending Arrivals',
      subtext: 'Discard every egg waiting in the Drift inbox',
      action: () => {
        for (const arrival of state.pending) discardArrival(arrival.id);
        sound.cancel();
        showToast('🌫️ Pending arrivals cleared.');
        openMenu('menu_sanctuary');
      }
    });
  }

  if (getSanctuaryPets().length < 4) {
    options.push({
      text: '🌫️ Scan the Drift',
      subtext: `${cooldownText} • Calls an egg; the species is never chosen`,
      action: () => {
        const result = scanDrift();
        if (result.ok) {
          const egg = allSpecies[result.arrival.eggId];
          sound.victory();
          showToast(`🌫️ Driftfall: ${egg?.name || 'an egg'} is waiting.`);
        } else if (result.reason === 'cooldown') {
          sound.cancel();
          showToast(`⏳ The Drift is quiet for ${Math.ceil(result.remainingMs / 60000)} more min.`);
        } else {
          sound.cancel();
          showToast('🌫️ The arrival inbox is full.');
        }
        openMenu('menu_sanctuary');
      }
    });
  }

  return options;
}
