import { DEFAULT_COMPANION_NAME as DEFAULT_NAME } from './brand.js';

// Onboarding: the prologue, guided first-pet journey (Chapters I-III),
// in-drawer spotlighting, and the Caretaker's Ledger.
//
// Pure progression logic. A step completes either from an event (the player
// did the thing) or from a predicate over the pet's saved state, so existing
// players are credited retroactively. Steps never un-complete.

export const ONBOARDING_KEY = 'AETHERIA_ONBOARDING';

const lore = (pet, prefix) => Object.keys(pet?.seasonRecords?.lore || {}).some(k => k.startsWith(prefix));
const any = obj => Object.keys(obj || {}).length > 0;

// `target` is the DOM id the coach mark points at; `guided` steps get a
// coach mark + in-drawer card spotlight when `drawer` & `cardMatch` are set.
export const CHAPTERS = Object.freeze([
  {
    id: 'driftfall', title: 'I · Driftfall',
    card: 'A shell has washed up against your window. Whatever is inside is listening for you.',
    steps: [
      { id: 'warm', title: 'Warm the shell', hint: 'Tap the egg (or press A) to share a little warmth. Three taps, gently.', target: 'lcdCanvas', guided: true, actionKey: 'warm', actionLabel: '🔥 Warm shell',
        done: p => (p.eggWarmthTaps || 0) >= 3 || p.species?.stageLevel > 0,
        line: 'A tap answers each of mine. Slower than a heartbeat. Patient.' },
      { id: 'name', title: 'Give it a name', hint: 'Give your companion a name so the sanctuary remembers it.', target: 'dockBtnStatus', guided: true, actionKey: 'name', actionLabel: '✏️ Name it',
        events: ['name'], done: p => p.name && p.name !== DEFAULT_NAME,
        line: 'I said the name out loud. The shell went warm all at once.' },
      { id: 'hatch', title: 'The first epoch', hint: 'Eggs hatch after about two hours of real time. Once per companion, ✨ FIRST LIGHT hatches it now.', target: 'topFirstLightPill', guided: true, actionKey: 'hatch', actionLabel: '✨ First Light',
        events: ['hatch'], done: p => p.species?.stageLevel > 0,
        line: 'In the flash we both blinked. When I opened my eyes, two small ones were looking back.' },
      { id: 'feed', title: 'First meal', hint: 'Open CARE and offer Protein Meat or a Berry. Watch the hunger bar fill.', target: 'dockBtnCare', drawer: 'hub_care', cardMatch: 'PROTEIN MEAT', guided: true, actionKey: 'feed', actionLabel: '🍖 Open CARE',
        events: ['feed'], done: p => (p.dietMeat || 0) + (p.dietSnack || 0) > 0,
        line: 'It ate like it had crossed the whole Drift to get here. Maybe it had.' },
      { id: 'play', title: 'A game together', hint: 'Open TRAIN and start Stage Bonding. Happiness and bond grow together.', target: 'dockBtnTrain', drawer: 'hub_train', cardMatch: 'STAGE BONDING', guided: true, actionKey: 'play', actionLabel: '🧸 Play together',
        events: ['play'], done: p => (p.nurseryGamesPlayed || 0) > 0 || (p.crawlsCompleted || 0) > 0,
        line: 'This time I hid my face. Two soft taps on the glass told me when to look.' },
      { id: 'clean', title: 'Keep the nest clean', hint: 'Messes make companions sick. Open CARE and clean up (or press B when a mess appears).', target: 'dockBtnCare', drawer: 'hub_care', cardMatch: 'CLEAN HABITAT', guided: true, actionKey: 'clean', actionLabel: '🧹 Open CARE',
        events: ['clean'],
        line: 'Tidied the nest. It watched me do it, then pushed one pebble back where it liked it.' },
      { id: 'sleep', title: 'Lights low', hint: 'Open CARE and turn the lights off. A sleeping companion burns energy 70% slower while you are away.', target: 'dockBtnCare', drawer: 'hub_care', cardMatch: 'SLEEP / LIGHTS OUT', guided: true, actionKey: 'sleep', actionLabel: '🌙 Open CARE',
        events: ['sleep'],
        line: 'Lamp down. The Static is quieter at night, or perhaps we just listen less.' }
    ]
  },
  {
    id: 'window', title: 'II · The Window',
    card: 'The sanctuary window looks out on the Static. Things move out there, and your companion has started to notice them.',
    steps: [
      { id: 'sill', title: 'Something on the sill', hint: 'Your companion noticed something at the glass! Listen to its chirps, then repeat them from memory to share the find.', target: 'sill', guided: true,
        done: p => (p.sill?.shared?.length || 0) > 0,
        line: 'It pushed the treasure right up against my sleeve. First note in the field journal.' },
      { id: 'train', title: 'First drill', hint: 'Open TRAIN and run a drill: Guard Timing or Combo Sequence.', target: 'dockBtnTrain', drawer: 'hub_train', cardMatch: 'GUARD TIMING DRILL', guided: true, actionKey: 'train', actionLabel: '🥊 Open TRAIN',
        events: ['train'], done: p => (p.trainingsCount || 0) > 0,
        line: 'Two beats early, then right on the mark. It remembers rhythms faster than I do.' },
      { id: 'evolve', title: 'Read the trajectory', hint: 'Open EVOLVE. How you care, feed, and train decides what your companion becomes.', target: 'dockBtnEvolve', guided: true, actionKey: 'evolve', actionLabel: '🧬 View EVOLVE',
        events: ['evolve_view'],
        line: 'Every path branches from the same shell. Nothing here is fixed yet.' }
    ]
  },
  {
    id: 'static', title: 'III · Into the Static',
    card: 'Old halls lie under the Drift. Someone built them, and someone left words on their walls.',
    steps: [
      { id: 'expedition', title: 'First expedition', hint: 'Open EXPLORE and enter a dungeon. Find the Warden Sigil before your lantern burns out.', target: 'dockBtnExplore', drawer: 'hub_explore', cardMatch: 'DUNGEON EXPEDITION', guided: true, actionKey: 'expedition', actionLabel: '🧭 Open EXPLORE',
        events: ['expedition'],
        line: 'Lantern lit. Beyond the glass, the corridors smell like ozone and wet stone.' },
      { id: 'puzzle', title: 'Read the walls', hint: 'Shrines, locks and traps never give the answer. Their clues come from the lore: wardens, zones and materials.', events: ['puzzle_solved'],
        done: p => lore(p, 'inscription-') },
      { id: 'inscription', title: 'A line on the wall', hint: 'Solve a puzzle room cleanly to recover an inscription for your journal.', done: p => lore(p, 'inscription-') },
      { id: 'battle', title: 'First victory', hint: 'Win a battle in a dungeon or the Colosseum.', done: p => (p.battlesWon || 0) > 0 }
    ]
  },
  {
    id: 'wardens', title: 'IV · The Wardens',
    card: 'Every zone has a keeper. They do not guard doors. They decide which note a door is allowed to make.',
    steps: [
      { id: 'sigil', title: 'Claim a Warden Sigil', hint: 'Find the sigil vault on a dungeon floor and tune it.', done: p => lore(p, 'sigil-') },
      { id: 'warden', title: 'Face a Warden', hint: 'With the sigil claimed, the guardian gate opens.', done: p => any(p.seasonRecords?.wardens) },
      { id: 'dossier', title: 'The Far Harmonics', hint: 'Defeat the guardian of Prism Reach to recover its dossier.', done: p => !!p.seasonRecords?.lore?.['far-harmonics'] }
    ]
  },
  {
    id: 'harmonics', title: 'V · The Far Harmonics',
    card: 'Three notes make a door. Two are written. The third is carried by whoever comes after.',
    steps: [
      { id: 'resonance', title: 'Harmonic Resonance', hint: 'Complete the season challenge from the Status screen.', done: p => !!p.seasonRecords?.challenges?.['harmonic-resonance'] }
    ]
  },
  {
    id: 'side', title: 'Side paths', side: true,
    card: 'Not every story runs in a line.',
    steps: [
      { id: 'streak', title: 'Three mornings', hint: 'Look after your companion three days in a row.', done: p => (p.careStreak?.best || 0) >= 3 },
      { id: 'driftfall_scan', title: 'Listen to the Drift', hint: 'SYSTEM → Sanctuary: scan the Drift for another egg.', events: ['scan'] },
      { id: 'popout', title: 'Take it with you', hint: 'TOOLS → Bubble Orb, Konfab Widget or Float on Top.', events: ['popout'] },
      { id: 'friend', title: 'A visitor', hint: 'Raise two companions, or link with a friend, and they will visit each other.', done: p => (p.social?.friends?.length || 0) > 0 },
      { id: 'spar', title: 'The Colosseum', hint: 'EXPLORE → Colosseum: win a sparring match.', done: p => (p.sparringMatchesWon || 0) > 0 }
    ]
  }
]);

