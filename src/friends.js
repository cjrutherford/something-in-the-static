import { ALL_SPECIES } from './creatures.js';

const valid = id => typeof id === 'string' && /^[a-z0-9-]{1,64}$/i.test(id);
const gifts = ['blue ribbon', 'brass button', 'folded star', 'smooth pebble', 'red thread', 'tiny crown'];
export function readSocial(raw, birth) {
  const id = valid(raw?.id) ? raw.id : birth ? 'born-' + birth :
    globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
  const friends = [];
  if (Array.isArray(raw?.friends)) for (const f of raw.friends.slice(-3)) {
    if (!valid(f?.id) || f.id === id || !Object.hasOwn(ALL_SPECIES, f.species) || !Number.isSafeInteger(f.visits) || f.visits < 1) continue;
    friends.push({ id: f.id, name: String(f.name ?? '').slice(0, 24), species: f.species,
      visits: Math.min(f.visits, 9999), gift: gifts.includes(f.gift) ? f.gift : null });
  }
  return { id, friends, round: Number.isSafeInteger(raw?.round) ? raw.round : -1,
    guest: friends.find(f => f.id === raw?.guest)?.id || null };
}

export function guest(pet) {
  if (!pet.sill?.pending || pet.isSleeping || pet.isDead || pet.social?.round !== pet.sill.rounds) return null;
  return pet.social?.friends.find(f => f.id === pet.social.guest) || null;
}

function introduce(a, b, visits, gift) {
  const record = { id: b.social.id, name: b.name, species: b.speciesId, visits, gift };
  a.social.friends = [...a.social.friends.filter(f => f.id !== record.id), record].slice(-3);
}

// Settle both sides of one invitation without instantiating a second live Pet.
export function visit(pet, slots, index, save) {
  if (!pet.sill?.pending || pet.isSleeping || pet.isDead || pet.social.round === pet.sill.rounds) return false;
  const eligible = slots.filter((other, i) => i !== index && other.social?.id !== pet.social.id &&
    !other.isDead && !other.isSleeping && ALL_SPECIES[other.speciesId]?.stageLevel > 0);
  const other = eligible[pet.sill.rounds % eligible.length];
  const before = pet.social;
  pet.social = { ...before, round: pet.sill.rounds, guest: other?.social.id || null };
  let partner;
  if (other) {
    partner = { ...other, social: readSocial(other.social) };
    const visits = Math.min(9999, 1 + Math.max(
      before.friends.find(f => f.id === partner.social.id)?.visits || 0,
      partner.social.friends.find(f => f.id === pet.social.id)?.visits || 0));
    introduce(pet, partner, visits, visits > 1 ? gifts[(visits * 2) % gifts.length] : null);
    introduce(partner, pet, visits, visits > 1 ? gifts[(visits * 2 + 1) % gifts.length] : null);
  }
  if (!save(pet, partner)) { pet.social = before; return false; }
  if (partner) other.social = partner.social;
  return true;
}

export function friendshipEntries(pet) {
  return (pet.social?.friends || []).map(f => {
    const story = ['The first time ' + f.name + ' came over, they sat at opposite ends of the sill. By dusk their shadows touched.'];
    if (f.gift) story.push('They traded treasures. A ' + f.gift + ' stayed here.');
    if (f.visits >= 3) story.push('They made up a game. One sings, the other answers every second note.');
    return ['Friends · ' + f.name, story.join(' ')];
  });
}
