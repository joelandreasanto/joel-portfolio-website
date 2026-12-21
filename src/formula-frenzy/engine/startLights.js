/* ============================================================================
   FORMULA FRENZY — 5-LIGHT F1-STYLE START SEQUENCE RESOLUTION
   Latency-safe design: each player (or remote client) measures local
   reactionMs from lights-out and submits { playerId, reactionMs, jumpStart }.
   Fastest valid reaction starts P1; jump-starters skip their first round.
   ============================================================================ */

export function recordStartReaction(state, { playerId, reactionMs, jumpStart }) {
  if (state.phase !== 'startLights') return state;
  if (state.startLights.results[playerId]) return state;

  const results = {
    ...state.startLights.results,
    [playerId]: {
      playerId,
      reactionMs: jumpStart ? null : Math.max(1, Math.round(reactionMs)),
      jumpStart: Boolean(jumpStart),
    },
  };

  const allDone = state.players.every((p) => Boolean(results[p.id]));

  if (!allDone) {
    return {
      ...state,
      startLights: {
        ...state.startLights,
        results,
      },
    };
  }

  return finalizeStartGrid(state, results);
}

export function finalizeStartGrid(state, resultsInput = null) {
  const results = { ...(resultsInput || state.startLights.results) };

  // Any unreported player gets a default slow reaction (no jump penalty)
  for (const p of state.players) {
    if (!results[p.id]) {
      results[p.id] = { playerId: p.id, reactionMs: 4500, jumpStart: false };
    }
  }

  // Sort: valid reactions ascending by reactionMs, then jump-starters at the back
  const orderedPlayers = [...state.players]
    .map((p) => {
      const r = results[p.id];
      return {
        ...p,
        skipTurns: r.jumpStart ? 1 : 0,
        lastReactionMs: r.reactionMs,
        jumpStarted: r.jumpStart,
      };
    })
    .sort((a, b) => {
      if (a.jumpStarted !== b.jumpStarted) return a.jumpStarted ? 1 : -1;
      return (a.lastReactionMs ?? 9999) - (b.lastReactionMs ?? 9999);
    });

  // First non-jump-starting driver takes pole; if everyone jumped, P1 starts after penalty clears
  const firstValidIdx = orderedPlayers.findIndex((p) => p.skipTurns === 0);
  const startIdx = firstValidIdx >= 0 ? firstValidIdx : 0;

  const pole = orderedPlayers[0];
  const jumpNames = orderedPlayers.filter((p) => p.jumpStarted).map((p) => p.name);

  const summary = pole.jumpStarted
    ? 'Everyone jumped the start! Grid order reset after penalties.'
    : `${pole.name} takes Pole Position (${pole.lastReactionMs} ms)!${
        jumpNames.length ? ` Jump start (skip round 1): ${jumpNames.join(', ')}.` : ''
      }`;

  return {
    ...state,
    phase: 'playing',
    players: orderedPlayers,
    currentTurnIndex: startIdx,
    turnPhase: 'preRoll',
    startLights: {
      ...state.startLights,
      results,
      gridOrder: orderedPlayers.map((p) => p.id),
      resolved: true,
    },
    callout: { text: summary, tone: 'accent', seq: state.seq + 1 },
    log: [
      { seq: state.seq + 1, text: summary, tone: 'accent' },
      ...state.log,
    ].slice(0, 200),
  };
}
