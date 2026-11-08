import test from 'node:test';
import assert from 'node:assert/strict';
import { DungeonMap } from '../src/dungeon_generator.js';
import { ExpeditionEngine, EXPEDITION_ZONES } from '../src/adventure.js';

function makePet() {
  return {
    species: { stageLevel: 2 },
    currentZoneIndex: 0,
    energy: 100,
    happiness: 100,
    hp: 100,
    maxHp: 100,
    inventory: { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 },
    addBondXp() {},
    recordExpeditionSteps() {},
    updateQuestProgress() {}
  };
}

function findBossNeighbor(map) {
  const boss = map.getBossRoom();
  for (const room of map.rooms.values()) {
    if (Math.abs(room.x - boss.x) + Math.abs(room.y - boss.y) !== 1) continue;
    let dir = null;
    if (room.x === boss.x && room.y - 1 === boss.y) dir = 'N';
    if (room.x === boss.x && room.y + 1 === boss.y) dir = 'S';
    if (room.x - 1 === boss.x && room.y === boss.y) dir = 'W';
    if (room.x + 1 === boss.x && room.y === boss.y) dir = 'E';
    if (dir && room.doors[dir]) return { room, dir };
  }
  return null;
}

test('dungeon floors always contain a sigil and a locked guardian room', () => {
  for (let i = 0; i < 20; i++) {
    const map = new DungeonMap(EXPEDITION_ZONES[0], 0, 5);
    const sigil = map.getSigilRoom();
    const boss = map.getBossRoom();
    assert.ok(sigil, 'sigil room must exist');
    assert.ok(boss, 'boss room must exist');
    assert.equal(sigil.isSigil, true);
    assert.equal(boss.isBoss, true);
    assert.equal(map.sigilFound, false);
    assert.equal(map.getObjective(), 'Find the Warden Sigil');
  }
});

test('the guardian gate rejects entry until the sigil is claimed', () => {
  const map = new DungeonMap(EXPEDITION_ZONES[0], 0, 5);
  const neighbor = findBossNeighbor(map);
  assert.ok(neighbor, 'expected a room adjacent to the guardian');
  map.playerX = neighbor.room.x;
  map.playerY = neighbor.room.y;

  assert.equal(map.move(neighbor.dir), false);
  assert.equal(map.lastMoveReason, 'sealed');

  map.claimSigil();
  assert.equal(map.getObjective(), 'Defeat the Guardian');
  assert.equal(map.move(neighbor.dir), true);
  assert.equal(map.getCurrentRoom(), map.getBossRoom());
});

test('claiming the sigil clears the vault and unseals the gate without advancing floors', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();
  const map = engine.dungeonMap;

  map.playerX = map.getSigilRoom().x;
  map.playerY = map.getSigilRoom().y;
  engine.finishRoom('The resonance aligns.', { claimSigil: true });

  assert.equal(map.sigilFound, true);
  assert.equal(map.getSigilRoom().isCleared, true);
  assert.equal(engine.floorIndex, 0);
  assert.equal(engine.dungeonMap, map);
  assert.equal(map.getBossRoom().locked, false);
});

test('defeating the guardian opens the stairs and descends only on demand', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();
  const map = engine.dungeonMap;
  map.claimSigil();
  map.playerX = map.getBossRoom().x;
  map.playerY = map.getBossRoom().y;

  const encounter = engine.interactCurrentRoom();
  assert.ok(encounter && encounter.type === 'wild_choice');
  assert.equal(engine.activeEncounter.isBoss, true);

  engine.completeBattle('p1');
  assert.equal(map.bossDefeated, true);
  assert.equal(map.stairsOpen, true);
  assert.equal(engine.floorIndex, 0);
  assert.equal(map.getObjective(), 'Descend or Extract');

  engine.descendFloor();
  assert.equal(engine.floorIndex, 1);
  assert.notEqual(engine.dungeonMap, map);
  assert.equal(engine.torch, engine.maxTorch);
});

test('the loot ledger keeps run totals and carried inventory in sync', () => {
  const pet = makePet();
  pet.inventory = { meat: 1, energyBerries: 2, ancientRunes: 3, elementalShards: 4 };
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();

  engine.addLoot('shards', 4);
  engine.addLoot('runes', 2);
  engine.addLoot('meat', 3);
  engine.addLoot('berries', 1);

  assert.deepEqual(engine.lootCollected, { meat: 3, berries: 1, shards: 4, runes: 2, relics: 0 });
  assert.deepEqual(pet.inventory, { meat: 4, energyBerries: 3, ancientRunes: 5, elementalShards: 8 });
});

