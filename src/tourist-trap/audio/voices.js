/* ============================================================================
   TOURIST TRAP — AMBIENT VOICES
   The little creatures and people of the soundscapes, synthesized at the
   moment they sound: birds, gulls, frogs, cicadas, pigeons, far-off chatter,
   café cups, a rolling suitcase in the terminal, and (Patch 3) a far church
   bell and the terminal's soft announcement chime. Patch 4A adds the street
   (cars passing, horns, a tuk-tuk putter), the temple (a gong, wind
   chimes) and the sea (a breaking wave). Each takes the audio graph, an
   output node and a start time on the audio clock.
   ============================================================================ */

import { chain, filter, noise, panner, startNoise } from './audioEngine.js';

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function blip(a, out, t, { freq, to = null, glide = 0.05, attack = 0.005, hold = 0, decay = 0.05, peak = 0.05, type = 'sine', vibrato = 0, vibratoRate = 28 }) {
  const o = a.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + glide);
  const top = Math.max(0.0002, peak);
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(top, t + attack);
  if (hold) g.gain.setValueAtTime(top, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + decay);
  chain(o, g, out);
  const end = t + attack + hold + decay + 0.03;
  if (vibrato) {
    const lfo = a.ctx.createOscillator();
    lfo.frequency.value = vibratoRate;
    const depth = a.ctx.createGain();
    depth.gain.value = vibrato;
    chain(lfo, depth, o.frequency);
    lfo.start(t);
    lfo.stop(end);
  }
  o.start(t);
  o.stop(end);
}

function placed(a, out, spread = 0.8) {
  const p = panner(a, rand(-spread, spread));
  p.connect(out);
  return p;
}

/* --------------------------------------------------------------- birds */

const BIRDS = {
  chirps(a, out, t, level) {
    const f0 = rand(2600, 3800);
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i += 1) {
      blip(a, out, t + i * rand(0.06, 0.09), { freq: f0, to: f0 * rand(1.25, 1.5), glide: 0.035, attack: 0.004, decay: 0.04, peak: 0.05 * level });
    }
    return n * 0.08;
  },
  whistle(a, out, t, level) {
    const f = rand(1700, 2500);
    blip(a, out, t, { freq: f, attack: 0.02, hold: 0.12, decay: 0.06, peak: 0.04 * level, vibrato: f * 0.012 });
    blip(a, out, t + 0.22, { freq: f * 0.84, to: f * 0.8, glide: 0.2, attack: 0.02, hold: 0.16, decay: 0.08, peak: 0.035 * level, vibrato: f * 0.012 });
    return 0.5;
  },
  trill(a, out, t, level) {
    const f = rand(3600, 4600);
    const n = 7 + Math.floor(Math.random() * 6);
    for (let i = 0; i < n; i += 1) {
      blip(a, out, t + i * 0.038, { freq: f * (1 - i * 0.012), attack: 0.003, decay: 0.026, peak: 0.03 * level });
    }
    return n * 0.04;
  },
  coo(a, out, t, level) {
    const lp = filter(a, 'lowpass', 900, 0.7);
    lp.connect(out);
    const f = rand(440, 560);
    [[0, 0.32], [0.48, 0.16], [0.7, 0.16]].forEach(([at, len]) => {
      blip(a, lp, t + at, { freq: f, to: f * 0.92, glide: len, attack: 0.05, hold: len * 0.4, decay: len * 0.6, peak: 0.06 * level });
    });
    return 1;
  },
};

/** A songbird call (species picked at random from `kinds`). */
export function bird(a, out, t, { kinds = ['chirps', 'whistle', 'trill'], level = 1 } = {}) {
  return BIRDS[pick(kinds)](a, placed(a, out), t, level);
}

/** Two or three seagull cries over the water. */
export function gull(a, out, t, { level = 1 } = {}) {
  const p = placed(a, out, 0.9);
  const lp = filter(a, 'lowpass', 3200, 0.7);
  lp.connect(p);
  const n = 2 + Math.floor(Math.random() * 2);
  const f = rand(1200, 1450);
  for (let i = 0; i < n; i += 1) {
    const at = t + i * rand(0.32, 0.42);
    blip(a, lp, at, { freq: f, to: f * 1.45, glide: 0.06, attack: 0.02, hold: 0.05, decay: 0.22, peak: 0.05 * level, vibrato: 40, vibratoRate: 22, type: 'triangle' });
  }
  return n * 0.4;
}

