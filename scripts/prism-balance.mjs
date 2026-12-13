// Offline, seeded design check. Simulate legal route inputs and real battle
// turns separately so optional detours never distort the combat sample.
import assert from 'node:assert/strict';
import { ALL_SPECIES } from '../src/creatures.js';
import { ExpeditionEngine, EXPEDITION_ZONES } from '../src/adventure.js';
import { BattleEngine } from '../src/battle.js';
import { Pet } from '../src/pet.js';
import { mulberry32 } from '../src/driftfall.js';

const zoneIndex = EXPEDITION_ZONES.findIndex(zone => zone.id === 'prism_reach');
const steps = { N: [0,-1], S: [0,1], E: [1,0], W: [-1,0] };
function route(map, target) {
  const start = map.getCurrentRoom();
  const queue = [[start, []]];
  const visited = new Set([start]);
  for (const [room, path] of queue) {
    if (room === target) return path;
    for (const [dir, [dx, dy]] of Object.entries(steps)) {
      const next = map.getRoom(room.x + dx, room.y + dy);
      if (!next || visited.has(next) || (next.isBoss && !map.sigilFound)) continue;
      visited.add(next);
      queue.push([next, [...path, dir]]);
    }
  }
  return null;
}

function fight(pet, rival) {
  const battle = new BattleEngine(() => {});
  battle.startBattle(pet.getBattleStats(), rival);
  for (let turn = 0; turn < 60 && battle.inProgress; turn++) {
    const action = battle.p2Intent === 'heavy' ? 'guard' : battle.canUseSpecial() ? 'special' : 'attack';
    const { winner } = battle.executeTurn(action);
    if (winner) return winner;
  }
  throw new Error('Battle did not resolve');
}

const original = Math.random;
const trials = 500;
const stats = { trials, floors: 0, blocked: 0, maxMoves: 0, litExtractions: 0, fullClears: 0, wins: {} };
globalThis.window = { matchMedia: () => ({ matches: true }) };
try {
  for (let seed = 1; seed <= trials; seed++) {
    Math.random = mulberry32(seed);
    const sp = ALL_SPECIES.apex_harmonic;
    const pet = new Pet({ speciesId: sp.id, ...sp, hp: sp.maxHp, currentZoneIndex: zoneIndex });
    let undefeated = true;
    const engine = new ExpeditionEngine(pet);
    engine.startDungeonRun();
    for (let floor = 0; floor < engine.totalFloors; floor++) {
      const map = engine.dungeonMap;
      const path = route(map, map.getSigilRoom());
      if (!path) { stats.blocked++; break; }
      for (const dir of path) assert.ok(engine.moveRoom(dir));
      engine.interactCurrentRoom();
      const puzzle = engine.activePuzzle;
      engine.solvePuzzleChoice(puzzle.options.indexOf(puzzle.target));
      assert.ok(map.sigilFound);
      engine.dismissRewardCard();
      const onward = route(map, map.getBossRoom());
      for (const dir of onward) assert.ok(engine.moveRoom(dir));
      stats.maxMoves = Math.max(stats.maxMoves, path.length + onward.length);
      engine.interactCurrentRoom();
      assert.equal(engine.activeEncounter.speciesKey, 'apex_aetherwyrm');
      // Give fights their own stream. After a loss keep checking subsequent
      // routes under an assumed victory, but exclude the run from fullClears.
      const mapRandom = Math.random;
      Math.random = mulberry32(seed * 10 + floor);
      const winner = fight(pet, engine.activeEncounter);
      Math.random = mapRandom;
      if (winner !== 'p1') undefeated = false;
      const result = engine.completeBattle(undefeated ? winner : 'p1');
      assert.equal(Boolean(result.dossierTitle), floor === 0);
      stats.floors++;
      const exit = engine.descendFloor();
      if (exit.challengeCleared) {
        stats.litExtractions++;
        if (undefeated) stats.fullClears++;
      }
    }
  }
  for (const id of ['sonari', 'prismarch', 'apex_harmonic']) {
    const sp = ALL_SPECIES[id];
    const pet = new Pet({ speciesId: id, ...sp, hp: sp.maxHp, currentZoneIndex: zoneIndex });
    const engine = new ExpeditionEngine(pet);
    for (let floor = 0; floor < EXPEDITION_ZONES[zoneIndex].floorCount; floor++) {
      engine.floorIndex = floor;
      engine.resolveBattleNode(true);
      let wins = 0;
      for (let seed = 1; seed <= trials; seed++) {
        Math.random = mulberry32(seed);
        if (fight(pet, engine.activeEncounter) === 'p1') wins++;
      }
      stats.wins[id + '@' + (floor + 1)] = wins;
    }
  }
  console.log(JSON.stringify(stats));
  assert.equal(stats.blocked, 0);
  assert.equal(stats.litExtractions, trials);
  assert.ok(stats.fullClears > 0 && stats.fullClears < trials);
  assert.ok(stats.wins['prismarch@1'] > 0 && stats.wins['prismarch@1'] < trials);
  assert.ok(stats.wins['apex_harmonic@6'] > 0 && stats.wins['apex_harmonic@6'] < trials);
  assert.equal(stats.floors, trials * EXPEDITION_ZONES[zoneIndex].floorCount);
} finally {
  Math.random = original;
  delete globalThis.window;
}
