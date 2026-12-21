/* ============================================================================
   TOURIST TRAP — BIOME SOUNDSCAPES (Section 8, Patch 3)
   Soft, non-intrusive procedural background audio for the tile your
   traveler stands on. Moving to a tile of another family crossfades gently;
   night thins the birds out and brings crickets and frogs.

   Patch 4C: calm. No soundscape keeps a constant noise bed any more (the
   filtered-noise "wind", stream and murmur beds read as a scratchy hiss);
   only the coast keeps a low, soft surf under its waves. Everything else
   is single sounds with quiet in between:
     coastal     soft surf, slow waves breaking on the sand, a few gulls
     rainforest  birdsong; frogs and crickets at night
     desert      quiet: a far bird now and then, crickets at night
     alpine      birdsong and far cowbells
     historic    a few quiet voices, café cups, pigeons, a church bell
     temple      a low gong, wind chimes, birds
     traffic     the street on Tuk-Tuk / taxi tiles: a car now and then
   plus the airport terminal (a quiet hall and the announcement chime)
   and the savanna (birds, crickets) for sides without a site soundscape.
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
  // Patch 4C: the only bed left in the game. Low, soft surf that rises and falls
  // with slow waves breaking on the sand and a few gulls; no wind, no hiss
  // (Bora Bora, Ha Long Bay, the Twelve Apostles, the Golden Gate, Rapa Nui …).
  coastal: {
    label: 'Waves on the shore',
    level: 0.5,
    beds: [
      { color: 'brown', filters: [['lowpass', 320, 0.5]], gain: 0.34, pan: -0.4, swell: [[0.071, 0.24], [0.113, 0.08]] },
      { color: 'brown', filters: [['lowpass', 360, 0.5]], gain: 0.3, pan: 0.4, swell: [[0.063, 0.22], [0.097, 0.07]] },
    ],
    events: [
      { play: wave, every: [5, 9], when: 'any', level: 0.85 },
      { play: gull, every: [16, 34], when: 'day', level: 2.2 },
    ],
  },
  // Birdsong in the canopy, frogs and crickets at night (Angkor, Machu Picchu, Iguazú, Angel Falls …).
  rainforest: {
    label: 'Rainforest birds',
    level: 0.85,
    crickets: [{ freq: 4700, gain: 0.012, pan: -0.4 }, { freq: 4250, gain: 0.009, pan: 0.5 }],
    events: [
      { play: bird, every: [1.6, 4.5], when: 'day', level: 2.2 },
      { play: bird, every: [4, 9], when: 'day', level: 2, options: { kinds: ['coo', 'whistle'] } },
      { play: cicada, every: [18, 40], when: 'day', level: 0.7 },
      { play: frog, every: [2.5, 7], when: 'night', level: 0.8 },
    ],
  },
  // The quiet open desert: a far bird now and then, crickets at night (Deadvlei, Uluru, the Grand Canyon).
  desert: {
    label: 'Quiet desert',
    level: 1.1,
    crickets: [{ freq: 4300, gain: 0.01, pan: 0.4 }],
    events: [
      { play: bird, every: [14, 30], when: 'day', level: 1.6, options: { kinds: ['whistle'] } },
      { play: cicada, every: [24, 50], when: 'day', level: 0.6 },
      { play: frog, every: [18, 36], when: 'night', level: 0.35 },
    ],
  },
  // Birdsong and far cowbells in the mountains (the Matterhorn, Lake Louise, Fuji, Fitz Roy, Milford Sound …).
  alpine: {
    label: 'Mountain birds and cowbells',
    level: 0.95,
    crickets: [{ freq: 4100, gain: 0.007, pan: -0.3 }],
    events: [
      { play: bird, every: [4, 11], when: 'day', level: 1.8, options: { kinds: ['whistle', 'chirps'] } },
      { play: bell, every: [22, 48], when: 'day', level: 0.4 },
    ],
  },
  // A calm square: a few quiet voices, café cups, pigeons and a church bell (the Colosseum, St. Peter's …).
  historic: {
    label: 'Plaza and bells',
    level: 1.5,
    talkers: { count: 2, nightCount: 1, level: 0.32, brightness: 1150, pause: [2.5, 7] },
    crickets: [{ freq: 4500, gain: 0.005, pan: 0.6 }],
    events: [
      { play: pigeons, every: [18, 38], when: 'day', level: 2.2 },
      { play: cafeClink, every: [7, 16], when: 'any', level: 2.4 },
      { play: bell, every: [24, 50], when: 'any', level: 1.3 },
    ],
  },
  // A temple court: a low gong, wind chimes and birds (Giza, Luxor, Petra, Baalbek, the Golden Temple …).
  temple: {
    label: 'Temple gong and chimes',
    level: 1.5,
    hall: 0.35,
    talkers: { count: 1, nightCount: 0, level: 0.22, brightness: 1050, pause: [4, 10] },
    crickets: [{ freq: 4400, gain: 0.008, pan: -0.4 }],
    events: [
      { play: gong, every: [20, 40], when: 'any', level: 1.1 },
      { play: templeChime, every: [8, 20], when: 'any', level: 1.2 },
      { play: bird, every: [8, 18], when: 'day', level: 1.4, options: { kinds: ['coo', 'chirps'] } },
    ],
  },
  // The street on Tuk-Tuk and taxi tiles: a car or tuk-tuk passing now and then, a rare far horn.
  traffic: {
    label: 'Quiet street',
    level: 1,
    talkers: { count: 1, nightCount: 0, level: 0.28, brightness: 1100, pause: [3, 8] },
    events: [
      { play: carPass, every: [6, 12], when: 'any', level: 0.75 },
      { play: tukTuk, every: [14, 28], when: 'day', level: 0.7 },
      { play: horn, every: [20, 45], when: 'any', level: 0.6 },
    ],
  },
  // A quiet hall: a few voices, a suitcase rolling by and the announcement chime (airports, terminal tiles).
  terminal: {
    label: 'Airport terminal',
    level: 1.3,
    hall: 0.5,
    talkers: { count: 2, nightCount: 1, level: 0.3, brightness: 1100, pause: [2.5, 6] },
    events: [
      { play: suitcase, every: [12, 26], when: 'any', level: 2.2 },
      { play: chime, every: [24, 48], when: 'any', level: 1.3 },
    ],
  },
  // Open grassland: birds by day, crickets and frogs by night (Kilimanjaro, Yellowstone, sides without a site soundscape).
  savanna: {
    label: 'Savanna birds',
    level: 1.2,
    crickets: [{ freq: 4400, gain: 0.012, pan: -0.5 }, { freq: 3900, gain: 0.009, pan: 0.3 }],
    events: [
      { play: bird, every: [3.5, 9], when: 'day', level: 1.9, options: { kinds: ['coo', 'chirps', 'whistle'] } },
      { play: cicada, every: [16, 34], when: 'day', level: 0.7 },
      { play: frog, every: [10, 22], when: 'night', level: 0.45 },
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
  const levels = (recipe.beds ?? []).map((spec) => makeBed(a, out, spec, night, sources, oscillators));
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
