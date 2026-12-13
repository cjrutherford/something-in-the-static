import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet } from '../src/pet.js';
import { guest, visit, friendshipEntries } from '../src/friends.js';
import { autoSave, getSanctuaryPets, saveSanctuaryPets, serializePet } from '../src/storage.js';
import { FIND_DELAY, bringHome, shareFind, duet } from '../src/finds.js';
import { journalMarkup } from '../src/ui/journal.js';

test('two companions share visits, exchange treasures and invent a duet without duplicate visits', () => {
  const pets = ['Fern', 'Echo'].map(name => {
    const p = new Pet();
    p.name = name;
    p.speciesId = 'sproutlet';
    return serializePet(p);
  });
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v) => store.set(k,v) };
  saveSanctuaryPets(pets);
  for (let turn = 1; turn <= 3; turn++) {
    const slots = getSanctuaryPets();
    const pet = new Pet(slots[0]);
    if (turn === 2) pet.speciesId = 'barkub';
    if (turn === 3) pet.name = 'Clover';
    bringHome(pet, FIND_DELAY);
    assert.ok(visit(pet, slots, 0, autoSave));
    const saved = getSanctuaryPets();
    const restored = new Pet(saved[0]);
    assert.equal(visit(restored, saved, 0, autoSave), false);
    assert.equal(guest(restored).visits, turn);
    assert.equal(saved[1].social.friends[0].visits, turn);
    assert.equal(saved[1].social.friends[0].name, pet.name);
    assert.deepEqual(saved[1].inventory, pets[1].inventory);
    if (turn === 2) assert.notEqual(guest(restored).gift, saved[1].social.friends[0].gift);
    if (turn === 3) {
      const { call, answer } = duet(restored);
      assert.deepEqual(answer, [call[1], call[3], call[5]]);
      assert.match(friendshipEntries(saved[1])[0][1], /made up a game/);
    }
    shareFind(restored);
    assert.equal(guest(restored), null);
    autoSave(restored);
  }
  delete globalThis.localStorage;
});

test('sleeping, memorial and egg slots cannot visit, and conflicts leave both histories untouched', () => {
  const pet = new Pet(), other = new Pet();
  pet.speciesId = 'sproutlet';
  other.speciesId = 'droplette';
  bringHome(pet, FIND_DELAY);
  const slots = [pet,other];
  assert.equal(visit(pet, slots, 0, () => false), false);
  assert.equal(pet.social.friends.length + other.social.friends.length, 0);
  const unavailable = [{...other,isSleeping:true}, {...other,isDead:true}, {...other,speciesId:'egg_solar'}];
  visit(pet, [pet,...unavailable], 0, () => true);
  assert.equal(guest(pet), null);
  shareFind(pet);
  bringHome(pet, FIND_DELAY);
  other.name = '<em>Hello</em>';
  visit(pet, slots, 0, () => true);
  assert.doesNotMatch(journalMarkup(pet), /<em>/);
  const oldId = pet.social.id;
  pet.reset();
  assert.notEqual(pet.social.id, oldId);
  assert.deepEqual(pet.social.friends, []);
});
