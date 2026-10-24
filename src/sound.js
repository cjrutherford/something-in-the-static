// Web Audio API 8-bit synthesizer for retro sound effects & ambient soundtrack
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmPatternIndex = 0;
    this.hapticsEnabled = true;

    // Gentle retro pentatonic and diatonic chord progression arpeggios
    this.bgmTracks = [
      // Track 0: Cyber Meadow (Aetheria Dawn) - gentle floating arpeggios
      [
        261.63, 329.63, 392.00, 523.25, 659.25, 523.25, 392.00, 329.63,
        220.00, 261.63, 329.63, 440.00, 523.25, 440.00, 329.63, 261.63,
        174.61, 220.00, 261.63, 349.23, 440.00, 349.23, 261.63, 220.00,
        196.00, 246.94, 293.66, 392.00, 493.88, 392.00, 293.66, 246.94
      ],
      // Track 1: Starlit Sanctuary (Lo-Fi Starlight) - mystical pentatonic lullaby
      [
        329.63, 392.00, 493.88, 659.25, 493.88, 392.00,
        293.66, 369.99, 440.00, 587.33, 440.00, 369.99,
        261.63, 329.63, 392.00, 523.25, 392.00, 329.63,
        246.94, 293.66, 369.99, 493.88, 369.99, 293.66
      ],
      // Track 2: Primordial Bitstream (Fast Ambient Pulse)
      [
        440.00, 523.25, 659.25, 880.00, 659.25, 523.25,
        349.23, 440.00, 523.25, 698.46, 523.25, 440.00,
        392.00, 493.88, 587.33, 783.99, 587.33, 493.88,
        329.63, 392.00, 493.88, 659.25, 493.88, 392.00
      ]
    ];
  }

  hasAudioSupport() {
    return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  }

  init() {
    if (!this.hasAudioSupport()) return;
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Tactile Mobile Haptics Integration
  hapticPulse(pattern = 12) {
    if (!this.hapticsEnabled || typeof window === 'undefined') return;
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch (_) {
      // Ignore vibration errors if rejected or unsupported
    }
  }

  // Tactile Mechanical Micro-Switch Click Sound (for buttons A, B, C & UI actions)
  switchClick(variant = 'light') {
    if (this.muted) {
      this.hapticPulse(8);
      return;
    }
    this.init();
    if (!this.ctx) {
      this.hapticPulse(8);
      return;
    }

    try {
      const now = this.ctx.currentTime;
      const oscHigh = this.ctx.createOscillator();
      const oscLow = this.ctx.createOscillator();
      const gainHigh = this.ctx.createGain();
      const gainLow = this.ctx.createGain();
      const masterGain = this.ctx.createGain();

      const baseFreq = variant === 'heavy' ? 1800 : (variant === 'soft' ? 1200 : 1500);
      oscHigh.type = 'triangle';
      oscHigh.frequency.setValueAtTime(baseFreq, now);
      oscHigh.frequency.exponentialRampToValueAtTime(350, now + 0.012);

      gainHigh.gain.setValueAtTime(0.04, now);
      gainHigh.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

      oscLow.type = 'sine';
      oscLow.frequency.setValueAtTime(140, now);
      oscLow.frequency.exponentialRampToValueAtTime(45, now + 0.02);

      gainLow.gain.setValueAtTime(0.06, now);
      gainLow.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

      oscHigh.connect(gainHigh);
      gainHigh.connect(masterGain);

      oscLow.connect(gainLow);
      gainLow.connect(masterGain);

      masterGain.connect(this.ctx.destination);

      oscHigh.start(now);
      oscHigh.stop(now + 0.015);
      oscLow.start(now);
      oscLow.stop(now + 0.025);

      this.hapticPulse(12);
    } catch (e) {
      console.warn('SwitchClick audio error', e);
      this.hapticPulse(12);
    }
  }

  // Tactile Rotary Wheel / Cursor Scroll Sound
  wheelScroll(direction = 1) {
    if (this.muted) {
      this.hapticPulse(5);
      return;
    }
    this.init();
    if (!this.ctx) {
      this.hapticPulse(5);
      return;
    }

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      const startFreq = direction > 0 ? 820 : 980;
      const endFreq = direction > 0 ? 980 : 820;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.linearRampToValueAtTime(endFreq, now + 0.016);

      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.018);

      this.hapticPulse(6);
    } catch (e) {
      console.warn('WheelScroll audio error', e);
      this.hapticPulse(6);
    }
  }

  beep(freq = 880, duration = 0.08, type = 'square') {
    if (this.muted || !this.hasAudioSupport()) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio error', e);
    }
  }

  click() {
    this.switchClick('light');
    this.beep(900, 0.03, 'triangle');
  }

  select() {
    this.switchClick('heavy');
    this.beep(1200, 0.06, 'square');
    this.hapticPulse(15);
  }

  cancel() {
    this.switchClick('soft');
    this.beep(320, 0.1, 'sawtooth');
    this.hapticPulse([10, 30, 10]);
  }

  eat() {
    if (!this.hasAudioSupport()) return;
    this.beep(600, 0.05);
    this.hapticPulse(10);
    setTimeout(() => {
      this.beep(750, 0.06);
      this.hapticPulse(10);
    }, 80);
    setTimeout(() => {
      this.beep(900, 0.08);
      this.hapticPulse(15);
    }, 160);
  }

  poopClean() {
    if (!this.hasAudioSupport()) return;
    this.beep(520, 0.05);
    this.hapticPulse(12);
    setTimeout(() => {
      this.beep(660, 0.05);
      this.hapticPulse(12);
    }, 70);
    setTimeout(() => {
      this.beep(880, 0.08);
      this.hapticPulse(20);
    }, 140);
  }

  trainingHit() {
    if (!this.hasAudioSupport()) return;
    this.beep(300, 0.05, 'sawtooth');
    this.hapticPulse(15);
    setTimeout(() => {
      this.beep(450, 0.08, 'sawtooth');
      this.hapticPulse(25);
    }, 60);
  }

  hit() {
    this.beep(180, 0.1, 'sawtooth');
    this.hapticPulse([20, 40, 30]);
  }

  damage() {
    this.hit();
  }

  specialAttack() {
    if (!this.hasAudioSupport()) return;
    [300, 420, 560, 720, 950].forEach((freq, idx) => {
      setTimeout(() => {
        this.beep(freq, 0.07, 'square');
        this.hapticPulse(10);
      }, idx * 50);
    });
  }

  victory() {
    if (!this.hasAudioSupport()) return;
    [523, 659, 784, 1046].forEach((freq, idx) => {
      setTimeout(() => {
        this.beep(freq, 0.12, 'square');
        this.hapticPulse(18);
      }, idx * 110);
    });
  }

  defeat() {
    if (!this.hasAudioSupport()) return;
    [600, 480, 360, 240].forEach((freq, idx) => {
      setTimeout(() => {
        this.beep(freq, 0.15, 'sawtooth');
        this.hapticPulse(22);
      }, idx * 130);
    });
  }

  evolve() {
    if (!this.hasAudioSupport()) return;
    const freqs = [350, 440, 523, 659, 784, 880, 1046, 1318];
    freqs.forEach((f, i) => {
      setTimeout(() => {
        this.beep(f, 0.1, 'square');
        this.hapticPulse(12);
      }, i * 80);
    });
  }

  callAlert() {
    if (!this.hasAudioSupport()) return;
    this.beep(1200, 0.1, 'square');
    this.hapticPulse([30, 50, 30]);
    setTimeout(() => {
      this.beep(1600, 0.12, 'square');
      this.hapticPulse(40);
    }, 120);
    setTimeout(() => {
      this.beep(1200, 0.1, 'square');
      this.hapticPulse([30, 50, 30]);
    }, 280);
    setTimeout(() => {
      this.beep(1600, 0.14, 'square');
      this.hapticPulse(50);
    }, 400);
  }

  // ==========================================
  // PROCEDURAL 8-BIT AMBIENT CHIPTUNE BGM
  // ==========================================

  playAmbientNote(freq, duration = 0.28, type = 'triangle', volume = 0.02) {
    if (this.muted || !this.bgmPlaying || !this.hasAudioSupport()) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);

      osc.connect(gain);
      gain.connect(filter);
      filter.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.05);
    } catch (e) {
      console.warn('Ambient note error', e);
    }
  }

  startBGM(trackIndex = null) {
    if (!this.hasAudioSupport()) return;
    if (trackIndex !== null) {
      this.bgmPatternIndex = trackIndex % this.bgmTracks.length;
      this.bgmStep = 0;
    }
    if (this.bgmPlaying) return;

    this.init();
    this.bgmPlaying = true;
    this._scheduleBgmTick();
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  toggleBGM() {
    if (this.bgmPlaying) {
      this.stopBGM();
      return false;
    } else {
      this.startBGM();
      return true;
    }
  }

  cycleBGMTrack() {
    this.bgmPatternIndex = (this.bgmPatternIndex + 1) % this.bgmTracks.length;
    this.bgmStep = 0;
    return this.bgmPatternIndex;
  }

  _scheduleBgmTick() {
    if (!this.bgmPlaying) return;

    const track = this.bgmTracks[this.bgmPatternIndex];
    const freq = track[this.bgmStep % track.length];

    const isBassAccent = (this.bgmStep % 4 === 0);
    const waveType = isBassAccent ? 'sine' : 'triangle';
    const duration = isBassAccent ? 0.35 : 0.22;
    const noteFreq = isBassAccent ? freq * 0.5 : freq;
    const vol = isBassAccent ? 0.024 : 0.016;

    this.playAmbientNote(noteFreq, duration, waveType, vol);

    this.bgmStep = (this.bgmStep + 1) % track.length;

    const stepInterval = 240;
    this.bgmTimer = setTimeout(() => {
      this._scheduleBgmTick();
    }, stepInterval);
  }
}

export const sound = new SoundFX();
