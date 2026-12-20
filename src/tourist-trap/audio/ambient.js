/* ============================================================================
   TOURIST TRAP — BIOME SOUNDSCAPES (Section 8, Patch 3)
   Soft, non-intrusive procedural background audio for the tile your
   traveler stands on. Moving to a tile of another family crossfades gently;
   night thins the birds out and brings crickets and frogs.

   Patch 4A: no constant wind any more (only a subtle sea breeze on the
   coast) and every family clearly audible:
     coastal     waves breaking, gulls and a light sea breeze
     rainforest  birds over rushing water, insects
     desert      the still desert: a low resonance, insects, a far bird
     alpine      a mountain stream and birdsong
     historic    a murmuring plaza and a clear church bell
     temple      a gong, wind chimes and hushed voices
     traffic     the street on Tuk-Tuk / taxi tiles: cars, horns, tuk-tuks
   plus the airport terminal (a murmuring hall and the announcement chime)
   and the savanna (insects and birds) for sides without a site soundscape.
   Named sites map explicitly (SITE_SOUNDSCAPE); every other landmark goes
   by its `ambience`.

   A soundscape is a recipe: looping noise beds (filtered, slowly swelling),
   low drones and event streams (birds, gulls, bells, talkers …) scheduled
   a little ahead on the audio clock.
   ============================================================================ */

