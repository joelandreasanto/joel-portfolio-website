/* ============================================================================
   CHRISTMAS GIFT — SYNTHESIZED PARISIAN MUSIC-BOX & SPARKLE WEB AUDIO
   - Zero external audio files
   - Celesta riddle chimes, ribbon-unwrap harp sweep, Eiffel sparkle glockenspiel,
     and a calm, toggleable 3/4 Parisian music-box waltz
   ============================================================================ */

class ChristmasGiftAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.waltzTimer = null;
    this.waltzStep = 0;
  }

  ensure() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  unlock() {
    this.ensure();
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.muted) this.stopWaltz();
  }

  playBell(freq, delay = 0, dur = 1.1, gain = 0.065, type = 'sine') {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const g = ctx.createGain();
    const gHarm = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 2, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0003, t + dur);

    gHarm.gain.setValueAtTime(0.0001, t);
    gHarm.gain.exponentialRampToValueAtTime(gain * 0.24, t + 0.012);
    gHarm.gain.exponentialRampToValueAtTime(0.0002, t + dur * 0.55);

    osc.connect(g);
    harm.connect(gHarm);
    g.connect(ctx.destination);
    gHarm.connect(ctx.destination);

    osc.start(t);
    harm.start(t);
    osc.stop(t + dur + 0.04);
    harm.stop(t + dur + 0.04);
  }

  /** Warm chime when a riddle is solved */
  playRiddleSolved(stepIndex = 0) {
    const chords = [
      [523.25, 659.25, 783.99],
      [587.33, 739.99, 880.0],
      [659.25, 783.99, 987.77, 1318.5],
    ];
    const notes = chords[Math.min(stepIndex, chords.length - 1)];
    notes.forEach((f, idx) => this.playBell(f, idx * 0.09, 1.0, 0.065));
  }

  /** Gentle soft nudge on wrong guess */
  playWrongGuess() {
    this.playBell(311.13, 0, 0.25, 0.04, 'triangle');
    this.playBell(277.18, 0.11, 0.32, 0.038, 'triangle');
  }

  /** Magical harp sweep when unwrapping the 3D Christmas present */
  playGiftUnwrap() {
    const arp = [392.0, 493.88, 587.33, 739.99, 783.99, 987.77, 1174.66, 1567.98];
    arp.forEach((f, idx) => this.playBell(f, idx * 0.075, 1.4, 0.06));
  }

  /** Twinkling high celesta shimmer for the Eiffel Tower sparkle show */
  playSparkleBurst() {
    const highs = [1567.98, 1760.0, 1975.53, 2093.0, 2349.32, 2637.02];
    for (let i = 0; i < 10; i += 1) {
      const f = highs[(i * 7 + 3) % highs.length];
      this.playBell(f, i * 0.11, 0.75, 0.028);
    }
  }

  /** Heartfelt warm chord when accepting the red & white roses */
  playRosesReveal() {
    const notes = [392.0, 493.88, 587.33, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((f, idx) => this.playBell(f, idx * 0.11, 2.2, 0.055));
  }

  /** Calm 3/4 Parisian music-box waltz in G major (gentle & toggleable) */
  startWaltz() {
    if (this.muted || this.waltzTimer) return;
    // Soft waltz phrase: [melodyFreq, bassFreq] per 3/4 beat
    const phrase = [
      [783.99, 196.0], [987.77, 293.66], [1174.66, 293.66],
      [1046.5, 261.63], [987.77, 329.63], [880.0, 329.63],
      [783.99, 246.94], [659.25, 293.66], [783.99, 293.66],
      [880.0, 220.0], [null, 293.66], [739.99, 293.66],
      [783.99, 196.0], [1174.66, 293.66], [987.77, 293.66],
      [880.0, 261.63], [783.99, 329.63], [659.25, 329.63],
      [739.99, 293.66], [880.0, 220.0], [987.77, 293.66],
      [783.99, 196.0], [null, 293.66], [null, 293.66],
    ];
    this.waltzStep = 0;
    const tick = () => {
      if (this.muted) {
        this.stopWaltz();
        return;
      }
      const [mel, bass] = phrase[this.waltzStep % phrase.length];
      if (bass) this.playBell(bass, 0, 0.85, 0.018, 'sine');
      if (mel) this.playBell(mel, 0.01, 1.05, 0.024, 'sine');
      this.waltzStep += 1;
    };
    tick();
    this.waltzTimer = setInterval(tick, 620);
  }

  stopWaltz() {
    if (this.waltzTimer) {
      clearInterval(this.waltzTimer);
      this.waltzTimer = null;
    }
  }
}

export const giftAudio = new ChristmasGiftAudio();
