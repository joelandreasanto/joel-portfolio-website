/* ============================================================================
   TOURIST TRAP — SYNTHESIZED FOLEY (Section 8)
   Dice clatter, brass piece clink, banknote rustle, heavy passport stamp
   thunk, airport PA chime (ding-dong-ding), gondola cable hum and the scam /
   alert stingers, plus a card flick and a soft "your turn" chime. Patch 4A:
   a crisper dice rattle (shaken, then thrown), a real card flip, a coin
   chime for money coming in, a car horn and the airport arrival chime. Each one
   is built from oscillators, filtered noise and envelopes at the moment it
   plays, so two dice rolls never sound quite the same.
   ============================================================================ */

import { chain, envelope, filter, noise, panner, startNoise, toHall } from './audioEngine.js';

const rand = (lo, hi) => lo + Math.random() * (hi - lo);

/** One oscillator through an envelope into `out`; returns the envelope. */
function tone(a, out, t, { type = 'sine', freq, to = null, glide = 0.1, attack = 0.004, decay = 0.3, peak = 0.5, detune = 0 }) {
  const o = a.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + glide);
  o.detune.value = detune;
  const g = envelope(a, t, { attack, decay, peak });
  chain(o, g, out);
  o.start(t);
  o.stop(t + attack + decay + 0.05);
  return g;
}

/** A filtered noise burst into `out`. */
function burst(a, out, t, { color = 'white', type = 'bandpass', freq = 2000, Q = 1, attack = 0.002, decay = 0.05, peak = 0.5 }) {
  const src = noise(a, color);
  const f = filter(a, type, freq, Q);
  const g = envelope(a, t, { attack, decay, peak });
  chain(src, f, g, out);
  startNoise(src, t, attack + decay + 0.03);
  return f;
}

/* ---------------------------------------------------------------- dice */

function diceTick(a, out, t, amp, pitch) {
  burst(a, out, t, { freq: 3400 * pitch, Q: 2.2, decay: 0.016 + amp * 0.01, peak: 1.4 * amp });
  tone(a, out, t, { type: 'triangle', freq: 1250 * pitch, to: 820 * pitch, glide: 0.03, attack: 0.001, decay: 0.035, peak: 0.55 * amp });
}

/** Patch 4A: the dice rattling in a cupped hand before the throw. */
function diceShake(a, t0, dice) {
  const out = panner(a, rand(-0.2, 0.2));
  out.connect(a.sfx);
  const shakes = 6; // Patch 4C: a longer, calmer shake in the hand
  for (let k = 0; k < shakes; k += 1) {
    const at = t0 + k * 0.15;
    for (let d = 0; d < dice * 2; d += 1) {
      const hit = at + rand(0, 0.08);
      burst(a, out, hit, { type: 'bandpass', freq: rand(3800, 5200), Q: 2.6, attack: 0.001, decay: 0.012, peak: 0.55 });
      tone(a, out, hit, { type: 'triangle', freq: rand(1700, 2300), attack: 0.001, decay: 0.018, peak: 0.16 });
    }
  }
  return shakes * 0.15 + 0.12;
}

/** Two (or three) dice rattled, thrown and bouncing to rest on a wooden table. */
export function diceClatter(a, { dice = 2 } = {}) {
  const start = a.ctx.currentTime + 0.01;
  const t0 = start + diceShake(a, start, dice);
  for (let d = 0; d < dice; d += 1) {
    const out = panner(a, rand(-0.35, 0.35));
    out.connect(a.sfx);
    const pitch = rand(0.95, 1.18) + d * 0.07;
    let t = t0 + d * 0.022 + rand(0, 0.02);
    let gap = rand(0.11, 0.15);
    let amp = 1.1;
    const hits = 6 + Math.floor(Math.random() * 3);
    for (let i = 0; i < hits; i += 1) {
      diceTick(a, out, t, amp, pitch * rand(0.92, 1.08));
      // Patch 4A: a crisp click of the corners on each bounce
      burst(a, out, t, { type: 'highpass', freq: 6500, Q: 0.7, attack: 0.0005, decay: 0.006, peak: 0.5 * amp });
      t += gap;
      gap *= rand(0.76, 0.86);
      amp *= rand(0.62, 0.76);
    }
  }
}

