import test from 'node:test';
import assert from 'node:assert/strict';
import { Pet } from '../src/pet.js';
import { normalizeSeasonRecords } from '../src/season_records.js';
import { sanitizePetRecord } from '../src/storage.js';
import {
  MYSTERY_THREADS,
  CLUE_TRIGGERS,
  evaluateMysteries,
  mysteryProgress,
  unreadMysteryIds,
  normalizeMysteryId,
  loadMysteryCatalog
} from '../src/mysteries.js';

const ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const FORBIDDEN_CANON_RE = /confirmed|proven|canon/i;

function collectStrings(value, out = []) {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectStrings(item, out);
  }
  return out;
}

test('MYSTERY_THREADS defines all 6 threads with 3 clues each and valid IDs', () => {
  const expectedThreads = [
    'the-quiet-window',
    'resonance-and-rhythm',
    'the-seventh-trace',
    'shells-in-the-current',
    'notes-between-walls',
    'the-third-note'
  ];

  assert.equal(Object.isFrozen(MYSTERY_THREADS), true);
  assert.deepEqual(MYSTERY_THREADS.map(t => t.id), expectedThreads);

  const allClues = new Set();
  for (const thread of MYSTERY_THREADS) {
    assert.equal(Object.isFrozen(thread), true);
    assert.equal(Object.isFrozen(thread.clues), true);
    assert.match(thread.id, ID_RE);
    assert.match(`mystery-${thread.id}`, ID_RE);
    assert.equal(thread.clues.length, 3);
    for (const clueId of thread.clues) {
      assert.match(clueId, ID_RE);
      assert.ok(clueId.startsWith('clue-'), `clue id must start with clue-: ${clueId}`);
      assert.equal(allClues.has(clueId), false, `duplicate clue id: ${clueId}`);
      allClues.add(clueId);
      assert.equal(typeof CLUE_TRIGGERS[clueId], 'function', `missing trigger for ${clueId}`);
    }
  }
  assert.equal(allClues.size, 18);
});

test('loadMysteryCatalog provides complete copy, dossiers, frequency notes, and honors world invariants', async () => {
  const catalog = await loadMysteryCatalog();
  const { MYSTERY_COPY, CLUE_COPY, EXTRA_WARDEN_DOSSIERS, EXTRA_FREQUENCY_NOTES } = catalog;

  assert.ok(MYSTERY_COPY && typeof MYSTERY_COPY === 'object');
  assert.ok(CLUE_COPY && typeof CLUE_COPY === 'object');
  assert.ok(Array.isArray(EXTRA_WARDEN_DOSSIERS));
  assert.ok(EXTRA_FREQUENCY_NOTES && typeof EXTRA_FREQUENCY_NOTES === 'object');

  for (const thread of MYSTERY_THREADS) {
    const tCopy = MYSTERY_COPY[thread.id];
    assert.ok(tCopy, `missing MYSTERY_COPY for ${thread.id}`);
    assert.ok(tCopy.title && tCopy.subtitle && tCopy.revelation, `incomplete MYSTERY_COPY for ${thread.id}`);

    for (const clueId of thread.clues) {
      const cCopy = CLUE_COPY[clueId];
      assert.ok(cCopy, `missing CLUE_COPY for ${clueId}`);
      assert.ok(cCopy.title && cCopy.leadHint && cCopy.interceptPrompt && cCopy.journalNote, `incomplete CLUE_COPY for ${clueId}`);
      assert.equal(Array.isArray(cCopy.choices), true);
      assert.equal(cCopy.choices.length, 2, `clue ${clueId} must have 2 choices`);
      for (const choice of cCopy.choices) {
        assert.ok(choice.label && choice.reply, `incomplete choice in ${clueId}`);
      }
    }
  }

  const expectedZones = ['sunlit_plains', 'ember_ridge', 'abyssal_reef', 'cyber_grid', 'void_nexus'];
  assert.deepEqual(EXTRA_WARDEN_DOSSIERS.map(d => d.zoneId), expectedZones);
  for (const dossier of EXTRA_WARDEN_DOSSIERS) {
    assert.match(dossier.id, ID_RE);
    assert.ok(
      dossier.zoneId && dossier.title && dossier.wardenId && dossier.requirement && dossier.summary && dossier.quote,
      `incomplete dossier for ${dossier.zoneId}`
    );
  }

  for (const zone of ['ember_ridge', 'void_nexus', 'prism_reach']) {
    assert.equal(typeof EXTRA_FREQUENCY_NOTES[zone], 'string');
    assert.ok(EXTRA_FREQUENCY_NOTES[zone].length > 20, `frequency note too short for ${zone}`);
  }

  const allStrings = collectStrings(catalog);
  assert.ok(allStrings.length > 100);
  for (const text of allStrings) {
    assert.doesNotMatch(text, FORBIDDEN_CANON_RE, `forbidden canon wording in: ${text}`);
    assert.equal(text.includes('<') || text.includes('>'), false, `angle bracket found in: ${text}`);
  }
});

