/* ============================================================================
   TOURIST TRAP — ENTRY POINT
   Lazy-loaded by src/App.jsx for the #tourist-trap route. Switches between
   the lobby and the game table; all state lives in useTouristTrapGame.
   ============================================================================ */

import { useEffect } from 'react';
import { useTouristTrapGame } from './hooks/useTouristTrapGame.js';
import GameTable from './ui/GameTable.jsx';
import LobbyScreen from './ui/lobby/LobbyScreen.jsx';
import './styles/touristTrap.css';

export default function TouristTrap() {
  const { game, savedGame, prefs, dispatch, startGame, resumeGame, exitToLobby, discardSave, setPref } = useTouristTrapGame();

  useEffect(() => {
    const previous = document.title;
    document.title = 'Tourist Trap · Joël Santo';
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, []);

  if (!game) {
    return <LobbyScreen savedGame={savedGame} prefs={prefs} onSetPref={setPref} onStart={startGame} onResume={resumeGame} onDiscard={discardSave} />;
  }
  return <GameTable key={game.id} game={game} prefs={prefs} dispatch={dispatch} onSetPref={setPref} onExit={exitToLobby} />;
}
