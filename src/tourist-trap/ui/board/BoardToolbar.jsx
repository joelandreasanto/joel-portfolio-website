/* ============================================================================
   TOURIST TRAP — BOARD TOOLBAR
   Floating controls over the board: the Owner Tile Glow toggle (Patch 4A
   name of the Ownership Map, default off, also in Live Settings) and the
   2D / 3D view switch. The Ownership Map lives in the shared preferences
   (prefs.ownershipMap), so both board views read the same switch.
   ============================================================================ */

import SegmentedControl from '../common/SegmentedControl.jsx';

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4Z" />
      <path d="M9 4v13M15 6.5v13" />
    </svg>
  );
}

/**
 * @param {object} props
 * @param {boolean} props.ownershipMap
 * @param {(on: boolean) => void} props.onToggleOwnership
 * @param {{id:string,label:string,title?:string,disabled?:boolean}[]} props.viewOptions
 * @param {string} props.boardView
 * @param {(id: string) => void} props.onChangeView
 */
export default function BoardToolbar({ ownershipMap, onToggleOwnership, viewOptions, boardView, onChangeView }) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-pressed={ownershipMap}
        onClick={() => onToggleOwnership(!ownershipMap)}
        title="Owner Tile Glow: softly tint every owned tile in its owner's color (2D and 3D)"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-[5px] text-xs font-medium backdrop-blur transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70 ${
          ownershipMap ? 'border-[#5EEAD4]/70 bg-[#5EEAD4]/15 text-[#5EEAD4]' : 'border-[#2A303B] bg-[#0B0D11]/80 text-[#94A3B8] hover:text-white'
        }`}
      >
        <MapIcon />
        <span className="hidden sm:inline">Owner glow</span>
        <span className="sr-only sm:hidden">Owner Tile Glow</span>
      </button>
      <SegmentedControl label="Board view" options={viewOptions} value={boardView} onChange={onChangeView} />
    </div>
  );
}
