import { signalReply } from './finds.js';

export const SILL_NOTES = Object.freeze(['Low', 'Mid', 'High']);
export const SILL_FREQS = Object.freeze([392, 523, 659]);

// Pure state machine for the multi-tone sill call-and-response memory game.
// Supports arbitrary sequence lengths (2..6+ notes) with strict phase locking
// so playback and retry timers can never race with or drop accepted notes.
export function createSillSession({
  call = [],
  answer = [],
  cue = 'Echo the chirps',
  notes = SILL_NOTES,
  leadMs = 280,
  onMs = 360,
  gapMs = 170
}) {
  let phase = 'calling'; // 'calling' | 'input' | 'retry_wait' | 'matched'
  let input = [];
  let misses = 0;

  const progress = () => answer.map((_, i) => (i < input.length ? '●' : '○')).join(' ');

  const hint = () => {
    if (misses < 2 || !answer.length) return '';
    const shown = misses === 2 ? 1 : Math.ceil(answer.length / 2);
    return ' · It begins ' + answer.slice(0, shown).map(n => notes[n]).join(', ') + '…';
  };

  function statusText() {
    if (phase === 'calling') return `${cue} · Listen… (${call.length} notes)`;
    if (phase === 'retry_wait') return 'A head tilt. Listen again…';
    if (phase === 'matched') return `${cue} · ${progress()}`;
    return `${cue} · Your turn ${progress()}${hint()}`;
  }

  function beginCalling() {
    if (phase === 'matched') return;
    phase = 'calling';
    input = [];
  }

  function beginInput() {
    if (phase === 'matched') return;
    phase = 'input';
    input = [];
  }

  function press(noteIndex) {
    if (phase !== 'input') {
      return { status: 'ignored', phase, input: [...input], misses, text: statusText() };
    }
    const nextInput = [...input, noteIndex];
    const reply = signalReply(answer, nextInput);
    if (reply === 'matched') {
      input = nextInput;
      phase = 'matched';
      return { status: 'matched', phase, input: [...input], misses, text: statusText() };
    }
    if (reply === 'retry') {
      misses += 1;
      input = [];
      phase = 'retry_wait';
      return { status: 'retry', phase, input: [], misses, text: statusText() };
    }
    input = nextInput;
    return { status: 'accepted', phase, input: [...input], misses, text: statusText() };
  }

  // Deterministic playback schedule with an explicit off-gap after every note
  // so consecutive identical tones always blink off and back on visibly.
  function playbackSchedule() {
    const events = [];
    const stride = onMs + gapMs;
    for (let i = 0; i < call.length; i++) {
      const start = leadMs + i * stride;
      events.push({ type: 'on', note: call[i], index: i, at: start });
      events.push({ type: 'off', note: call[i], index: i, at: start + onMs });
    }
    const readyAt = leadMs + Math.max(0, call.length) * stride;
    events.push({ type: 'ready', at: readyAt });
    return events;
  }

  return {
    get phase() { return phase; },
    get input() { return [...input]; },
    get misses() { return misses; },
    call: [...call],
    answer: [...answer],
    cue,
    progress,
    hint,
    statusText,
    beginCalling,
    beginInput,
    press,
    playbackSchedule
  };
}
