/* ============================================================================
   COBBLECREST — ALL 5 PLAYABLE TOWN GAME MODES & SMART BOT BRAINS
   1. Free Roam (`roam`) — Explore all 4 districts, interiors, church & castle!
   2. Tag / Catch (`tag`) — Fast chase through alleys, stairs & doors!
   3. Hide & Seek (`hide`) — 15s hide head start + 2.0s center-screen gaze lock!
   4. Bow & Arrow (`archer`) — Hold-to-draw feel-aim archery (no crosshair!)
   5. Capture the Flag (`ctf`) — Red vs Blue team flag stands scaling with radius!
   ============================================================================ */

export const TOWN_MODES = [
  {
    id: 'roam',
    name: 'Free Roam',
    icon: '🏘️',
    accent: '#34d399',
    summary: 'Explore the Plaza, Gothic Church, Hillside Castle, Modern Quarter & Industrial Yard at your own pace.',
    controlsHint: 'WASD / Arrows move · Space jump · E doors · V 1st/3rd cam',
  },
  {
    id: 'tag',
    name: 'Tag / Catch',
    icon: '🏃',
    accent: '#fb7185',
    summary: 'One player is IT! Sprint, jump & weave through buildings and doors. Stay un-tagged to rack up points!',
    controlsHint: 'Shift sprint · E slam doors behind you · Touch to tag!',
  },
  {
    id: 'hide',
    name: 'Hide & Seek',
    icon: '👀',
    accent: '#a78bfa',
    summary: 'Hiders get 15s to hide indoors or up towers. Seeker catches Hiders by locking them in center screen for 2 seconds!',
    controlsHint: 'Center a Hider in view for 2.0s (clear sightline) to catch!',
  },
  {
    id: 'archer',
    name: 'Bow & Arrow',
    icon: '🏹',
    accent: '#fbbf24',
    summary: 'Feel-aim archery across rooftops & alleys! Hold F or Left-Click to draw your bow — no crosshair, pure arc feel!',
    controlsHint: 'Hold F or Left-Click to draw · Release to shoot!',
  },
  {
    id: 'ctf',
    name: 'Capture the Flag',
    icon: '🚩',
    accent: '#38bdf8',
    summary: 'Red vs Blue! Grab the glowing enemy flag across town and race it back to your base inside the play radius.',
    controlsHint: 'Run over enemy flag to grab · Return to your base to score!',
  },
];

export const PLAYER_PALETTE = [
  '#fb7185', // coral
  '#38bdf8', // sky
  '#34d399', // mint
  '#fbbf24', // amber
  '#a78bfa', // violet
  '#f97316', // tangerine
  '#2dd4bf', // teal
  '#e879f9', // orchid
];

export const BOT_ROSTER_NAMES = ['Clara', 'Lukas', 'Nadia', 'Matteo', 'Sora', 'Benoit', 'Kira'];

/**
 * Computes Red & Blue CTF Flag base coordinates cleanly inside the chosen play radius!
 */
export function getCtfFlagBases(playRadius) {
  const r = Math.max(48, playRadius);
  if (r <= 74) {
    return {
      red: { x: -24, y: 0, z: -26 },
      blue: { x: 24, y: 0, z: 26 },
    };
  }
  if (r <= 135) {
    return {
      red: { x: -64, y: 0, z: -42 },
      blue: { x: 96, y: 0, z: 36 },
    };
  }
  return {
    red: { x: -112, y: 0, z: -48 },
    blue: { x: 112, y: 0, z: 48 },
  };
}

/**
 * Filters valid navigation/hiding waypoints strictly inside the chosen Play Radius.
 */
export function getWaypointsInRadius(layout, playRadius) {
  const maxR = Math.max(24, playRadius - 4);
  const inside = layout.waypoints.filter((w) => Math.hypot(w.x, w.z) <= maxR);
  return inside.length > 0 ? inside : layout.spawns;
}

/**
 * Creates clean initial mode state for any of the 5 modes!
 */
