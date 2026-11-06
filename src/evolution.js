import { ALL_SPECIES, ELEMENTS } from './creatures.js';

// Multi-Month Long-Term Stage Epochs (in Real Hours)
export const STAGE_EPOCHS_HOURS = {
  0: 2.0,    // Egg: 2.0 Hours
  1: 36.0,   // Baby I: 36.0 Hours (1.5 Days)
  2: 168.0,  // In-Training: 168.0 Hours (7.0 Days / 1 Week)
  3: 840.0,  // Rookie: 840.0 Hours (35.0 Days / ~5 Weeks)
  4: 2160.0, // Champion: 2160.0 Hours (90.0 Days / ~3 Months)
  5: Infinity // Ascendant: Eternal Apex
};

export const STAGE_NAMES = {
  0: 'Egg (Incubation)',
  1: 'Baby I (Micro-Sprout)',
  2: 'In-Training (Adolescent)',
  3: 'Rookie (Guardian)',
  4: 'Champion (Mature)',
  5: 'Ascendant (Mega Apex)'
};

export const BAD_MUTATION_BY_STAGE = {
  1: 'slimesludge',
  2: 'toxicgunk',
  3: 'bioabomination',
  4: 'apex_kingsludge'
};

function getCombatWinRatePct(pet) {
  const won = pet.battlesWon || 0;
  const lost = pet.battlesLost || 0;
  const total = won + lost;
  if (total === 0) return 0;
  return Math.round((won / total) * 100);
}

function getEffectiveArenaWins(pet) {
  // PvP wins count as a 2x bonus toward arena win milestones, never a hard lock
  return (pet.battlesWon || 0) + ((pet.pvpWins || 0) * 2);
}

function formatDuration(hours) {
  if (!Number.isFinite(hours) || hours <= 0) return '0.0h';
  if (hours < 48) {
    return `${hours.toFixed(1)}h`;
  }
  const days = hours / 24;
  return `${days.toFixed(1)}d`;
}

// Specific Baby I -> In-Training Custom Recipes across all 6 Elemental Starters
const STAGE_1_RECIPES = {
  puffil: [
    {
      targetId: 'emberpup',
      archetype: 'Power Vanguard',
      priority: 30,
      summary: 'Protein-rich meat diet & crawl strength drills',
      requirements: [
        {
          id: 'diet_meat',
          label: 'Protein Diet Lead',
          currentFn: (p) => Math.max(0, (p.dietMeat || 0) - (p.dietSnack || 0)),
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt, p) => `${p.dietMeat || 0} Meat vs ${p.dietSnack || 0} Berry (+${cur}/${tgt})`
        },
        {
          id: 'crawls',
          label: 'Tummy Crawl Drills',
          currentFn: (p) => p.crawlsCompleted || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} crawls`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 3,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      targetId: 'scaleling',
      archetype: 'Swift Bulwark',
      priority: 25,
      summary: 'Berry-rich snack diet & calm nursery bonding',
      requirements: [
        {
          id: 'diet_snack',
          label: 'Berry Diet Lead',
          currentFn: (p) => Math.max(0, (p.dietSnack || 0) - (p.dietMeat || 0)),
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt, p) => `${p.dietSnack || 0} Berry vs ${p.dietMeat || 0} Meat (+${cur}/${tgt})`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 3,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'lullabies',
          label: 'Calm Lullabies',
          currentFn: (p) => p.lullabiesSung || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sung`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 3,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      targetId: 'sparkit',
      archetype: 'Sovereign Hybrid',
      priority: 20,
      summary: 'High discipline, lullaby harmony & balanced care',
      requirements: [
        {
          id: 'discipline',
          label: 'Discipline Level',
          currentFn: (p) => p.discipline || 0,
          target: 55,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'lullabies',
          label: 'Calm Lullabies',
          currentFn: (p) => p.lullabiesSung || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sung`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 3,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 2,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    }
  ],
  droplette: [
    {
      targetId: 'tidefin',
      archetype: 'Swift Streamliner',
      priority: 30,
      summary: 'Agility crawl exercises & high speed development',
      requirements: [
        {
          id: 'spd_stat',
          label: 'Streamline Speed (SPD)',
          currentFn: (p) => p.spd || 0,
          target: 14,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} SPD`
        },
        {
          id: 'crawls',
          label: 'Tummy Crawl Drills',
          currentFn: (p) => p.crawlsCompleted || 0,
          target: 3,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} crawls`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 3,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      targetId: 'shellic',
      archetype: 'Armored Carapace',
      priority: 25,
      summary: 'Hearty body weight & protein-rich shell growth',
      requirements: [
        {
          id: 'weight',
          label: 'Shell Mass (Weight)',
          currentFn: (p) => p.weight || 5,
          target: 12,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}g / ${tgt}g`
        },
        {
          id: 'meat_fed',
          label: 'Protein Meals Fed',
          currentFn: (p) => p.dietMeat || 0,
          target: 4,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} meals`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 3,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      targetId: 'coralin',
      archetype: 'Symbiotic Reef',
      priority: 20,
      summary: 'Calm lullabies, high discipline & reef harmony',
      requirements: [
        {
          id: 'discipline',
          label: 'Discipline Level',
          currentFn: (p) => p.discipline || 0,
          target: 55,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'lullabies',
          label: 'Calm Lullabies',
          currentFn: (p) => p.lullabiesSung || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sung`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 3,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 2,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    }
  ]
};

