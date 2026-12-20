/* ============================================================================
   TOURIST TRAP — BIOME SOUNDSCAPES (Section 8, Patch 3)
   Soft, non-intrusive procedural background audio for the tile your
   traveler stands on. Moving to a tile of another family crossfades gently;
   night thins the birds out and brings crickets and frogs.

   Patch 3: five site families (the wind everywhere is about 75% quieter):
     coastal     surf and an occasional gull
     rainforest  birds, running water and insects
     desert      a quiet warm breeze over a low resonance
     alpine      a light breeze and a mountain stream
     historic    a soft murmur in the square and a far church bell
   plus the airport terminal (a murmuring hall, a soft announcement chime)
   and the savanna breeze for sides without a site soundscape. The patch's
   named sites map explicitly (SITE_SOUNDSCAPE); every other landmark goes
   by its `ambience`.

   A soundscape is a recipe: looping noise beds (filtered, slowly swelling),
   low drones and event streams (birds, gulls, bells, talkers …) scheduled
   a little ahead on the audio clock.
   ============================================================================ */

import { audioGraph, chain, filter, noise, onAudioChange, panner, startNoise } from './audioEngine.js';
import { bell, bird, cafeClink, chime, cicada, createTalker, frog, gull, pigeons, suitcase } from './voices.js';

const rand = (lo, hi) => lo + Math.random() * (hi - lo);

const CROSSFADE_S = 3.2;
const LOOKAHEAD_S = 1.6;
const NIGHT_FADE_S = 4;

/* ------------------------------------------------------------- recipes */

/**
 * bed: { color, filters: [[type, Hz, Q]], gain, night (gain multiplier at
 *        night), pan, swell: [[rate Hz, depth]], sweep: [rate Hz, depth Hz] }
 * crickets: { freq, gain } (night only)
 * drones: { freq, gain, detune Hz, swell Hz } (a low warm resonance)
 * events: { play, every: [min, max] s, when: 'day'|'night'|'any', level }
 * talkers: { count, nightCount, level, brightness, pause: [min, max] s }
 * level: overall trim, set by rendering every soundscape offline so they all
 *        sit at about the same soft loudness (the low rumble of the sea and
 *        the waterfalls is allowed a touch more, as ears hear it less).
 */
