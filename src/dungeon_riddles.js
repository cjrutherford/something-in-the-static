// Dungeon riddles and wall inscriptions.
//
// Puzzle rooms never print their answer. Each one shows a clue built from the
// world's lore (wardens, zones, materials), either as a description of the
// answer or as a list of the wrong ones to rule out. Solving a room cleanly
// recovers an inscription for the zone's field journal.
//
// Inscriptions follow the lore.js rule: they can lean toward any of the three
// egg-origin accounts but must never confirm one.

const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];

// Clues that describe the answer directly, though always obliquely.
const DESCRIBE = Object.freeze({
  shrine: {
    '🔥 IGNIS': [
      'Carved under the basin: "Feed me and I grow. Give me water and I die."',
      'The basin is full of cold ash. It is waiting for the rune that wakes it.',
      'Scratched by a careful claw: "Tune to the one the Ridge warden breathes."'
    ],
    '💧 ABYSS': [
      'Carved under the basin: "I have no shape. I borrow the shape of every cup."',
      'Salt has crusted over the stone where the right glyph should sit.',
      'Scratched by a careful claw: "Tune to the one that keeps the smallest fish asleep."'
    ],
    '🌿 TERRA': [
      'Carved under the basin: "Bury me, and I come back green."',
      'A root has split the plinth, slowly, over a hundred seasons. It points the way.',
      'Scratched by a careful claw: "Tune to the ground the great foot shelters."'
    ],
    '⚡ VOLT': [
      'Carved under the basin: "I arrive before my own thunder."',
      'The plinth is scorched in a forked line. Nothing here ever burned.',
      'Scratched by a careful claw: "Tune to the one that counts to nine and starts over."'
    ]
  },
  chest: {
    '🔑 BRASS TUMBLER': [
      'Etched on the lid: "Strike me and I ring like a bell. Rain only darkens me."',
      'The keyhole is worn to a warm gold by many careful hands.'
    ],
    '🔑 IRON TUMBLER': [
      'Etched on the lid: "Fire made me strong. The sea eats me slowly."',
      'Red flakes have sifted onto the floor under the lock.'
    ],
    '🔑 RUNIC TUMBLER': [
      'Etched on the lid: "Weight will not open me. Read me."',
      'Faint marks on the lid glow when your companion leans close.'
    ]
  },
  trap: {
    '✂️ CUT RED WIRE': [
      'A warning painted beside the plate: "The safe thread is the colour of the Ridge at dusk."',
      'Every wire is caked in dust except one. Its colour matches an ember\'s.'
    ],
    '✂️ CUT BLUE WIRE': [
      'A warning painted beside the plate: "The safe thread is the colour of the Reef below the light."',
      'One wire is cold and beaded with damp, as if it were pulled from deep water.'
    ],
    '✂️ CUT GREEN WIRE': [
      'A warning painted beside the plate: "The safe thread is the colour of moss on the Plains."',
      'A thin shoot has wound itself around one wire. The others are bare.'
    ]
  }
});

// Short names used to build "rule these out" clues.
const EPITHET = Object.freeze({
  shrine: {
    '🔥 IGNIS': 'the hungry one',
    '💧 ABYSS': 'the drowning one',
    '🌿 TERRA': 'the patient one',
    '⚡ VOLT': 'the quick one'
  },
  chest: {
    '🔑 BRASS TUMBLER': 'the one that rings',
    '🔑 IRON TUMBLER': 'the one that rusts',
    '🔑 RUNIC TUMBLER': 'the one that must be read'
  },
  trap: {
    '✂️ CUT RED WIRE': 'the ember thread',
    '✂️ CUT BLUE WIRE': 'the tide thread',
    '✂️ CUT GREEN WIRE': 'the moss thread'
  }
});

const ELIMINATE_LEAD = Object.freeze({
  shrine: 'Three glyphs are false. The wall names them:',
  chest: 'A note wedged in the hinge warns against',
  trap: 'Scrawled on the plate: "Leave'
});

