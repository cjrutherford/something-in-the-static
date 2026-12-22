import test from 'node:test';
import assert from 'node:assert/strict';

import { createSillSession } from '../src/sill_session.js';
import { Pet } from '../src/pet.js';
import { bringHome, duet, signalFor, FIND_DELAY } from '../src/finds.js';

test('createSillSession registers every note across 3-, 4-, 5-, and 6-note call-and-response sequences', () => {
  for (const answer of [
    [0, 2, 0],
    [1, 2, 1, 0],
    [1, 2, 1, 0, 2],
    [0, 2, 2, 0, 1, 2]
  ]) {
    const s = createSillSession({ call: answer, answer, cue: 'Echo the chirps' });
    assert.equal(s.phase, 'calling');
    // Taps during calling must be ignored, not queued into input.
    assert.equal(s.press(answer[0]).status, 'ignored');

    s.beginInput();
    assert.equal(s.phase, 'input');
    for (let i = 0; i < answer.length - 1; i++) {
      const r = s.press(answer[i]);
      assert.equal(r.status, 'accepted', `note ${i + 1} of ${answer.length} must register`);
      assert.equal(s.input.length, i + 1);
      assert.equal(s.phase, 'input');
    }
    const last = s.press(answer[answer.length - 1]);
    assert.equal(last.status, 'matched', `final note ${answer.length} must complete the round`);
    assert.equal(s.phase, 'matched');
    // Extra taps after match are safely ignored.
    assert.equal(s.press(0).status, 'ignored');
  }
});

test('retry locks input during retry_wait so premature taps cannot be accepted and wiped mid-sequence', () => {
  const answer = [0, 1, 2, 0];
  const s = createSillSession({ call: answer, answer, cue: 'Echo the chirps' });
  s.beginInput();

  // Accept two notes, then miss the third.
  assert.equal(s.press(0).status, 'accepted');
  assert.equal(s.press(1).status, 'accepted');
  const miss = s.press(1);
  assert.equal(miss.status, 'retry');
  assert.equal(s.phase, 'retry_wait');
  assert.equal(s.input.length, 0);

  // Taps during retry_wait MUST be ignored (this used to accept 2 notes then wipe on replay!).
  assert.equal(s.press(0).status, 'ignored');
  assert.equal(s.press(1).status, 'ignored');
  assert.equal(s.input.length, 0);

  // After replay finishes, all 4 notes register cleanly.
  s.beginCalling();
  assert.equal(s.phase, 'calling');
  s.beginInput();
  assert.equal(s.press(0).status, 'accepted');
  assert.equal(s.press(1).status, 'accepted');
  assert.equal(s.press(2).status, 'accepted');
  assert.equal(s.press(0).status, 'matched');
});

test('playback schedule inserts an off-gap between every note so repeated tones blink distinctly', () => {
  const s = createSillSession({ call: [1, 1, 2, 2], answer: [1, 1, 2, 2], cue: 'Echo the chirps' });
  const events = s.playbackSchedule();
  // Each note has an explicit 'on' and 'off' beat before the next note starts, followed by 'ready'.
  const onEvents = events.filter(e => e.type === 'on');
  const offEvents = events.filter(e => e.type === 'off');
  const ready = events.at(-1);
  assert.equal(onEvents.length, 4);
  assert.equal(offEvents.length, 4);
  assert.equal(ready.type, 'ready');
  for (let i = 0; i < 4; i++) {
    assert.ok(offEvents[i].at > onEvents[i].at, 'off beat must follow on beat');
    if (i < 3) {
      assert.ok(onEvents[i + 1].at > offEvents[i].at, 'next note must start strictly after previous note turns off');
    }
  }
  assert.ok(ready.at >= offEvents[3].at);
});

test('hints escalate after 2 and 3 misses without ever writing out the full answer on round start', () => {
  const answer = [2, 0, 1, 2];
  const s = createSillSession({ call: answer, answer, cue: 'Echo the chirps' });
  s.beginInput();
  assert.equal(/Low|Mid|High/.test(s.statusText()), false);

  s.press(0); // miss 1
  s.beginCalling(); s.beginInput();
  assert.equal(/Low|Mid|High/.test(s.statusText()), false);

  s.press(0); // miss 2 -> shows first note hint
  s.beginCalling(); s.beginInput();
  assert.match(s.statusText(), /It begins High…/);

  s.press(0); // miss 3 -> shows half of answer
  s.beginCalling(); s.beginInput();
  assert.match(s.statusText(), /It begins High, Low…/);
});

test('Baby I stays 2 notes on first find and grows to 3 notes on subsequent rounds while higher stages reach 3-5 notes', () => {
  const pet = new Pet(null, 'egg_solar');
  pet.speciesId = 'puffil';
  bringHome(pet, FIND_DELAY);
  assert.equal(signalFor(pet).length, 2, 'first Baby I round stays a gentle 2-note intro');

  pet.sill.rounds = 1;
  assert.equal(signalFor(pet).length, 3, 'repeat Baby I rounds unlock 3-note call and response');

  pet.speciesId = 'pyrodrake';
  pet.sill.rounds = 0;
  assert.equal(duet(pet).answer.length, 4);

  pet.speciesId = 'ignisrex';
  pet.sill.rounds = 2;
  assert.equal(duet(pet).answer.length, 5);
});