export const SOUNDSCAPES = {
  // Surf rolling in, with an occasional gull (Bora Bora, Ha Long Bay, the Twelve Apostles, the Golden Gate).
  coastal: {
    label: 'Surf and gulls',
    level: 0.25,
    beds: [
      { color: 'brown', filters: [['lowpass', 460, 0.6]], gain: 0.5, pan: -0.45, swell: [[0.083, 0.3], [0.131, 0.12]] },
      { color: 'brown', filters: [['lowpass', 520, 0.6]], gain: 0.45, pan: 0.45, swell: [[0.071, 0.28], [0.117, 0.1]] },
      { color: 'pink', filters: [['bandpass', 1500, 0.5]], gain: 0.07, swell: [[0.079, 0.06]] },
      { color: 'white', filters: [['highpass', 5500, 0.5]], gain: 0.012, swell: [[0.09, 0.01]] },
    ],
    events: [{ play: gull, every: [24, 55], when: 'day', level: 4 }],
  },
  // Birds, running water and insects (Angkor, Machu Picchu, Iguazú, Angel Falls, Victoria Falls).
  rainforest: {
    label: 'Rainforest birds and water',
    level: 0.55,
    beds: [
      { color: 'pink', filters: [['lowpass', 1100, 0.6]], gain: 0.1, night: 0.85, swell: [[0.09, 0.04], [0.031, 0.025]] },
      { color: 'pink', filters: [['lowpass', 2300, 0.6]], gain: 0.11, pan: -0.5, swell: [[0.2, 0.012]] },
      { color: 'pink', filters: [['lowpass', 2100, 0.6]], gain: 0.11, pan: 0.5, swell: [[0.17, 0.012]] },
      { color: 'brown', filters: [['lowpass', 200, 0.7]], gain: 0.18, swell: [[0.07, 0.03]] },
    ],
    crickets: [{ freq: 4700, gain: 0.016, pan: -0.4 }, { freq: 4250, gain: 0.012, pan: 0.5 }],
    events: [
      { play: bird, every: [0.9, 3.4], when: 'day', level: 2 },
      { play: bird, every: [3, 8], when: 'day', level: 2, options: { kinds: ['coo', 'whistle'] } },
      { play: cicada, every: [9, 20], when: 'day', level: 1.2 },
      { play: frog, every: [1.5, 5], when: 'night' },
    ],
  },
  // A quiet, warm breeze over a low resonance (Giza, Luxor, Petra, Deadvlei, Uluru, Baalbek).
  desert: {
    label: 'Warm desert breeze',
    level: 1,
    beds: [
      // Patch 3: the wind at a quarter of its old strength.
      { color: 'pink', filters: [['bandpass', 520, 1.4]], gain: 0.09, night: 0.75, swell: [[0.11, 0.05], [0.043, 0.025]], sweep: [0.07, 200] },
      { color: 'pink', filters: [['bandpass', 1150, 3]], gain: 0.018, night: 0.7, pan: 0.5, swell: [[0.06, 0.012]], sweep: [0.05, 260] },
      { color: 'pink', filters: [['bandpass', 760, 2.4]], gain: 0.02, night: 0.7, pan: -0.5, swell: [[0.09, 0.012]], sweep: [0.037, 220] },
    ],
    drones: [
      { freq: 98, gain: 0.028, detune: 0.6, swell: 0.05 },
      { freq: 147, gain: 0.014, detune: 0.9, swell: 0.037 },
      { freq: 196, gain: 0.006, detune: 1.2, swell: 0.029 },
    ],
    events: [{ play: frog, every: [14, 30], when: 'night', level: 0.4 }],
  },
  // A light breeze and a mountain stream (the Matterhorn, Lake Louise, Fuji, Fitz Roy, Milford Sound).
  alpine: {
    label: 'Mountain stream',
    level: 0.6,
    beds: [
      // Patch 3: the wind at a quarter of its old strength; the stream carries the scene.
      { color: 'pink', filters: [['lowpass', 320, 0.7]], gain: 0.075, night: 0.85, swell: [[0.06, 0.035], [0.023, 0.015]] },
      { color: 'pink', filters: [['bandpass', 950, 4]], gain: 0.015, night: 0.85, swell: [[0.09, 0.01]], sweep: [0.04, 300] },
      { color: 'pink', filters: [['bandpass', 2600, 0.8]], gain: 0.07, pan: -0.35, swell: [[0.9, 0.018], [1.7, 0.012]] },
      { color: 'white', filters: [['bandpass', 4200, 1.2]], gain: 0.018, pan: 0.35, swell: [[1.3, 0.008], [2.3, 0.005]] },
      { color: 'brown', filters: [['lowpass', 300, 0.7]], gain: 0.1, swell: [[0.4, 0.02]] },
    ],
    events: [{ play: bird, every: [10, 25], when: 'day', level: 1.8, options: { kinds: ['whistle'] } }],
  },
  // A soft murmur in the square and a far church bell (the Colosseum, St. Peter's, Ponte Vecchio, the Acropolis).
  historic: {
    label: 'Murmur and bells',
    level: 1.4,
    beds: [
      { color: 'pink', filters: [['bandpass', 620, 0.7]], gain: 0.045, night: 0.6, swell: [[0.05, 0.013]] },
      { color: 'brown', filters: [['lowpass', 220, 0.7]], gain: 0.075, night: 0.8 },
    ],
    talkers: { count: 4, nightCount: 2, level: 0.5, brightness: 1800, pause: [0.6, 3.2] },
    crickets: [{ freq: 4500, gain: 0.006, pan: 0.6 }],
    events: [
      { play: pigeons, every: [16, 36], when: 'day', level: 3 },
      { play: cafeClink, every: [6, 16], when: 'any', level: 3 },
      { play: bell, every: [30, 70], when: 'any', level: 1 },
    ],
  },
  // A murmuring hall with a soft announcement chime (airports and the terminal tiles).
  terminal: {
    label: 'Airport terminal',
    level: 1,
    hall: 0.55,
    beds: [
      { color: 'brown', filters: [['lowpass', 240, 0.7]], gain: 0.13 },
      { color: 'pink', filters: [['bandpass', 520, 0.6]], gain: 0.032, swell: [[0.04, 0.01]] },
    ],
    talkers: { count: 5, nightCount: 3, level: 0.5, brightness: 1400, pause: [0.5, 2.6] },
    events: [
      { play: suitcase, every: [9, 24], when: 'any', level: 3 },
      { play: chime, every: [35, 80], when: 'any', level: 1 },
    ],
  },
  // Open grassland: a light breeze, insects and birds (sides without a site soundscape).
  savanna: {
    label: 'Savanna breeze',
    level: 0.8,
    beds: [
      // Patch 3: the breeze at a quarter of its old strength.
      { color: 'pink', filters: [['lowpass', 900, 0.6]], gain: 0.04, night: 0.7, swell: [[0.06, 0.018], [0.023, 0.01]] },
      { color: 'pink', filters: [['bandpass', 2600, 0.7]], gain: 0.009, night: 0.5, swell: [[0.1, 0.005]] },
      { color: 'brown', filters: [['lowpass', 260, 0.7]], gain: 0.05 },
    ],
    crickets: [{ freq: 4400, gain: 0.016, pan: -0.5 }, { freq: 3900, gain: 0.012, pan: 0.3 }],
    events: [
      { play: cicada, every: [8, 18], when: 'day', level: 1.6 },
      { play: bird, every: [4, 11], when: 'day', level: 2, options: { kinds: ['coo', 'chirps'] } },
    ],
  },
};

