/* ============================================================================
   TOURIST TRAP — LIVE SETTINGS (Patch 4A)
   The top bar's gear: every table option can change mid-game, not just in
   the lobby. Auto-Move, Owner Tile Glow, Street-View Hologram Labels, Fast
   Bots, Shadows and the audio volumes (master, effects, soundscapes). All of
   them are preferences of this device and are saved with the others; in an
   online room the bot pace belongs to the room host.
   ============================================================================ */

import { soundPrefs } from '../../audio/useGameAudio.js';
import Modal from '../common/Modal.jsx';
import MicroLabel from '../common/MicroLabel.jsx';

function Toggle({ label, hint, checked, onChange, disabled = false }) {
  return (
    <label className={`flex items-center justify-between gap-3 py-2 text-sm ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <span className="min-w-0">
        <span className="block font-medium text-[#E2E8F0]">{label}</span>
        {hint && <span className="block text-xs text-[#64748B]">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full border border-[#2A303B] bg-[#0F1217] transition-colors peer-checked:border-[#5EEAD4]/70 peer-checked:bg-[#5EEAD4]/25 peer-focus-visible:ring-2 peer-focus-visible:ring-[#5EEAD4]/70" />
        <span className="absolute left-1 h-4 w-4 rounded-full bg-[#64748B] transition-transform peer-checked:translate-x-5 peer-checked:bg-[#5EEAD4]" />
      </span>
    </label>
  );
}

function Slider({ label, value, onChange, disabled = false }) {
  const percent = Math.round(value * 100);
  return (
    <label className={`flex items-center gap-3 py-1.5 text-sm text-[#CBD5E1] ${disabled ? 'opacity-50' : ''}`}>
      <span className="w-28 shrink-0">{label}</span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={percent}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        aria-valuetext={`${percent} percent`}
        className="tt-range min-w-0 flex-1"
      />
      <span className="w-10 shrink-0 text-right font-mono text-xs text-[#94A3B8]">{percent}%</span>
    </label>
  );
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {object} props.prefs
 * @param {(key:string, value:any) => void} props.onSetPref
 * @param {'relaxed'|'fast'} props.botSpeed
 * @param {((speed:'relaxed'|'fast') => void)|null} props.onSetBotSpeed null when this screen may not change it
 * @param {boolean} props.shadows current shadow setting
 */
export default function LiveSettings({ open, onClose, prefs, onSetPref, botSpeed, onSetBotSpeed, shadows }) {
  const sound = soundPrefs(prefs);
  return (
    <Modal open={open} onClose={onClose} kicker="Live settings" title="Table settings" width="max-w-md">
      <div className="divide-y divide-[#2A303B]">
        <section className="pb-2">
          <MicroLabel tone="accent">Gameplay</MicroLabel>
          <Toggle
            label="Auto-Move"
            hint="Walk every roll automatically. Off: step tile by tile (Space / → / click the next tile)."
            checked={Boolean(prefs.autoMove)}
            onChange={(on) => onSetPref('autoMove', on)}
          />
          <Toggle
            label="Fast Bots"
            hint={onSetBotSpeed ? 'Bots act at a quick clip instead of a readable ~0.8 s per move.' : 'Set by the room host.'}
            checked={botSpeed === 'fast'}
            disabled={!onSetBotSpeed}
            onChange={(on) => onSetBotSpeed?.(on ? 'fast' : 'relaxed')}
          />
        </section>
        <section className="py-2">
          <MicroLabel tone="accent">Board</MicroLabel>
          <Toggle
            label="Owner Tile Glow"
            hint="Softly tint owned tiles in their owner’s color, in 2D and 3D."
            checked={Boolean(prefs.ownershipMap)}
            onChange={(on) => onSetPref('ownershipMap', on)}
          />
          <Toggle
            label="Street-View Hologram Labels"
            hint="Floating name, owner and fee above nearby tiles in the 3rd- and 1st-person views."
            checked={prefs.holoLabels !== false}
            onChange={(on) => onSetPref('holoLabels', on)}
          />
          <Toggle label="Shadows" hint="Sun and moon shadows on the 3D table. Off is lighter on older devices." checked={shadows} onChange={(on) => onSetPref('shadows', on ? 'high' : 'off')} />
        </section>
        <section className="pt-2">
          <MicroLabel tone="accent">Audio</MicroLabel>
          <Slider
            label="Master volume"
            value={sound.volume}
            onChange={(v) => {
              onSetPref('soundVolume', v);
              if (sound.muted) onSetPref('soundMuted', false);
            }}
          />
          <Slider label="Effects" value={sound.sfxVolume} disabled={sound.muted} onChange={(v) => onSetPref('sfxVolume', v)} />
          <Slider label="Soundscapes" value={sound.ambienceVolume} disabled={sound.muted || !sound.ambience} onChange={(v) => onSetPref('ambienceVolume', v)} />
          <Toggle label="Site soundscapes" hint="Waves, rainforest, temple bells, traffic or the terminal where your traveler stands." checked={sound.ambience} onChange={(on) => onSetPref('ambience', on)} />
          <Toggle label="Mute everything" hint="Also the M key." checked={sound.muted} onChange={(on) => onSetPref('soundMuted', on)} />
        </section>
      </div>
    </Modal>
  );
}