function cloneBranches(branches) {
  return branches.map(b => ({
    ...b,
    requirements: b.requirements.map(r => ({ ...r }))
  }));
}

function buildGenericStage1Branches(sp) {
  if (STAGE_1_RECIPES[sp.id]) {
    // Return a fresh copy: callers append the penalty branch. Returning the
    // module-level recipe array directly caused duplicate branches to pile up
    // on every forecast render (a 300+ branch UI and a memory leak).
    return cloneBranches(STAGE_1_RECIPES[sp.id]);
  }
  const normalTargets = (sp.evolvesTo || []).filter(id => id !== 'slimesludge');
  const [t0, t1, t2] = normalTargets;
  const branches = [];

  if (t0) {
    branches.push({
      targetId: t0,
      archetype: 'Power Vanguard',
      priority: 30,
      summary: 'Hearty weight, crawl exercises & active play',
      requirements: [
        {
          id: 'weight',
          label: 'Body Mass (Weight)',
          currentFn: (p) => p.weight || 5,
          target: 11,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}g / ${tgt}g`
        },
        {
          id: 'crawls',
          label: 'Tummy Crawl Drills',
          currentFn: (p) => p.crawlsCompleted || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} crawls`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 3,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    });
  }

  if (t1) {
    branches.push({
      targetId: t1,
      archetype: 'Swift Tactician',
      priority: 25,
      summary: 'Berry nutrition, nursery games & speed focus',
      requirements: [
        {
          id: 'snack_focus',
          label: 'Berry Snacks Fed',
          currentFn: (p) => p.dietSnack || 0,
          target: 3,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} berries`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 3,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'discipline',
          label: 'Discipline Level',
          currentFn: (p) => p.discipline || 0,
          target: 45,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 3,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    });
  }

  if (t2) {
    branches.push({
      targetId: t2,
      archetype: 'Sovereign Hybrid',
      priority: 20,
      summary: 'High discipline, lullaby bonding & attentive care',
      requirements: [
        {
          id: 'discipline',
          label: 'Discipline Level',
          currentFn: (p) => p.discipline || 0,
          target: 58,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'lullabies',
          label: 'Calm Lullabies',
          currentFn: (p) => p.lullabiesSung || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sung`
        },
        {
          id: 'nursery',
          label: 'Nursery Peek-A-Boo',
          currentFn: (p) => p.nurseryGamesPlayed || 0,
          target: 3,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} sessions`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 2,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    });
  }

  return branches;
}

function buildStage2Branches(sp) {
  const targets = (sp.evolvesTo || []).filter(id => id !== 'toxicgunk');
  const archetypes = [
    {
      name: 'Power Vanguard',
      priority: 30,
      summary: (targetSp) => `High ATK/Weight & heavy bag drills for ${targetSp.name}`,
      buildReqs: (targetSp) => [
        {
          id: 'atk_stat',
          label: 'Attack Power (ATK)',
          currentFn: (p) => p.atk || 0,
          target: Math.max(18, Math.round((targetSp.atk || 26) * 0.72)),
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} ATK`
        },
        {
          id: 'trainings',
          label: 'Training Drills',
          currentFn: (p) => p.trainingsCount || 0,
          target: 10,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} drills`
        },
        {
          id: 'weight',
          label: 'Physical Mass',
          currentFn: (p) => p.weight || 5,
          target: 15,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}g / ${tgt}g`
        },
        {
          id: 'discipline',
          label: 'Discipline Level',
          currentFn: (p) => p.discipline || 0,
          target: 60,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 4,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      name: 'Swift Tactician',
      priority: 25,
      summary: (targetSp) => `Target Toss precision, Speed & wild exploration for ${targetSp.name}`,
      buildReqs: (targetSp) => [
        {
          id: 'spd_stat',
          label: 'Agility Speed (SPD)',
          currentFn: (p) => p.spd || 0,
          target: Math.max(16, Math.round((targetSp.spd || 22) * 0.72)),
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} SPD`
        },
        {
          id: 'bullseyes',
          label: 'Target Bullseyes',
          currentFn: (p) => p.targetDrillsHit || 0,
          target: 5,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} hits`
        },
        {
          id: 'steps',
          label: 'Wild Steps Explored',
          currentFn: (p) => p.stepsWalked || 0,
          target: 80,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} steps`
        },
        {
          id: 'discipline',
          label: 'Discipline Level',
          currentFn: (p) => p.discipline || 0,
          target: 60,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 4,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      name: 'Sovereign Hybrid',
      priority: 20,
      summary: (targetSp) => `Balanced DEF/SPI, Tamer Bond & high discipline for ${targetSp.name}`,
      buildReqs: (targetSp) => [
        {
          id: 'def_stat',
          label: 'Resilience (DEF)',
          currentFn: (p) => p.def || 0,
          target: Math.max(14, Math.round((targetSp.def || 20) * 0.68)),
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} DEF`
        },
        {
          id: 'bond_lvl',
          label: 'Tamer Bond Level',
          currentFn: (p) => p.tamerBondLevel || 1,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `Lvl ${cur} / Lvl ${tgt}`
        },
        {
          id: 'trainings',
          label: 'Training Drills',
          currentFn: (p) => p.trainingsCount || 0,
          target: 8,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} drills`
        },
        {
          id: 'discipline',
          label: 'Discipline Level',
          currentFn: (p) => p.discipline || 0,
          target: 65,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 3,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    }
  ];

  return targets.map((tId, idx) => {
    const targetSp = ALL_SPECIES[tId] || sp;
    const arch = archetypes[idx % archetypes.length];
    return {
      targetId: tId,
      archetype: arch.name,
      priority: arch.priority - idx,
      summary: arch.summary(targetSp),
      requirements: arch.buildReqs(targetSp)
    };
  });
}

function buildStage3Branches(sp) {
  const targets = (sp.evolvesTo || []).filter(id => id !== 'bioabomination');
  const archetypes = [
    {
      name: 'Warlord Champion',
      priority: 30,
      summary: (targetSp) => `Colosseum dominance & combat power for ${targetSp.name}`,
      buildReqs: (targetSp) => [
        {
          id: 'battles_won',
          label: 'Colosseum Victories',
          currentFn: (p) => getEffectiveArenaWins(p),
          target: 12,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} wins`
        },
        {
          id: 'atk_stat',
          label: 'Combat Attack (ATK)',
          currentFn: (p) => p.atk || 0,
          target: Math.max(32, Math.round((targetSp.atk || 58) * 0.65)),
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} ATK`
        },
        {
          id: 'discipline',
          label: 'Mastery Discipline',
          currentFn: (p) => p.discipline || 0,
          target: 75,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'bond_lvl',
          label: 'Tamer Bond Level',
          currentFn: (p) => p.tamerBondLevel || 1,
          target: 3,
          comparator: 'gte',
          formatFn: (cur, tgt) => `Lvl ${cur} / Lvl ${tgt}`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 4,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      name: 'Expedition Vanguard',
      priority: 25,
      summary: (targetSp) => `Deep dungeon exploration & relic forging for ${targetSp.name}`,
      buildReqs: (targetSp) => [
        {
          id: 'steps_walked',
          label: 'Expedition Steps',
          currentFn: (p) => p.stepsWalked || 0,
          target: 250,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} steps`
        },
        {
          id: 'relics_forged',
          label: 'Ancient Relics Forged',
          currentFn: (p) => p.relicsForged || 0,
          target: 1,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} forged`
        },
        {
          id: 'battles_won',
          label: 'Colosseum Victories',
          currentFn: (p) => getEffectiveArenaWins(p),
          target: 8,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} wins`
        },
        {
          id: 'discipline',
          label: 'Mastery Discipline',
          currentFn: (p) => p.discipline || 0,
          target: 72,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 4,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      name: 'Ascendant Lineage',
      priority: 20,
      summary: (targetSp) => `High Tamer Bond, strict discipline & tournament mastery for ${targetSp.name}`,
      buildReqs: (targetSp) => [
        {
          id: 'bond_lvl',
          label: 'Tamer Bond Level',
          currentFn: (p) => p.tamerBondLevel || 1,
          target: 4,
          comparator: 'gte',
          formatFn: (cur, tgt) => `Lvl ${cur} / Lvl ${tgt}`
        },
        {
          id: 'discipline',
          label: 'Mastery Discipline',
          currentFn: (p) => p.discipline || 0,
          target: 82,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'battles_won',
          label: 'Colosseum Victories',
          currentFn: (p) => getEffectiveArenaWins(p),
          target: 10,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} wins`
        },
        {
          id: 'steps_walked',
          label: 'Expedition Steps',
          currentFn: (p) => p.stepsWalked || 0,
          target: 180,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} steps`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 3,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    }
  ];

  return targets.map((tId, idx) => {
    const targetSp = ALL_SPECIES[tId] || sp;
    const arch = archetypes[idx % archetypes.length];
    return {
      targetId: tId,
      archetype: arch.name,
      priority: arch.priority - idx,
      summary: arch.summary(targetSp),
      requirements: arch.buildReqs(targetSp)
    };
  });
}

