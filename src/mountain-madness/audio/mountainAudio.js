/* ============================================================================
   MOUNTAIN MADNESS — PLAYFUL MONUMENT-VALLEY × SMOOTH-MOVES WEB AUDIO
   Warm marimba hops, crisp card flips, auto-reshuffle riffles, comical
   trapdoor drop whistles, mine-shaft chimes, swap sparkles & victory fanfare.
   ============================================================================ */

class MountainAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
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

  setMuted(m) {
    this.muted = Boolean(m);
  }

  /** Unlock iOS Safari / mobile Web Audio cleanly on first user tap */
  unlock() {
    this.ensure();
  }

  playTone(freq, delay = 0, dur = 0.16, type = 'sine', gain = 0.09, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** Cute marimba circle hop pitch-shifted slightly with altitude! */
  playHop(tileIndex = 0) {
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99];
    const base = scale[tileIndex % scale.length];
    this.playTone(base, 0, 0.14, 'triangle', 0.08, base * 1.06);
  }

  /** Crisp card pull from stack */
  playCardFlip() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  /** Playful card riffle when deck auto-reshuffles */
  playShuffle() {
    for (let i = 0; i < 6; i += 1) {
      this.playTone(340 + i * 55, i * 0.045, 0.06, 'triangle', 0.045);
    }
  }

  /** Cheeky trapdoor open + whistling tumble fall! */
  playTrapdoorFall() {
    this.playTone(740, 0, 0.45, 'sine', 0.09, 175);
    this.playTone(135, 0.44, 0.18, 'triangle', 0.13, 55);
  }

  /** Springy wooden catapult launch UP the mountain! */
  playCatapult() {
    this.playTone(185, 0, 0.14, 'triangle', 0.12, 420);
    this.playTone(320, 0.08, 0.42, 'sine', 0.095, 960);
  }

  /** Soft slippery rain slide back 1 circle */
  playRainSlip() {
    this.playTone(510, 0, 0.22, 'sine', 0.065, 290);
  }

  /** Cozy mine-shaft tunnel echo (rising for shortcut up, descending for drop!) */
  playMineTunnel(goingUp = true) {
    const notes = goingUp ? [392, 493.88, 587.33, 783.99] : [587.33, 493.88, 392, 293.66];
    notes.forEach((f, idx) => this.playTone(f, idx * 0.085, 0.22, 'sine', 0.075));
  }

  /** Sparkly Switch Places chime */
  playSwitch() {
    [523.25, 659.25, 783.99, 659.25, 1046.5].forEach((f, idx) =>
      this.playTone(f, idx * 0.065, 0.18, 'triangle', 0.075)
    );
  }

  /** Secret pocket tuck soft pop */
  playPocket() {
    this.playTone(460, 0, 0.09, 'sine', 0.065, 680);
  }

  /** Warm/cold relic radar pulse inside the 3D Castle Throne Room */
  playRelicPulse(warmth01 = 0.5) {
    const freq = 340 + warmth01 * 560;
    this.playTone(freq, 0, 0.16, 'sine', 0.06 + warmth01 * 0.04);
  }

  /** Radiant summit victory harp fanfare */
  playVictory() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) =>
      this.playTone(f, idx * 0.09, 0.55, 'triangle', 0.095)
    );
  }
}

export const mountainAudio = new MountainAudioEngine();