test('evaluateMysteries never throws on partial or empty pet objects', () => {
  assert.deepEqual(evaluateMysteries(null), { newClues: [], newMysteries: [] });
  assert.deepEqual(evaluateMysteries(undefined, { phase: 'NIGHT' }), { newClues: [], newMysteries: [] });
  const partial = {};
  const res = evaluateMysteries(partial, { phase: 'NIGHT' });
  assert.ok(Array.isArray(res.newClues));
  assert.ok(Array.isArray(res.newMysteries));
  assert.ok(res.newClues.includes('clue-night-watch'));
});

test('triggering all 3 clues of a thread unlocks mystery-<id> automatically and idempotently', () => {
  const pet = new Pet();

  // Clue 1: dusk/night circadian check
  const r1 = evaluateMysteries(pet, { phase: 'NIGHT' });
  assert.deepEqual(r1.newClues, ['clue-night-watch']);
  assert.deepEqual(r1.newMysteries, []);
  assert.equal(pet.hasSeasonRecord('lore', 'clue-night-watch'), true);

  // Repeat call is idempotent
  const r1Repeat = evaluateMysteries(pet, { phase: 'NIGHT' });
  assert.deepEqual(r1Repeat.newClues, []);
  assert.deepEqual(r1Repeat.newMysteries, []);

  // Clue 2: 3+ day care streak
  pet.careStreak = { days: 3, lastDay: '2026-12-22', best: 3 };
  const r2 = evaluateMysteries(pet, { phase: 'DAY' });
  assert.deepEqual(r2.newClues, ['clue-steady-hands']);
  assert.deepEqual(r2.newMysteries, []);

  // Clue 3: first lullaby -> completes the-quiet-window
  pet.lullabiesSung = 1;
  const r3 = evaluateMysteries(pet, { phase: 'DAY' });
  assert.deepEqual(r3.newClues, ['clue-lamp-echo']);
  assert.deepEqual(r3.newMysteries, ['mystery-the-quiet-window']);
  assert.equal(pet.hasSeasonRecord('lore', 'mystery-the-quiet-window'), true);

  // Re-evaluating after thread completion does not re-emit anything
  const r4 = evaluateMysteries(pet, { phase: 'NIGHT' });
  assert.deepEqual(r4.newClues, []);
  assert.deepEqual(r4.newMysteries, []);
});

test('every thread can be evaluated through its gameplay triggers', () => {
  const pet = new Pet();
  pet.speciesId = 'pyrodrake'; // stage 3 (unlocks stage 2+ and stage 3+)
  pet.careStreak = { days: 3, lastDay: '2026-12-22', best: 3 };
  pet.lullabiesSung = 1;
  pet.drillMastery.guard = { best: 2, runs: 1, rank: 'SILVER' };
  pet.sill.shared = ['seed', 'coal', 'shell', 'wire'];
  pet.unlockLore('sigil-sunlit_plains');
  pet.unlockLore('inscription-sunlit_plains-0');
  pet.recordWardenVictory('sunlit_plains');
  pet.recordWardenVictory('ember_ridge');

  evaluateMysteries(pet, { phase: 'DUSK', slotCount: 2, floorIndex: 2, event: 'rift-solved' });
  evaluateMysteries(pet, { event: 'befriend' });
  evaluateMysteries(pet, { event: 'campfire' });

  const progress = mysteryProgress(pet);
  assert.equal(progress.totalClues, 18);
  assert.equal(progress.unlockedClues, 18);
  assert.equal(progress.totalMysteries, 6);
  assert.equal(progress.unlockedMysteries, 6);
  for (const t of progress.threads) {
    assert.equal(t.solved, true, `expected thread ${t.id} to be solved`);
    assert.equal(t.unlockedCount, 3);
    assert.equal(t.nextClueId, null);
  }
});