/* ------------------------------------------------------------- brass */

const BRASS_PARTIALS = [
  [1, 1, 0.26],
  [2.32, 0.5, 0.16],
  [4.25, 0.28, 0.1],
  [6.63, 0.12, 0.06],
];

/** A small brass travel piece tapping onto its next tile. */
export function brassClink(a, { pitch = 1, gain: volume = 1, pan = 0, ring = 1 } = {}) {
  const t = a.ctx.currentTime + 0.005;
  const gain = volume * 2.5;
  const out = panner(a, pan);
  out.connect(a.sfx);
  const base = 1180 * pitch * rand(0.97, 1.03);
  // the wooden tap of the base on the board …
  tone(a, out, t, { type: 'triangle', freq: 420 * pitch, to: 300 * pitch, glide: 0.04, attack: 0.001, decay: 0.045, peak: 0.2 * gain });
  // … and the brass ringing above it
  for (const [ratio, amp, decay] of BRASS_PARTIALS) {
    tone(a, out, t, { freq: base * ratio, attack: 0.001, decay: decay * ring, peak: 0.09 * amp * gain });
  }
  burst(a, out, t, { type: 'highpass', freq: 5200, Q: 0.7, decay: 0.006, peak: 0.12 * gain });
}

/* ---------------------------------------------------------- banknotes */

/** Crisp paper banknotes being counted out, ending in a flick. */
export function banknoteRustle(a, { bills = 2, gain = 1 } = {}) {
  const t0 = a.ctx.currentTime + 0.01;
  const length = 0.16 + Math.min(bills, 6) * 0.05;
  const src = noise(a, 'white');
  const hp = filter(a, 'highpass', 2600, 0.6);
  const peakEq = filter(a, 'peaking', 5200, 1.2);
  peakEq.gain.value = 5;
  const g = a.ctx.createGain();
  const out = panner(a, rand(-0.2, 0.2));
  chain(src, hp, peakEq, g, out, a.sfx);

  g.gain.setValueAtTime(0, t0);
  const grains = 12 + Math.min(bills, 6) * 4;
  const times = Array.from({ length: grains }, () => rand(0, length)).sort((x, y) => x - y);
  let cursor = t0;
  for (const offset of times) {
    const start = Math.max(cursor + 0.001, t0 + offset);
    const len = rand(0.004, 0.014);
    const shape = Math.sin(Math.PI * Math.min(1, offset / length)) * 0.8 + 0.2;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(rand(0.25, 0.7) * shape * gain, start + len * 0.3);
    g.gain.linearRampToValueAtTime(0, start + len);
    hp.frequency.setValueAtTime(rand(2200, 4200), start);
    cursor = start + len;
  }
  startNoise(src, t0, length + 0.1);
  // the closing flick of the last note
  burst(a, out, t0 + length + 0.01, { freq: 1900, Q: 1.1, attack: 0.001, decay: 0.03, peak: 0.32 * gain });
}

/* -------------------------------------------------------------- stamp */

/** A heavy rubber passport stamp coming down on the counter. */
export function stampThunk(a, { gain = 1 } = {}) {
  const t = a.ctx.currentTime + 0.01;
  const out = a.ctx.createGain();
  out.gain.value = gain;
  out.connect(a.sfx);
  // body: a falling low sine
  tone(a, out, t, { freq: 150, to: 46, glide: 0.12, attack: 0.002, decay: 0.26, peak: 0.85 });
  // thud of the counter
  burst(a, out, t, { color: 'brown', type: 'lowpass', freq: 340, Q: 0.8, attack: 0.002, decay: 0.14, peak: 0.9 });
  // rubber and paper slap
  burst(a, out, t, { freq: 1150, Q: 1.4, attack: 0.001, decay: 0.022, peak: 0.42 });
  // the wooden handle settling a beat later
  tone(a, out, t + 0.065, { type: 'triangle', freq: 430, to: 360, glide: 0.03, attack: 0.001, decay: 0.045, peak: 0.12 });
  toHall(a, out, 0.12);
}

