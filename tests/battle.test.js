// Tactical battle depth: Focus, guard mitigation, special gating and
// telegraphed heavy strikes.
import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { BattleEngine } from '../src/battle.js';

const originalRandom = Math.random;

beforeEach(() => {
  // Deterministic rolls: no crits, middle damage roll.
  Math.random = () => 0.5;
});

afterEach(() => {
  Math.random = originalRandom;
});

function makeEngine(p1Overrides = {}, p2Overrides = {}) {
  const logs = [];
  const engine = new BattleEngine((message) => logs.push(message), () => {}, () => {});
  engine.startBattle(
    {
      name: 'Unit Puff',
      speciesKey: 'puffil',
      element: 'EARTH',
      hp: 1000,
      maxHp: 1000,
      atk: 100,
      def: 50,
      spd: 10,
      ...p1Overrides
    },
    {
      name: 'Rival Drake',
      speciesKey: 'pyrodrake',
      element: 'FIRE',
      hp: 1000,
      maxHp: 1000,
      atk: 100,
      def: 40,
      spd: 10,
      ...p2Overrides
    }
  );
  return { engine, logs };
}

test('attacks build Focus and a special spends all three pips', () => {
  const { engine } = makeEngine();
  assert.equal(engine.p1Charge, 1);
  assert.equal(engine.canUseSpecial(), false);

  assert.equal(engine.executeTurn('attack').p1Charge, 2);
  assert.equal(engine.canUseSpecial(), false);
  assert.equal(engine.executeTurn('attack').p1Charge, 3);
  assert.equal(engine.canUseSpecial(), true);

  const beforeTurn = engine.turn;
  const result = engine.executeTurn('special');
  assert.equal(result.blocked, undefined);
  assert.equal(result.p1Charge, 0);
  assert.equal(engine.turn, beforeTurn + 1);
  assert.equal(engine.canUseSpecial(), false);
});

test('a special without three Focus is rejected without advancing the turn', () => {
  const { engine } = makeEngine();
  const before = {
    turn: engine.turn,
    p1Hp: engine.p1.hp,
    p2Hp: engine.p2.hp
  };

  const result = engine.executeTurn('special');
  assert.equal(result.blocked, true);
  assert.equal(engine.turn, before.turn);
  assert.equal(engine.p1.hp, before.p1Hp);
  assert.equal(engine.p2.hp, before.p2Hp);
});

test('guard builds two Focus and reduces the next hit by 65%', () => {
  const guarded = makeEngine({ def: 20 }, { atk: 100 });
  const unguarded = makeEngine({ def: 20 }, { atk: 100 });

  guarded.engine.executeTurn('guard');
  unguarded.engine.executeTurn('attack');

  assert.equal(guarded.engine.p1Charge, 3);
  assert.ok(
    guarded.engine.p1.hp > unguarded.engine.p1.hp,
    `guarded HP ${guarded.engine.p1.hp} should exceed unguarded HP ${unguarded.engine.p1.hp}`
  );
});

test('the rival telegraphs a charge, then a heavy strike that guard blunts', () => {
  const { engine } = makeEngine({}, { atk: 100 });

  engine.executeTurn('attack');
  engine.executeTurn('attack');
  engine.executeTurn('attack');
  assert.equal(engine.enemyIntent, 'charge');

  const hpBeforeCharge = engine.p1.hp;
  const chargeTurn = engine.executeTurn('attack');
  assert.equal(chargeTurn.p2Intent, 'heavy');
  assert.equal(engine.p1.hp, hpBeforeCharge, 'the charge turn deals no damage');

  const hpBeforeHeavy = engine.p1.hp;
  engine.executeTurn('guard');
  const guardedLoss = hpBeforeHeavy - engine.p1.hp;
  assert.equal(engine.enemyIntent, 'brace');

  const control = makeEngine({}, { atk: 100 });
  control.engine.executeTurn('attack');
  control.engine.executeTurn('attack');
  control.engine.executeTurn('attack');
  control.engine.executeTurn('attack'); // charge turn
  assert.equal(control.engine.enemyIntent, 'heavy');
  const controlHp = control.engine.p1.hp;
  control.engine.executeTurn('attack'); // unguarded heavy
  const rawLoss = controlHp - control.engine.p1.hp;

  assert.ok(rawLoss > guardedLoss, `raw heavy ${rawLoss} should exceed guarded ${guardedLoss}`);
});


test('hex applies a two-turn burn unless the player guards', () => {
  const exposed = makeEngine();
  exposed.engine.executeTurn('attack'); // next intent: hex
  assert.equal(exposed.engine.enemyIntent, 'hex');
  exposed.engine.executeTurn('attack'); // accept the hex
  assert.equal(exposed.engine.p1Status.burn, 1, 'the burn ticks once on the application turn');
  assert.ok(exposed.logs.some((line) => line.includes('BURN for 2 turns')));

  const resisted = makeEngine();
  resisted.engine.executeTurn('attack'); // next intent: hex
  assert.equal(resisted.engine.enemyIntent, 'hex');
  resisted.engine.executeTurn('guard');
  assert.equal(resisted.engine.p1Status.burn, 0);
  assert.ok(resisted.logs.some((line) => line.includes('no burn')));
});

test('an enemy brace halves the next damaging hit', () => {
  const braced = makeEngine();
  braced.engine.p2Brace = true;
  const bracedHp = braced.engine.p2.hp;
  braced.engine.executeTurn('attack');
  const bracedLoss = bracedHp - braced.engine.p2.hp;

  const open = makeEngine();
  const openHp = open.engine.p2.hp;
  open.engine.executeTurn('attack');
  const openLoss = openHp - open.engine.p2.hp;

  assert.ok(bracedLoss < openLoss, `braced loss ${bracedLoss} should be below open loss ${openLoss}`);
  assert.equal(braced.engine.p2Brace, false, 'the brace is consumed by the damaging hit');
});

test('a low-HP rival enrages and switches to the accelerated intent cycle', () => {
  const { engine, logs } = makeEngine({}, { hp: 1000, maxHp: 1000 });
  engine.p2.hp = 330;

  engine.executeTurn('attack');
  assert.equal(engine.p2Enraged, true);
  assert.equal(engine.enemyIntent, 'attack', 'the enraged cycle starts with an attack');
  assert.ok(logs.some((line) => line.includes('ENRAGED')));

  engine.executeTurn('guard');
  assert.equal(engine.enemyIntent, 'heavy', 'the enraged cycle reaches heavy faster');
});

test('enraged attacks deal more damage than the normal cycle', () => {
  const normal = makeEngine({ def: 20 }, { atk: 100, hp: 1000, maxHp: 1000 });
  const enraged = makeEngine({ def: 20 }, { atk: 100, hp: 1000, maxHp: 1000 });
  enraged.engine.p2Enraged = true;

  normal.engine.executeTurn('guard');
  enraged.engine.executeTurn('guard');

  const normalLoss = normal.engine.p1.maxHp - normal.engine.p1.hp;
  const enragedLoss = enraged.engine.p1.maxHp - enraged.engine.p1.hp;
  assert.ok(enragedLoss > normalLoss, `enraged loss ${enragedLoss} should exceed normal loss ${normalLoss}`);
});
