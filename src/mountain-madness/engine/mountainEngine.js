/* ============================================================================
   MOUNTAIN MADNESS — PURE JS DETERMINISTIC GAME ENGINE
   - Interactive Deck Stack with automatic reshuffle when empty
   - Discreet multi-card Secret Pocket (up to 4 pocketable special cards;
     tucking a card lets you immediately draw the next card so opponents
     cannot tell you just pocketed a juicy Double ×2 or Give-Minus!)
   - Double ×2 combo: applies to your next Move card OR to a Give-Minus attack!
   - Mandatory Switch: must swap with another player
   - Trapdoors (visible drop), Mine Shafts (up/down mountain shortcuts),
     Tailwinds, Boulders, Pitons Shield protection
   - Independent Summit / 3D Castle Throne Room entry + Relic / Trapdoor resolution
   ============================================================================ */

import {
  CARD_BLUEPRINT,
  CASTLE_DROP_TILE,
  CLIMBER_ROSTER,
  MAX_DOOR_JUMP,
  MOUNTAIN_TILES,
  MYSTERY_DOOR_TILES,
  ROYAL_RELICS,
  THRONE_PROPS,
  TOTAL_TILES,
} from '../data/mountainConfig.js';

export const MAX_POCKET_SIZE = 4;

export function createRng(seed) {
  let s = (Number(seed) || 1337) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildFreshDeck(rng, serialStart = 1) {
  const cards = [];
  let serial = serialStart;
  for (const bp of CARD_BLUEPRINT) {
    for (let k = 0; k < bp.count; k += 1) {
      cards.push({
        uid: `c${serial}`,
        kind: bp.kind,
        value: bp.value,
        title: bp.title,
        subtitle: bp.subtitle,
        accent: bp.accent,
        pocketable: bp.pocketable,
      });
      serial += 1;
    }
  }
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return { cards, nextSerial: serial };
}

function clampTile(idx) {
  return Math.max(0, Math.min(TOTAL_TILES - 1, idx));
}

export function createMountainGame({
  players,
  seed = Date.now() % 1000000,
} = {}) {
  const rng = createRng(seed);
  const { cards: deck, nextSerial } = buildFreshDeck(rng, 1);

  // Pick randomized Royal Relic + secret hiding prop + 2 cheeky decoy trapdoor props!
  const relic = ROYAL_RELICS[Math.floor(rng() * ROYAL_RELICS.length)];
  const propIds = THRONE_PROPS.map((p) => p.id);
  for (let i = propIds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [propIds[i], propIds[j]] = [propIds[j], propIds[i]];
  }
  const relicPropId = propIds[0];
  const trapPropIds = [propIds[1], propIds[2]];

  const roster =
    players && players.length >= 2
      ? players
      : [
          { id: 'p0', name: 'You', isBot: false, avatar: CLIMBER_ROSTER[0] },
          { id: 'p1', name: 'Lumi', isBot: true, avatar: CLIMBER_ROSTER[1] },
          { id: 'p2', name: 'Milo', isBot: true, avatar: CLIMBER_ROSTER[2] },
        ];

  return {
    seed,
    rngStep: 0,
    seq: 0,
    deck,
    discard: [],
    reshuffleCount: 0,
    nextCardSerial: nextSerial,
    players: roster.map((p, idx) => {
      const av = p.avatar || CLIMBER_ROSTER[idx % CLIMBER_ROSTER.length];
      return {
        id: p.id || `p${idx}`,
        name: p.name || av.name,
        isBot: Boolean(p.isBot),
        color: av.color,
        cloak: av.cloak,
        hat: av.hat,
        accent: av.accent,
        tile: 0,
        pocket: [], // Secret multi-card pocket!
        doubleArmed: false, // True if player primed Double ×2 on this turn
        shielded: false, // Blocks next Give-Minus or Trapdoor!
        inThroneRoom: false,
        botThroneProgress: 0, // Independent AI search progress inside Castle Throne Room
      };
    }),
    turnIndex: 0,
    phase: 'draw', // 'draw' | 'card_choice' | 'choose_target' | 'finished'
    activeCard: null, // Card just drawn or played from pocket awaiting choice/target
    activeCardFromPocket: false,
    winnerId: null,
    lastEvent: null, // { id, kind, actorId, targetId, fromTile, toTile, via, text }
    log: ['Base Camp is ready! Draw from the stack to begin the climb.'],
    throneRoom: {
      relic,
      relicPropId,
      trapPropIds,
      inspectedByPlayer: {}, // { [playerId]: [propId, ...] }
    },
  };
}

function pushLog(state, text) {
  return [...state.log.slice(-28), text];
}

function advanceTurn(state) {
  const n = state.players.length;
  // Find next player who is still climbing on the mountain (or cycle if everyone is in Throne Room)
  for (let step = 1; step <= n; step += 1) {
    const idx = (state.turnIndex + step) % n;
    if (!state.players[idx].inThroneRoom) {
      return idx;
    }
  }
  return (state.turnIndex + 1) % n;
}

/**
 * Draw top card from stack, automatically reshuffling discard pile when depleted!
 */
function pullTopCard(state) {
  let deck = [...state.deck];
  let discard = [...state.discard];
  let reshuffleCount = state.reshuffleCount;
  let nextCardSerial = state.nextCardSerial;
  let reshuffled = false;

  if (deck.length === 0) {
    const rng = createRng(state.seed + state.seq * 7919 + (reshuffleCount + 1) * 3571);
    if (discard.length > 0) {
      deck = [...discard];
      discard = [];
      for (let i = deck.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
    } else {
      const fresh = buildFreshDeck(rng, nextCardSerial);
      deck = fresh.cards;
      nextCardSerial = fresh.nextSerial;
    }
    reshuffleCount += 1;
    reshuffled = true;
  }

  const card = deck.pop();
  return { card, deck, discard, reshuffleCount, nextCardSerial, reshuffled };
}

/**
 * Apply movement + any special tile landing effect (trapdoor, mine shaft, tailwind, boulder, castle gate).
 */
function movePlayerAndResolveTile(state, playerIndex, delta, reasonPrefix) {
  const players = state.players.map((p) => ({ ...p, pocket: [...p.pocket] }));
  const pl = players[playerIndex];
  const fromTile = pl.tile;
  let landTile = clampTile(fromTile + delta);
  let via = 'walk';
  let eventText = `${pl.name} ${reasonPrefix} (${delta >= 0 ? `+${delta}` : delta}) → Circle ${landTile}`;

  const tileDef = MOUNTAIN_TILES[landTile];
  let extraEvent = {};
  if (tileDef?.special) {
    const sp = tileDef.special;
    if (sp.type === 'trapdoor') {
      if (pl.shielded) {
        pl.shielded = false;
        eventText += ` · Pitons Shield caught the ${sp.label}!`;
      } else {
        via = 'trapdoor';
        landTile = sp.target;
        eventText += ` · ${sp.label} snapped open! Dropped to Circle ${landTile}!`;
      }
    } else if (sp.type === 'catapult') {
      via = 'catapult';
      landTile = sp.target;
      eventText += ` · ${sp.label} sprung! Launched UP to Circle ${landTile}!`;
    } else if (sp.type === 'mystery_door') {
      // RANDOM MYSTERY PORTAL WARP strictly on move end, within ±3 portals (fresh roll every time!)
      const k = sp.doorIndex;
      const candidates = [];
      for (let j = Math.max(0, k - MAX_DOOR_JUMP); j <= Math.min(MYSTERY_DOOR_TILES.length - 1, k + MAX_DOOR_JUMP); j += 1) {
        if (j !== k) candidates.push(j);
      }
      const doorRng = createRng(
        state.seed ^ ((state.seq + 1) * 48611) ^ ((playerIndex + 1) * 7919) ^ (landTile * 3571)
      );
      const destDoorIdx = candidates[Math.floor(doorRng() * candidates.length)];
      const destTile = MYSTERY_DOOR_TILES[destDoorIdx];
      const jumpDoors = destDoorIdx - k;
      via = jumpDoors > 0 ? 'door_up' : 'door_down';
      extraEvent = { fromDoorIndex: k, toDoorIndex: destDoorIdx, doorJump: jumpDoors };
      landTile = destTile;
      eventText += ` · Sucked into ${sp.label} → spat out ${Math.abs(jumpDoors)} portal${Math.abs(jumpDoors) > 1 ? 's' : ''} ${jumpDoors > 0 ? 'HIGHER' : 'LOWER'} at Circle ${landTile}!`;
    } else if (sp.type === 'tailwind') {
      via = 'tailwind';
      landTile = clampTile(landTile + sp.delta);
      eventText += ` · ${sp.label} lifted to Circle ${landTile}!`;
    } else if (sp.type === 'boulder') {
      via = 'boulder';
      landTile = clampTile(landTile + sp.delta);
      eventText += ` · ${sp.label} bumped back to Circle ${landTile}!`;
    }
  }

  pl.tile = landTile;
  if (landTile >= TOTAL_TILES - 1) {
    pl.tile = TOTAL_TILES - 1;
    pl.inThroneRoom = true;
    eventText = `${pl.name} reached the Summit Castle and entered the 3D Throne Room!`;
  }

  return {
    players,
    event: {
      id: state.seq + 1,
      kind: via,
      actorId: pl.id,
      fromTile,
      landTile: clampTile(fromTile + delta),
      toTile: pl.tile,
      ...extraEvent,
      text: eventText,
    },
    log: pushLog(state, eventText),
  };
}

/**
 * Pure reducer for all Mountain Madness game actions.
 */
export function mountainReducer(state, action) {
  if (state.phase === 'finished' && action.type !== 'RESET') return state;

  const curIdx = state.turnIndex;
  const curPlayer = state.players[curIdx];

  switch (action.type) {
    case 'DRAW_CARD': {
      if (state.phase !== 'draw') return state;
      const pulled = pullTopCard(state);
      const nextLog = pulled.reshuffled
        ? pushLog(state, 'Deck worn down — automatically reshuffled!')
        : state.log;

      const card = pulled.card;
      // Pocketable cards give the player the secret choice: Play Now OR Tuck in Pocket & Draw Next!
      if (card.pocketable && curPlayer.pocket.length < MAX_POCKET_SIZE) {
        return {
          ...state,
          seq: state.seq + 1,
          deck: pulled.deck,
          discard: pulled.discard,
          reshuffleCount: pulled.reshuffleCount,
          nextCardSerial: pulled.nextCardSerial,
          phase: 'card_choice',
          activeCard: card,
          activeCardFromPocket: false,
          log: nextLog,
          lastEvent: {
            id: state.seq + 1,
            kind: pulled.reshuffled ? 'reshuffle' : 'draw',
            actorId: curPlayer.id,
            text: `${curPlayer.name} drew from the stack.`,
          },
        };
      }

      // Mandatory Switch requires choosing another climber
      if (card.kind === 'switch') {
        return {
          ...state,
          seq: state.seq + 1,
          deck: pulled.deck,
          discard: pulled.discard,
          reshuffleCount: pulled.reshuffleCount,
          nextCardSerial: pulled.nextCardSerial,
          phase: 'choose_target',
          activeCard: card,
          activeCardFromPocket: false,
          log: pushLog(state, `${curPlayer.name} drew Switch Places! Must choose someone to swap with.`),
          lastEvent: {
            id: state.seq + 1,
            kind: 'switch_prompt',
            actorId: curPlayer.id,
            text: `${curPlayer.name} must switch circles with another climber!`,
          },
        };
      }

      // Give-Minus drawn when pocket is already full -> go straight to choose target
      if (card.kind === 'give_minus') {
        return {
          ...state,
          seq: state.seq + 1,
          deck: pulled.deck,
          discard: pulled.discard,
          reshuffleCount: pulled.reshuffleCount,
          nextCardSerial: pulled.nextCardSerial,
          phase: 'choose_target',
          activeCard: card,
          activeCardFromPocket: false,
          log: nextLog,
        };
      }

      // Double or Shield drawn when pocket is full -> activate immediately & allow next draw!
      if (card.kind === 'double' || card.kind === 'shield') {
        const players = state.players.map((p, i) =>
          i === curIdx
            ? {
                ...p,
                doubleArmed: card.kind === 'double' ? true : p.doubleArmed,
                shielded: card.kind === 'shield' ? true : p.shielded,
              }
            : p
        );
        return {
          ...state,
          seq: state.seq + 1,
          deck: pulled.deck,
          discard: [...pulled.discard, card],
          reshuffleCount: pulled.reshuffleCount,
          nextCardSerial: pulled.nextCardSerial,
          players,
          phase: 'draw',
          activeCard: null,
          log: pushLog(state, `${curPlayer.name} activated ${card.title}!`),
        };
      }

      // Normal Move or Back card -> pause in `card_reveal` so the player clearly sees
      // the illustrated card flip onto the center of the screen before stepping!
      return {
        ...state,
        seq: state.seq + 1,
        deck: pulled.deck,
        discard: pulled.discard,
        reshuffleCount: pulled.reshuffleCount,
        nextCardSerial: pulled.nextCardSerial,
        phase: 'card_reveal',
        activeCard: card,
        activeCardFromPocket: false,
        log: nextLog,
        lastEvent: {
          id: state.seq + 1,
          kind: pulled.reshuffled ? 'reshuffle' : 'card_reveal',
          actorId: curPlayer.id,
          text: `${curPlayer.name} drew ${card.title}!`,
        },
      };
    }

    case 'RESOLVE_DRAWN_CARD': {
      if (state.phase !== 'card_reveal' || !state.activeCard) return state;
      const card = state.activeCard;
      const mult = curPlayer.doubleArmed ? 2 : 1;
      const delta = card.value * mult;
      const armedText = mult === 2 ? `played ${card.title} (DOUBLED!)` : `used ${card.title}`;
      const moved = movePlayerAndResolveTile(state, curIdx, delta, armedText);
      moved.players[curIdx].doubleArmed = false;

      const nextState = {
        ...state,
        seq: state.seq + 1,
        discard: [...state.discard, card],
        players: moved.players,
        phase: 'draw',
        activeCard: null,
        activeCardFromPocket: false,
        lastEvent: moved.event,
        log: moved.log,
      };
      nextState.turnIndex = advanceTurn(nextState);
      return nextState;
    }

    case 'SLIP_ALL_RAIN': {
      // Rare alpine shower: every 10 seconds of rain, every climber outside the dry Castle slips 1 circle!
      if (state.phase === 'finished') return state;
      let slippedAny = false;
      const players = state.players.map((p) => {
        if (p.inThroneRoom || p.tile <= 0) return p;
        slippedAny = true;
        return { ...p, tile: Math.max(0, p.tile - 1) };
      });
      if (!slippedAny) return state;
      const msg = '🌧️ Slippery mountain rain! Every climber on the trail slid back 1 circle!';
      return {
        ...state,
        seq: state.seq + 1,
        players,
        log: pushLog(state, msg),
        lastEvent: {
          id: state.seq + 1,
          kind: 'rain_slip',
          text: msg,
        },
      };
    }

    case 'POCKET_DRAWN_CARD': {
      // Secretly tuck drawn pocketable card into player's pocket & immediately allow drawing the next card
      // without broadcasting what was pocketed!
      if (state.phase !== 'card_choice' || !state.activeCard?.pocketable) return state;
      if (curPlayer.pocket.length >= MAX_POCKET_SIZE) return state;

      const players = state.players.map((p, i) =>
        i === curIdx ? { ...p, pocket: [...p.pocket, state.activeCard] } : p
      );

      // Keep public log discreet so opponents cannot tell a special card was tucked!
      return {
        ...state,
        seq: state.seq + 1,
        players,
        phase: 'draw',
        activeCard: null,
        activeCardFromPocket: false,
        lastEvent: {
          id: state.seq + 1,
          kind: 'pocket_secret',
          actorId: curPlayer.id,
          text: `${curPlayer.name} continues their turn...`,
        },
      };
    }

    case 'PLAY_DRAWN_SPECIAL': {
      if (state.phase !== 'card_choice' || !state.activeCard) return state;
      const card = state.activeCard;

      if (card.kind === 'give_minus') {
        return {
          ...state,
          seq: state.seq + 1,
          phase: 'choose_target',
        };
      }
      if (card.kind === 'double') {
        const players = state.players.map((p, i) =>
          i === curIdx ? { ...p, doubleArmed: true } : p
        );
        return {
          ...state,
          seq: state.seq + 1,
          players,
          discard: [...state.discard, card],
          phase: 'draw',
          activeCard: null,
          log: pushLog(state, `${curPlayer.name} armed Double ×2 for this turn!`),
          lastEvent: {
            id: state.seq + 1,
            kind: 'double_armed',
            actorId: curPlayer.id,
            text: `${curPlayer.name} armed Double ×2!`,
          },
        };
      }
      if (card.kind === 'shield') {
        const players = state.players.map((p, i) =>
          i === curIdx ? { ...p, shielded: true } : p
        );
        return {
          ...state,
          seq: state.seq + 1,
          players,
          discard: [...state.discard, card],
          phase: 'draw',
          activeCard: null,
          log: pushLog(state, `${curPlayer.name} clipped on a Pitons Shield!`),
          lastEvent: {
            id: state.seq + 1,
            kind: 'shield',
            actorId: curPlayer.id,
            text: `${curPlayer.name} equipped Pitons Shield!`,
          },
        };
      }
      return state;
    }

    case 'PLAY_POCKET_CARD': {
      if (state.phase !== 'draw') return state;
      const cardIdx = curPlayer.pocket.findIndex((c) => c.uid === action.cardUid);
      if (cardIdx === -1) return state;
      const card = curPlayer.pocket[cardIdx];
      const nextPocket = curPlayer.pocket.filter((_, idx) => idx !== cardIdx);

      if (card.kind === 'double') {
        const players = state.players.map((p, i) =>
          i === curIdx ? { ...p, pocket: nextPocket, doubleArmed: true } : p
        );
        return {
          ...state,
          seq: state.seq + 1,
          players,
          discard: [...state.discard, card],
          log: pushLog(state, `${curPlayer.name} pulled Double ×2 from their pocket!`),
          lastEvent: {
            id: state.seq + 1,
            kind: 'double_armed',
            actorId: curPlayer.id,
            text: `${curPlayer.name} armed Double ×2 from pocket!`,
          },
        };
      }

      if (card.kind === 'shield') {
        const players = state.players.map((p, i) =>
          i === curIdx ? { ...p, pocket: nextPocket, shielded: true } : p
        );
        return {
          ...state,
          seq: state.seq + 1,
          players,
          discard: [...state.discard, card],
          log: pushLog(state, `${curPlayer.name} equipped a Pitons Shield from their pocket!`),
          lastEvent: {
            id: state.seq + 1,
            kind: 'shield',
            actorId: curPlayer.id,
            text: `${curPlayer.name} equipped Pitons Shield!`,
          },
        };
      }

      if (card.kind === 'give_minus') {
        const players = state.players.map((p, i) =>
          i === curIdx ? { ...p, pocket: nextPocket } : p
        );
        return {
          ...state,
          seq: state.seq + 1,
          players,
          phase: 'choose_target',
          activeCard: card,
          activeCardFromPocket: true,
        };
      }

      return state;
    }

    case 'RESOLVE_TARGET': {
      if (state.phase !== 'choose_target' || !state.activeCard) return state;
      const targetIdx = state.players.findIndex((p) => p.id === action.targetId);
      if (targetIdx === -1 || targetIdx === curIdx) return state;

      const card = state.activeCard;

      if (card.kind === 'switch') {
        const players = state.players.map((p) => ({ ...p, pocket: [...p.pocket] }));
        const aTile = players[curIdx].tile;
        const bTile = players[targetIdx].tile;
        players[curIdx].tile = bTile;
        players[targetIdx].tile = aTile;
        // If someone swapped onto the summit gate, they enter the Throne Room!
        if (players[curIdx].tile >= TOTAL_TILES - 1) players[curIdx].inThroneRoom = true;
        if (players[targetIdx].tile >= TOTAL_TILES - 1) players[targetIdx].inThroneRoom = true;
        else players[targetIdx].inThroneRoom = false;

        const msg = `${players[curIdx].name} swapped places with ${players[targetIdx].name} (Circle ${aTile} ↔ Circle ${bTile})!`;
        const nextState = {
          ...state,
          seq: state.seq + 1,
          players,
          discard: [...state.discard, card],
          phase: 'draw',
          activeCard: null,
          activeCardFromPocket: false,
          log: pushLog(state, msg),
          lastEvent: {
            id: state.seq + 1,
            kind: 'switch',
            actorId: players[curIdx].id,
            targetId: players[targetIdx].id,
            fromTile: aTile,
            toTile: bTile,
            text: msg,
          },
        };
        nextState.turnIndex = advanceTurn(nextState);
        return nextState;
      }

      if (card.kind === 'give_minus') {
        const mult = curPlayer.doubleArmed ? 2 : 1;
        const penalty = card.value * mult;
        const targetPl = state.players[targetIdx];

        if (targetPl.shielded) {
          const players = state.players.map((p, i) => {
            if (i === targetIdx) return { ...p, shielded: false };
            if (i === curIdx) return { ...p, doubleArmed: false };
            return p;
          });
          const msg = `${curPlayer.name} threw ${card.title}${mult === 2 ? ' (×2!)' : ''} at ${targetPl.name}, but Pitons Shield blocked it!`;
          const nextState = {
            ...state,
            seq: state.seq + 1,
            players,
            discard: [...state.discard, card],
            phase: 'draw',
            activeCard: null,
            activeCardFromPocket: false,
            log: pushLog(state, msg),
            lastEvent: {
              id: state.seq + 1,
              kind: 'shield_block',
              actorId: curPlayer.id,
              targetId: targetPl.id,
              text: msg,
            },
          };
          // Playing a pocket Give-Minus still lets you draw on your turn if it came from pocket!
          if (!state.activeCardFromPocket) {
            nextState.turnIndex = advanceTurn(nextState);
          }
          return nextState;
        }

        const moved = movePlayerAndResolveTile(
          state,
          targetIdx,
          penalty,
          `was hit by ${curPlayer.name}'s ${card.title}${mult === 2 ? ' (DOUBLED!)' : ''}`
        );
        moved.players[curIdx].doubleArmed = false;
        // If target was in Throne Room and got knocked back, they fall out onto the cliff!
        if (moved.players[targetIdx].tile < TOTAL_TILES - 1) {
          moved.players[targetIdx].inThroneRoom = false;
        }

        const nextState = {
          ...state,
          seq: state.seq + 1,
          players: moved.players,
          discard: [...state.discard, card],
          phase: 'draw',
          activeCard: null,
          activeCardFromPocket: false,
          lastEvent: { ...moved.event, kind: 'give_minus', attackerId: curPlayer.id },
          log: moved.log,
        };
        if (!state.activeCardFromPocket) {
          nextState.turnIndex = advanceTurn(nextState);
        }
        return nextState;
      }

      return state;
    }

    case 'INSPECT_THRONE_PROP': {
      // Independent real-time Throne Room inspection by a summit player!
      const pIdx = state.players.findIndex((p) => p.id === action.playerId);
      if (pIdx === -1 || !state.players[pIdx].inThroneRoom) return state;
      const propId = action.propId;
      const pl = state.players[pIdx];
      const prevList = state.throneRoom.inspectedByPlayer[pl.id] || [];

      // Found the Royal Relic -> VICTORY!
      if (propId === state.throneRoom.relicPropId) {
        const msg = `${pl.name} discovered the ${state.throneRoom.relic.name} inside the Throne Room and conquered the Mountain!`;
        return {
          ...state,
          seq: state.seq + 1,
          phase: 'finished',
          winnerId: pl.id,
          log: pushLog(state, msg),
          lastEvent: {
            id: state.seq + 1,
            kind: 'victory',
            actorId: pl.id,
            text: msg,
          },
        };
      }

      // Cheeky spring-loaded decoy trapdoor -> boots player back out above the clouds!
      if (state.throneRoom.trapPropIds.includes(propId)) {
        const players = state.players.map((p, i) =>
          i === pIdx ? { ...p, tile: CASTLE_DROP_TILE, inThroneRoom: false } : p
        );
        const msg = `TRAP! ${pl.name} triggered a cheeky Castle Trapdoor and bounced out to Circle ${CASTLE_DROP_TILE}!`;
        return {
          ...state,
          seq: state.seq + 1,
          players,
          throneRoom: {
            ...state.throneRoom,
            inspectedByPlayer: {
              ...state.throneRoom.inspectedByPlayer,
              [pl.id]: prevList.includes(propId) ? prevList : [...prevList, propId],
            },
          },
          log: pushLog(state, msg),
          lastEvent: {
            id: state.seq + 1,
            kind: 'throne_trap',
            actorId: pl.id,
            fromTile: TOTAL_TILES - 1,
            toTile: CASTLE_DROP_TILE,
            text: msg,
          },
        };
      }

      // Empty decoy prop
      const propLabel = THRONE_PROPS.find((pr) => pr.id === propId)?.label || 'prop';
      const msg = `${pl.name} checked the ${propLabel} — empty! Keep hunting!`;
      return {
        ...state,
        seq: state.seq + 1,
        throneRoom: {
          ...state.throneRoom,
          inspectedByPlayer: {
            ...state.throneRoom.inspectedByPlayer,
            [pl.id]: prevList.includes(propId) ? prevList : [...prevList, propId],
          },
        },
        log: pushLog(state, msg),
        lastEvent: {
          id: state.seq + 1,
          kind: 'throne_empty',
          actorId: pl.id,
          text: msg,
        },
      };
    }

    case 'BOT_THRONE_TICK': {
      // Independent background search for AI bots currently inside the 3D Throne Room
      const botIdx = state.players.findIndex((p) => p.id === action.playerId && p.isBot && p.inThroneRoom);
      if (botIdx === -1) return state;
      const bot = state.players[botIdx];
      const checked = state.throneRoom.inspectedByPlayer[bot.id] || [];
      const unchecked = THRONE_PROPS.filter((p) => !checked.includes(p.id));
      if (unchecked.length === 0) return state;
      const pick = unchecked[Math.floor((state.seq * 37 + botIdx * 13) % unchecked.length)];
      return mountainReducer(state, {
        type: 'INSPECT_THRONE_PROP',
        playerId: bot.id,
        propId: pick.id,
      });
    }

    default:
      return state;
  }
}

/**
 * Smart AI Bot turn decision helper (supports pocketing, Double + Give-Minus combos, and smart switching!).
 */
export function chooseBotAction(state) {
  if (state.phase === 'finished') return null;
  const cur = state.players[state.turnIndex];
  if (!cur?.isBot) return null;

  const rivals = state.players.filter((p) => p.id !== cur.id);
  const leader = [...rivals].sort((a, b) => b.tile - a.tile)[0];

  if (state.phase === 'draw') {
    // Combo check: if bot holds Double + Give-Minus and a rival is ahead or near top, unleash it!
    const doubleCard = cur.pocket.find((c) => c.kind === 'double');
    const minusCard = cur.pocket.find((c) => c.kind === 'give_minus');
    const shieldCard = cur.pocket.find((c) => c.kind === 'shield');

    if (shieldCard && !cur.shielded && cur.tile >= 45) {
      return { type: 'PLAY_POCKET_CARD', cardUid: shieldCard.uid };
    }
    if (doubleCard && minusCard && !cur.doubleArmed && leader && leader.tile >= 55) {
      return { type: 'PLAY_POCKET_CARD', cardUid: doubleCard.uid };
    }
    if (minusCard && (cur.doubleArmed || (leader && leader.tile >= 78))) {
      return { type: 'PLAY_POCKET_CARD', cardUid: minusCard.uid };
    }
    if (doubleCard && !cur.doubleArmed && cur.tile >= 86) {
      return { type: 'PLAY_POCKET_CARD', cardUid: doubleCard.uid };
    }
    return { type: 'DRAW_CARD' };
  }

  if (state.phase === 'card_reveal' && state.activeCard) {
    return { type: 'RESOLVE_DRAWN_CARD' };
  }

  if (state.phase === 'card_choice' && state.activeCard) {
    // Tuck Double or Give-Minus secretly if early in climb and pocket has room!
    if (
      state.activeCard.pocketable &&
      cur.pocket.length < MAX_POCKET_SIZE &&
      (state.activeCard.kind === 'double' || (state.activeCard.kind === 'give_minus' && (!leader || leader.tile < 40)))
    ) {
      return { type: 'POCKET_DRAWN_CARD' };
    }
    return { type: 'PLAY_DRAWN_SPECIAL' };
  }

  if (state.phase === 'choose_target' && state.activeCard && leader) {
    return { type: 'RESOLVE_TARGET', targetId: leader.id };
  }

  return null;
}
