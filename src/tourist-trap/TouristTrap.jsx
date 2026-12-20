/* ============================================================================
   TOURIST TRAP — ENTRY POINT
   Lazy-loaded by src/App.jsx for the #tourist-trap route (and for invite
   links carrying ?room=CODE). Switches between the lobby, a local game
   (state in useTouristTrapGame) and an online room (OnlineRoom). The room
   code stays in the address bar while you are in a room, so a refresh
   rejoins and the address is itself the invite link. While the game is
   open the tab shows its own title and TT monogram favicon.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { useDocumentBranding } from './hooks/useDocumentBranding.js';
import { useTouristTrapGame } from './hooks/useTouristTrapGame.js';
import { onlineAvailable } from './net/firebaseConfig.js';
import { roomCodeFromLocation, setRoomInLocation } from './net/roomCodes.js';
import GameTable from './ui/GameTable.jsx';
import LobbyScreen from './ui/lobby/LobbyScreen.jsx';
import OnlineRoom from './ui/online/OnlineRoom.jsx';
import FirebaseSetupCallout from './ui/online/FirebaseSetupCallout.jsx';
import { RoomProblem } from './ui/online/RoomScreens.jsx';
import './styles/touristTrap.css';

export default function TouristTrap() {
  const { game, savedGame, prefs, dispatch, startGame, resumeGame, exitToLobby, discardSave, setPref } = useTouristTrapGame();
  // { code, autoJoin, attempt } while in an online room
  const [room, setRoom] = useState(() => {
    const code = roomCodeFromLocation();
    return code ? { code, autoJoin: false, attempt: 0 } : null;
  });

  useDocumentBranding();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const enterRoom = useCallback((code, { autoJoin }) => {
    setRoomInLocation(code);
    setRoom({ code, autoJoin, attempt: 0 });
    window.scrollTo(0, 0);
  }, []);

  const leaveRoom = useCallback(() => {
    setRoomInLocation(null);
    setRoom(null);
    window.scrollTo(0, 0);
  }, []);

  const retryRoom = useCallback(() => setRoom((r) => (r ? { ...r, autoJoin: false, attempt: r.attempt + 1 } : r)), []);

  if (room) {
    if (!onlineAvailable) {
      return (
        <RoomProblem
          code={room.code}
          error={{ code: 'unavailable', message: 'Online rooms aren’t set up on this site yet. You can still play solo against bots or pass-and-play on one device.' }}
          onBack={leaveRoom}
        >
          <FirebaseSetupCallout />
        </RoomProblem>
      );
    }
    return <OnlineRoom key={`${room.code}-${room.attempt}`} code={room.code} autoJoin={room.autoJoin} prefs={prefs} onSetPref={setPref} onLeave={leaveRoom} onRetry={retryRoom} />;
  }
  if (!game) {
    return (
      <LobbyScreen savedGame={savedGame} prefs={prefs} onSetPref={setPref} onStart={startGame} onResume={resumeGame} onDiscard={discardSave} onEnterRoom={enterRoom} />
    );
  }
  return <GameTable key={game.id} game={game} prefs={prefs} dispatch={dispatch} onSetPref={setPref} onExit={exitToLobby} />;
}
