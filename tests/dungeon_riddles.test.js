import test from 'node:test';
import assert from 'node:assert/strict';
import { ExpeditionEngine } from '../src/adventure.js';
import { riddleFor, recoverInscription, inscriptionEntries, INSCRIPTIONS, RIFT_PHASES } from '../src/dungeon_riddles.js';
import { journalEntries } from '../src/journal.js';

function makePet() {
  const lore = {};
  return {
    species: { stageLevel: 2 },
    currentZoneIndex: 0,
    energy: 100, happiness: 100, hp: 100, maxHp: 100, discipline: 50,
    inventory: { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 },
    seasonRecords: { lore },
    unlockLore(id) { if (lore[id]) return false; lore[id] = true; return true; },
    addBondXp() {}, recordExpeditionSteps() {}, updateQuestProgress() {}
  };
}

// Strip the icon so "RED" in "✂️ CUT RED WIRE" is what we look for.
const core = label => label.replace(/^\S+\s/, '').replace(/^CUT /, '').replace(/ (WIRE|TUMBLER)$/, '');

test('puzzle prompts hint at the answer without naming it', () => {
  for (const type of ['shrine', 'chest', 'trap', 'mystery']) {
    for (let i = 0; i < 60; i++) {
      const engine = new ExpeditionEngine(makePet());
      engine.startInteractivePuzzle(type);
      const { prompt, target, options } = engine.activePuzzle;
      assert.ok(prompt.length > 20, `${type} has a clue`);
      assert.ok(options.includes(target));
      assert.ok(!prompt.toUpperCase().includes(core(target)), `${type} prompt leaks ${target}: ${prompt}`);
    }
  }
});

test('elimination clues name every wrong option and not the answer', () => {
  const options = ['✂️ CUT RED WIRE', '✂️ CUT BLUE WIRE', '✂️ CUT GREEN WIRE'];
  const clue = riddleFor('trap', options[1], options, () => 0);
  assert.match(clue, /ember thread/);
  assert.match(clue, /moss thread/);
  assert.doesNotMatch(clue, /tide thread/);
});

test('the rift rewards the matching phase instead of rolling dice', () => {
  for (const phase of RIFT_PHASES) {
    const pet = makePet();
    const engine = new ExpeditionEngine(pet);
    engine.startDungeonRun();
    engine.startInteractivePuzzle('mystery');
    engine.activePuzzle.target = phase.label;
    engine.solvePuzzleChoice(engine.activePuzzle.options.indexOf(phase.label));
    assert.equal(engine.nodeResult.isVictory, true);

    engine.nodeResult = null;
    engine.startInteractivePuzzle('mystery');
    engine.activePuzzle.target = phase.label;
    engine.solvePuzzleChoice(engine.activePuzzle.options.findIndex(o => o !== phase.label));
    assert.equal(engine.nodeResult.isVictory, false);
  }
});

test('clean solves recover zone inscriptions in order and record them in the journal', () => {
  const pet = makePet();
  const lines = INSCRIPTIONS.sunlit_plains;
  for (const expected of lines) assert.equal(recoverInscription(pet, 'sunlit_plains'), expected);
  assert.equal(recoverInscription(pet, 'sunlit_plains'), null);
  assert.equal(inscriptionEntries(pet).length, lines.length);

  const engine = new ExpeditionEngine(makePet());
  engine.startDungeonRun();
  engine.startInteractivePuzzle('chest');
  engine.solvePuzzleChoice(engine.activePuzzle.options.indexOf(engine.activePuzzle.target));
  assert.match(engine.nodeResult.subtitle, /A line on the wall reads/);
  assert.ok(engine.nodeResult.items.some(item => item.name === 'Inscription recovered'));
  assert.ok(engine.pet.seasonRecords.lore['inscription-sunlit_plains-0']);

  const journalPet = { ...engine.pet, species: { stageLevel: 1 }, sill: { shared: [] } };
  assert.ok(journalEntries(journalPet).some(([title]) => title.startsWith('Inscription · Sunlit Plains')));
});