/* ------------------------------------------------------------ chimes */

function bell(a, out, t, freq, { decay = 1.6, peak = 0.3 } = {}) {
  tone(a, out, t, { freq, attack: 0.006, decay, peak });
  tone(a, out, t, { freq: freq * 2, attack: 0.004, decay: decay * 0.5, peak: peak * 0.2 });
  tone(a, out, t, { freq: freq * 3.01, attack: 0.003, decay: decay * 0.28, peak: peak * 0.06 });
  tone(a, out, t, { freq: freq * 4.2, attack: 0.002, decay: decay * 0.16, peak: peak * 0.035 });
}

const NOTES = { C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5, E6: 1318.51, G4: 392, A5: 880 };

/**
 * Airport PA chime: ding-dong-ding through the terminal hall. `final`
 * rings four rising notes for the end of the trip.
 */
export function paChime(a, { final = false, gain = 1 } = {}) {
  const t = a.ctx.currentTime + 0.02;
  const out = a.ctx.createGain();
  out.gain.value = 0.85 * gain;
  out.connect(a.sfx);
  toHall(a, out, 0.75);
  const seq = final ? ['C5', 'E5', 'G5', 'C6'] : ['E5', 'C5', 'G5'];
  seq.forEach((note, i) => {
    const last = i === seq.length - 1;
    bell(a, out, t + i * 0.36, NOTES[note], { decay: last ? 2.3 : 1.4, peak: 0.3 });
  });
}

/** A short, soft two-note chime when it becomes this device's turn. */
export function turnChime(a) {
  const t = a.ctx.currentTime + 0.01;
  const out = a.ctx.createGain();
  out.gain.value = 0.55;
  out.connect(a.sfx);
  toHall(a, out, 0.3);
  bell(a, out, t, NOTES.G5, { decay: 0.7, peak: 0.22 });
  bell(a, out, t + 0.13, NOTES.C6, { decay: 1.1, peak: 0.22 });
}

/* ----------------------------------------------------------- gondola */

/** The Teleferico: a cable humming over its sheaves for `duration` seconds. */
export function gondolaHum(a, { duration = 2.6 } = {}) {
  const t = a.ctx.currentTime + 0.02;
  const end = t + duration;
  const out = a.ctx.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(1, t + 0.45);
  out.gain.setValueAtTime(1, end - 0.6);
  out.gain.exponentialRampToValueAtTime(0.0001, end);
  out.connect(a.sfx);

  // motor and cable drone
  for (const [freq, type, peak] of [[55, 'sawtooth', 0.06], [110.4, 'triangle', 0.05], [165, 'sine', 0.025]]) {
    const o = a.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq * 0.94, t);
    o.frequency.linearRampToValueAtTime(freq, t + 0.5);
    const g = a.ctx.createGain();
    g.gain.value = peak;
    chain(o, filter(a, 'lowpass', 600, 0.7), g, out);
    o.start(t);
    o.stop(end + 0.05);
  }

  // sheave whirr: band-passed noise pulsing as the rollers turn
  const src = noise(a, 'pink');
  const bp = filter(a, 'bandpass', 880, 3);
  const whirr = a.ctx.createGain();
  whirr.gain.value = 0.18;
  const lfo = a.ctx.createOscillator();
  lfo.frequency.value = 7.5;
  const lfoDepth = a.ctx.createGain();
  lfoDepth.gain.value = 0.12;
  chain(lfo, lfoDepth, whirr.gain);
  chain(src, bp, whirr, out);
  startNoise(src, t, duration);
  lfo.start(t);
  lfo.stop(end + 0.05);

  // the cabin clacking over the mid-span pylon
  const pylon = t + duration * 0.48;
  tone(a, out, pylon, { type: 'triangle', freq: 300, to: 220, glide: 0.04, attack: 0.001, decay: 0.08, peak: 0.25 });
  tone(a, out, pylon + 0.11, { type: 'triangle', freq: 280, to: 210, glide: 0.04, attack: 0.001, decay: 0.08, peak: 0.2 });
  toHall(a, out, 0.15);
}

