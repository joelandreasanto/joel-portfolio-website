/* ============================================================================
   TOURIST TRAP — AUDIO ENGINE (Section 8: procedural Web Audio, zero MP3s)
   One shared AudioContext, created on the first tap or key press at the
   table (browsers refuse sound before a gesture). Every sound is synthesized
   live: there is not a single audio file in the game.

     sources ─┬─ sfx bus ──────┐
              └─ ambient bus ──┼─ master (volume, mute) ─ limiter ─ speakers
     sends ───── hall reverb ──┘

   The context is suspended while muted, while the tab is hidden and once
   the player leaves the table, so a silent game costs no CPU. Noise buffers and the generated hall impulse
   are built once and shared by the Foley and the soundscapes.
   ============================================================================ */

const NOISE_SECONDS = 4;
const HALL_SECONDS = 2.4;
const RAMP = 0.06; // seconds for volume changes

const state = {
  ctx: null,
  master: null,
  sfx: null,
  ambient: null,
  hall: null,
  noise: {},
  volume: 0.7,
  sfxLevel: 1,
  ambientLevel: 0.8,
  muted: false,
  hidden: false,
  parked: false,
  resuming: false,
  listeners: new Set(),
};

const perceived = (v) => Math.max(0, Math.min(1, v)) ** 2; // a slider that feels even
/** Bus gains at 100% of the Effects and Soundscapes sliders. */
const SFX_BASE = 0.9;
const AMBIENT_BASE = 1.35;

/** True when the browser can make sound at all. */
export const audioSupported = () => typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);

function makeNoise(ctx, color) {
  const length = Math.floor(ctx.sampleRate * NOISE_SECONDS);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    if (color === 'white') {
      data[i] = white * 0.5;
    } else if (color === 'pink') {
      // Paul Kellet's refined pink filter
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    } else {
      last = (last + 0.02 * white) / 1.02; // brown: integrated white noise
      data[i] = last * 3.5;
    }
  }
  // Crossfade the loop seam so looping beds never click.
  const fade = Math.floor(ctx.sampleRate * 0.05);
  for (let i = 0; i < fade; i += 1) {
    const k = i / fade;
    data[length - fade + i] = data[length - fade + i] * (1 - k) + data[i] * k;
  }
  return buffer;
}

/** A soft stereo hall: decaying, darkening noise (airport terminals, PA chimes). */
function makeHall(ctx) {
  const length = Math.floor(ctx.sampleRate * HALL_SECONDS);
  const ir = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      const k = 0.55 + 0.4 * t; // later reflections get darker
      lp = lp * k + (Math.random() * 2 - 1) * (1 - k);
      data[i] = lp * (1 - t) ** 2.6 * (i < ctx.sampleRate * 0.012 ? i / (ctx.sampleRate * 0.012) : 1);
    }
  }
  return ir;
}

/**
 * Builds the bus graph on any context (an OfflineAudioContext renders the
 * same sounds faster than real time, which is how their levels were set).
 */
export function createAudioGraph(ctx, { volume = state.volume, muted = state.muted } = {}) {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.25;
  limiter.connect(ctx.destination);

  const master = ctx.createGain();
  master.gain.value = muted ? 0 : perceived(volume);
  master.connect(limiter);

  const sfx = ctx.createGain();
  sfx.gain.value = SFX_BASE * perceived(state.sfxLevel);
  sfx.connect(master);

  // Patch 4A: the soundscapes sit clearly audible under the Foley (was 0.5).
  const ambient = ctx.createGain();
  ambient.gain.value = AMBIENT_BASE * perceived(state.ambientLevel);
  ambient.connect(master);

  const hallIn = ctx.createConvolver();
  hallIn.buffer = makeHall(ctx);
  const hallOut = ctx.createGain();
  hallOut.gain.value = 0.42;
  hallIn.connect(hallOut);
  hallOut.connect(master);

  const noise = { white: makeNoise(ctx, 'white'), pink: makeNoise(ctx, 'pink'), brown: makeNoise(ctx, 'brown') };
  return { ctx, master, sfx, ambient, hall: hallIn, noise };
}

function build(ctx) {
  Object.assign(state, createAudioGraph(ctx));
  ctx.addEventListener?.('statechange', () => state.listeners.forEach((fn) => fn()));
}

function shouldRun() {
  return !state.muted && !state.hidden && !state.parked;
}

