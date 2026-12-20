import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTERS, emptyState, sanitizeState, migrate, noteEvent, evaluate, currentStep,
  unlocked, pendingChapterCards, instrumentPet, instrumentExpedition, loadState, saveState, ONBOARDING_KEY
} from '../src/onboarding.js';
import { drawPrologueFrame, eggPosition, PROLOGUE_W, PROLOGUE_H, PROLOGUE_PANELS } from '../src/render/prologue.js';

const egg = (extra = {}) => ({ name: 'Mote', species: { stageLevel: 0 }, eggWarmthTaps: 0, ...extra });
const memoryStorage = () => {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test('Chapter I teaches care in an order a fresh hatchling can follow', () => {
  const ids = CHAPTERS[0].steps.map(s => s.id);
  assert.deepEqual(ids, ['warm', 'name', 'hatch', 'feed', 'play', 'clean', 'sleep']);
  // Sleep comes last: a sleeping companion can't eat or play.
  assert.ok(ids.indexOf('sleep') > ids.indexOf('play'));
});

test('warming takes three taps, not one', () => {
  const state = emptyState();
  assert.equal(noteEvent(state, 'warm').length, 0);
  assert.equal(evaluate(state, egg({ eggWarmthTaps: 2 })).some(s => s.id === 'warm'), false);
  assert.ok(evaluate(state, egg({ eggWarmthTaps: 3 })).some(s => s.id === 'warm'));
});

test('the current step walks Chapter I and later chapters stay locked until it is done', () => {
  const state = emptyState();
  assert.equal(currentStep(state).id, 'warm');
  assert.equal(unlocked(state, CHAPTERS[1]), false);
  assert.equal(noteEvent(state, 'train').length, 0, 'chapter II events are ignored while locked');
  for (const step of CHAPTERS[0].steps) state.steps[step.id] = true;
  assert.equal(unlocked(state, CHAPTERS[1]), true);
  assert.equal(currentStep(state).id, 'sill');
  assert.deepEqual(noteEvent(state, 'train').map(s => s.id), ['train']);
});

test('side paths are open from the start', () => {
  const state = emptyState();
  assert.deepEqual(noteEvent(state, 'popout').map(s => s.id), ['popout']);
});

test('players who finished the old tutorial skip the prologue and Chapter I', () => {
  const fresh = migrate(emptyState(), { tutorialSeen: false });
  assert.equal(fresh.prologueSeen, false);
  const veteran = migrate(emptyState(), { tutorialSeen: true });
  assert.equal(veteran.prologueSeen, true);
  assert.ok(CHAPTERS[0].steps.every(s => veteran.steps[s.id]));
  assert.deepEqual(pendingChapterCards(veteran).map(c => c.id), ['window']);
});

test('saved state is sanitised and round-trips', () => {
  const storage = memoryStorage();
  const state = emptyState();
  state.steps.warm = true;
  saveState(state, storage);
  assert.deepEqual(loadState(storage).steps, { warm: true });
  storage.setItem(ONBOARDING_KEY, JSON.stringify({ steps: { warm: true, 'bad key!': true, feed: 'yes' }, dismissed: 1 }));
  const loaded = loadState(storage);
  assert.deepEqual(loaded.steps, { warm: true });
  assert.equal(loaded.dismissed, false);
  storage.setItem(ONBOARDING_KEY, '{nope');
  assert.deepEqual(loadState(storage), emptyState());
  assert.deepEqual(sanitizeState(null), emptyState());
});

test('instrumented care methods emit only when the action happened', () => {
  class FakePet {
    constructor() { this.isSleeping = false; this.meals = 0; }
    warmEgg() { return true; }
    feedMeat() { return this.meals++ === 0; }
    feedSnack() { return false; }
    cleanPoop() { return false; }
    toggleSleep() { this.isSleeping = !this.isSleeping; }
    useFirstLight() { return true; }
  }
  const events = [];
  instrumentPet(FakePet, e => events.push(e));
  instrumentPet(FakePet, e => events.push('twice:' + e));
  const p = new FakePet();
  p.feedMeat(); p.feedMeat(); p.feedSnack(); p.cleanPoop();
  p.toggleSleep(); p.toggleSleep(); p.useFirstLight();
  assert.deepEqual(events, ['feed', 'sleep', 'hatch']);
});

test('expedition instrumentation reports runs and clean puzzle solves only', () => {
  class FakeEngine {
    startDungeonRun() { return 'run'; }
    showRewardCard() {}
    solvePuzzleChoice(ok) { this.showRewardCard('t', 'm', [], ok); }
  }
  const events = [];
  instrumentExpedition(FakeEngine, e => events.push(e));
  const e = new FakeEngine();
  assert.equal(e.startDungeonRun(), 'run');
  e.solvePuzzleChoice(false);
  e.showRewardCard('extract', '', [], true);
  e.solvePuzzleChoice(true);
  assert.deepEqual(events, ['expedition', 'puzzle_solved']);
});

test('prologue panels draw opaque pixel frames and the egg comes to rest', () => {
  assert.equal(PROLOGUE_PANELS.length, 4);
  for (const panel of PROLOGUE_PANELS) {
    const buf = new Uint8ClampedArray(PROLOGUE_W * PROLOGUE_H * 4);
    drawPrologueFrame(buf, panel.id, 12);
    for (let i = 3; i < buf.length; i += 4) assert.equal(buf[i], 255, `${panel.id} has a hole`);
  }
  assert.equal(eggPosition(0).landed, false);
  assert.equal(eggPosition(60).landed, true);
  assert.equal(eggPosition(200).y, eggPosition(60).y);
});
