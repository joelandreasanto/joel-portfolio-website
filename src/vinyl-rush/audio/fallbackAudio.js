/* ============================================================================
   VINYL RUSH — RETRO 80S DISCO SOUND EFFECTS & ZERO-LOGIN FALLBACK AUDIO
   - Synthesized Web Audio sfx (needle drop, buzz-in synth, disco chime,
     steal fanfare, wrong buzzer, victory arpeggio)
   - Instant zero-login fallback lookup (iTunes public preview) when Host
     Spotify + Live Broadcast is not active (e.g. quick solo practice or
     testing on a phone without Spotify connected!).
   ============================================================================ */

class VinylAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  tone(freq, dur = 0.14, type = 'triangle', vol = 0.12, delay = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  playNeedleDrop() {
    this.tone(180, 0.08, 'sine', 0.1, 0);
    this.tone(360, 0.12, 'triangle', 0.08, 0.05);
  }

  playBuzzIn() {
    this.tone(523.25, 0.11, 'sawtooth', 0.11, 0);
    this.tone(783.99, 0.18, 'sawtooth', 0.12, 0.08);
  }

  playTick() {
    this.tone(660, 0.05, 'sine', 0.06, 0);
  }

  playCorrect() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.12, i * 0.075));
  }

  playSteal() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, i) => this.tone(f, 0.2, 'sawtooth', 0.09, i * 0.065));
  }

  playMiss() {
    this.tone(240, 0.2, 'sawtooth', 0.1, 0);
    this.tone(175, 0.34, 'sawtooth', 0.11, 0.14);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
    notes.forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.13, i * 0.1));
  }
}

export const vinylSfx = new VinylAudioEngine();

const previewCache = new Map();
const pendingFetches = new Map();

/**
 * Synchronous cache check so mobile Safari / Chrome tap handlers can call
 * `audio.play()` immediately inside a user gesture without losing activation!
 */
export function getCachedFallbackPreviewUrl(track) {
  if (!track?.id) return null;
  return previewCache.get(track.id) ?? null;
}

/**
 * Fetches an instant unauthenticated audio preview via Apple's public iTunes Search API.
 * Used cleanly as fallback when Host Spotify is not connected (or on mobile speaker mode!).
 */
export async function fetchFallbackPreviewUrl(track) {
  if (!track?.id) return null;
  if (previewCache.has(track.id)) return previewCache.get(track.id);
  if (pendingFetches.has(track.id)) return pendingFetches.get(track.id);

  const req = (async () => {
    try {
      const term = encodeURIComponent(`${track.title} ${track.artist}`);
      const resp = await fetch(
        `https://itunes.apple.com/search?term=${term}&media=music&entity=song&limit=5`
      );
      if (!resp.ok) return null;
      const data = await resp.json();
      const results = data?.results || [];
      const hit = results.find((r) => Boolean(r.previewUrl));
      const url = hit?.previewUrl || null;
      if (url) previewCache.set(track.id, url);
      return url;
    } catch {
      return null;
    } finally {
      pendingFetches.delete(track.id);
    }
  })();

  pendingFetches.set(track.id, req);
  return req;
}

/**
 * Fire-and-forget warm-up so the Host's phone already has the preview URL ready
 * before they tap "Spin Track".
 */
export function prefetchFallbackPreviewUrl(track) {
  if (!track?.id || previewCache.has(track.id)) return;
  fetchFallbackPreviewUrl(track).catch(() => {});
}