/* ---------------------------------------------------------- stingers */

function brassNote(a, out, t, from, to, length, peak) {
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.04);
  g.gain.setValueAtTime(peak, t + length * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  const lp = filter(a, 'lowpass', 500, 4);
  lp.frequency.setValueAtTime(380, t);
  lp.frequency.exponentialRampToValueAtTime(1900, t + 0.09);
  lp.frequency.exponentialRampToValueAtTime(520, t + length);
  chain(lp, g, out);
  for (const detune of [-9, 7]) {
    const o = a.ctx.createOscillator();
    o.type = 'sawtooth';
    o.detune.value = detune;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    o.connect(lp);
    o.start(t);
    o.stop(t + length + 0.05);
  }
}

const STINGERS = {
  /** A deflating "wah-wah" for a tourist scam. */
  scam(a, out, t) {
    brassNote(a, out, t, 233, 220, 0.28, 0.22);
    brassNote(a, out, t + 0.3, 196, 165, 0.7, 0.22);
  },
  /** A sharp two-note "uh-oh" for a Red Flag. */
  flag(a, out, t) {
    for (const [i, f] of [[0, 932], [1, 740]]) {
      tone(a, out, t + i * 0.12, { type: 'square', freq: f, attack: 0.003, decay: 0.11, peak: 0.18 });
      tone(a, out, t + i * 0.12, { freq: f / 2, attack: 0.003, decay: 0.14, peak: 0.3 });
    }
  },
  /** A short two-tone siren for Foreign Jail. */
  jail(a, out, t) {
    for (let i = 0; i < 4; i += 1) {
      const f = i % 2 ? 720 : 960;
      tone(a, out, t + i * 0.16, { type: 'triangle', freq: f, to: f * 0.97, glide: 0.15, attack: 0.01, decay: 0.15, peak: 0.29 });
    }
    toHall(a, out, 0.25);
  },
  /** A rumble and a dark brass swell for a natural disaster. */
  disaster(a, out, t) {
    const src = noise(a, 'brown');
    const lp = filter(a, 'lowpass', 150, 0.9);
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    chain(src, lp, g, out);
    startNoise(src, t, 2);
    brassNote(a, out, t + 0.12, 146.8, 138.6, 1.4, 0.1);
    brassNote(a, out, t + 0.12, 174.6, 164.8, 1.4, 0.08);
    brassNote(a, out, t + 0.12, 220, 207.6, 1.4, 0.06);
  },
  /** A low, fading bell when a traveler goes bankrupt. */
  bankrupt(a, out, t) {
    for (const [ratio, peak, decay] of [[1, 0.3, 2.2], [2.41, 0.14, 1.4], [3.93, 0.07, 0.9], [5.3, 0.03, 0.5]]) {
      tone(a, out, t, { freq: 98 * ratio, to: 92 * ratio, glide: 2, attack: 0.004, decay, peak });
    }
    toHall(a, out, 0.5);
  },
};

/** Scam / alert stingers: kind is scam, flag, jail, disaster or bankrupt. */
export function stinger(a, kind = 'scam') {
  const play = STINGERS[kind] ?? STINGERS.scam;
  const out = a.ctx.createGain();
  out.gain.value = 0.9;
  out.connect(a.sfx);
  play(a, out, a.ctx.currentTime + 0.02);
}

/* -------------------------------------------------------- card, cash */