const LATER_STAGE_PATTERNS = {
  0: [/PROTEIN MEAT/i, /AGILITY BERRY/i, /GUARD TIMING/i, /COMBO SEQUENCE/i, /TARGET TOSS/i, /ANCIENT SIGNAL FORGE/i, /NURSERY/i],
  1: [/TARGET TOSS/i, /ANCIENT SIGNAL FORGE/i]
};

export function emptyState() {
  return { prologueSeen: false, steps: {}, chaptersSeen: {}, dismissed: false };
}

export function sanitizeState(raw) {
  const s = emptyState();
  if (!raw || typeof raw !== 'object') return s;
  s.prologueSeen = raw.prologueSeen === true;
  s.dismissed = raw.dismissed === true;
  for (const key of ['steps', 'chaptersSeen']) {
    if (raw[key] && typeof raw[key] === 'object') {
      for (const [k, v] of Object.entries(raw[key])) if (v === true && /^[a-z_]+$/.test(k)) s[key][k] = true;
    }
  }
  return s;
}

// Players who finished the old tutorial skip the prologue and Chapter I.
export function migrate(state, { tutorialSeen }) {
  if (!tutorialSeen || state.prologueSeen) return state;
  state.prologueSeen = true;
  for (const step of CHAPTERS[0].steps) state.steps[step.id] = true;
  state.chaptersSeen.driftfall = true;
  return state;
}

