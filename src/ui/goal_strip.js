// Compact "what should I do next" rail for the habitat HUD.
//
// The full bounty and milestone dashboards already exist inside STATUS, but a
// long-running pet is easy to abandon when the next goal is buried three
// screens deep. This module keeps one bounty, the next epoch milestone and the
// care inventory visible on the home screen and routes a click back to the
// matching dashboard.
//
// The markup is intentionally dependency-free apart from the glyph helper so
// the state builder can be unit-tested in Node.

import { spectrumGlyph } from './glyphs.js';

function clampCount(value) {
  const count = Number(value);
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

function firstOpenBounty(pet) {
  const quests = Array.isArray(pet?.dailyQuests) ? pet.dailyQuests : [];
  return quests.find((quest) => quest && quest.completed !== true) || null;
}

export function buildGoalStripState(pet) {
  const quests = Array.isArray(pet?.dailyQuests) ? pet.dailyQuests : [];
  const bounty = firstOpenBounty(pet);
  const milestoneState = pet?.getStageMilestoneState?.() || null;
  const nextMilestone = milestoneState?.next
    ? milestoneState.milestones.find((entry) => entry.pct === milestoneState.next) || null
    : null;
  const inventory = pet?.inventory || {};

  return {
    dead: pet?.isDead === true,
    bounty: bounty
      ? {
          text: String(bounty.text || 'Daily bounty'),
          current: clampCount(bounty.current),
          target: Math.max(1, clampCount(bounty.target)),
          reward: String(bounty.reward || '')
        }
      : null,
    bountyCount: quests.length,
    bountyDone: quests.length > 0 && !bounty,
    milestone: nextMilestone
      ? {
          pct: nextMilestone.pct,
          label: String(nextMilestone.reward?.label || '')
        }
      : null,
    stagePct: milestoneState?.progressPct ?? 0,
    element: pet?.species?.element || 'FIRE',
    inventory: {
      meat: clampCount(inventory.meat),
      berries: clampCount(inventory.energyBerries),
      shards: clampCount(inventory.elementalShards),
      runes: clampCount(inventory.ancientRunes)
    }
  };
}

export function goalStripMarkup(pet) {
  const state = buildGoalStripState(pet);
  if (state.dead) {
    return `
      <div class="goal-strip-inner">
        <button class="goal-chip goal-bounty goal-danger" data-goal-action="rebirth" title="Open your companion record">
          <span class="goal-kicker">MEMORIAL</span>
          <span class="goal-label">Companion lost · open STATUS to begin again</span>
          <span class="goal-chevron" aria-hidden="true">›</span>
        </button>
      </div>
    `;
  }

  const bountyLabel = state.bounty
    ? `${state.bounty.text}`
    : state.bountyDone
      ? 'All bounties cleared'
      : 'Bounties refresh with the next day';
  const bountyCount = state.bounty
    ? `${state.bounty.current}/${state.bounty.target}`
    : state.bountyDone
      ? '✓'
      : '';

  const milestoneLabel = state.milestone
    ? `${state.milestone.pct}%${state.milestone.label ? ` · ${state.milestone.label}` : ''}`
    : 'Stage track complete';

  return `
    <div class="goal-strip-inner">
      <button class="goal-chip goal-bounty ${state.bounty ? '' : 'goal-done'}"
        data-goal-action="bounties"
        title="Open today's daily bounties"
        aria-label="Daily bounty: ${bountyLabel} ${bountyCount}">
        <span class="goal-kicker">TODAY</span>
        <span class="goal-label">${bountyLabel}</span>
        ${bountyCount ? `<span class="goal-count">${bountyCount}</span>` : ''}
        <span class="goal-chevron" aria-hidden="true">›</span>
      </button>
      <button class="goal-chip goal-milestone"
        data-goal-action="milestones"
        title="Open stage milestones and care record"
        aria-label="Stage ${state.stagePct}% complete. Next milestone: ${milestoneLabel}">
        <span class="goal-kicker">${spectrumGlyph(state.element, 11)} MILESTONE</span>
        <span class="goal-label">${milestoneLabel}</span>
        <span class="goal-chevron" aria-hidden="true">›</span>
      </button>
      <div class="goal-chip goal-supply" title="Care inventory">
        <span title="Protein Meat">🍖 ${state.inventory.meat}</span>
        <span title="Agility Berries">🍒 ${state.inventory.berries}</span>
        <span title="Elemental Shards">💎 ${state.inventory.shards}</span>
        <span title="Ancient Runes">📜 ${state.inventory.runes}</span>
      </div>
    </div>
  `;
}

let bound = false;

export function mountGoalStrip({ openBounties, openMilestones, openStatus }) {
  const strip = document.getElementById('dailyGoalStrip');
  if (!strip || bound) return;
  bound = true;
  strip.addEventListener('click', (event) => {
    const chip = event.target instanceof Element
      ? event.target.closest('[data-goal-action]')
      : null;
    if (!chip) return;
    const action = chip.getAttribute('data-goal-action');
    if (action === 'bounties') openBounties?.();
    else if (action === 'milestones') openMilestones?.();
    else if (action === 'rebirth') openStatus?.();
  });
}

export function renderGoalStrip(pet) {
  const strip = document.getElementById('dailyGoalStrip');
  if (!strip) return;
  const next = goalStripMarkup(pet);
  if (strip.dataset.signature === next) return;
  strip.dataset.signature = next;
  strip.innerHTML = next;
}
