import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet } from '../src/pet.js';
import { sanitizePetRecord } from '../src/storage.js';
import { buildGoalStripState, goalStripMarkup } from '../src/ui/goal_strip.js';
import { buildAwaySummary, formatAwayDuration } from '../src/ui/away_summary.js';
import { sanitizeCompanionName } from '../src/ui/companion_name.js';

test('First Light is available once on a fresh egg and completes its hatch recipe', () => {
  const pet = new Pet();
  assert.equal(pet.species.stageLevel, 0);
  assert.equal(pet.canUseFirstLight, true);

  assert.equal(pet.useFirstLight(), true);
  assert.equal(pet.firstLightUsed, true);
  assert.equal(pet.canUseFirstLight, false);
  assert.ok(pet.getHoursInCurrentStage() >= 2, 'the two-hour egg epoch should be complete');
  assert.ok(pet.stepsWalked >= 25, 'the hatch recipe should be satisfied');

  const forecast = pet.getEvolutionForecast();
  assert.equal(forecast.canEvolveNow, true);
  assert.equal(forecast.projectedBranch?.targetId, 'puffil');

  assert.equal(pet.useFirstLight(), false, 'First Light must not be reusable');
});

test('First Light is unavailable outside the egg stage', () => {
  const pet = new Pet();
  pet.speciesId = 'puffil';
  assert.equal(pet.canUseFirstLight, false);
  assert.equal(pet.useFirstLight(), false);
});

test('First Light persists through save sanitisation and rejects string truthiness', () => {
  assert.equal(sanitizePetRecord({ speciesId: 'egg_solar', firstLightUsed: true }).firstLightUsed, true);
  assert.equal(sanitizePetRecord({ speciesId: 'egg_solar', firstLightUsed: 'true' }).firstLightUsed, false);
});

test('goal strip surfaces the first open bounty, milestone and supply counts', () => {
  const pet = new Pet();
  pet.dailyQuests = [
    { id: 'one', text: 'Warm the shell', target: 4, current: 1, completed: false, reward: '+5 BP' },
    { id: 'two', text: 'Walk outside', target: 25, current: 0, completed: false, reward: '+2 Shards' }
  ];
  pet.inventory = { meat: 3, energyBerries: 2, elementalShards: 9, ancientRunes: 1 };
  pet.stageStartedTimestamp = Date.now() - (0.3 * 2 * 60 * 60 * 1000);

  const state = buildGoalStripState(pet);
  assert.equal(state.bounty.text, 'Warm the shell');
  assert.equal(state.bounty.current, 1);
  assert.equal(state.bounty.target, 4);
  assert.equal(state.milestone.pct, 25);
  assert.equal(state.inventory.shards, 9);
  assert.equal(state.bountyDone, false);

  pet.dailyQuests = pet.dailyQuests.map((quest) => ({ ...quest, completed: true }));
  assert.equal(buildGoalStripState(pet).bountyDone, true);

  const markup = goalStripMarkup(pet);
  assert.match(markup, /data-goal-action="bounties"/);
  assert.match(markup, /data-goal-action="milestones"/);
  assert.doesNotMatch(markup, /undefined/);
});

test('goal strip shows a memorial action for a lost companion', () => {
  const pet = new Pet();
  pet.isDead = true;
  const markup = goalStripMarkup(pet);
  assert.match(markup, /data-goal-action="rebirth"/);
  assert.match(markup, /Companion lost/);
});

test('away summary stays quiet for short breaks and reports longer ones', () => {
  assert.equal(buildAwaySummary({ satiety: 80, energy: 100 }, { satiety: 70, energy: 90 }, 60 * 1000), null);
  assert.equal(formatAwayDuration(2.5 * 60 * 60 * 1000), '2.5h');

  const summary = buildAwaySummary(
    { satiety: 80, energy: 100 },
    { satiety: 64, energy: 88, isDead: false, evolutionReady: false },
    3 * 60 * 60 * 1000
  );
  assert.match(summary, /Away 3\.0h/);
  assert.match(summary, /80%→64%/);
  assert.match(summary, /\+3\.0h epoch/);
});

test('companion names drop markup, control characters and unsafe quoting', () => {
  assert.equal(sanitizeCompanionName('<b>Nova</b>'), 'Nova');
  assert.equal(sanitizeCompanionName('  Byte\tRunner  '), 'Byte Runner');
  assert.equal(sanitizeCompanionName('a"b\'c<d'), 'abcd');
  assert.equal(sanitizeCompanionName('x'.repeat(40)).length, 24);
  assert.equal(sanitizeCompanionName(''), '');
});