/** Patch 3: the sites the patch names, each with its own soundscape. */
const SITE_SOUNDSCAPE = {
  'bora-bora': 'coastal',
  'ha-long-bay': 'coastal',
  'twelve-apostles': 'coastal',
  'golden-gate': 'coastal',
  'angkor-wat': 'rainforest',
  'machu-picchu': 'rainforest',
  iguazu: 'rainforest',
  'angel-falls': 'rainforest',
  'victoria-falls': 'rainforest',
  giza: 'desert',
  luxor: 'desert',
  petra: 'desert',
  deadvlei: 'desert',
  uluru: 'desert',
  baalbek: 'desert',
  matterhorn: 'alpine',
  'lake-louise': 'alpine',
  'mt-fuji': 'alpine',
  'fitz-roy': 'alpine',
  'milford-sound': 'alpine',
  colosseum: 'historic',
  'st-peters': 'historic',
  'ponte-vecchio': 'historic',
  acropolis: 'historic',
};

/** Every other landmark: its `ambience` (data/landmarks.js) mapped onto the same five families. */
const AMBIENCE_SOUNDSCAPE = {
  ocean: 'coastal',
  jungle: 'rainforest',
  waterfall: 'rainforest',
  desertWind: 'desert',
  alpine: 'alpine',
  plaza: 'historic',
  savanna: 'savanna',
};

/** Soundscape for a side's continental default (tiles without a landmark of their own). */
const ZONE_SOUNDSCAPE = {
  africa: 'savanna',
  asia: 'rainforest',
  oceania: 'coastal',
  southAmerica: 'rainforest',
  northAmerica: 'savanna',
  europe: 'historic',
};

const TERMINAL_KINDS = new Set(['airport', 'departureGate', 'airportLounge', 'customsBust', 'borderControl', 'currencyExchange', 'souvenirDuty']);

/** Which soundscape plays on a tile: its site's own, its landmark's ambience family, a terminal, or its side's default. */
export function soundscapeOf(tile, board) {
  if (!tile) return 'historic';
  if (tile.kind === 'attraction') {
    const key = SITE_SOUNDSCAPE[tile.landmarkId] ?? AMBIENCE_SOUNDSCAPE[tile.ambience];
    if (key) return key;
  }
  if (TERMINAL_KINDS.has(tile.kind)) return 'terminal';
  if (tile.kind === 'teleferico') return 'alpine';
  const zone = tile.zone || board?.sideZones?.[tile.side] || 'europe';
  return ZONE_SOUNDSCAPE[zone] ?? 'historic';
}

/* ------------------------------------------------------------ building */

