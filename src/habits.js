import { repairTrust } from './trust_repair.js';
// Recent successful interactions matter more than lifetime grind.
const choices = {
  food: { meat: 'protein meat', berry: 'agility berries' },
  play: { peek: 'peek-a-boo', song: 'lullabies', crawl: 'crawling races', drill: 'training', echo: 'trading chirps', meditation: 'meditation' },
  bed: { center: 'the middle of the sill', lamp: 'the lamp', plant: 'the fern' }
};
export function readHabits(raw) {
  const result = {};
  for (const [group, options] of Object.entries(choices)) {
    const rows = raw?.[group];
    result[group] = Array.isArray(rows) ? rows.slice(-5).filter(id => typeof id === 'string' && Object.hasOwn(options, id)) : [];
  }
  result.spot = typeof raw?.spot === 'string' && Object.hasOwn(choices.bed, raw.spot) ? raw.spot : 'center';
  return result;
}
export function learn(pet, group, id) {
  if (!pet.habits || pet.isDead || !pet.species.stageLevel) return;
  if (group === 'play') repairTrust(pet, 'play');
  pet.habits[group] = [...pet.habits[group], id].slice(-5);
}
export function favorite(pet, group) {
  const rows = pet.habits?.[group] || [];
  return rows.find(id => rows.filter(x => x === id).length >= 3);
}
export function moveBed(pet) {
  const beds = Object.keys(choices.bed);
  pet.habits.spot = beds[(beds.indexOf(pet.habits.spot) + 1) % beds.length];
  return bedName(pet);
}
export function bedName(pet) { return choices.bed[pet.habits?.spot] || choices.bed.center; }
export function habitEntries(pet) {
  const food = choices.food[favorite(pet, 'food')];
  const play = choices.play[favorite(pet, 'play')];
  const bed = choices.bed[favorite(pet, 'bed')];
  const entries = [];
  if (food) entries.push(['At the bowl', 'I barely reached for the ' + food + ' before two bright eyes appeared over the rim.']);
  if (play) entries.push(['A favorite game', 'I know that little hop now. It means ' + play + '.']);
  if (bed) entries.push(['Lights out', 'Every night, a small warm hollow forms by ' + bed + '.']);
  return entries;
}
export function habitHint(pet) {
  const food = choices.food[favorite(pet, 'food')];
  if (food && pet.satiety < 75) return 'A glance at the bowl, then at the ' + food + '.';
  const play = favorite(pet, 'play');
  if (play && (pet.species.stageLevel === 1 || !['crawl','song','peek'].includes(play))) {
    return 'That little hop again. Time for ' + choices.play[play] + '?';
  }
  return '';
}