/** A frog's double croak in the night. */
export function frog(a, out, t, { level = 1 } = {}) {
  const p = placed(a, out, 0.7);
  const bp = filter(a, 'bandpass', rand(550, 800), 3);
  bp.connect(p);
  const f = rand(120, 170);
  for (let i = 0; i < 2; i += 1) {
    blip(a, bp, t + i * 0.09, { type: 'square', freq: f, to: f * 0.9, glide: 0.05, attack: 0.008, hold: 0.02, decay: 0.04, peak: 0.12 * level });
  }
  return 0.25;
}

/** A cicada buzz swelling in the heat and dying away. */
export function cicada(a, out, t, { level = 1 } = {}) {
  const length = rand(3.5, 7);
  const src = noise(a, 'white');
  const bp = filter(a, 'bandpass', rand(5600, 7200), 7);
  const am = a.ctx.createGain();
  am.gain.value = 0.5;
  const lfo = a.ctx.createOscillator();
  lfo.type = 'square';
  lfo.frequency.value = rand(38, 52);
  const depth = a.ctx.createGain();
  depth.gain.value = 0.5;
  chain(lfo, depth, am.gain);
  const env = a.ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.06 * level, t + length * 0.35);
  env.gain.setValueAtTime(0.06 * level, t + length * 0.7);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  chain(src, bp, am, env, placed(a, out, 0.6));
  startNoise(src, t, length);
  lfo.start(t);
  lfo.stop(t + length + 0.05);
  return length;
}

/** Pigeons taking off from the plaza. */
export function pigeons(a, out, t, { level = 1 } = {}) {
  const src = noise(a, 'pink');
  const lp = filter(a, 'bandpass', 1400, 0.8);
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  const length = rand(0.7, 1.2);
  const rate = rand(13, 18);
  for (let k = 0; k < length * rate; k += 1) {
    const at = t + k / rate;
    const fall = 1 - k / (length * rate);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.16 * level * fall, at + 0.012);
    g.gain.linearRampToValueAtTime(0, at + 0.05);
  }
  chain(src, lp, g, placed(a, out, 0.8));
  startNoise(src, t, length + 0.1);
  return length;
}

/** A cup set down on a saucer at a café across the square. */
export function cafeClink(a, out, t, { level = 1 } = {}) {
  const p = placed(a, out, 0.9);
  const lp = filter(a, 'lowpass', 3800, 0.7);
  lp.connect(p);
  const f = rand(2300, 3100);
  blip(a, lp, t, { freq: f, attack: 0.001, decay: 0.22, peak: 0.018 * level });
  blip(a, lp, t, { freq: f * 2.7, attack: 0.001, decay: 0.08, peak: 0.008 * level });
  return 0.3;
}

/** A far church bell: one to three strikes of inharmonic partials, softened by distance. */
export function bell(a, out, t, { level = 1 } = {}) {
  const p = placed(a, out, 0.7);
  const lp = filter(a, 'lowpass', 2200, 0.6);
  lp.connect(p);
  const f = rand(330, 420);
  const strikes = 1 + Math.floor(Math.random() * 3);
  const gap = rand(2, 2.6);
  // Hum, prime, tierce, quint, nominal: the classic bell spectrum.
  const partials = [[0.5, 0.5, 4.2], [1, 1, 3.4], [1.19, 0.45, 2.6], [1.5, 0.3, 2], [2, 0.38, 1.6], [2.66, 0.12, 1.1]];
  for (let i = 0; i < strikes; i += 1) {
    for (const [k, amp, decay] of partials) {
      blip(a, lp, t + i * gap, { freq: f * k, attack: 0.004, decay, peak: 0.011 * amp * level });
    }
  }
  return strikes * gap + 2;
}

/** The terminal's soft three-note announcement chime (no announcement follows). */
export function chime(a, out, t, { level = 1 } = {}) {
  const p = placed(a, out, 0.2);
  const lp = filter(a, 'lowpass', 3000, 0.6);
  lp.connect(p);
  const root = 523.25; // C5
  [[0, 1.5], [0.42, 1.26], [0.84, 1]].forEach(([at, k]) => {
    blip(a, lp, t + at, { freq: root * k, attack: 0.01, decay: 1.4, peak: 0.016 * level, type: 'triangle' });
    blip(a, lp, t + at, { freq: root * k * 2, attack: 0.006, decay: 0.5, peak: 0.004 * level });
  });
  return 2.4;
}

