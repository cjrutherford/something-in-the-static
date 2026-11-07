// Stage milestone thresholds, one-time rewards, persistence and sanitisation.
import test from 'node:test';
import assert from 'node:assert/strict';

import { Pet, MS_PER_HOUR, STAGE_MILESTONE_REWARDS } from '../src/pet.js';
import { serializePet, sanitizePetRecord } from '../src/storage.js';

const now = new Date(2026, 1, 1, 12).getTime();

function makeStagePet({ hoursElapsed = 0 } = {}) {
  const pet = new Pet({
    speciesId: 'puffil', // Baby I, 36-hour epoch
    name: 'Milestone Puff',
    birthTimestamp: now - MS_PER_HOUR * 40,
    lastSimTimestamp: now,
    stageStartedTimestamp: now,
    ageDays: 2,
    satiety: 80,
    energy: 80,
    happiness: 80,
    inventory: { meat: 6, energyBerries: 6, ancientRunes: 0, elementalShards: 0 }
  });
  // The fixture starts from a constructed save; keep the milestone path
  // isolated from the lifecycle catch-up death checks.
  pet.isDead = false;
  pet.deathReason = '';
  pet.stageStartedTimestamp = now - hoursElapsed * MS_PER_HOUR;
  pet.stageMilestones = { stageStartedAt: pet.stageStartedTimestamp, claimed: [] };
  return pet;
}

test('crossing 25% grants the milestone once and does not repeat', () => {
  const pet = makeStagePet({ hoursElapsed: 9.1 });
  const notices = pet.checkStageMilestones(now);

  assert.equal(notices.length, 1);
  assert.equal(notices[0].milestone, 25);
  assert.deepEqual(notices[0].reward, STAGE_MILESTONE_REWARDS[25]);
  assert.equal(pet.inventory.meat, 8);
  assert.equal(pet.inventory.energyBerries, 8);
  assert.deepEqual(pet.stageMilestones.claimed, [25]);

  const again = pet.checkStageMilestones(now);
  assert.deepEqual(again, []);
  assert.equal(pet.inventory.meat, 8);
  assert.equal(pet.inventory.energyBerries, 8);
});

test('a single catch-up crossing can grant multiple milestones', () => {
  const pet = makeStagePet({ hoursElapsed: 36.1 });
  const notices = pet.checkStageMilestones(now);

  assert.deepEqual(notices.map((notice) => notice.milestone), [25, 50, 75, 100]);
  assert.deepEqual(pet.stageMilestones.claimed, [25, 50, 75, 100]);
  assert.equal(pet.inventory.elementalShards, 16); // 3 + 5 + 8
  assert.equal(pet.inventory.ancientRunes, 6); // 1 + 2 + 3
  assert.equal(pet.inventory.meat, 11); // 6 + 2 + 3
  assert.equal(pet.inventory.energyBerries, 11);
});

test('milestone state reports progress and the next reward', () => {
  const pet = makeStagePet({ hoursElapsed: 18.1 });
  pet.checkStageMilestones(now);

  const state = pet.getStageMilestoneState(now);
  assert.equal(state.stage, 1);
  assert.equal(state.progressPct, 50);
  assert.equal(state.next, 75);
  assert.equal(state.milestones[0].claimed, true);
  assert.equal(state.milestones[1].claimed, true);
});

test('a new stage epoch cannot claim the old stage milestones', () => {
  const pet = makeStagePet({ hoursElapsed: 30 });
  pet.checkStageMilestones(now);
  assert.deepEqual(pet.stageMilestones.claimed, [25, 50, 75]);

  pet.stageStartedTimestamp = now;
  pet.stageMilestones = { stageStartedAt: pet.stageStartedTimestamp, claimed: [] };
  const state = pet.getStageMilestoneState(now);
  assert.equal(state.progressPct, 0);
  assert.equal(state.next, 25);
  assert.equal(state.milestones[0].claimed, false);
});

test('milestones survive serialization and hostile values are filtered', () => {
  const pet = makeStagePet({ hoursElapsed: 19 });
  pet.checkStageMilestones(now);

  const serialized = serializePet(pet);
  assert.deepEqual(serialized.stageMilestones, { stageStartedAt: pet.stageStartedTimestamp, claimed: [25, 50] });

  const restored = sanitizePetRecord(serialized);
  assert.deepEqual(restored.stageMilestones.claimed, [25, 50]);

  const hostile = sanitizePetRecord({
    ...serialized,
    stageMilestones: { stageStartedAt: -1, claimed: [25, 25, 999, '50', 'nope'] }
  });
  assert.deepEqual(hostile.stageMilestones.claimed, [25, 50]);
  assert.ok(Number.isFinite(hostile.stageMilestones.stageStartedAt));
});
