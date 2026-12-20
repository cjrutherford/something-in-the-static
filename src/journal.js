import { friendshipEntries } from './friends.js';
import { habitEntries } from './habits.js';
import { fieldEntries } from './field_notes.js';
import { finds } from './finds.js';
import { inscriptionEntries } from './dungeon_riddles.js';
// Each entry is an observation, never an explanation of the eggs' origin.
// Existing saves can recover the same memories from their own care records.
export const arrivals = {
  egg_solar: 'A warm spot appears on the glass. Inside it, a fleck of ember ticks like a second hand.',
  egg_abyssal: 'A bubble slips up the screen. Another follows. Something blue is knocking from the deep.',
  egg_terra: 'A green thread creeps across the glass. At its tip, a bead of dew trembles with each breath.',
  egg_cyber: 'A row of lights blinks out. One blinks back, twice, as if waiting for a reply.',
  egg_void: 'For a moment the screen reflects an empty room. Then a small shadow leans toward you.',
  egg_astral: 'A star slips loose from the night sky. It comes to rest against the inside of the glass.',
  egg_prism: 'The hum of the screen splits into three notes. A tiny violet shard holds the last one.'
};

export const thresholds = {
  sunlit_plains: ['Sunlit Plains', 'Two sets of tracks cross the stone. The smaller set fits between the cracks.', 'Titan-Crag waits for the last small traveler to pass before putting its foot down.'],
  ember_ridge: ['Ember Ridge', 'Every stone around the sigil is cold on one side.', 'Volcanobeast has been lying across the fissure. In its absence a little seam of fire begins to open.'],
  abyssal_reef: ['Abyssal Reef', 'Inside the circle of coral, the smallest fish can sleep against the tide.', 'Tide-Leviathan turns once in the distance. The current softens again.'],
  cyber_grid: ['Cyber Grid', 'A faint voice repeats under the roar of the Grid. Someone has cleared a channel for it.', 'Dread-Panzer turns away. A tiny transmission slips through the gap in its armor.'],
  void_nexus: ['Void Nexus', 'Five voices argue over the sigil. Each leaves the same beat of silence.', 'Chaos-Chimera falls quiet. In the gap, something on the far side takes a breath.'],
  prism_reach: ['Prism Reach', 'The sigil hums two notes. Your companion supplies a third, and a distant door opens.', 'The Aether-Wyrm goes quiet. The corridor holds the note until your companion takes it up.']
};

export function journalEntries(pet) {
  const entries = [];
  const egg = pet.originEggId;
  if (Object.hasOwn(arrivals, egg)) entries.push(['Driftfall', arrivals[egg]]);
  if (pet.firstLightUsed && pet.species.stageLevel > 0) {
    entries.push(['First Light', 'In the flash we both blinked. When I opened my eyes, two small ones were looking back.']);
  }
  if (pet.nurseryGamesPlayed >= 3) entries.push(['The third game', 'This time I hid my face. Two soft taps on the glass told me when to look.']);
  if (pet.lullabiesSung >= 2) entries.push(['Our song', 'I forgot the last note tonight. A little voice finished it for me.']);
  if (pet.careStreak?.best >= 7) entries.push(['A week together', 'I came to the window with breakfast. My place on the sill was already warm.']);
  if (pet.ageDays >= 35 && pet.lullabiesSung >= 2) entries.push(['An old tune', 'Weeks later, I heard the nursery song again. This time it was me falling asleep.']);
  for (const [id, [place, clue, duty]] of Object.entries(thresholds)) {
    if (pet.seasonRecords?.lore?.['sigil-' + id]) entries.push([place, clue]);
    if (pet.seasonRecords?.wardens?.[id]) entries.push([place + ' · Beyond the gate', duty]);
  }
  if (pet.seasonRecords?.challenges?.['harmonic-resonance']) {
    entries.push(['Back at the window', pet.seasonRecords.lore?.['harmonic-lullaby']
      ? 'The lamp flickers in time with our lullaby. Across the Static, something sings the missing note back to us.'
      : 'I put the lantern down beside the window. Its glass is still singing. Something beyond it answers.']);
  }
  for (const id of pet.sill?.shared || []) {
    const find = finds.find(f => f.id === id);
    if (find) entries.push(['On the sill · ' + find.name, find.note]);
  }
  if (pet.sill?.shared.length === finds.length) {
    entries.push(['The little map', 'While I slept, all six treasures moved. I recognized the bend of the Reef and the winding path up the Ridge. At the center of the map, my companion had left room for my hand.']);
  }
  return entries.concat(habitEntries(pet), friendshipEntries(pet), fieldEntries(pet), inscriptionEntries(pet));
}