const allSteps = () => CHAPTERS.flatMap(c => c.steps.map(s => ({ ...s, chapter: c })));

// Marks steps whose event fired. Returns newly completed steps.
export function noteEvent(state, event) {
  const done = [];
  for (const step of allSteps()) {
    if (!state.steps[step.id] && step.events?.includes(event) && unlocked(state, step.chapter)) {
      state.steps[step.id] = true;
      done.push(step);
    }
  }
  return done;
}

// Marks steps whose predicate now holds. Returns newly completed steps.
export function evaluate(state, pet) {
  const done = [];
  for (const step of allSteps()) {
    if (state.steps[step.id] || !step.done || !unlocked(state, step.chapter)) continue;
    let ok = false;
    try { ok = !!step.done(pet); } catch { ok = false; }
    if (ok) {
      state.steps[step.id] = true;
      done.push(step);
    }
  }
  return done;
}

export function chapterComplete(state, chapter) {
  return chapter.steps.every(s => state.steps[s.id]);
}

// A chapter opens once the previous story chapter is complete. Side paths and
// Chapter I are always open.
export function unlocked(state, chapter) {
  if (chapter.side) return true;
  const story = CHAPTERS.filter(c => !c.side);
  const i = story.indexOf(chapter);
  return i <= 0 || chapterComplete(state, story[i - 1]);
}

// The current guided step: the first incomplete step of the first open,
// incomplete story chapter.
export function currentStep(state) {
  for (const chapter of CHAPTERS.filter(c => !c.side)) {
    if (!unlocked(state, chapter) || chapterComplete(state, chapter)) continue;
    const step = chapter.steps.find(s => !state.steps[s.id]);
    return step ? { ...step, chapter } : null;
  }
  return null;
}

// Ensures first-pet guided steps are immediately playable instead of softlocking
// on full hatch satiety, a spotless nest, or a 30-minute sill delay.
export function prepareGuidedStep(step, pet, deps = {}) {
  if (!step || !pet || pet.isDead || !(pet.species?.stageLevel > 0)) return null;
  if (step.id === 'feed' && (pet.dietMeat || 0) + (pet.dietSnack || 0) === 0 && (pet.satiety ?? 100) >= 95) {
    pet.satiety = 70;
    return 'appetite';
  }
  if (step.id === 'clean' && !pet.isSleeping && !(pet.poopCount > 0)) {
    pet.poopCount = 1;
    return 'mess';
  }
  if (step.id === 'sill' && !pet.isSleeping && !(pet.sill?.shared?.length) && !pet.sill?.pending && typeof deps.bringHome === 'function') {
    if (deps.bringHome(pet, deps.findDelay || 0)) return 'sill';
  }
  return null;
}