test('the loot ledger ignores unknown kinds and non-positive amounts', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();

  assert.equal(engine.addLoot('relics', 5), 0, 'relics are not a stackable inventory item');
  assert.equal(engine.addLoot('shards', 0), 0);
  assert.equal(engine.addLoot('shards', -3), 0);
  assert.equal(engine.addLoot('nonsense', 2), 0);
  assert.deepEqual(engine.lootCollected, { meat: 0, berries: 0, shards: 0, runes: 0, relics: 0 });
  assert.deepEqual(pet.inventory, { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 });
});

test('retreat keeps half the run haul and actually removes the lost half', () => {
  const pet = makePet();
  pet.inventory = { meat: 6, energyBerries: 6, ancientRunes: 10, elementalShards: 20 };
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();

  engine.addLoot('shards', 10);
  engine.addLoot('runes', 4);
  engine.addLoot('meat', 2);
  engine.addLoot('berries', 2);

  // Before retreat: 30 shards / 14 runes / 8 meat / 8 berries.
  engine.retreatRun('unit test retreat');

  assert.equal(engine.inDungeonRun, false);
  assert.equal(engine.floorIndex, 0);
  assert.deepEqual(engine.lootCollected, { meat: 2, berries: 2, shards: 5, runes: 2, relics: 0 });
  assert.equal(pet.inventory.elementalShards, 25, '5 unbanked shards were lost, not 10');
  assert.equal(pet.inventory.ancientRunes, 12, '2 unbanked runes were lost, not 4');
  assert.equal(pet.inventory.meat, 8, 'provisions are kept on retreat');
  assert.equal(pet.inventory.energyBerries, 8, 'provisions are kept on retreat');
});

test('a lost guardian fight deducts the unbanked half and never eats carried stock', () => {
  const pet = makePet();
  pet.inventory = { meat: 6, energyBerries: 6, ancientRunes: 1, elementalShards: 2 };
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();
  engine.dungeonMap.claimSigil();
  engine.dungeonMap.playerX = engine.dungeonMap.getBossRoom().x;
  engine.dungeonMap.playerY = engine.dungeonMap.getBossRoom().y;

  engine.addLoot('shards', 9);
  engine.addLoot('runes', 4);

  engine.completeBattle('p2');
  assert.equal(engine.inDungeonRun, false);
  assert.equal(engine.floorIndex, 0);
  assert.equal(engine.lootCollected.shards, 4);
  assert.equal(engine.lootCollected.runes, 2);
  assert.equal(pet.inventory.elementalShards, 6, '2 carried + 9 looted - 5 lost');
  assert.equal(pet.inventory.ancientRunes, 3, '1 carried + 4 looted - 2 lost');
});

test('a zero-loot retreat cannot drive inventory negative', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();

  engine.retreatRun('empty retreat');
  assert.deepEqual(pet.inventory, { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 });
  assert.equal(engine.lootCollected.shards, 0);
  assert.equal(engine.lootCollected.runes, 0);
});

test('extraction keeps the full haul in both the ledger and inventory', () => {
  const pet = makePet();
  pet.inventory = { meat: 6, energyBerries: 6, ancientRunes: 1, elementalShards: 2 };
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();

  engine.addLoot('shards', 7);
  engine.addLoot('runes', 3);
  engine.addLoot('meat', 2);
  engine.addLoot('berries', 2);

  engine.extractRun('unit test extraction');

  assert.equal(engine.inDungeonRun, false);
  assert.equal(engine.lootCollected.shards, 7);
  assert.equal(engine.lootCollected.runes, 3);
  assert.equal(pet.inventory.elementalShards, 9);
  assert.equal(pet.inventory.ancientRunes, 4);
  assert.equal(pet.inventory.meat, 8);
  assert.equal(pet.inventory.energyBerries, 8);
});

test('final-floor descent extracts with the run loot', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();
  engine.floorIndex = engine.totalFloors - 1;
  engine.dungeonMap = new DungeonMap(engine.currentZone, engine.floorIndex, engine.totalFloors);
  engine.dungeonMap.claimSigil();
  engine.dungeonMap.bossDefeated = true;
  engine.dungeonMap.playerX = engine.dungeonMap.getBossRoom().x;
  engine.dungeonMap.playerY = engine.dungeonMap.getBossRoom().y;

  engine.descendFloor();
  assert.equal(engine.inDungeonRun, false);
  assert.equal(engine.lootCollected.shards, 0);
});

