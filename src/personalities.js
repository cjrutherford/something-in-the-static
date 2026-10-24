export const PERSONALITY_TRAITS = {
  Brave: {
    name: 'Brave',
    tag: '⚔️ [Courageous]',
    desc: 'Fearless fighter. Deals +15% attack damage and earns discipline rapidly.',
    atkBonus: 3,
    disciplineBonus: 10,
    speedBonus: 0,
    maxHungerBonus: 0
  },
  Agile: {
    name: 'Agile',
    tag: '⚡ [Nimble]',
    desc: 'Swift and energetic. Moves faster, gains bonus agility, and burns fat effectively.',
    atkBonus: 0,
    disciplineBonus: 0,
    speedBonus: 4,
    maxHungerBonus: 0
  },
  Glutton: {
    name: 'Glutton',
    tag: '🍖 [Voracious]',
    desc: 'Loves meat and berries. Has a higher hunger capacity (+2) and gains weight easily.',
    atkBonus: 1,
    disciplineBonus: -5,
    speedBonus: -2,
    maxHungerBonus: 2
  },
  Stoic: {
    name: 'Stoic',
    tag: '🛡️ [Resilient]',
    desc: 'Calm and disciplined. Never throws tantrums and possesses natural endurance.',
    atkBonus: 0,
    disciplineBonus: 20,
    speedBonus: -1,
    maxHungerBonus: 0
  }
};

export const EGG_PERSONALITIES = {
  egg_solar: 'Brave',
  egg_abyssal: 'Stoic',
  egg_moss: 'Glutton',
  egg_cyber: 'Agile',
  egg_void: 'Brave',
  egg_nebula: 'Stoic'
};

export function getRandomPersonality() {
  const keys = Object.keys(PERSONALITY_TRAITS);
  return keys[Math.floor(Math.random() * keys.length)];
}