function sync() {
  const { ctx, master } = state;
  if (!ctx) return;
  master.gain.setTargetAtTime(shouldRun() ? perceived(state.volume) : 0, ctx.currentTime, RAMP);
  // 'interrupted' (Safari, after a call or Siri) resumes on the next tap like 'suspended'
  if (shouldRun() && ctx.state !== 'running' && ctx.state !== 'closed' && !state.resuming) {
    state.resuming = true;
    ctx
      .resume()
      .catch(() => {})
      .finally(() => {
        state.resuming = false;
      });
  }
  if (!shouldRun() && ctx.state === 'running') {
    // let the master fade finish before freezing the clock
    const target = ctx;
    setTimeout(() => {
      if (!shouldRun() && target.state === 'running') target.suspend().catch(() => {});
    }, RAMP * 4000);
  }
  state.listeners.forEach((fn) => fn());
}

/**
 * Creates (first call) or resumes the context. Call it from a user gesture.
 * @returns {AudioContext|null}
 */
export function unlockAudio() {
  if (!audioSupported()) return null;
  if (!state.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    try {
      build(new AC({ latencyHint: 'interactive' }));
    } catch {
      return null;
    }
  }
  sync();
  return state.ctx;
}

/**
 * The live audio graph, or null while sound can't play (locked, muted,
 * hidden). A context that is just resuming counts as live: the tap that
 * unlocked it often also rolled the dice.
 */
export function audio() {
  const { ctx } = state;
  if (!ctx || !shouldRun() || (ctx.state !== 'running' && !state.resuming)) return null;
  return state;
}

/** The graph even while suspended (soundscapes keep their nodes across a mute). */
export const audioGraph = () => (state.ctx ? state : null);

export function setMasterVolume(volume) {
  state.volume = volume;
  const { ctx, master } = state;
  if (ctx && shouldRun()) master.gain.setTargetAtTime(perceived(volume), ctx.currentTime, RAMP);
}

/** Patch 4A: the Effects and Soundscapes sliders (0..1 each, under the master volume). */
export function setBusLevels({ sfx = state.sfxLevel, ambient = state.ambientLevel } = {}) {
  state.sfxLevel = sfx;
  state.ambientLevel = ambient;
  const { ctx } = state;
  if (!ctx) return;
  state.sfx.gain.setTargetAtTime(SFX_BASE * perceived(sfx), ctx.currentTime, RAMP);
  state.ambient.gain.setTargetAtTime(AMBIENT_BASE * perceived(ambient), ctx.currentTime, RAMP);
}

export function setMuted(muted) {
  if (state.muted === muted) return;
  state.muted = muted;
  sync();
}

export function setHidden(hidden) {
  if (state.hidden === hidden) return;
  state.hidden = hidden;
  sync();
}

/** Off the table (lobby, waiting room): fade out and sleep until a table opens again. */
export function setParked(parked) {
  if (state.parked === parked) return;
  state.parked = parked;
  sync();
}

/** Called when the engine starts or stops running (soundscapes re-sync). */
export function onAudioChange(fn) {
  state.listeners.add(fn);
  return () => state.listeners.delete(fn);
}

/* ------------------------------------------------------------- helpers */

/** A noise source starting at a random point of the shared buffer. */
export function noise(a, color = 'white', { loop = false } = {}) {
  const src = a.ctx.createBufferSource();
  src.buffer = a.noise[color];
  src.loop = loop;
  return src;
}

export function startNoise(src, t, duration) {
  const max = Math.max(0.01, NOISE_SECONDS - (duration ?? 0) - 0.05);
  if (duration === undefined) src.start(t, Math.random() * max);
  else src.start(t, Math.random() * max, duration + 0.02);
}

/** Gain envelope: silence → peak in `attack` → silence after `decay` (exponential). */
export function envelope(a, t, { attack = 0.003, decay = 0.2, peak = 1 }) {
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}

export function filter(a, type, frequency, Q = 0.7) {
  const f = a.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = Q;
  return f;
}

export function panner(a, pan) {
  if (!a.ctx.createStereoPanner) return a.ctx.createGain();
  const p = a.ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  return p;
}

/** Wires nodes in series and returns the first one. */
export function chain(...nodes) {
  for (let i = 0; i < nodes.length - 1; i += 1) nodes[i].connect(nodes[i + 1]);
  return nodes[0];
}

/** Sends a node to the hall reverb at `amount`. */
export function toHall(a, node, amount) {
  const send = a.ctx.createGain();
  send.gain.value = amount;
  node.connect(send);
  send.connect(a.hall);
}
