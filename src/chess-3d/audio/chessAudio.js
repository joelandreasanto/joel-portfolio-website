/* ============================================================================
   3D CHESS — SYNTHESIZED STONE & CLASH WEB AUDIO ENGINE
   Heavy marble stone slide, blade/staff swoosh, Wizard's-Chess stone shatter
   crunch, bouncing rubble clatter, check chime, and checkmate chord.
   ============================================================================ */

class ChessSoundEngine {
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

  /** Heavy marble statue sliding & settling onto stone board. */
  playMove() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 1.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.28);
    og.gain.setValueAtTime(0.0001, now + 0.14);
    og.gain.exponentialRampToValueAtTime(0.14, now + 0.155);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now + 0.14);
    osc.stop(now + 0.32);
  }

  /** Crisp metallic/air whoosh right as the attacker swings its weapon. */
  playSwing() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      const env = Math.sin((i / len) * Math.PI);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.14);
    bp.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  /** Dramatic stone statue shatter + metallic clang + cascading marble rubble! */
  playShatter() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep sub-impact thud
    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'triangle';
    boom.frequency.setValueAtTime(150, now);
    boom.frequency.exponentialRampToValueAtTime(32, now + 0.36);
    bg.gain.setValueAtTime(0.25, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    boom.connect(bg);
    bg.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.4);

    // Metallic blade/armor ring on strike
    const clang = ctx.createOscillator();
    const clg = ctx.createGain();
    clang.type = 'sine';
    clang.frequency.setValueAtTime(1180, now);
    clang.frequency.exponentialRampToValueAtTime(640, now + 0.24);
    clg.gain.setValueAtTime(0.08, now);
    clg.gain.exponentialRampToValueAtTime(0.0005, now + 0.26);
    clang.connect(clg);
    clg.connect(ctx.destination);
    clang.start(now);
    clang.stop(now + 0.28);

    // Stone crack explosion
    const len = Math.floor(ctx.sampleRate * 0.46);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.7);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1600, now);
    hp.frequency.exponentialRampToValueAtTime(480, now + 0.44);
    hp.Q.value = 0.75;

    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.2, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    src.connect(hp);
    hp.connect(cg);
    cg.connect(ctx.destination);
    src.start(now);

    // Cascading bouncing marble chips
    [0.14, 0.22, 0.31, 0.42, 0.54, 0.67].forEach((delay, idx) => {
      const chip = ctx.createOscillator();
      const chg = ctx.createGain();
      chip.type = 'triangle';
      chip.frequency.setValueAtTime(490 + (idx % 3) * 210, now + delay);
      chip.frequency.exponentialRampToValueAtTime(170, now + delay + 0.055);
      chg.gain.setValueAtTime(0.06 / (1 + idx * 0.24), now + delay);
      chg.gain.exponentialRampToValueAtTime(0.0005, now + delay + 0.065);
      chip.connect(chg);
      chg.connect(ctx.destination);
      chip.start(now + delay);
      chip.stop(now + delay + 0.075);
    });
  }

  playCheck() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.09, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.3);
    });
  }

  playVictory() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      g.gain.setValueAtTime(0.09, now + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.55);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.6);
    });
  }
}

export const chessAudio = new ChessSoundEngine();