/** A suitcase rolling across the terminal tiles, left to right or back. */
export function suitcase(a, out, t, { level = 1 } = {}) {
  const length = rand(2.2, 3.4);
  const src = noise(a, 'pink');
  const bp = filter(a, 'bandpass', rand(260, 360), 1.8);
  const am = a.ctx.createGain();
  am.gain.value = 0.6;
  const lfo = a.ctx.createOscillator();
  lfo.frequency.value = rand(14, 20);
  const depth = a.ctx.createGain();
  depth.gain.value = 0.4;
  chain(lfo, depth, am.gain);
  const env = a.ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.22 * level, t + length * 0.5);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  const p = panner(a, 0);
  const dir = Math.random() < 0.5 ? -1 : 1;
  if (p.pan) {
    p.pan.setValueAtTime(-0.8 * dir, t);
    p.pan.linearRampToValueAtTime(0.8 * dir, t + length);
  }
  chain(src, bp, am, env, p, out);
  startNoise(src, t, length);
  lfo.start(t);
  lfo.stop(t + length + 0.05);
  return length;
}

/* ------------------------------------------------------ street (4A) */

/** A car passing: engine rumble and tyre hiss panning across, rising and fading (a touch of Doppler). */
export function carPass(a, out, t, { level = 1 } = {}) {
  const length = rand(2.4, 3.8);
  const dir = Math.random() < 0.5 ? -1 : 1;
  const p = panner(a, 0);
  if (p.pan) {
    p.pan.setValueAtTime(-0.9 * dir, t);
    p.pan.linearRampToValueAtTime(0.9 * dir, t + length);
  }
  const env = a.ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.32 * level, t + length * 0.5);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  chain(env, p, out);
  // tyres on asphalt
  const hiss = noise(a, 'pink');
  const bp = filter(a, 'bandpass', 900, 0.8);
  bp.frequency.setValueAtTime(1300, t);
  bp.frequency.linearRampToValueAtTime(700, t + length);
  chain(hiss, bp, env);
  startNoise(hiss, t, length + 0.05);
  // engine
  const o = a.ctx.createOscillator();
  o.type = 'sawtooth';
  const f = rand(70, 105);
  o.frequency.setValueAtTime(f * 1.08, t);
  o.frequency.linearRampToValueAtTime(f * 0.9, t + length);
  const lp = filter(a, 'lowpass', 320, 0.8);
  const eg = a.ctx.createGain();
  eg.gain.value = 0.35;
  chain(o, lp, eg, env);
  o.start(t);
  o.stop(t + length + 0.05);
  return length * 0.6;
}

/** A car horn somewhere down the street: one or two short honks of two detuned square tones. */
export function horn(a, out, t, { level = 1 } = {}) {
  const p = placed(a, out, 0.8);
  const lp = filter(a, 'lowpass', 2400, 0.8);
  lp.connect(p);
  const base = pick([[350, 440], [400, 500], [310, 392]]);
  const honks = Math.random() < 0.55 ? 2 : 1;
  for (let i = 0; i < honks; i += 1) {
    const len = i === 0 && honks === 2 ? 0.14 : rand(0.25, 0.45);
    const at = t + i * 0.22;
    for (const f of base) blip(a, lp, at, { type: 'square', freq: f, attack: 0.008, hold: len, decay: 0.05, peak: 0.022 * level });
  }
  return honks * 0.5;
}

/** A tuk-tuk putting past: the quick two-stroke beat of a small engine and a little squeaky horn. */
export function tukTuk(a, out, t, { level = 1 } = {}) {
  const length = rand(2.2, 3.2);
  const dir = Math.random() < 0.5 ? -1 : 1;
  const p = panner(a, 0);
  if (p.pan) {
    p.pan.setValueAtTime(-0.8 * dir, t);
    p.pan.linearRampToValueAtTime(0.8 * dir, t + length);
  }
  const env = a.ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.3 * level, t + length * 0.45);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  chain(env, p, out);
  const src = noise(a, 'brown');
  const bp = filter(a, 'bandpass', 260, 1.4);
  const am = a.ctx.createGain();
  am.gain.value = 0;
  const lfo = a.ctx.createOscillator();
  lfo.type = 'square';
  lfo.frequency.setValueAtTime(rand(22, 28), t);
  lfo.frequency.linearRampToValueAtTime(rand(17, 21), t + length);
  const depth = a.ctx.createGain();
  depth.gain.value = 1;
  chain(lfo, depth, am.gain);
  chain(src, bp, am, env);
  startNoise(src, t, length + 0.05);
  lfo.start(t);
  lfo.stop(t + length + 0.05);
  if (Math.random() < 0.6) {
    const beep = t + length * rand(0.3, 0.5);
    for (let i = 0; i < 2; i += 1) blip(a, env, beep + i * 0.16, { type: 'square', freq: 620, to: 560, glide: 0.1, attack: 0.005, hold: 0.07, decay: 0.03, peak: 0.05 });
  }
  return length * 0.7;
}

/* ------------------------------------------------------ temple (4A) */