test('the dungeon compass points to the sigil and then the guardian', () => {
  const map = new DungeonMap(EXPEDITION_ZONES[0], 0, 5);
  const sigil = map.getSigilRoom();
  const boss = map.getBossRoom();

  map.playerX = sigil.x;
  map.playerY = sigil.y;
  assert.equal(map.getObjectiveBearing().distance, 0);
  assert.equal(map.getObjectiveBearing().label, 'HERE');

  map.playerX = sigil.x - 1;
  map.playerY = sigil.y + 2;
  const toSigil = map.getObjectiveBearing();
  assert.equal(toSigil.distance, 3);
  assert.equal(toSigil.label, 'NE', 'sigil is one east and two north');
  assert.match(toSigil.hint, /3 rooms NE/);

  map.claimSigil();
  map.playerX = boss.x + 2;
  map.playerY = boss.y;
  const toBoss = map.getObjectiveBearing();
  assert.equal(toBoss.distance, 2);
  assert.equal(toBoss.label, 'W');

  map.defeatBoss();
  map.playerX = boss.x;
  map.playerY = boss.y;
  const afterBoss = map.getObjectiveBearing();
  assert.equal(afterBoss.distance, 0);
  assert.equal(afterBoss.label, 'HERE');
});


function pickRegularRoom(map) {
  return [...map.rooms.values()].find((room) => !room.isSpawn && !room.isBoss && !room.isSigil);
}

test('trap rooms present a disarm puzzle and award the safe release', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();
  const map = engine.dungeonMap;
  const room = pickRegularRoom(map);
  room.type = 'trap';
  room.entity = { id: 'ent_trap_test', type: 'trap', name: 'Rune Pressure Plate', icon: '⚠️' };
  room.isCleared = false;
  map.playerX = room.x;
  map.playerY = room.y;

  const result = engine.interactCurrentRoom();
  assert.equal(result.type, 'puzzle_minigame');
  assert.equal(engine.activePuzzle.type, 'trap');

  const correct = engine.activePuzzle.options.indexOf(engine.activePuzzle.target);
  engine.solvePuzzleChoice(correct);

  assert.equal(room.isCleared, true);
  assert.equal(engine.lootCollected.shards, 2);
  assert.equal(engine.lootCollected.runes, 1);
  assert.equal(pet.inventory.elementalShards, 2);
  assert.equal(pet.inventory.ancientRunes, 1);
});

test('a sprung trap costs HP, happiness and lantern fuel', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();
  const map = engine.dungeonMap;
  const room = pickRegularRoom(map);
  room.type = 'trap';
  room.entity = { id: 'ent_trap_test', type: 'trap', name: 'Rune Pressure Plate', icon: '⚠️' };
  room.isCleared = false;
  map.playerX = room.x;
  map.playerY = room.y;

  engine.interactCurrentRoom();
  const correct = engine.activePuzzle.options.indexOf(engine.activePuzzle.target);
  engine.solvePuzzleChoice((correct + 1) % engine.activePuzzle.options.length);

  assert.equal(pet.hp, 88);
  assert.equal(pet.happiness, 94);
  assert.equal(engine.torch, engine.maxTorch - 2);
  assert.equal(room.isCleared, true);
});

test('elite rooms force a stronger duel and cannot be pacified', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();
  const map = engine.dungeonMap;
  const room = pickRegularRoom(map);
  room.type = 'elite';
  room.entity = {
    id: 'ent_elite_test',
    type: 'battle',
    isElite: true,
    speciesKey: 'puffil',
    name: 'Elite Beast',
    icon: '💀'
  };
  room.isCleared = false;
  map.playerX = room.x;
  map.playerY = room.y;

  const result = engine.interactCurrentRoom();
  assert.equal(result.type, 'wild_choice');
  assert.equal(engine.activeEncounter.isElite, true);
  assert.match(engine.activeEncounter.speciesName, /ELITE/);

  const pacify = engine.befriendEncounter();
  assert.equal(pacify.type, 'boss_immune');

  engine.completeBattle('p1');
  assert.equal(room.isCleared, true);
});

test('every zone, including Prism Reach, generates a sigil and guardian', () => {
  assert.equal(EXPEDITION_ZONES.length, 6);
  for (const zone of EXPEDITION_ZONES) {
    for (let i = 0; i < 8; i += 1) {
      const map = new DungeonMap(zone, 0, zone.floorCount);
      assert.ok(map.getSigilRoom(), `${zone.id}: missing sigil`);
      assert.ok(map.getBossRoom(), `${zone.id}: missing guardian`);
      assert.equal(map.isFinalFloor, false);
    }
  }
});

test('Prism Reach is the Astral instance and uses the Astral Warden', () => {
  const zone = EXPEDITION_ZONES.find((entry) => entry.id === 'prism_reach');
  assert.ok(zone);
  assert.equal(zone.element, 'ASTRAL');
  assert.equal(zone.bossId, 'apex_aetherwyrm');
  assert.ok(zone.wildEncounters.includes('prismarch'));
});