function buildStage4Branches(sp) {
  const targets = sp.evolvesTo || [];
  const archetypes = [
    {
      name: 'Sovereign Mythic',
      priority: 30,
      summary: (targetSp) => `Supreme Bond, Relic Mastery & Apex Arena record for ${targetSp.name}`,
      buildReqs: () => [
        {
          id: 'bond_lvl',
          label: 'Tamer Bond Level',
          currentFn: (p) => p.tamerBondLevel || 1,
          target: 6,
          comparator: 'gte',
          formatFn: (cur, tgt) => `Lvl ${cur} / Lvl ${tgt}`
        },
        {
          id: 'battles_won',
          label: 'Ranked Arena Wins',
          currentFn: (p) => getEffectiveArenaWins(p),
          target: 25,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} wins`
        },
        {
          id: 'relics_forged',
          label: 'Ancient Relics Forged',
          currentFn: (p) => p.relicsForged || 0,
          target: 2,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} relics`
        },
        {
          id: 'discipline',
          label: 'Apex Discipline',
          currentFn: (p) => p.discipline || 0,
          target: 88,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'mistakes',
          label: 'Care Mistakes',
          currentFn: (p) => p.careMistakes || 0,
          target: 4,
          comparator: 'lte',
          formatFn: (cur, tgt) => `${cur} (max ${tgt})`
        }
      ]
    },
    {
      name: 'Colosseum Conqueror',
      priority: 25,
      summary: (targetSp) => `70%+ Combat Win Rate, 30 Arena Wins & 40 Heavy Drills for ${targetSp.name}`,
      buildReqs: () => [
        {
          id: 'battles_won',
          label: 'Ranked Arena Wins',
          currentFn: (p) => getEffectiveArenaWins(p),
          target: 30,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} wins`
        },
        {
          id: 'win_rate',
          label: 'Combat Win Rate',
          currentFn: (p) => getCombatWinRatePct(p),
          target: 70,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        },
        {
          id: 'trainings',
          label: 'Heavy Drills Mastered',
          currentFn: (p) => p.trainingsCount || 0,
          target: 40,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} drills`
        },
        {
          id: 'discipline',
          label: 'Apex Discipline',
          currentFn: (p) => p.discipline || 0,
          target: 85,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        }
      ]
    },
    {
      name: 'Cosmic Explorer',
      priority: 20,
      summary: (targetSp) => `Deep Void Expeditions, Ancient Runes & Bond Harmony for ${targetSp.name}`,
      buildReqs: () => [
        {
          id: 'steps_walked',
          label: 'Expedition Steps',
          currentFn: (p) => p.stepsWalked || 0,
          target: 500,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} steps`
        },
        {
          id: 'runes',
          label: 'Ancient Runes Held/Used',
          currentFn: (p) => (p.inventory?.ancientRunes || 0) + (p.relicsForged || 0),
          target: 4,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} runes`
        },
        {
          id: 'battles_won',
          label: 'Ranked Arena Wins',
          currentFn: (p) => getEffectiveArenaWins(p),
          target: 22,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} wins`
        },
        {
          id: 'bond_lvl',
          label: 'Tamer Bond Level',
          currentFn: (p) => p.tamerBondLevel || 1,
          target: 5,
          comparator: 'gte',
          formatFn: (cur, tgt) => `Lvl ${cur} / Lvl ${tgt}`
        },
        {
          id: 'discipline',
          label: 'Apex Discipline',
          currentFn: (p) => p.discipline || 0,
          target: 85,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur}% / ${tgt}%`
        }
      ]
    }
  ];

  return targets.map((tId, idx) => {
    const targetSp = ALL_SPECIES[tId] || sp;
    const arch = archetypes[idx % archetypes.length];
    return {
      targetId: tId,
      archetype: arch.name,
      priority: arch.priority - idx,
      summary: arch.summary(targetSp),
      requirements: arch.buildReqs(targetSp)
    };
  });
}

