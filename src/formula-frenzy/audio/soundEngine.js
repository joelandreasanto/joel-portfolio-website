/* ============================================================================
   FORMULA FRENZY — CALM PROCEDURAL MOTORSPORT WEB AUDIO ENGINE
   Zero external audio files. Crisp board-game foley + refined race-car
   throttle blip / shift purr when cars step between track sections.
   ============================================================================ */

class FormulaSoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rainGain = null;
    this.rainNode = null;
  }

  ensureContext() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    }
  }

  tone(freq, duration, { type = 'sine', gain = 0.08, slideTo = null, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStartBeep() {
    this.tone(440, 0.14, { type: 'triangle', gain: 0.09 });
  }

  playLightsOut() {
    this.tone(660, 0.18, { type: 'triangle', gain: 0.1 });
    this.tone(880, 0.28, { type: 'sine', gain: 0.08, delay: 0.04 });
  }

  playDiceRoll() {
    [0, 0.09, 0.19, 0.31, 0.45].forEach((d, i) => {
      this.tone(240 + (i % 3) * 75, 0.045, { type: 'triangle', gain: 0.055, slideTo: 140, delay: d });
    });
  }

  /**
   * Refined race-car throttle blip & smooth shift purr per track section step.
   */
  playCarStep() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm low-mid engine fundamental + filtered harmonic rev blip
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(92, now);
    osc1.frequency.exponentialRampToValueAtTime(168, now + 0.11);
    osc1.frequency.exponentialRampToValueAtTime(118, now + 0.24);

    osc2.frequency.setValueAtTime(184, now);
    osc2.frequency.exponentialRampToValueAtTime(336, now + 0.11);
    osc2.frequency.exponentialRampToValueAtTime(220, now + 0.24);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(760, now + 0.11);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.24);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.065, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.28);
    osc2.stop(now + 0.28);
  }

  playAcquire() {
    this.tone(523.25, 0.14, { type: 'triangle', gain: 0.075 });
    this.tone(659.25, 0.2, { type: 'triangle', gain: 0.075, delay: 0.09 });
  }

  playCard() {
    this.tone(360, 0.08, { type: 'sine', gain: 0.055, slideTo: 480 });
  }

  playPenalty() {
    this.tone(220, 0.18, { type: 'sawtooth', gain: 0.045, slideTo: 155 });
  }

  playBid() {
    this.tone(587, 0.08, { type: 'triangle', gain: 0.065, slideTo: 698 });
  }

  playAuctionTick() {
    this.tone(880, 0.04, { type: 'sine', gain: 0.04 });
  }

  playAuctionSold() {
    this.tone(523.25, 0.12, { type: 'triangle', gain: 0.08 });
    this.tone(659.25, 0.12, { type: 'triangle', gain: 0.08, delay: 0.08 });
    this.tone(783.99, 0.24, { type: 'triangle', gain: 0.09, delay: 0.16 });
  }

  setRainAmbience(active) {
    if (this.muted) active = false;
    if (!active) {
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.rainNode) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.rainNode = src;
      this.rainGain = gain;
    }

    this.rainGain.gain.setTargetAtTime(0.022, ctx.currentTime, 0.6);
  }
}

export const soundEngine = new FormulaSoundEngine();