export function createModeState(modeId, players, playRadius) {
  const scores = {};
  for (const p of players) scores[p.id] = 0;

  const bases = getCtfFlagBases(playRadius);
  const firstId = players[0]?.id || 'local';
  // In solo Hide & Seek, put player as Seeker on round 1 so they can immediately test the 2s gaze lock!
  const seekerId = firstId;

  return {
    modeId,
    playRadius,
    roundTime: modeId === 'roam' ? 0 : modeId === 'hide' ? 165 : 150,
    hideCountdown: modeId === 'hide' ? 15 : 0,
    itPlayerId: modeId === 'tag' ? players[players.length - 1]?.id || firstId : null,
    tagImmunity: 0,
    seekerId: modeId === 'hide' ? seekerId : null,
    caughtIds: [],
    scores,
    teamScores: { red: 0, blue: 0 },
    flags: {
      red: { x: bases.red.x, y: bases.red.y, z: bases.red.z, carrierId: null, atBase: true },
      blue: { x: bases.blue.x, y: bases.blue.y, z: bases.blue.z, carrierId: null, atBase: true },
    },
    banner:
      modeId === 'hide'
        ? 'Hiders have 15s to scatter and hide!'
        : modeId === 'tag'
          ? 'Tag! Sprint & dodge through alleys and buildings!'
          : modeId === 'archer'
            ? 'Bow & Arrow! Hold F or Click to draw — aim by feel!'
            : modeId === 'ctf'
              ? 'Capture the Flag! Grab the enemy flag & bring it home!'
              : 'Welcome to Cobblecrest — explore freely!',
    bannerTimer: 4.5,
  };
}

/**
 * Picks a smart AI navigation goal `(tx, tz)` for a bot based on the active mode!
 */
export function pickBotGoal(bot, allActors, modeState, layout) {
  const wps = getWaypointsInRadius(layout, modeState.playRadius);
  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)] || { x: 0, z: 10 };

  if (modeState.modeId === 'tag') {
    const isIt = modeState.itPlayerId === bot.id;
    if (isIt) {
      // Chase closest non-IT actor!
      let best = null;
      let bestD = Infinity;
      for (const a of allActors) {
        if (a.id === bot.id) continue;
        const d = Math.hypot(a.x - bot.x, a.z - bot.z);
        if (d < bestD) {
          bestD = d;
          best = a;
        }
      }
      if (best) return { x: best.x, z: best.z, sprint: true };
    } else {
      // Flee away from IT toward a far waypoint!
      const itActor = allActors.find((a) => a.id === modeState.itPlayerId);
      if (itActor) {
        let bestWp = pickRandom(wps);
        let bestScore = -Infinity;
        for (let i = 0; i < 8; i += 1) {
          const cand = pickRandom(wps);
          const distFromIt = Math.hypot(cand.x - itActor.x, cand.z - itActor.z);
          if (distFromIt > bestScore) {
            bestScore = distFromIt;
            bestWp = cand;
          }
        }
        return { x: bestWp.x, z: bestWp.z, sprint: Math.hypot(bot.x - itActor.x, bot.z - itActor.z) < 22 };
      }
    }
  }

  if (modeState.modeId === 'hide') {
    if (modeState.seekerId === bot.id) {
      if (modeState.hideCountdown > 0) return { x: 0, z: 8, sprint: false };
      return { ...pickRandom(wps), sprint: true };
    }
    // Hider: prefer indoor or outer hiding spots and stay put once settled!
    if (bot.settledHide && modeState.hideCountdown <= 0) {
      return { x: bot.x, z: bot.z, sprint: false, stay: true };
    }
    const indoors = wps.filter((w) => w.indoor);
    const pool = indoors.length > 0 && Math.random() < 0.65 ? indoors : wps;
    const spot = pickRandom(pool);
    return { x: spot.x, z: spot.z, sprint: true, isHideSpot: true };
  }

  if (modeState.modeId === 'ctf') {
    const enemyTeam = bot.team === 'red' ? 'blue' : 'red';
    const myBase = getCtfFlagBases(modeState.playRadius)[bot.team];
    const enemyFlag = modeState.flags[enemyTeam];
    if (enemyFlag.carrierId === bot.id) {
      return { x: myBase.x, z: myBase.z, sprint: true };
    }
    return { x: enemyFlag.x, z: enemyFlag.z, sprint: true };
  }

  // Free Roam or Archer: stroll/patrol lively waypoints around the town!
  const wp = pickRandom(wps);
  return { x: wp.x, z: wp.z, sprint: modeState.modeId === 'archer' };
}