export function getSpeciesBranches(speciesId) {
  const sp = ALL_SPECIES[speciesId];
  if (!sp || sp.stageLevel >= 5) return [];

  const stage = sp.stageLevel;

  // Stage 0: Egg -> Baby I
  if (stage === 0) {
    const targetId = sp.evolvesTo[0] || 'puffil';
    return [
      {
        targetId,
        archetype: 'Hatchling Awakening',
        isPenalty: false,
        priority: 100,
        summary: 'Incubate with hearth warmth taps or carrier footsteps',
        requirements: [
          {
            id: 'egg_steps',
            label: 'Egg Carrier Steps / Shell Warmth',
            currentFn: (p) => Math.max(p.stepsWalked || 0, Math.round((p.eggWarmthTaps || 0) * 3.2)),
            target: 25,
            comparator: 'gte',
            formatFn: (cur, tgt, p) => {
              const taps = p.eggWarmthTaps || 0;
              return `${cur} / ${tgt} (${p.stepsWalked || 0} steps, ${taps} warmth taps)`;
            }
          }
        ]
      }
    ];
  }

  let branches = [];
  if (stage === 1) {
    branches = buildGenericStage1Branches(sp).filter(b => b.targetId !== 'slimesludge');
    branches.push({
      targetId: 'slimesludge',
      archetype: 'Corrupted Mutant (Penalty)',
      isPenalty: true,
      priority: 1,
      summary: 'Triggered if care mistakes exceed tolerance or nursery care is neglected',
      requirements: [
        {
          id: 'penalty_mistakes',
          label: 'Severe Neglect (5+ Mistakes)',
          currentFn: (p) => p.careMistakes || 0,
          target: 5,
          comparator: 'gte',
          formatFn: (cur, tgt) => `${cur} / ${tgt} mistakes`
        }
      ]
    });
  } else if (stage === 2) {
    branches = buildStage2Branches(sp).filter(b => b.targetId !== 'toxicgunk');
    if (sp.id !== 'slimesludge') {
      branches.push({
        targetId: 'toxicgunk',
        archetype: 'Corrupted Mutant (Penalty)',
        isPenalty: true,
        priority: 1,
        summary: 'Triggered if care mistakes exceed tolerance or training is neglected',
        requirements: [
          {
            id: 'penalty_mistakes',
            label: 'Severe Neglect (6+ Mistakes)',
            currentFn: (p) => p.careMistakes || 0,
            target: 6,
            comparator: 'gte',
            formatFn: (cur, tgt) => `${cur} / ${tgt} mistakes`
          }
        ]
      });
    }
  } else if (stage === 3) {
    branches = buildStage3Branches(sp).filter(b => b.targetId !== 'bioabomination');
    if (!['toxicgunk', 'corrosivejaw', 'biohazardbyte'].includes(sp.id)) {
      branches.push({
        targetId: 'bioabomination',
        archetype: 'Corrupted Mutant (Penalty)',
        isPenalty: true,
        priority: 1,
        summary: 'Triggered if care mistakes reach 8+ or combat training fails',
        requirements: [
          {
            id: 'penalty_mistakes',
            label: 'Severe Neglect (8+ Mistakes)',
            currentFn: (p) => p.careMistakes || 0,
            target: 8,
            comparator: 'gte',
            formatFn: (cur, tgt) => `${cur} / ${tgt} mistakes`
          }
        ]
      });
    }
  } else if (stage === 4) {
    branches = buildStage4Branches(sp);
    if (!['bioabomination', 'nuclearslag', 'plaguetitan'].includes(sp.id)) {
      branches.push({
        targetId: 'apex_kingsludge',
        archetype: 'Toxic Godhead (Penalty)',
        isPenalty: true,
        priority: 3,
        summary: 'Catastrophic mutation born from 12+ care mistakes & heavy mass (40g+)',
        requirements: [
          {
            id: 'penalty_mistakes',
            label: 'Catastrophic Neglect (12+ Mistakes)',
            currentFn: (p) => p.careMistakes || 0,
            target: 12,
            comparator: 'gte',
            formatFn: (cur, tgt) => `${cur} / ${tgt} mistakes`
          },
          {
            id: 'penalty_weight',
            label: 'Bloated Mass (40g+)',
            currentFn: (p) => p.weight || 5,
            target: 40,
            comparator: 'gte',
            formatFn: (cur, tgt) => `${cur}g / ${tgt}g`
          }
        ]
      });
      branches.push({
        targetId: 'apex_chernobyl',
        archetype: 'Toxic Godhead (Penalty)',
        isPenalty: true,
        priority: 2,
        summary: 'Radioactive meltdown born from 12+ care mistakes & gluttonous meat diet',
        requirements: [
          {
            id: 'penalty_mistakes',
            label: 'Catastrophic Neglect (12+ Mistakes)',
            currentFn: (p) => p.careMistakes || 0,
            target: 12,
            comparator: 'gte',
            formatFn: (cur, tgt) => `${cur} / ${tgt} mistakes`
          },
          {
            id: 'penalty_meat',
            label: 'Overfed Meat Diet (20+)',
            currentFn: (p) => p.dietMeat || 0,
            target: 20,
            comparator: 'gte',
            formatFn: (cur, tgt) => `${cur} / ${tgt} meat`
          }
        ]
      });
      branches.push({
        targetId: 'apex_glitchender',
        archetype: 'Toxic Godhead (Penalty)',
        isPenalty: true,
        priority: 1,
        summary: 'Corrupted glitch virus born from 12+ care mistakes & collapsed discipline',
        requirements: [
          {
            id: 'penalty_mistakes',
            label: 'Catastrophic Neglect (12+ Mistakes)',
            currentFn: (p) => p.careMistakes || 0,
            target: 12,
            comparator: 'gte',
            formatFn: (cur, tgt) => `${cur} / ${tgt} mistakes`
          },
          {
            id: 'penalty_disc',
            label: 'Collapsed Discipline (≤ 20%)',
            currentFn: (p) => p.discipline || 0,
            target: 20,
            comparator: 'lte',
            formatFn: (cur, tgt) => `${cur}% (max ${tgt}%)`
          }
        ]
      });
    }
  }

  return branches;
}

