import test from 'node:test';
import assert from 'node:assert/strict';
import { ExpeditionEngine } from '../src/adventure.js';
import { riddleFor, recoverInscription, inscriptionEntries, resolveRoomLore, INSCRIPTIONS, RIFT_PHASES } from '../src/dungeon_riddles.js';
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

test('resolveRoomLore unlocks mystery clue once, recovers inscriptions, and stays silent once exhausted', () => {
  const pet = makePet();
  const lines = INSCRIPTIONS.void_nexus;

  const first = resolveRoomLore(pet, 'void_nexus', 'mystery');
  assert.equal(first.clueId, 'clue-rift-static');
  assert.equal(first.inscription, lines[0]);
  assert.ok(typeof first.note === 'string' && first.note.length > 15);
  assert.equal(pet.seasonRecords.lore['clue-rift-static'], true);

  const second = resolveRoomLore(pet, 'void_nexus', 'mystery');
  assert.equal(second.clueId, null);
  assert.equal(second.inscription, lines[1]);
  assert.ok(typeof second.note === 'string' && second.note.length > 15);

  const third = resolveRoomLore(pet, 'void_nexus', 'mystery');
  assert.equal(third.clueId, null);
  assert.equal(third.inscription, lines[2]);

  const fourth = resolveRoomLore(pet, 'void_nexus', 'mystery');
  assert.deepEqual(fourth, { clueId: null, inscription: null, note: null });
});

test('resolveRoomLore unlocks campfire/fountain and befriend clues once without repeating', () => {
  const campPet = makePet();
  const campFirst = resolveRoomLore(campPet, 'ember_ridge', 'campfire');
  assert.equal(campFirst.clueId, 'clue-campfire-whisper');
  assert.ok(typeof campFirst.note === 'string' && campFirst.note.length > 15);
  assert.equal(campPet.seasonRecords.lore['clue-campfire-whisper'], true);

  const campRepeat = resolveRoomLore(campPet, 'ember_ridge', 'fountain');
  assert.equal(campRepeat.clueId, null);
  assert.equal(campRepeat.note, null);

  const fountainPet = makePet();
  const fountainFirst = resolveRoomLore(fountainPet, 'abyssal_reef', 'fountain');
  assert.equal(fountainFirst.clueId, 'clue-campfire-whisper');
  assert.ok(typeof fountainFirst.note === 'string' && fountainFirst.note.length > 15);
  assert.equal(resolveRoomLore(fountainPet, 'abyssal_reef', 'fountain').clueId, null);

  const befriendPet = makePet();
  const truceFirst = resolveRoomLore(befriendPet, 'sunlit_plains', 'befriend');
  assert.equal(truceFirst.clueId, 'clue-wild-truce');
  assert.ok(typeof truceFirst.note === 'string' && truceFirst.note.length > 15);
  assert.equal(befriendPet.seasonRecords.lore['clue-wild-truce'], true);

  const truceRepeat = resolveRoomLore(befriendPet, 'sunlit_plains', 'befriend');
  assert.equal(truceRepeat.clueId, null);
  assert.equal(truceRepeat.note, null);
});

test('resolveRoomLore notes and inscriptions never use forbidden origin-confirming words', () => {
  const forbidden = /\b(confirmed|proven|canon)\b/i;
  for (const zoneId of Object.keys(INSCRIPTIONS)) {
    for (const line of INSCRIPTIONS[zoneId]) {
      assert.doesNotMatch(line, forbidden);
    }
    for (const roomType of ['mystery', 'campfire', 'fountain', 'befriend']) {
      const res = resolveRoomLore(makePet(), zoneId, roomType);
      assert.ok(res.note, `expected note for ${zoneId}/${roomType}`);
      assert.doesNotMatch(res.note, forbidden);
    }
  }
});

test('ExpeditionEngine wires room lore hooks for rift, campfire, fountain, and befriend', () => {
  // Spacetime Rift clean solve
  const riftPet = makePet();
  const riftEngine = new ExpeditionEngine(riftPet);
  riftEngine.startDungeonRun();
  riftEngine.startInteractivePuzzle('mystery');
  riftEngine.solvePuzzleChoice(riftEngine.activePuzzle.options.indexOf(riftEngine.activePuzzle.target));
  assert.equal(riftPet.seasonRecords.lore['clue-rift-static'], true);
  assert.equal(riftPet.seasonRecords.lore['inscription-sunlit_plains-0'], true);
  assert.match(riftEngine.nodeResult.subtitle, /A line on the wall reads/);
  assert.ok(riftEngine.nodeResult.items.some(item => item.icon === '📜' && item.name === 'Field Note'));

  // Campfire clean timing minigame
  const campPet = makePet();
  const campEngine = new ExpeditionEngine(campPet);
  campEngine.startDungeonRun();
  campEngine.startTimingMinigame('campfire');
  campEngine.timingMinigame.position = 0.5;
  campEngine.pressTimingAction();
  assert.equal(campPet.seasonRecords.lore['clue-campfire-whisper'], true);
  assert.ok(campEngine.nodeResult.subtitle.length > 'Perfect breath stoking ignited a warm hearth!'.length);

  // Fountain clean timing minigame on a fresh pet
  const fountainPet = makePet();
  const fountainEngine = new ExpeditionEngine(fountainPet);
  fountainEngine.startDungeonRun();
  fountainEngine.startTimingMinigame('fountain');
  fountainEngine.timingMinigame.position = 0.5;
  fountainEngine.pressTimingAction();
  assert.equal(fountainPet.seasonRecords.lore['clue-campfire-whisper'], true);
  assert.ok(fountainEngine.nodeResult.subtitle.length > 'Caught pure pristine drop of revitalizing celestial nectar!'.length);

  // Befriend wild encounter
  const befriendPet = makePet();
  befriendPet.discoveredSpecies = {};
  const befriendEngine = new ExpeditionEngine(befriendPet);
  befriendEngine.startDungeonRun();
  befriendEngine.activeEncounter = { isBoss: false, isElite: false, speciesKey: 'puffil', speciesName: 'Puffil' };
  const befriendRes = befriendEngine.befriendEncounter();
  assert.equal(befriendPet.seasonRecords.lore['clue-wild-truce'], true);
  assert.ok(befriendRes.text.length > '🤝 Shared berries with Puffil! Logged in Codex & +40 Bond XP.'.length);
});
