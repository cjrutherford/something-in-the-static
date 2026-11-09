import test from 'node:test';
import assert from 'node:assert/strict';

import { computeTouchState } from '../src/touch_state.js';

const room = (overrides = {}) => ({ isCleared: false, entity: null, isBoss: false, ...overrides });
const map = (overrides = {}) => ({
  getCurrentRoom: () => room(),
  bossDefeated: false,
  ...overrides
});

test('controls show only during an idle dungeon expedition', () => {
  assert.equal(computeTouchState({ inDungeonRun: true, dungeonMap: map() }, 'expedition').visible, true);
  assert.equal(computeTouchState({ inDungeonRun: false, dungeonMap: map() }, 'expedition').visible, false);
  assert.equal(computeTouchState({ inDungeonRun: true, dungeonMap: map() }, 'room').visible, false);
  assert.equal(computeTouchState({ inDungeonRun: true, dungeonMap: null }, 'expedition').visible, false);
});

test('controls hide during encounters, puzzles, timing games and reward cards', () => {
  for (const busy of ['activeEncounter', 'activePuzzle', 'timingMinigame', 'nodeResult']) {
    const state = computeTouchState({ inDungeonRun: true, dungeonMap: map(), [busy]: {} }, 'expedition');
    assert.equal(state.visible, false, `${busy} should hide movement controls`);
  }
});

test('controls hide while a modal is open', () => {
  const state = computeTouchState({ inDungeonRun: true, dungeonMap: map() }, 'expedition', true);
  assert.equal(state.visible, false);
});

test('interact, descend and extract reflect room state', () => {
  const entityMap = map({ getCurrentRoom: () => room({ entity: { name: 'Chest' } }) });
  assert.equal(computeTouchState({ inDungeonRun: true, dungeonMap: entityMap }, 'expedition').canInteract, true);

  const clearedMap = map({ getCurrentRoom: () => room({ isCleared: true, entity: { name: 'Chest' } }) });
  assert.equal(computeTouchState({ inDungeonRun: true, dungeonMap: clearedMap }, 'expedition').canInteract, false);

  const bossMap = map({ bossDefeated: true, getCurrentRoom: () => room({ isBoss: true }) });
  const bossState = computeTouchState({ inDungeonRun: true, dungeonMap: bossMap }, 'expedition');
  assert.equal(bossState.canDescend, true);
  assert.equal(bossState.canExtract, true);
});