export function evaluateBranch(pet, branch) {
  const targetSpecies = ALL_SPECIES[branch.targetId] || ALL_SPECIES.puffil;
  const criteria = branch.requirements.map(req => {
    const curVal = req.currentFn(pet);
    const tgtVal = req.target;
    let met = false;
    let progressPct = 0;

    if (req.comparator === 'gte') {
      met = curVal >= tgtVal;
      progressPct = tgtVal > 0 ? Math.min(100, Math.round((curVal / tgtVal) * 100)) : 100;
    } else if (req.comparator === 'lte') {
      met = curVal <= tgtVal;
      progressPct = met ? 100 : Math.max(0, 100 - ((curVal - tgtVal) * 25));
    }

    return {
      id: req.id,
      label: req.label,
      currentValue: curVal,
      targetValue: tgtVal,
      currentText: req.formatFn ? req.formatFn(curVal, tgtVal, pet) : `${curVal} / ${tgtVal}`,
      met,
      progressPct
    };
  });

  const metCount = criteria.filter(c => c.met).length;
  const totalCount = criteria.length || 1;
  const avgProgress = Math.round(criteria.reduce((sum, c) => sum + c.progressPct, 0) / totalCount);

  return {
    targetId: branch.targetId,
    targetSpecies,
    archetype: branch.archetype,
    summary: branch.summary,
    isPenalty: !!branch.isPenalty,
    priority: branch.priority || 10,
    met: metCount === totalCount,
    metCount,
    totalCount,
    matchPercent: avgProgress,
    criteria
  };
}

