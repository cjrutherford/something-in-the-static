import { guest } from './friends.js';
import { learn } from './habits.js';
// The sill holds one invitation. Passing time never replaces an unanswered one.
export const finds = [
  { id: 'seed', name: 'striped seed', zone: 'sunlit_plains', note: 'The stripe unfolded into two tiny legs. We put the seed back by the plant.' },
  { id: 'coal', name: 'cold ember', zone: 'ember_ridge', note: 'It stayed cold in my palm. Between our hands it began to glow.' },
  { id: 'shell', name: 'glass shell', zone: 'abyssal_reef', note: 'We took turns listening. I heard the sea. My companion heard footsteps.' },
  { id: 'wire', name: 'copper curl', zone: 'cyber_grid', note: 'Bent into a loop, it picked up a distant version of our own tapping.' },
  { id: 'plume', name: 'ink feather', zone: 'void_nexus', note: 'The feather cast a bright shadow. We chased it until the lamp went out.' },
  { id: 'bell', name: 'silent bell', zone: 'prism_reach', note: 'No clapper. No sound. Yet every time we rang it, the glass trembled.' }
];
export const FIND_DELAY = 30 * 60000;
export function readSill(raw) {
  const known = id => finds.some(f => f.id === id);
  return {
    pending: known(raw?.pending) ? raw.pending : null,
    shared: Array.isArray(raw?.shared) ? [...new Set(raw.shared.filter(known))].slice(-finds.length) : [],
    rounds: Number.isSafeInteger(raw?.rounds) && raw.rounds > 0 ? Math.min(1000000, raw.rounds) : 0
  };
}
export function bringHome(pet, elapsed) {
  if (!(elapsed >= FIND_DELAY) || pet.isDead || pet.isSleeping || !pet.species.stageLevel || pet.sill.pending) return false;
  const start = (Math.abs(Math.floor(pet.birthTimestamp)) + pet.sill.rounds) % finds.length;
  const options = finds.slice(start).concat(finds.slice(0, start));
  pet.sill.pending = (options.find(f => !pet.sill.shared.includes(f.id)) || options[0]).id;
  return true;
}
export function waitingFind(pet) {
  if (!pet?.sill?.pending || pet.isDead || pet.isSleeping || !pet.species.stageLevel) return null;
  return finds.find(f => f.id === pet.sill.pending);
}
export function invitation(pet) {
  const find = waitingFind(pet);
  if (!find) return '';
  const friend = guest(pet);
  if (friend?.visits >= 3) return 'Two little heads bob in turn. They want to play their game.';
  if (friend?.gift) return 'They exchanged treasures. A ' + friend.gift + ' glints beside the ' + find.name + '.';
  if (friend) return 'Two pairs of eyes are watching the ' + find.name + '.';
  const gesture = ({
    Brave: 'Puffs up proudly beside', Agile: 'Darts back and forth around',
    Stoic: 'Rests one paw beside', Glutton: 'Gives a careful sniff to'
  })[pet.personality] || 'Nudges';
  return gesture + ' a ' + find.name + '.';
}
export function shareFind(pet) {
  const find = waitingFind(pet);
  if (!find) return null;
  const s = pet.sill;
  s.shared = [...s.shared.filter(id => id !== find.id), find.id];
  learn(pet, 'play', 'echo');
  s.rounds++;
  s.pending = null;
  return find;
}

export function signalFor(pet) {
  const find = waitingFind(pet);
  if (!find) return [];
  const stage = pet.species.stageLevel;
  const n = finds.indexOf(find) + pet.sill.rounds + Math.floor(pet.sill.rounds / finds.length) + pet.personality.length;
  const turn = n % 2 ? 1 : 2;
  const pattern = [n % 3, (n + turn) % 3, n % 3, (n + 3 - turn) % 3, (n + turn) % 3];
  const len = Math.min(5, 1 + stage + (stage === 1 && pet.sill.rounds >= 1 ? 1 : 0));
  return pattern.slice(0, len);
}
export function signalReply(signal, input) {
  if (!signal.length || input.some((note, i) => signal[i] !== note)) return 'retry';
  return input.length === signal.length ? 'matched' : 'listening';
}

export function duet(pet) {
  const call = signalFor(pet);
  const friend = guest(pet);
  if (friend?.visits >= 3 && friend.visits % 2 === 1) {
    const song = call.concat(call.slice().reverse()).slice(0, 6);
    return { cue: 'Their game · Echo notes 2, 4' + (song.length === 6 ? ', 6' : ''), call: song, answer: song.filter((_, i) => i % 2) };
  }
  const round = pet.sill.rounds;
  if (pet.species.stageLevel >= 3 && round % 3 === 2) {
    return { cue: 'Answer backwards', call, answer: [...call].reverse() };
  }
  if (pet.species.stageLevel >= 2 && round % 3 === 1) {
    return { cue: 'Answer the last two', call, answer: call.slice(-2) };
  }
  return { cue: 'Echo the chirps', call, answer: call };
}