function eliminationClue(type, target, options) {
  const wrong = options.filter(o => o !== target).map(o => EPITHET[type][o]);
  if (type === 'trap') return `${ELIMINATE_LEAD.trap} ${wrong.join(' and ')} alone."`;
  if (type === 'chest') return `${ELIMINATE_LEAD.chest} ${wrong.join(' and ')}.`;
  return `${ELIMINATE_LEAD.shrine} ${wrong.slice(0, -1).join(', ')} and ${wrong[wrong.length - 1]}.`;
}

// Returns a clue for the target. It never contains the target's label.
export function riddleFor(type, target, options, rng = Math.random) {
  const described = DESCRIBE[type]?.[target];
  if (!described) return '';
  if (EPITHET[type] && rng() < 0.35) return eliminationClue(type, target, options);
  return pick(described, rng);
}

// The rift's correct phase is heard and described, never named.
export const RIFT_PHASES = Object.freeze([
  Object.freeze({ label: '🌌 ALPHA · 432Hz', tone: 216, clues: [
    'The tear groans like something huge turning over in deep water.',
    'The rift hums so low you feel it in the floor before you hear it.'
  ] }),
  Object.freeze({ label: '⚡ OMEGA · 528Hz', tone: 880, clues: [
    'The tear whines thin and bright, like the Grid between pulses.',
    'The rift keens high enough to set your companion\'s ears back.'
  ] })
]);

export function riftClue(phase, rng = Math.random) {
  return pick(phase.clues, rng);
}

// Wall inscriptions, three per zone, recovered in order.
export const INSCRIPTIONS = Object.freeze({
  sunlit_plains: [
    'We built the bridges low so the small ones could cross under them. The large ones learned to step over.',
    'A ledger of shells, most of it worn away. Beside each entry: a place, a season and a small drawn foot.',
    'Whoever kept this hall left the doors open when they went. Something has been keeping them open since.'
  ],
  ember_ridge: [
    'The ash here is warm only on one side. We marked which side, every day, for longer than we kept names.',
    'Do not wake the Ridge to light your way. It is holding something closed.',
    'A row of hollows, each the width of a cooling scale. Over them, the word for "later".'
  ],
  abyssal_reef: [
    'The tide brings things to us. We did not ask what they were. We only learned to keep them warm.',
    'Teeth are a wall, too. It depends on which side of them you sleep.',
    'Written in salt, already half dissolved: "When the Drift turns, follow the smallest fish."'
  ],
  cyber_grid: [
    'Every ninth pulse belongs to someone else. Do not fill it.',
    'A transmission log, repeating one line: "still here, still here, still here".',
    'We taught the Grid to count so that it would remember to leave a gap.'
  ],
  void_nexus: [
    'Five watchers, five directions. The sixth direction is the one nobody watches.',
    'An instruction carved twice, once in each hand: "Listen to the quiet, not to the voices."',
    'Here the Static folds back on itself. Here, the old wall says, something new is always about to begin.'
  ],
  prism_reach: [
    'Three notes make a door. Two are written here. The third is carried by whoever comes after.',
    'The Wardens did not choose this place. The note did, and they came to hold it.',
    'At the bottom of the wall, smaller than the rest: "If you are reading this, the eggs still arrive."'
  ]
});

// Records the next unread inscription for a zone. Returns its text, or null
// when every inscription there has already been recovered.
export function recoverInscription(pet, zoneId) {
  const lines = INSCRIPTIONS[zoneId];
  if (!lines || !pet?.unlockLore) return null;
  for (let i = 0; i < lines.length; i++) {
    const id = `inscription-${zoneId}-${i}`;
    if (pet.seasonRecords?.lore?.[id]) continue;
    return pet.unlockLore(id) ? lines[i] : null;
  }
  return null;
}

const ZONE_NAMES = {
  sunlit_plains: 'Sunlit Plains', ember_ridge: 'Ember Ridge', abyssal_reef: 'Abyssal Reef',
  cyber_grid: 'Cyber Grid', void_nexus: 'Void Nexus', prism_reach: 'Prism Reach'
};

export function inscriptionEntries(pet) {
  const rows = [];
  for (const [zone, lines] of Object.entries(INSCRIPTIONS)) {
    lines.forEach((text, i) => {
      if (pet.seasonRecords?.lore?.[`inscription-${zone}-${i}`]) {
        rows.push([`Inscription · ${ZONE_NAMES[zone]} ${['I', 'II', 'III'][i]}`, text]);
      }
    });
  }
  return rows;
}