test('season_records preserves more than 64 lore keys (100 keys)', () => {
  const lore = {};
  for (let i = 0; i < 100; i++) {
    lore[`clue-key-${i}`] = true;
  }
  const normalized = normalizeSeasonRecords({ wardens: {}, lore, challenges: {} });
  assert.equal(Object.keys(normalized.lore).length, 100);
  assert.equal(normalized.lore['clue-key-0'], true);
  assert.equal(normalized.lore['clue-key-99'], true);

  const sanitized = sanitizePetRecord({
    speciesId: 'sproutlet',
    seasonRecords: { wardens: {}, lore, challenges: {} }
  });
  assert.equal(Object.keys(sanitized.seasonRecords.lore).length, 100);
});

test('mysteryProgress and unreadMysteryIds work cleanly on fresh and mid-progress pets', () => {
  const fresh = new Pet();
  const freshProg = mysteryProgress(fresh);
  assert.equal(freshProg.totalClues, 18);
  assert.equal(freshProg.unlockedClues, 0);
  assert.equal(freshProg.totalMysteries, 6);
  assert.equal(freshProg.unlockedMysteries, 0);
  assert.equal(freshProg.threads.length, 6);
  assert.equal(freshProg.threads[0].unlockedCount, 0);
  assert.equal(freshProg.threads[0].totalCount, 3);
  assert.equal(freshProg.threads[0].solved, false);
  assert.equal(freshProg.threads[0].nextClueId, 'clue-night-watch');
  assert.deepEqual(unreadMysteryIds(fresh, new Set()), []);

  // Mid-progress pet: 2 clues in thread 1, all 3 + mystery in thread 5
  fresh.unlockLore('clue-night-watch');
  fresh.unlockLore('clue-lamp-echo');
  fresh.unlockLore('clue-campfire-whisper');
  fresh.unlockLore('clue-wall-script');
  fresh.unlockLore('clue-warden-pause');
  evaluateMysteries(fresh);

  const mid = mysteryProgress(fresh);
  assert.equal(mid.unlockedClues, 5);
  assert.equal(mid.unlockedMysteries, 1);

  const quiet = mid.threads.find(t => t.id === 'the-quiet-window');
  assert.equal(quiet.unlockedCount, 2);
  assert.equal(quiet.solved, false);
  assert.equal(quiet.nextClueId, 'clue-steady-hands');

  const walls = mid.threads.find(t => t.id === 'notes-between-walls');
  assert.equal(walls.unlockedCount, 3);
  assert.equal(walls.solved, true);
  assert.equal(walls.nextClueId, null);

  const allUnread = unreadMysteryIds(fresh, new Set());
  assert.equal(allUnread.length, 6); // 5 clues + 1 mystery
  assert.ok(allUnread.includes('mystery-notes-between-walls'));

  const partiallySeen = unreadMysteryIds(fresh, new Set(['clue-night-watch', 'clue-lamp-echo', 'mystery-notes-between-walls']));
  assert.deepEqual(partiallySeen, ['clue-campfire-whisper', 'clue-wall-script', 'clue-warden-pause']);
});

test('normalizeMysteryId resolves prefixed evaluateMysteries IDs against MYSTERY_COPY without double-prefixing', async () => {
  const { MYSTERY_COPY } = await loadMysteryCatalog();
  const pet = new Pet();
  pet.careStreak = { days: 3, lastDay: '2026-12-22', best: 3 };
  pet.lullabiesSung = 1;
  const { newMysteries } = evaluateMysteries(pet, { phase: 'NIGHT' });
  assert.deepEqual(newMysteries, ['mystery-the-quiet-window']);

  const bareId = normalizeMysteryId(newMysteries[0]);
  assert.equal(bareId, 'the-quiet-window');
  assert.ok(MYSTERY_COPY[bareId], 'normalized mystery ID must match MYSTERY_COPY key');
  assert.equal(`mystery-${normalizeMysteryId(bareId)}`, 'mystery-the-quiet-window');
});
