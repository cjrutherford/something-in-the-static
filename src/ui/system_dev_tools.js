// Optional developer utilities. Time travel is useful while building the app,
// but it should not read as a cheat button in a finished game. Enable it with
// `?dev=1`; the choice is remembered for this browser. `?dev=0` clears it.

const DEV_STORAGE_KEY = 'something-in-the-static.dev';

export function isDevToolsEnabled(search = typeof window !== 'undefined' ? window.location.search : '') {
  let params;
  try {
    params = new URLSearchParams(search || '');
  } catch {
    params = new URLSearchParams();
  }

  const readStored = () => {
    try {
      return localStorage.getItem(DEV_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  };
  const writeStored = (on) => {
    try {
      if (on) localStorage.setItem(DEV_STORAGE_KEY, '1');
      else localStorage.removeItem(DEV_STORAGE_KEY);
    } catch {
      /* private mode or blocked storage: URL flag still works for this boot */
    }
  };

  if (params.get('dev') === '0') {
    writeStored(false);
    return false;
  }
  if (params.get('dev') === '1') {
    writeStored(true);
    return true;
  }
  return readStored();
}

export function devToolsMenuOptions({
  enabled,
  getPet,
  showToast,
  updateStageActivityUI,
  openEvolutionTree
}) {
  if (!enabled) return [];

  const advance = (hours, steps = 0, label) => {
    const pet = getPet();
    if (!pet) return;
    pet.stageStartedTimestamp -= hours * 3600 * 1000;
    pet.ageDays += hours / 24;
    pet.stepsWalked += steps;
    pet.tick();
    updateStageActivityUI();
    showToast(label);
    openEvolutionTree();
  };

  return [
    {
      text: '⏩ Dev Fast-Forward (+2 Hours)',
      subtext: 'Advance current stage epoch by 2 hours (+25 steps)',
      action: () => advance(2, 25, '⏩ Fast-forwarded +2 Hours! Check EVOLVE tree.')
    },
    {
      text: '⏩ Dev Fast-Forward (+1 Day)',
      subtext: 'Advance current stage epoch by 24 hours',
      action: () => advance(24, 0, '⏩ Fast-forwarded +1 Day!')
    },
    {
      text: '⏩ Dev Fast-Forward (+7 Days)',
      subtext: 'Advance current stage epoch by 7 days (168 hours)',
      action: () => advance(168, 0, '⏩ Fast-forwarded +7 Days!')
    },
    {
      text: '🧪 Hide Developer Tools',
      subtext: 'Remove the time-travel shortcuts from this browser',
      action: () => {
        try {
          localStorage.removeItem(DEV_STORAGE_KEY);
        } catch {
          /* no-op */
        }
        showToast('🧪 Developer tools hidden. Reload to see the standard menu.');
      }
    }
  ];
}