function makeBed(a, out, spec, night, sources, oscillators) {
  const src = noise(a, spec.color, { loop: true });
  const filters = spec.filters.map(([type, f, Q]) => filter(a, type, f, Q));
  const g = a.ctx.createGain();
  const base = spec.gain;
  const nightMul = spec.night ?? 1;
  g.gain.value = base * (night ? nightMul : 1);
  const p = panner(a, spec.pan ?? 0);
  chain(src, ...filters, g, p, out);
  startNoise(src, a.ctx.currentTime);
  sources.push(src);
  for (const [rate, depth] of spec.swell ?? []) {
    const lfo = a.ctx.createOscillator();
    lfo.frequency.value = rate * rand(0.9, 1.1);
    const d = a.ctx.createGain();
    d.gain.value = Math.min(depth, base * 0.9);
    chain(lfo, d, g.gain);
    lfo.start();
    oscillators.push(lfo);
  }
  if (spec.sweep) {
    const [rate, depth] = spec.sweep;
    const lfo = a.ctx.createOscillator();
    lfo.frequency.value = rate * rand(0.9, 1.1);
    const d = a.ctx.createGain();
    d.gain.value = depth;
    chain(lfo, d, filters[0].frequency);
    lfo.start();
    oscillators.push(lfo);
  }
  return { gain: g.gain, day: base, night: base * nightMul };
}

/** A night cricket: a high tone gated into pulses and chirps. */
function makeCricket(a, out, spec, night, oscillators) {
  const square = (rate) => {
    const lfo = a.ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = rate;
    const shaper = a.ctx.createWaveShaper();
    shaper.curve = new Float32Array([0, 0, 1]); // -1 → 0, 0 → 0, 1 → 1
    lfo.connect(shaper);
    lfo.start();
    oscillators.push(lfo);
    return shaper;
  };
  const tone = a.ctx.createOscillator();
  tone.frequency.value = spec.freq;
  const pulse = a.ctx.createGain();
  pulse.gain.value = 0;
  square(rand(26, 34)).connect(pulse.gain);
  const chirp = a.ctx.createGain();
  chirp.gain.value = 0;
  square(rand(2.2, 3.4)).connect(chirp.gain);
  const level = a.ctx.createGain();
  level.gain.value = night ? spec.gain : 0;
  chain(tone, pulse, chirp, level, panner(a, spec.pan ?? 0), out);
  tone.start();
  oscillators.push(tone);
  return { gain: level.gain, day: 0, night: spec.gain };
}

/** A low, warm resonance: two slightly detuned sines, softened and slowly swelling. */
function makeDrone(a, out, spec, night, oscillators) {
  const g = a.ctx.createGain();
  g.gain.value = spec.gain * (night ? spec.night ?? 1 : 1);
  const lp = filter(a, 'lowpass', spec.freq * 3, 0.5);
  for (const d of [-spec.detune, spec.detune]) {
    const o = a.ctx.createOscillator();
    o.frequency.value = spec.freq + d;
    o.connect(lp);
    o.start();
    oscillators.push(o);
  }
  chain(lp, g, out);
  const lfo = a.ctx.createOscillator();
  lfo.frequency.value = spec.swell * rand(0.9, 1.1);
  const depth = a.ctx.createGain();
  depth.gain.value = spec.gain * 0.45;
  chain(lfo, depth, g.gain);
  lfo.start();
  oscillators.push(lfo);
  return { gain: g.gain, day: spec.gain, night: spec.gain * (spec.night ?? 1) };
}

/**
 * Builds a soundscape at silence; fade it in with `fade`.
 * @returns {{key:string, out:GainNode, schedule(until:number):void, setNight(n:boolean):void, fade(to:number, s:number):void, dispose():void}}
 */