export function getEvolutionForecast(pet) {
  const sp = pet.species || ALL_SPECIES[pet.speciesId] || ALL_SPECIES.egg_solar;
  const stage = sp.stageLevel;
  const targetEpochHours = STAGE_EPOCHS_HOURS[stage] ?? Infinity;
  const epochHours = typeof pet.getHoursInCurrentStage === 'function' ? pet.getHoursInCurrentStage() : 0;

  if (pet.isDead) {
    return {
      stage,
      nextStageLabel: 'Deceased (Memorial Tombstone)',
      epochHours,
      targetEpochHours,
      epochProgressPct: 0,
      remainingText: 'Deceased',
      isEpochComplete: false,
      canEvolveNow: false,
      projectedBranch: null,
      branches: []
    };
  }

  if (stage >= 5) {
    return {
      stage,
      nextStageLabel: 'Eternal Ascendant Form',
      epochHours,
      targetEpochHours: Infinity,
      epochProgressPct: 100,
      remainingText: 'Max Stage Reached',
      isEpochComplete: true,
      canEvolveNow: false,
      projectedBranch: null,
      branches: []
    };
  }

  const epochProgressPct = Math.min(100, Math.max(0, Math.round((epochHours / targetEpochHours) * 100)));
  const remainingHours = Math.max(0, targetEpochHours - epochHours);
  const isEpochComplete = epochHours >= targetEpochHours;

  const rawBranches = getSpeciesBranches(sp.id);
  const evaluatedBranches = rawBranches.map(b => evaluateBranch(pet, b));

  const nobleBranches = evaluatedBranches.filter(b => !b.isPenalty);
  const penaltyBranches = evaluatedBranches.filter(b => b.isPenalty);
  const metPenalties = penaltyBranches.filter(b => b.met).sort((a, b) => b.priority - a.priority);

  // Determine projected branch:
  // 1. If any penalty condition is explicitly met (severe care mistakes), project highest-priority penalty branch
  // 2. Otherwise if any noble branch is 100% met, pick the highest priority met branch
  // 3. Otherwise pick the noble branch with the highest matchPercent (so player sees their trajectory)
  let projectedBranch = null;
  if (metPenalties.length > 0) {
    projectedBranch = metPenalties[0];
  } else {
    const metNobles = nobleBranches.filter(b => b.met).sort((a, b) => b.priority - a.priority);
    if (metNobles.length > 0) {
      projectedBranch = metNobles[0];
    } else if (nobleBranches.length > 0) {
      const sortedByProgress = [...nobleBranches].sort((a, b) => {
        if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
        return b.priority - a.priority;
      });
      projectedBranch = sortedByProgress[0];
    }
  }

  // Evolution is only ready when the epoch has completed AND the projected
  // branch's own requirements are actually met (penalty branches count as met
  // when their neglect conditions trigger). Time alone must not bypass the
  // diet/training/care recipe the player sees in the Evolution Tree.
  let canEvolveNow = false;
  if (isEpochComplete && projectedBranch) {
    canEvolveNow = projectedBranch.met || projectedBranch.isPenalty;
  }

  return {
    stage,
    nextStageLabel: STAGE_NAMES[stage + 1] || 'Next Stage',
    epochHours,
    targetEpochHours,
    epochProgressPct,
    remainingText: isEpochComplete ? 'EPOCH COMPLETE!' : `${formatDuration(remainingHours)} remaining`,
    isEpochComplete,
    canEvolveNow,
    projectedBranch,
    branches: evaluatedBranches
  };
}

export function resolveEvolutionTarget(pet) {
  const forecast = getEvolutionForecast(pet);
  if (!forecast.canEvolveNow || !forecast.projectedBranch) {
    return null;
  }
  return forecast.projectedBranch.targetId;
}
