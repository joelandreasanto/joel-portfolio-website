/* ============================================================================
   TOURIST TRAP — SOUND CONTROL (top bar)
   Speaker button = mute toggle (also the M key). The caret opens a small
   panel with the master volume and the biome soundscapes switch. Settings
   are saved with the other preferences on this device.
   ============================================================================ */

import { useEffect, useRef, useState } from 'react';
import { audioSupported } from '../../audio/audioEngine.js';
import { soundPrefs } from '../../audio/useGameAudio.js';
import MicroLabel from '../common/MicroLabel.jsx';

function SpeakerIcon({ level }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.2 6.1h2.4L8.2 3v10L4.6 9.9H2.2z" fill="currentColor" />
      {level === 0 ? (
        <path d="M10.6 6.2l3.6 3.6M14.2 6.2l-3.6 3.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      ) : (
        <>
          <path d="M10.4 5.9a3 3 0 0 1 0 4.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          {level > 0.45 && <path d="M12.3 4.1a5.6 5.6 0 0 1 0 7.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
        </>
      )}
    </svg>
  );
}

const typingInto = (el) => Boolean(el?.closest?.('input, textarea, select, [contenteditable="true"]'));

export default function SoundControl({ prefs, onSetPref }) {
  const { volume, muted, ambience } = soundPrefs(prefs);
  const [open, setOpen] = useState(false);
  const [alignLeft, setAlignLeft] = useState(false);
  const wrap = useRef(null);
  const silent = muted || volume === 0;
  const percent = Math.round(volume * 100);

  // Close the panel on an outside tap or Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrap.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // M mutes and unmutes (not while typing in chat or a form).
  useEffect(() => {
    const onKey = (e) => {
      if ((e.key !== 'm' && e.key !== 'M') || e.ctrlKey || e.metaKey || e.altKey || e.repeat || typingInto(e.target)) return;
      onSetPref('soundMuted', !muted);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [muted, onSetPref]);

  if (!audioSupported()) return null;

  return (
    <div ref={wrap} className="relative">
      <div className="flex overflow-hidden rounded-lg border border-[#2A303B] text-[#CBD5E1]">
        <button
          type="button"
          onClick={() => onSetPref('soundMuted', !muted)}
          aria-pressed={muted}
          aria-label={muted ? 'Turn sound on' : 'Mute sound'}
          title={muted ? 'Sound off (M to turn on)' : 'Sound on (M to mute)'}
          className={`tt-tap flex items-center px-2 py-1 hover:bg-[#1E2229] hover:text-white ${silent ? 'text-[#64748B]' : ''}`}
        >
          <SpeakerIcon level={silent ? 0 : volume} />
        </button>
        <button
          type="button"
          onClick={() => {
            // open toward the side of the screen that has room for the panel
            const rect = wrap.current?.getBoundingClientRect();
            setAlignLeft(Boolean(rect && rect.right < 272));
            setOpen((o) => !o);
          }}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Sound settings"
          title="Sound settings"
          className="tt-tap border-l border-[#2A303B] px-1.5 text-[10px] hover:bg-[#1E2229] hover:text-white"
        >
          ▾
        </button>
      </div>
      {open && (
        <div
          role="dialog"
          aria-label="Sound settings"
          className={`tt-fade-in absolute top-full z-40 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl ${alignLeft ? 'left-0' : 'right-0'} border border-[#2A303B] bg-[#14181E] p-3 text-left shadow-[0_18px_40px_rgba(0,0,0,0.45)]`}
        >
          <MicroLabel tone="accent">Sound</MicroLabel>
          <label className="mt-3 flex items-center gap-2 text-xs text-[#CBD5E1]">
            <span className="w-12 shrink-0">Volume</span>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={percent}
              onChange={(e) => {
                onSetPref('soundVolume', Number(e.target.value) / 100);
                if (muted) onSetPref('soundMuted', false);
              }}
              aria-valuetext={`${percent} percent`}
              className="tt-range min-w-0 flex-1"
            />
            <span className="w-9 shrink-0 text-right font-mono text-[11px] text-[#94A3B8]">{percent}%</span>
          </label>
          <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 text-xs text-[#CBD5E1]">
            <span>
              Biome soundscapes
              <span className="block text-[11px] text-[#64748B]">Waves, birds, bells, traffic or the terminal where your traveler stands</span>
            </span>
            <input type="checkbox" checked={ambience} onChange={(e) => onSetPref('ambience', e.target.checked)} className="h-4 w-4 shrink-0 accent-[#5EEAD4]" />
          </label>
          <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 text-xs text-[#CBD5E1]">
            <span>Mute everything</span>
            <input type="checkbox" checked={muted} onChange={(e) => onSetPref('soundMuted', e.target.checked)} className="h-4 w-4 shrink-0 accent-[#5EEAD4]" />
          </label>
          <p className="mt-3 border-t border-[#2A303B] pt-2 text-[11px] leading-snug text-[#64748B]">
            Every sound is synthesized live in your browser: no audio files.
            <span className="hidden [@media(pointer:fine)]:inline"> Press M to mute.</span>
          </p>
        </div>
      )}
    </div>
  );
}