const PUZZLES = Object.freeze({
  shrine: { title: '🏛️ ANCIENT RUNE TUNING', rewardMsg: 'Aligned sacred frequency!', options: ['🔥 IGNIS', '💧 ABYSS', '🌿 TERRA', '⚡ VOLT'] },
  chest: { title: '🎁 RUNIC TUMBLER LOCK', rewardMsg: 'Tumbler clicked open!', options: ['🔑 BRASS TUMBLER', '🔑 IRON TUMBLER', '🔑 RUNIC TUMBLER'] },
  trap: { title: '⚠️ RUNE PRESSURE PLATE', rewardMsg: 'Trap disarmed!', options: ['✂️ CUT RED WIRE', '✂️ CUT BLUE WIRE', '✂️ CUT GREEN WIRE'] }
});

// Builds an expedition puzzle whose prompt is a clue, never the answer.
export function buildPuzzle(type, rng = Math.random) {
  if (type === 'mystery') {
    const phase = pick(RIFT_PHASES, rng);
    return {
      type, title: '🌀 RIFT FREQUENCY CALIBRATION',
      prompt: riftClue(phase, rng) + ' Match its phase.',
      target: phase.label, tone: phase.tone,
      options: RIFT_PHASES.map(p => p.label)
    };
  }
  const spec = PUZZLES[type];
  if (!spec) return null;
  const target = pick(spec.options, rng);
  const options = [...spec.options].sort(() => 0.5 - rng());
  return { type, title: spec.title, prompt: riddleFor(type, target, options, rng), target, options, rewardMsg: spec.rewardMsg };
}

const RIFT_OBSERVATIONS = Object.freeze({
  sunlit_plains: 'As the tear folds shut, a thin seventh hum lingers above the grass like static after rain.',
  ember_ridge: 'The rift closes with a dry crackle, leaving a seventh pitch humming beneath the volcanic ash.',
  abyssal_reef: 'Beneath the closing rift, the trench carries a quiet seventh pulse that outlasts the tide.',
  cyber_grid: 'The rift seals cleanly, and for one beat the Grid leaves an unmarked gap in its ninth pulse.',
  void_nexus: 'Where the tear stitched itself closed, the Static folds inward around a faint seventh frequency.',
  prism_reach: 'The sealed rift leaves a pale harmonic hanging in the refracted corridor, waiting for an answer.'
});

const DEFAULT_RIFT_NOTE = 'As the rift closes, a faint seventh hum lingers in the Static along the corridor.';

const ROOM_LORE_NOTES = Object.freeze({
  campfire: 'In the quiet between crackles, the embers carry a faint low cadence from somewhere deeper in the walls.',
  fountain: 'As the basin stills, tiny ripples ring in a measured rhythm against the carved stone.',
  befriend: 'Before wandering off, the wild creature tilts its head as if listening to the same quiet frequency your companion hears.'
});

export function resolveRoomLore(pet, zoneId, roomType) {
  if (roomType === 'mystery') {
    const newlyUnlocked = Boolean(pet?.unlockLore?.('clue-rift-static'));
    const inscription = recoverInscription(pet, zoneId);
    const clueId = newlyUnlocked ? 'clue-rift-static' : null;
    const note = (newlyUnlocked || inscription) ? (RIFT_OBSERVATIONS[zoneId] || DEFAULT_RIFT_NOTE) : null;
    return { clueId, inscription, note };
  }
  if (roomType === 'campfire' || roomType === 'fountain') {
    const newlyUnlocked = Boolean(pet?.unlockLore?.('clue-campfire-whisper'));
    return { clueId: newlyUnlocked ? 'clue-campfire-whisper' : null, note: newlyUnlocked ? ROOM_LORE_NOTES[roomType] : null };
  }
  if (roomType === 'befriend') {
    const newlyUnlocked = Boolean(pet?.unlockLore?.('clue-wild-truce'));
    return { clueId: newlyUnlocked ? 'clue-wild-truce' : null, note: newlyUnlocked ? ROOM_LORE_NOTES.befriend : null };
  }
  return { clueId: null, note: null };
}