/** A card slid off the deck, flipped over in the air and snapped down face up (Patch 4A). */
export function cardFlick(a) {
  const t = a.ctx.currentTime + 0.01;
  // the slide off the pile
  const slide = burst(a, a.sfx, t, { color: 'pink', freq: 900, Q: 0.9, attack: 0.02, decay: 0.12, peak: 0.5 });
  slide.frequency.exponentialRampToValueAtTime(2600, t + 0.12);
  // the flip: a quick swoosh through the air
  const flip = burst(a, a.sfx, t + 0.13, { freq: 1500, Q: 1.2, attack: 0.03, decay: 0.09, peak: 0.85 });
  flip.frequency.exponentialRampToValueAtTime(5200, t + 0.24);
  // the snap on the table and the paper settling
  burst(a, a.sfx, t + 0.26, { freq: 2600, Q: 0.9, attack: 0.001, decay: 0.022, peak: 1 });
  tone(a, a.sfx, t + 0.26, { type: 'triangle', freq: 260, to: 160, glide: 0.04, attack: 0.001, decay: 0.05, peak: 0.25 });
  burst(a, a.sfx, t + 0.3, { color: 'pink', type: 'highpass', freq: 3000, Q: 0.6, attack: 0.004, decay: 0.06, peak: 0.18 });
}

/** Patch 4A: money coming in: a bright double coin chime over a short rustle. */
export function coinChime(a, { gain = 1 } = {}) {
  const t = a.ctx.currentTime + 0.01;
  const out = a.ctx.createGain();
  out.gain.value = 0.8 * gain;
  out.connect(a.sfx);
  toHall(a, out, 0.2);
  [[0, 1568], [0.09, 2093]].forEach(([at, f]) => {
    tone(a, out, t + at, { freq: f, attack: 0.001, decay: 0.55, peak: 0.16 });
    tone(a, out, t + at, { freq: f * 2.41, attack: 0.001, decay: 0.18, peak: 0.05 });
    burst(a, out, t + at, { type: 'highpass', freq: 6000, Q: 0.7, attack: 0.0005, decay: 0.008, peak: 0.25 });
  });
}

/** Patch 4A: a taxi or tuk-tuk horn as the traveler lands on its tile. */
export function carHorn(a, { gain = 1 } = {}) {
  const t = a.ctx.currentTime + 0.02;
  const out = a.ctx.createGain();
  out.gain.value = 0.55 * gain;
  const lp = filter(a, 'lowpass', 2600, 0.8);
  chain(lp, out, a.sfx);
  [[0, 0.12], [0.2, 0.32]].forEach(([at, len]) => {
    for (const f of [392, 494]) {
      const o = a.ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = f;
      const g = a.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + at);
      g.gain.exponentialRampToValueAtTime(0.09, t + at + 0.01);
      g.gain.setValueAtTime(0.09, t + at + len);
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + len + 0.05);
      chain(o, g, lp);
      o.start(t + at);
      o.stop(t + at + len + 0.08);
    }
  });
}

/** Patch 4A: arriving at an airport: the terminal's two-note "bing-bong". */
export function arrivalChime(a) {
  const t = a.ctx.currentTime + 0.02;
  const out = a.ctx.createGain();
  out.gain.value = 0.7;
  out.connect(a.sfx);
  toHall(a, out, 0.6);
  bell(a, out, t, NOTES.A5, { decay: 1.1, peak: 0.26 });
  bell(a, out, t + 0.42, NOTES.E5, { decay: 1.6, peak: 0.26 });
}

/** The Lounge jackpot: a fistful of notes and a bright run of brass. */
export function jackpot(a) {
  banknoteRustle(a, { bills: 6 });
  [1, 1.26, 1.5, 2].forEach((pitch, i) => {
    setTimeout(() => brassClink(a, { pitch: pitch * 1.4, gain: 0.8, ring: 2.2, pan: -0.3 + i * 0.2 }), 320 + i * 85);
  });
}
