/* ============================================================================
   TOURIST TRAP — ONLINE ROOM (Section 9, Phase 3)
   One private room from this browser's point of view: connecting, taking a
   seat, the waiting room, then the shared game table. The table is the
   same GameTable as solo play, told which seat is this device's, with a
   banner whenever the connection drops or the table needs a reload.
   ============================================================================ */

import { useOnlineRoom } from '../../hooks/useOnlineRoom.js';
import Button from '../common/Button.jsx';
import GameTable from '../GameTable.jsx';
import RoomLobby from './RoomLobby.jsx';
import { RoomBusy, RoomProblem, SeatForm } from './RoomScreens.jsx';

function TableBanner({ connected, trouble }) {
  if (trouble) {
    const text = trouble === 'desync' ? 'This screen fell out of step with the table.' : trouble;
    return (
      <div role="alert" className="tt-fade-in fixed left-1/2 top-3 z-50 flex w-[min(92vw,30rem)] -translate-x-1/2 items-center gap-3 rounded-xl border border-[#7F1D1D] bg-[#2A1517]/95 px-3 py-2 text-sm text-[#FCA5A5] shadow-xl backdrop-blur">
        <span className="min-w-0 flex-1">{text} Reload to catch up: your seat is safe.</span>
        <Button size="sm" variant="danger" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    );
  }
  if (!connected) {
    return (
      <div role="status" className="tt-fade-in fixed left-1/2 top-3 z-50 flex w-[min(92vw,30rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-[#FBBF24]/50 bg-[#2A1F10]/95 px-3 py-2 text-sm text-[#FDE68A] shadow-xl backdrop-blur">
        <span className="tt-pulse h-2 w-2 shrink-0 rounded-full bg-[#FBBF24]" aria-hidden="true" />
        Connection lost. Reconnecting… your moves go through as soon as you’re back.
      </div>
    );
  }
  return null;
}

/**
 * @param {object} props
 * @param {string} props.code
 * @param {boolean} props.autoJoin   the lobby already asked for a name: sit down straight away
 * @param {object} props.prefs
 * @param {(key: string, value: unknown) => void} props.onSetPref
 * @param {() => void} props.onLeave  back to the local lobby
 * @param {() => void} props.onRetry  reconnect from scratch
 */
export default function OnlineRoom({ code, autoJoin, prefs, onSetPref, onLeave, onRetry }) {
  const room = useOnlineRoom({
    code,
    wish: prefs.online,
    autoJoin,
    onIdentity: (identity) => onSetPref('online', identity),
    onLeave,
  });

  if (room.stage === 'error') return <RoomProblem code={code} error={room.error} onBack={room.leave} onRetry={onRetry} />;
  if (room.stage === 'seat') return <SeatForm code={code} initial={prefs.online} onJoin={room.join} onBack={room.leave} />;
  if (room.stage !== 'room' || !room.room.status) {
    return <RoomBusy code={code} title={room.stage === 'joining' ? 'Taking your seat' : 'Connecting'} message={`Room ${code}`} />;
  }
  if (room.room.status === 'lobby') return <RoomLobby room={room} />;
  if (!room.game) {
    if (room.trouble) return <RoomProblem code={code} error={{ code: 'table', message: room.trouble === 'desync' ? 'This screen fell out of step with the table.' : room.trouble }} onBack={room.leave} onRetry={onRetry} />;
    return <RoomBusy code={code} title="Boarding" message="Loading the table…" />;
  }

  return (
    <>
      <GameTable
        key={room.game.id}
        game={room.game}
        prefs={prefs}
        dispatch={room.dispatch}
        onSetPref={onSetPref}
        onExit={room.leave}
        online={{
          localId: room.localPlayerId,
          seatStatus: room.seatStatus,
          code,
          connected: room.connected,
          isOwner: room.room.isOwner,
          botSpeed: room.room.botSpeed,
          onSetBotSpeed: room.setBotSpeed,
        }}
      />
      <TableBanner connected={room.connected} trouble={room.trouble} />
    </>
  );
}