/** A temple gong: a low, slowly blooming metal tone with shimmering partials. */
export function gong(a, out, t, { level = 1 } = {}) {
  const p = placed(a, out, 0.5);
  const lp = filter(a, 'lowpass', 1800, 0.6);
  lp.connect(p);
  const f = rand(82, 110);
  const partials = [[1, 1, 6.5], [1.48, 0.55, 5], [2.03, 0.42, 4.2], [2.76, 0.3, 3.2], [3.6, 0.18, 2.4], [4.9, 0.08, 1.6]];
  for (const [k, amp, decay] of partials) {
    blip(a, lp, t, { freq: f * k * rand(0.995, 1.005), attack: 0.03 + k * 0.01, decay, peak: 0.03 * amp * level, vibrato: f * k * 0.003, vibratoRate: rand(3, 5) });
  }
  // the mallet
  const src = noise(a, 'brown');
  const bp = filter(a, 'lowpass', 400, 0.7);
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.25 * level, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  chain(src, bp, g, lp);
  startNoise(src, t, 0.15);
  return 7;
}

/** Wind chimes / a temple bell rope: a few bright, pure strikes in a pentatonic scale. */
export function templeChime(a, out, t, { level = 1 } = {}) {
  const p = placed(a, out, 0.7);
  const scale = [1, 1.125, 1.25, 1.5, 1.667, 2];
  const root = rand(880, 1040);
  const n = 3 + Math.floor(Math.random() * 4);
  let at = t;
  for (let i = 0; i < n; i += 1) {
    const f = root * pick(scale);
    blip(a, p, at, { freq: f, attack: 0.002, decay: rand(1.4, 2.2), peak: 0.016 * level });
    blip(a, p, at, { freq: f * 2.76, attack: 0.001, decay: 0.4, peak: 0.004 * level });
    at += rand(0.12, 0.45);
  }
  return at - t + 1.5;
}

/* --------------------------------------------------------- sea (4A) */

/** One wave rising, breaking and washing back over the sand. */
export function wave(a, out, t, { level = 1 } = {}) {
  const length = rand(5.5, 8);
  const src = noise(a, 'brown');
  // Patch 4C: darker, rounder breakers (the top used to open to 2.6 kHz and hiss).
  const lp = filter(a, 'lowpass', 400, 0.5);
  lp.frequency.setValueAtTime(320, t);
  lp.frequency.linearRampToValueAtTime(1350, t + length * 0.38);
  lp.frequency.exponentialRampToValueAtTime(420, t + length);
  const env = a.ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.3 * level, t + length * 0.35);
  env.gain.exponentialRampToValueAtTime(0.06 * level, t + length * 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  chain(src, lp, env, placed(a, out, 0.6));
  startNoise(src, t, length + 0.05);
  return length * 0.55;
}

/* ------------------------------------------------------------ chatter */

/**
 * One far-off speaker: pink noise through two moving vowel formants, opened
 * syllable by syllable in phrases. The nodes live as long as the soundscape;
 * `speak` schedules one phrase and returns its length in seconds.
 */
export function createTalker(a, out, { level = 1, brightness = 1700 } = {}) {
  const src = noise(a, 'pink', { loop: true });
  const f1 = filter(a, 'bandpass', 500, 5);
  const f2 = filter(a, 'bandpass', 1500, 7);
  const f2gain = a.ctx.createGain();
  f2gain.gain.value = 0.55;
  const mix = a.ctx.createGain();
  const env = a.ctx.createGain();
  env.gain.value = 0;
  const lp = filter(a, 'lowpass', brightness, 0.7);
  const p = panner(a, rand(-0.85, 0.85));
  src.connect(f1);
  src.connect(f2);
  f1.connect(mix);
  chain(f2, f2gain, mix);
  chain(mix, env, lp, p, out);
  startNoise(src, a.ctx.currentTime);
  const pitch = rand(0.8, 1.25); // a lower or higher voice

  return {
    speak(t, scale = 1) {
      const syllables = 3 + Math.floor(Math.random() * 9);
      let at = t;
      for (let i = 0; i < syllables; i += 1) {
        const len = rand(0.1, 0.22);
        const amp = rand(0.5, 1) * level * scale * 0.9;
        env.gain.setTargetAtTime(amp, at, 0.02);
        env.gain.setTargetAtTime(0, at + len * 0.65, 0.035);
        f1.frequency.setTargetAtTime(rand(330, 820) * pitch, at, 0.025);
        f2.frequency.setTargetAtTime(rand(950, 2300) * pitch, at, 0.025);
        at += len + (Math.random() < 0.15 ? rand(0.08, 0.2) : 0);
      }
      return at - t;
    },
    stop(t) {
      try {
        src.stop(t);
      } catch {
        /* already stopped */
      }
    },
  };
}