import { audioGraph, chain, filter, noise, onAudioChange, panner, startNoise } from './audioEngine.js';
import { bell, bird, cafeClink, carPass, chime, cicada, createTalker, frog, gong, gull, horn, pigeons, suitcase, templeChime, tukTuk, wave } from './voices.js';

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
  // Waves breaking with gulls overhead and the only (subtle) wind left in the game
  // (Bora Bora, Ha Long Bay, the Twelve Apostles, the Golden Gate, Rapa Nui …).
  coastal: {
    label: 'Waves and gulls',
    level: 0.42,
    beds: [
      { color: 'brown', filters: [['lowpass', 460, 0.6]], gain: 0.5, pan: -0.45, swell: [[0.083, 0.3], [0.131, 0.12]] },
      { color: 'brown', filters: [['lowpass', 520, 0.6]], gain: 0.45, pan: 0.45, swell: [[0.071, 0.28], [0.117, 0.1]] },
      { color: 'pink', filters: [['bandpass', 1500, 0.5]], gain: 0.07, swell: [[0.079, 0.06]] },
      { color: 'white', filters: [['highpass', 5500, 0.5]], gain: 0.012, swell: [[0.09, 0.01]] },
      // Patch 4A: a light sea breeze, only here.
      { color: 'pink', filters: [['bandpass', 640, 1.6]], gain: 0.03, night: 0.8, pan: 0.3, swell: [[0.07, 0.015]], sweep: [0.05, 160] },
    ],
    events: [
      { play: wave, every: [3.5, 7], when: 'any', level: 1 },
      { play: gull, every: [9, 22], when: 'day', level: 3.2 },
    ],
  },
  // Birds over rushing water and insects (Angkor, Machu Picchu, Iguazú, Angel Falls, Victoria Falls …).
  rainforest: {
    label: 'Rainforest birds and water',
    level: 0.85,
    beds: [
      { color: 'pink', filters: [['lowpass', 1100, 0.6]], gain: 0.1, night: 0.85, swell: [[0.09, 0.04], [0.031, 0.025]] },
      { color: 'pink', filters: [['lowpass', 2300, 0.6]], gain: 0.11, pan: -0.5, swell: [[0.2, 0.012]] },
      { color: 'pink', filters: [['lowpass', 2100, 0.6]], gain: 0.11, pan: 0.5, swell: [[0.17, 0.012]] },
      { color: 'brown', filters: [['lowpass', 200, 0.7]], gain: 0.18, swell: [[0.07, 0.03]] },
      // Patch 4A: the water rushes and splashes clearly.
      { color: 'pink', filters: [['bandpass', 1700, 0.7]], gain: 0.09, pan: -0.25, swell: [[1.1, 0.025], [2.3, 0.015]] },
      { color: 'white', filters: [['bandpass', 3800, 1.1]], gain: 0.02, pan: 0.3, swell: [[1.6, 0.008]] },
    ],
    crickets: [{ freq: 4700, gain: 0.016, pan: -0.4 }, { freq: 4250, gain: 0.012, pan: 0.5 }],
    events: [
      { play: bird, every: [0.7, 2.6], when: 'day', level: 2.6 },
      { play: bird, every: [2.5, 6], when: 'day', level: 2.4, options: { kinds: ['coo', 'whistle'] } },
      { play: cicada, every: [9, 20], when: 'day', level: 1.2 },
      { play: frog, every: [1.5, 5], when: 'night' },
    ],
  },
  // Patch 4A: the still open desert, no wind: a low warm resonance, insects and a far bird (Deadvlei, Uluru, the Grand Canyon).
  desert: {
    label: 'Still desert',
    level: 1.3,
    beds: [{ color: 'brown', filters: [['lowpass', 180, 0.7]], gain: 0.05 }],
    drones: [
      { freq: 98, gain: 0.03, detune: 0.6, swell: 0.05 },
      { freq: 147, gain: 0.015, detune: 0.9, swell: 0.037 },
      { freq: 196, gain: 0.007, detune: 1.2, swell: 0.029 },
    ],
    crickets: [{ freq: 4300, gain: 0.014, pan: 0.4 }],
    events: [
      { play: cicada, every: [10, 22], when: 'day', level: 1.4 },
      { play: bird, every: [12, 26], when: 'day', level: 2, options: { kinds: ['whistle'] } },
      { play: frog, every: [14, 30], when: 'night', level: 0.4 },
    ],
  },
  // Patch 4A: a mountain stream and birdsong, no wind (the Matterhorn, Lake Louise, Fuji, Fitz Roy, Milford Sound …).
  alpine: {
    label: 'Mountain stream',
    level: 0.95,
    beds: [
      { color: 'pink', filters: [['bandpass', 2600, 0.8]], gain: 0.08, pan: -0.35, swell: [[0.9, 0.02], [1.7, 0.014]] },
      { color: 'white', filters: [['bandpass', 4200, 1.2]], gain: 0.02, pan: 0.35, swell: [[1.3, 0.009], [2.3, 0.006]] },
      { color: 'pink', filters: [['bandpass', 1200, 0.9]], gain: 0.05, pan: 0.1, swell: [[0.7, 0.015]] },
      { color: 'brown', filters: [['lowpass', 300, 0.7]], gain: 0.1, swell: [[0.4, 0.02]] },
    ],
    crickets: [{ freq: 4100, gain: 0.008, pan: -0.3 }],
    events: [
      { play: bird, every: [5, 14], when: 'day', level: 2, options: { kinds: ['whistle', 'chirps'] } },
      { play: bell, every: [40, 90], when: 'day', level: 0.5 },
    ],
  },
  // A murmuring square with a clear church bell (the Colosseum, St. Peter's, Ponte Vecchio, the Acropolis …).
  historic: {
    label: 'Plaza and bells',
    level: 1.9,
    beds: [
      { color: 'pink', filters: [['bandpass', 620, 0.7]], gain: 0.045, night: 0.6, swell: [[0.05, 0.013]] },
      { color: 'brown', filters: [['lowpass', 220, 0.7]], gain: 0.075, night: 0.8 },
    ],
    talkers: { count: 4, nightCount: 2, level: 0.5, brightness: 1800, pause: [0.6, 3.2] },
    crickets: [{ freq: 4500, gain: 0.006, pan: 0.6 }],
    events: [
      { play: pigeons, every: [14, 30], when: 'day', level: 3 },
      { play: cafeClink, every: [5, 13], when: 'any', level: 3 },
      { play: bell, every: [16, 36], when: 'any', level: 1.6 },
    ],
  },
  // Patch 4A: a temple court: a low gong, wind chimes and a few hushed voices (Giza, Luxor, Petra, Baalbek, the Golden Temple …).
  temple: {
    label: 'Temple gong and chimes',
    level: 1.7,
    hall: 0.35,
    beds: [{ color: 'brown', filters: [['lowpass', 200, 0.7]], gain: 0.05 }],
    drones: [
      { freq: 110, gain: 0.02, detune: 0.5, swell: 0.04 },
      { freq: 165, gain: 0.01, detune: 0.8, swell: 0.031 },
    ],
    talkers: { count: 2, nightCount: 1, level: 0.32, brightness: 1500, pause: [1.5, 5] },
    crickets: [{ freq: 4400, gain: 0.01, pan: -0.4 }],
    events: [
      { play: gong, every: [14, 30], when: 'any', level: 1.3 },
      { play: templeChime, every: [6, 16], when: 'any', level: 1.4 },
      { play: bird, every: [8, 18], when: 'day', level: 1.6, options: { kinds: ['coo', 'chirps'] } },
    ],
  },
  // Patch 4A: the street for the Tuk-Tuk and taxi tiles: traffic wash, cars passing, horns and tuk-tuks.
  traffic: {
    label: 'Street traffic',
    level: 1.25,
    beds: [
      { color: 'brown', filters: [['lowpass', 180, 0.7]], gain: 0.16, swell: [[0.05, 0.04]] },
      { color: 'pink', filters: [['bandpass', 750, 0.7]], gain: 0.045, swell: [[0.13, 0.02], [0.041, 0.012]] },
    ],
    talkers: { count: 3, nightCount: 1, level: 0.45, brightness: 1600, pause: [0.8, 3.5] },
    events: [
      { play: carPass, every: [2.5, 6], when: 'any', level: 1 },
      { play: tukTuk, every: [7, 16], when: 'day', level: 1 },
      { play: horn, every: [5, 13], when: 'any', level: 1.2 },
    ],
  },
  // A murmuring hall with the announcement chime (airports and the terminal tiles).
  terminal: {
    label: 'Airport terminal',
    level: 1.5,
    hall: 0.55,
    beds: [
      { color: 'brown', filters: [['lowpass', 240, 0.7]], gain: 0.13 },
      { color: 'pink', filters: [['bandpass', 520, 0.6]], gain: 0.032, swell: [[0.04, 0.01]] },
    ],
    talkers: { count: 5, nightCount: 3, level: 0.5, brightness: 1400, pause: [0.5, 2.6] },
    events: [
      { play: suitcase, every: [8, 20], when: 'any', level: 3 },
      { play: chime, every: [16, 34], when: 'any', level: 1.6 },
    ],
  },
  // Open grassland, no breeze: insects and birds (Kilimanjaro, Yellowstone, sides without a site soundscape).
  savanna: {
    label: 'Savanna insects and birds',
    level: 1.3,
    beds: [{ color: 'brown', filters: [['lowpass', 260, 0.7]], gain: 0.05 }],
    crickets: [{ freq: 4400, gain: 0.016, pan: -0.5 }, { freq: 3900, gain: 0.012, pan: 0.3 }],
    events: [
      { play: cicada, every: [6, 14], when: 'day', level: 1.6 },
      { play: bird, every: [2.5, 7], when: 'day', level: 2.2, options: { kinds: ['coo', 'chirps', 'whistle'] } },
      { play: frog, every: [8, 18], when: 'night', level: 0.5 },
    ],
  },
};

/** The sites with a soundscape of their own (Patch 3, with the Patch 4A temples and still deserts). */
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
  giza: 'temple',
  luxor: 'temple',
  petra: 'temple',
  baalbek: 'temple',
  'el-jem': 'temple',
  'ait-benhaddou': 'temple',
  'golden-temple': 'temple',
  'fushimi-inari': 'temple',
  deadvlei: 'desert',
  uluru: 'desert',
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

/** Every other landmark: its `ambience` (data/landmarks.js) mapped onto the same families. */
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
  if (tile.kind === 'taxi') return 'traffic';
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