// Resolves dynamic copy, target, drawer spotlight and chapter progress for a step.
export function resolveStepPresentation(step, pet) {
  if (!step) return null;
  const steps = step.chapter?.steps || [];
  const stepIndex = Math.max(1, steps.findIndex(s => s.id === step.id) + 1);
  const stepTotal = Math.max(1, steps.length);

  if (step.id === 'sill' && pet?.isSleeping) {
    return {
      id: `${step.id}:wake`,
      chapterTitle: step.chapter?.title || '',
      title: 'Morning at the window',
      hint: 'Wake your companion from CARE — something arrived on the sill while you rested.',
      target: 'dockBtnCare',
      drawer: 'hub_care',
      cardMatch: 'WAKE COMPANION',
      guided: true,
      actionKey: 'wake',
      actionLabel: '☀️ Wake up',
      stepIndex,
      stepTotal
    };
  }

  return {
    id: step.id,
    chapterTitle: step.chapter?.title || '',
    title: step.title,
    hint: step.hint,
    target: step.target || null,
    drawer: step.drawer || null,
    cardMatch: step.cardMatch || null,
    guided: Boolean(step.guided),
    actionKey: step.actionKey || null,
    actionLabel: step.actionLabel || null,
    stepIndex,
    stepTotal
  };
}

// Computes in-drawer spotlight and progressive Egg/Baby stage calm for a hub card.
export function guidedCardState(step, screenMode, card, pet) {
  const title = String(card?.title || '');
  const view = step ? resolveStepPresentation(step, pet) : null;
  const spotlight = Boolean(
    view?.guided && view.drawer === screenMode && view.cardMatch &&
    title.toUpperCase().includes(view.cardMatch.toUpperCase())
  );
  const stage = pet?.species?.stageLevel ?? 2;
  const patterns = LATER_STAGE_PATTERNS[stage] || [];
  const laterStage = !spotlight && patterns.some(re => re.test(title));
  return { spotlight, laterStage };
}

export function progress(state) {
  return CHAPTERS.map(chapter => ({
    chapter,
    open: unlocked(state, chapter),
    complete: chapterComplete(state, chapter),
    steps: chapter.steps.map(s => ({ ...s, complete: !!state.steps[s.id] }))
  }));
}

// Chapters that just opened and haven't shown their card yet.
export function pendingChapterCards(state) {
  return CHAPTERS.filter(c => !c.side && unlocked(state, c) && !state.chaptersSeen[c.id]);
}

// Wraps pet methods so every call site (dock, keyboard, widget) emits events.
export function instrumentPet(PetClass, emit) {
  const proto = PetClass.prototype;
  if (proto.__onboarding) return;
  proto.__onboarding = true;
  const wrap = (name, event, when = r => r !== false) => {
    const original = proto[name];
    if (typeof original !== 'function') return;
    proto[name] = function (...args) {
      const result = original.apply(this, args);
      try { if (when(result, this)) emit(event, this); } catch { /* never break care actions */ }
      return result;
    };
  };
  wrap('warmEgg', 'warm');
  wrap('feedMeat', 'feed', r => !!r);
  wrap('feedSnack', 'feed', r => !!r);
  wrap('cleanPoop', 'clean', r => !!r);
  wrap('toggleSleep', 'sleep', (_, pet) => pet.isSleeping);
  wrap('playNurseryGame', 'play');
  wrap('performCrawlExercise', 'play');
  wrap('playTargetToss', 'play');
  wrap('singLullaby', 'play');
  wrap('train', 'train');
  wrap('useFirstLight', 'hatch', r => !!r);
}

// Expedition events come from the engine's prototype so every entry point counts.
export function instrumentExpedition(EngineClass, emit) {
  const proto = EngineClass?.prototype;
  if (!proto || proto.__onboarding) return;
  proto.__onboarding = true;
  const start = proto.startDungeonRun;
  proto.startDungeonRun = function (...args) {
    const r = start.apply(this, args);
    try { emit('expedition'); } catch { /* never break a run */ }
    return r;
  };
  const solve = proto.solvePuzzleChoice;
  const reward = proto.showRewardCard;
  proto.showRewardCard = function (...args) {
    if (this.__solving && args[3] === true) try { emit('puzzle_solved'); } catch { /* ignore */ }
    return reward.apply(this, args);
  };
  proto.solvePuzzleChoice = function (...args) {
    this.__solving = true;
    try { return solve.apply(this, args); } finally { this.__solving = false; }
  };
}

export function loadState(storage = globalThis.localStorage) {
  try { return sanitizeState(JSON.parse(storage?.getItem(ONBOARDING_KEY) || 'null')); }
  catch { return emptyState(); }
}

export function saveState(state, storage = globalThis.localStorage) {
  try { storage?.setItem(ONBOARDING_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