export function createSoundscape(a, key, night) {
  const recipe = SOUNDSCAPES[key] ?? SOUNDSCAPES.historic;
  const { ctx } = a;
  const out = ctx.createGain();
  out.gain.value = 0.0001;
  const trim = ctx.createGain();
  trim.gain.value = recipe.level ?? 1;
  chain(out, trim, a.ambient);
  if (recipe.hall) {
    const send = ctx.createGain();
    send.gain.value = recipe.hall;
    trim.connect(send);
    send.connect(a.hall);
  }
  const sources = [];
  const oscillators = [];
  const levels = recipe.beds.map((spec) => makeBed(a, out, spec, night, sources, oscillators));
  for (const spec of recipe.crickets ?? []) levels.push(makeCricket(a, out, spec, night, oscillators));
  for (const spec of recipe.drones ?? []) levels.push(makeDrone(a, out, spec, night, oscillators));

  const now = ctx.currentTime;
  const streams = (recipe.events ?? []).map((spec) => ({ spec, nextAt: now + rand(spec.every[0] * 0.3, spec.every[1] * 0.6) }));
  const talkers = recipe.talkers
    ? Array.from({ length: recipe.talkers.count }, (_, i) => ({
        index: i,
        voice: createTalker(a, out, recipe.talkers),
        nextAt: now + rand(0.2, 2.5),
      }))
    : [];
  talkers.forEach((t) => sources.push({ stop: (when) => t.voice.stop(when) }));
  let isNight = night;

  return {
    key,
    out,
    schedule(until) {
      for (const s of streams) {
        if (s.nextAt < ctx.currentTime - 0.5) s.nextAt = ctx.currentTime + rand(0.1, 1);
        while (s.nextAt < until) {
          const { when = 'any', play, level = 1, options = {} } = s.spec;
          const fits = when === 'any' || (when === 'night') === isNight;
          const length = fits ? play(a, out, Math.max(s.nextAt, ctx.currentTime + 0.02), { level, ...options }) || 0 : 0;
          s.nextAt += length + rand(...s.spec.every);
        }
      }
      for (const t of talkers) {
        if (t.nextAt < ctx.currentTime - 0.5) t.nextAt = ctx.currentTime + rand(0.1, 1);
        while (t.nextAt < until) {
          const active = t.index < (isNight ? recipe.talkers.nightCount : recipe.talkers.count);
          const length = active ? t.voice.speak(Math.max(t.nextAt, ctx.currentTime + 0.02), isNight ? 0.7 : 1) : 1.5;
          t.nextAt += length + rand(...recipe.talkers.pause);
        }
      }
    },
    setNight(n) {
      if (n === isNight) return;
      isNight = n;
      for (const l of levels) l.gain.setTargetAtTime(n ? l.night : l.day, ctx.currentTime, NIGHT_FADE_S / 3);
    },
    fade(to, seconds) {
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t);
      out.gain.linearRampToValueAtTime(Math.max(0.0001, to), t + seconds);
    },
    dispose() {
      const t = ctx.currentTime;
      for (const s of sources) {
        try {
          s.stop(t);
        } catch {
          /* already stopped */
        }
      }
      for (const o of oscillators) {
        try {
          o.stop(t);
        } catch {
          /* already stopped */
        }
      }
      out.disconnect();
      trim.disconnect();
    },
  };
}

/* ------------------------------------------------------------- manager */

const mgr = { want: null, night: false, current: null, fading: [], timer: null, unsubscribe: null };

function tick() {
  const a = audioGraph();
  if (!a || a.ctx.state !== 'running') return;
  const until = a.ctx.currentTime + LOOKAHEAD_S;
  mgr.current?.schedule(until);
  for (const f of mgr.fading) f.scape.schedule(until);
}

function retire(scape) {
  scape.fade(0, CROSSFADE_S);
  const entry = {
    scape,
    timer: setTimeout(() => {
      scape.dispose();
      mgr.fading = mgr.fading.filter((f) => f !== entry);
      if (!mgr.current && !mgr.fading.length && mgr.timer) {
        clearInterval(mgr.timer);
        mgr.timer = null;
      }
    }, CROSSFADE_S * 1000 + 400),
  };
  mgr.fading.push(entry);
  // never more than one soundscape fading out at a time
  while (mgr.fading.length > 1) {
    const old = mgr.fading.shift();
    clearTimeout(old.timer);
    old.scape.dispose();
  }
}

function apply() {
  const a = audioGraph();
  if (!a) return;
  if (mgr.current && mgr.current.key !== mgr.want) {
    retire(mgr.current);
    mgr.current = null;
  }
  if (!mgr.current && mgr.want) {
    mgr.current = createSoundscape(a, mgr.want, mgr.night);
    mgr.current.fade(1, CROSSFADE_S);
  }
  mgr.current?.setNight(mgr.night);
  if (mgr.current && !mgr.timer) mgr.timer = setInterval(tick, 400);
  if (!mgr.current && !mgr.fading.length && mgr.timer) {
    clearInterval(mgr.timer);
    mgr.timer = null;
  }
  tick();
}

/**
 * Sets the soundscape that should play (null for silence). Safe to call on
 * every render: only a change of key or day/night does anything.
 */
export function setAmbience(key, night) {
  if (!mgr.unsubscribe) mgr.unsubscribe = onAudioChange(apply);
  if (mgr.want === key && mgr.night === night) return;
  mgr.want = key;
  mgr.night = night;
  apply();
}

/** Fades the soundscape out and frees it (leaving the table). */
export function stopAmbience() {
  mgr.want = null;
  apply();
}
