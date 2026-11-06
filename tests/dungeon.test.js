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

test('a lost guardian fight retreats with half loot instead of advancing the floor', () => {
  const pet = makePet();
  const engine = new ExpeditionEngine(pet);
  engine.startDungeonRun();
  engine.dungeonMap.claimSigil();
  engine.dungeonMap.playerX = engine.dungeonMap.getBossRoom().x;
  engine.dungeonMap.playerY = engine.dungeonMap.getBossRoom().y;
  engine.lootCollected.shards = 10;
  engine.lootCollected.runes = 4;

  engine.completeBattle('p2');
  assert.equal(engine.inDungeonRun, false);
  assert.equal(engine.floorIndex, 0);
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
