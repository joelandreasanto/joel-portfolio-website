/* ============================================================================
   MOUNTAIN MADNESS — PURE JS DETERMINISTIC GAME ENGINE
   - Weighted 60-card bell-curve deck (+1..+10 peaking at +4/+5) + reshuffle
   - Discreet multi-card Secret Pocket (up to 4 special cards)
   - STACKABLE MINUS COUNTER-CHAIN (`phase: 'counter_chain'`):
     Always passes straight to the next climber in turn order (never target-picking!).
     Example: Player A plays ×2 + -2 (-4) -> Next climber B counters with -4 ->
     (-2 + -4) × 2 = -12 passed on to the next climber in turn order!
   - Reliable Trapdoors, Catapults, ±3 Mystery Portals, Updrafts & Boulders
     (with `hazardKind` preserved across every move source + clear Shield alerts!)
   - Grand Multi-Room Castle Hall Finale: NO setback trapdoors! Search close-up
     for the randomized Secret Mechanism (torch/book/armor/portrait) to slide
     open the hidden stone passage and reach the Summit Crown to win!
   ============================================================================ */

import {
  CARD_BLUEPRINT,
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

  // Pick randomized Secret Mechanism prop inside the grand Castle Hall!
  const relic = ROYAL_RELICS[0];
  const propIds = THRONE_PROPS.map((p) => p.id);
  const secretPropId = propIds[Math.floor(rng() * propIds.length)];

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
        pocket: [],
        doubleArmed: false,
        shielded: false,
        inThroneRoom: false,
      };
    }),
    turnIndex: 0,
    phase: 'draw', // 'draw' | 'card_reveal' | 'card_choice' | 'choose_target' | 'counter_chain' | 'finished'
    activeCard: null,
    activeCardFromPocket: false,
    attackChain: null, // { originTurnIndex, fromPocket, attackerId, targetId, baseMinus, multiplier, cardsPlayed }
    winnerId: null,
    lastEvent: null,
    log: ['Base Camp is ready! Draw from the stack to begin the climb.'],
    throneRoom: {
      relic,
      relicPropId: secretPropId,
      trapPropIds: [], // Zero setback trapdoors — stay in the Castle and hunt the hidden door!
      inspectedByPlayer: {},
      secretDoorOpenByPlayer: {}, // { [playerId]: true } once the hidden latch is found!
    },
  };
}

function pushLog(state, text) {
  return [...state.log.slice(-28), text];
}

function advanceTurn(state, fromIdx = state.turnIndex) {
  const n = state.players.length;
  for (let step = 1; step <= n; step += 1) {
    const idx = (fromIdx + step) % n;
    if (!state.players[idx].inThroneRoom) {
      return idx;
    }
  }
  return (fromIdx + 1) % n;
}

/**
 * Returns the next climber index in turn order who is still on the mountain
 * (not inside the Castle). Returns -1 if no other climber is outside the Castle.
 */
export function nextMinusTargetIndex(players, fromIdx) {
  const n = players.length;
  for (let step = 1; step < n; step += 1) {
    const idx = (fromIdx + step) % n;
    if (!players[idx].inThroneRoom) return idx;
  }
  return -1;
}

/**
 * Returns all rivals who are still climbing outside the Summit Castle
 * (climbers inside the Castle are safe from Switch Places & mountain attacks!).
 */
export function getSwitchableRivals(players, fromIdx) {
  return players.filter((p, idx) => idx !== fromIdx && !p.inThroneRoom);
}

function startMinusChain(state, curIdx, card, playersBefore, discardBefore, fromPocket, extraDeckFields = {}) {
  const curPlayer = playersBefore[curIdx];
  const targetIdx = nextMinusTargetIndex(playersBefore, curIdx);

  if (targetIdx === -1) {
    const msg = `${curPlayer.name} played ${card.title}, but all other climbers are already inside the Castle!`;
    const nextState = {
      ...state,
      ...extraDeckFields,
      seq: state.seq + 1,
      players: playersBefore,
      discard: [...discardBefore, card],
      phase: 'draw',
      activeCard: null,
      activeCardFromPocket: false,
      log: pushLog(state, msg),
      lastEvent: {
        id: state.seq + 1,
        kind: 'minus_no_target',
        actorId: curPlayer.id,
        text: msg,
      },
    };
    if (!fromPocket) nextState.turnIndex = advanceTurn(nextState, curIdx);
    return nextState;
  }

  const mult = curPlayer.doubleArmed ? 2 : 1;
  const baseMinus = Math.abs(card.value);
  const totalDrop = baseMinus * mult;
  const targetPl = playersBefore[targetIdx];

  const players = playersBefore.map((p, i) =>
    i === curIdx ? { ...p, doubleArmed: false } : p
  );

  const label = mult === 2 ? `×2 + ${card.title}` : card.title;
  const msg = `⚡ ${curPlayer.name} sent ${label} (-${totalDrop} tiles) to ${targetPl.name}! Counter & pass it on, or take the hit!`;

  return {
    ...state,
    ...extraDeckFields,
    seq: state.seq + 1,
    players,
    discard: [...discardBefore, card],
    phase: 'counter_chain',
    activeCard: null,
    activeCardFromPocket: false,
    attackChain: {
      originTurnIndex: curIdx,
      fromPocket: Boolean(fromPocket),
      attackerId: curPlayer.id,
      targetId: targetPl.id,
      baseMinus,
      multiplier: mult,
      cardsPlayed: [{ by: curPlayer.name, label }],
    },
    log: pushLog(state, msg),
    lastEvent: {
      id: state.seq + 1,
      kind: 'counter_chain_start',
      actorId: curPlayer.id,
      targetId: targetPl.id,
      text: msg,
    },
  };
}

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
 * Resolves any special tile landing effect (Trapdoor, Catapult, Mystery Portal ±3,
 * Updraft, Boulder, or Summit Castle Gate) for a climber who just landed on `landedAt`.
 * Used identically for card moves, counter-hits, AND Alpine Rain slips!
 */
function resolveTileSpecial(state, pl, playerIndex, landedAt, rngSalt = 0) {
  let finalTile = landedAt;
  let hazardKind = 'walk';
  let note = '';
  let extraEvent = {};

  const tileDef = MOUNTAIN_TILES[landedAt];
  if (tileDef?.special) {
    const sp = tileDef.special;
    if (sp.type === 'trapdoor') {
      if (pl.shielded) {
        pl.shielded = false;
        hazardKind = 'shield_trapdoor';
        note = `🛡️ Pitons Shield saved ${pl.name} from the ${sp.label}!`;
      } else {
        hazardKind = 'trapdoor';
        finalTile = sp.target;
        note = `${sp.label} snapped open! Dropped to Tile ${finalTile}!`;
      }
    } else if (sp.type === 'catapult') {
      hazardKind = 'catapult';
      finalTile = sp.target;
      note = `${sp.label} sprung! Launched UP to Tile ${finalTile}!`;
    } else if (sp.type === 'mystery_door') {
      const k = sp.doorIndex;
      const candidates = [];
      for (
        let j = Math.max(0, k - MAX_DOOR_JUMP);
        j <= Math.min(MYSTERY_DOOR_TILES.length - 1, k + MAX_DOOR_JUMP);
        j += 1
      ) {
        if (j !== k) candidates.push(j);
      }
      const doorRng = createRng(
        state.seed ^
          ((state.seq + 1) * 48611) ^
          ((playerIndex + 1) * 7919) ^
          (landedAt * 3571) ^
          (rngSalt * 104729)
      );
      const destDoorIdx = candidates[Math.floor(doorRng() * candidates.length)];
      const destTile = MYSTERY_DOOR_TILES[destDoorIdx];
      const jumpDoors = destDoorIdx - k;
      hazardKind = jumpDoors > 0 ? 'door_up' : 'door_down';
      extraEvent = { fromDoorIndex: k, toDoorIndex: destDoorIdx, doorJump: jumpDoors };
      finalTile = destTile;
      note = `Sucked into ${sp.label} → spat out ${Math.abs(jumpDoors)} portal${Math.abs(jumpDoors) > 1 ? 's' : ''} ${jumpDoors > 0 ? 'HIGHER' : 'LOWER'} at Tile ${finalTile}!`;
    } else if (sp.type === 'tailwind') {
      hazardKind = 'tailwind';
      finalTile = clampTile(landedAt + sp.delta);
      note = `${sp.label} lifted to Tile ${finalTile}!`;
    } else if (sp.type === 'boulder') {
      hazardKind = 'boulder';
      finalTile = clampTile(landedAt + sp.delta);
      note = `${sp.label} bumped back to Tile ${finalTile}!`;
    }
  }

  pl.tile = finalTile;
  let reachedCastle = false;
  if (finalTile >= TOTAL_TILES - 1) {
    pl.tile = TOTAL_TILES - 1;
    pl.inThroneRoom = true;
    reachedCastle = true;
  }

  return { finalTile: pl.tile, hazardKind, note, extraEvent, reachedCastle };
}

/**
 * Applies movement + resolves any special tile landing effect (Trapdoor, Catapult,
 * Mystery Portal ±3, Updraft, Boulder, or Summit Castle Gate!).
 */
function movePlayerAndResolveTile(state, playerIndex, delta, reasonPrefix) {
  const players = state.players.map((p) => ({ ...p, pocket: [...p.pocket] }));
  const pl = players[playerIndex];
  const fromTile = pl.tile;
  const landedAt = clampTile(fromTile + delta);
  let eventText = `${pl.name} ${reasonPrefix} (${delta >= 0 ? `+${delta}` : delta} tiles) → Tile ${landedAt}`;

  const resolved = resolveTileSpecial(state, pl, playerIndex, landedAt);
  if (resolved.note) {
    eventText += ` · ${resolved.note}`;
  }
  if (resolved.reachedCastle) {
    eventText = `${pl.name} reached the Summit Castle and entered the Great Hall!`;
  }

  return {
    players,
    event: {
      id: state.seq + 1,
      kind: resolved.hazardKind,
      hazardKind: resolved.hazardKind,
      actorId: pl.id,
      fromTile,
      landTile: landedAt,
      toTile: pl.tile,
      ...resolved.extraEvent,
      text: eventText,
    },
    log: pushLog(state, eventText),
  };
}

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

      if (card.kind === 'switch') {
        const switchTargets = getSwitchableRivals(state.players, curIdx);
        if (switchTargets.length === 0) {
          const msg = `${curPlayer.name} drew Switch Places, but all other climbers are already safe inside the Castle!`;
          const nextState = {
            ...state,
            seq: state.seq + 1,
            deck: pulled.deck,
            discard: [...pulled.discard, card],
            reshuffleCount: pulled.reshuffleCount,
            nextCardSerial: pulled.nextCardSerial,
            phase: 'draw',
            activeCard: null,
            activeCardFromPocket: false,
            log: pushLog(state, msg),
            lastEvent: {
              id: state.seq + 1,
              kind: 'switch_no_target',
              actorId: curPlayer.id,
              text: msg,
            },
          };
          nextState.turnIndex = advanceTurn(nextState);
          return nextState;
        }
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
          log: pushLog(state, `${curPlayer.name} drew Switch Places! Must choose a climber on the mountain to swap with.`),
          lastEvent: {
            id: state.seq + 1,
            kind: 'switch_prompt',
            actorId: curPlayer.id,
            text: `${curPlayer.name} must switch tiles with another climber!`,
          },
        };
      }

      if (card.kind === 'give_minus') {
        return startMinusChain(
          { ...state, log: nextLog },
          curIdx,
          card,
          state.players,
          pulled.discard,
          false,
          {
            deck: pulled.deck,
            reshuffleCount: pulled.reshuffleCount,
            nextCardSerial: pulled.nextCardSerial,
          }
        );
      }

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
      if (state.phase === 'finished') return state;
      let slippedAny = false;
      const slipDetails = [];
      const hazardNotes = [];
      const players = state.players.map((p, pIdx) => {
        if (p.inThroneRoom || p.tile <= 0) return p;
        slippedAny = true;
        const copy = { ...p, pocket: [...p.pocket] };
        const fromTile = copy.tile;
        const landedAt = Math.max(0, fromTile - 1);
        const resolved = resolveTileSpecial(state, copy, pIdx, landedAt, pIdx + 17);
        slipDetails.push({
          playerId: copy.id,
          fromTile,
          landTile: landedAt,
          toTile: copy.tile,
          hazardKind: resolved.hazardKind,
          ...resolved.extraEvent,
        });
        if (resolved.note) {
          hazardNotes.push(`${copy.name}: ${resolved.note}`);
        }
        return copy;
      });
      if (!slippedAny) return state;
      const msg =
        hazardNotes.length > 0
          ? `🌧️ Alpine rain! Climbers slipped -1 tile · ${hazardNotes.join(' · ')}`
          : '🌧️ Slippery mountain rain! Every climber on the trail slid back 1 tile!';
      return {
        ...state,
        seq: state.seq + 1,
        players,
        log: pushLog(state, msg),
        lastEvent: {
          id: state.seq + 1,
          kind: 'rain_slip',
          hasHazard: hazardNotes.length > 0,
          slipDetails,
          text: msg,
        },
      };
    }

    case 'POCKET_DRAWN_CARD': {
      if (state.phase !== 'card_choice' || !state.activeCard?.pocketable) return state;
      if (curPlayer.pocket.length >= MAX_POCKET_SIZE) return state;

      const players = state.players.map((p, i) =>
        i === curIdx ? { ...p, pocket: [...p.pocket, state.activeCard] } : p
      );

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
        return startMinusChain(state, curIdx, card, state.players, state.discard, false);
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
        return startMinusChain(state, curIdx, card, players, state.discard, true);
      }

      return state;
    }

    case 'RESOLVE_TARGET': {
      if (state.phase !== 'choose_target' || !state.activeCard) return state;
      const targetIdx = state.players.findIndex((p) => p.id === action.targetId);
      if (targetIdx === -1 || targetIdx === curIdx) return state;

      const card = state.activeCard;

      if (card.kind === 'switch') {
        // Climbers already inside the Summit Castle cannot be pulled back onto the mountain!
        if (state.players[targetIdx].inThroneRoom) return state;

        const players = state.players.map((p) => ({ ...p, pocket: [...p.pocket] }));
        const aTile = players[curIdx].tile;
        const bTile = players[targetIdx].tile;
        players[curIdx].tile = bTile;
        players[targetIdx].tile = aTile;
        if (players[curIdx].tile >= TOTAL_TILES - 1) players[curIdx].inThroneRoom = true;
        if (players[targetIdx].tile >= TOTAL_TILES - 1) players[targetIdx].inThroneRoom = true;

        const armedNote = players[curIdx].doubleArmed ? ' (×2 boost stays armed for next move!)' : '';
        const msg = `${players[curIdx].name} swapped places with ${players[targetIdx].name} (Tile ${aTile} ↔ Tile ${bTile})!${armedNote}`;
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
        return startMinusChain(
          state,
          curIdx,
          card,
          state.players,
          state.discard,
          Boolean(state.activeCardFromPocket)
        );
      }

      return state;
    }

    case 'COUNTER_STACK': {
      // Target player counters an incoming Minus chain with Minus and/or Double ×2,
      // always passing straight to the next climber in turn order!
      if (state.phase !== 'counter_chain' || !state.attackChain) return state;
      const chain = state.attackChain;
      const respIdx = state.players.findIndex((p) => p.id === chain.targetId);
      if (respIdx === -1) return state;
      const resp = state.players[respIdx];

      const cardUids = Array.isArray(action.cardUids)
        ? action.cardUids
        : action.cardUid
          ? [action.cardUid]
          : [];
      if (cardUids.length === 0) return state;

      const playedCards = [];
      let nextPocket = [...resp.pocket];
      for (const uid of cardUids) {
        const idx = nextPocket.findIndex((c) => c.uid === uid);
        if (idx === -1) continue;
        const c = nextPocket[idx];
        if (c.kind !== 'give_minus' && c.kind !== 'double') continue;
        playedCards.push(c);
        nextPocket.splice(idx, 1);
      }
      if (playedCards.length === 0) return state;

      let nextBase = chain.baseMinus;
      let nextMult = chain.multiplier;
      for (const c of playedCards) {
        if (c.kind === 'give_minus') nextBase += Math.abs(c.value);
        if (c.kind === 'double') nextMult *= 2;
      }

      // Always pass round-robin to the next climber outside the Castle (never pull Castle climbers out!)
      const nextTargetIdx = nextMinusTargetIndex(state.players, respIdx);
      const nextTarget =
        nextTargetIdx !== -1
          ? state.players[nextTargetIdx]
          : state.players.find((p) => p.id !== resp.id && !p.inThroneRoom);
      if (!nextTarget) return state;

      const totalDrop = nextBase * nextMult;
      const comboLabel = playedCards.map((c) => c.title).join(' + ');
      const players = state.players.map((p, i) =>
        i === respIdx ? { ...p, pocket: nextPocket } : p
      );

      const msg = `🔥 COUNTER-STACK! ${resp.name} stacked ${comboLabel} → -${totalDrop} tiles (${nextBase} × ${nextMult}) passed on to ${nextTarget.name}!`;

      return {
        ...state,
        seq: state.seq + 1,
        players,
        discard: [...state.discard, ...playedCards],
        attackChain: {
          ...chain,
          attackerId: resp.id,
          targetId: nextTarget.id,
          baseMinus: nextBase,
          multiplier: nextMult,
          cardsPlayed: [...chain.cardsPlayed, { by: resp.name, label: comboLabel }],
        },
        log: pushLog(state, msg),
        lastEvent: {
          id: state.seq + 1,
          kind: 'counter_stack',
          actorId: resp.id,
          targetId: nextTarget.id,
          text: msg,
        },
      };
    }

    case 'COUNTER_SHIELD': {
      if (state.phase !== 'counter_chain' || !state.attackChain) return state;
      const chain = state.attackChain;
      const respIdx = state.players.findIndex((p) => p.id === chain.targetId);
      if (respIdx === -1) return state;
      const resp = state.players[respIdx];

      const shieldInPocketIdx = resp.pocket.findIndex((c) => c.kind === 'shield');
      if (!resp.shielded && shieldInPocketIdx === -1) return state;

      let discard = [...state.discard];
      const players = state.players.map((p, i) => {
        if (i !== respIdx) return p;
        if (p.shielded) return { ...p, shielded: false };
        const usedCard = p.pocket[shieldInPocketIdx];
        discard = [...discard, usedCard];
        return { ...p, pocket: p.pocket.filter((_, k) => k !== shieldInPocketIdx) };
      });

      const totalDrop = chain.baseMinus * chain.multiplier;
      const msg = `🛡️ ${resp.name} raised a Pitons Shield and deflected the entire -${totalDrop} tile chain!`;
      const nextState = {
        ...state,
        seq: state.seq + 1,
        players,
        discard,
        phase: 'draw',
        attackChain: null,
        log: pushLog(state, msg),
        lastEvent: {
          id: state.seq + 1,
          kind: 'shield_block',
          actorId: resp.id,
          text: msg,
        },
      };
      nextState.turnIndex = chain.fromPocket ? chain.originTurnIndex : advanceTurn(nextState, chain.originTurnIndex);
      return nextState;
    }

    case 'ACCEPT_COUNTER_HIT': {
      if (state.phase !== 'counter_chain' || !state.attackChain) return state;
      const chain = state.attackChain;
      const respIdx = state.players.findIndex((p) => p.id === chain.targetId);
      if (respIdx === -1) return state;

      const totalDrop = chain.baseMinus * chain.multiplier;
      const stackSummary = chain.cardsPlayed.length > 1
        ? `took the ${chain.cardsPlayed.length}-card stack (-${chain.baseMinus} × ${chain.multiplier})`
        : `was hit by ${chain.cardsPlayed[0]?.label || 'a Minus card'}`;

      const moved = movePlayerAndResolveTile(state, respIdx, -totalDrop, stackSummary);
      if (moved.players[respIdx].tile < TOTAL_TILES - 1) {
        moved.players[respIdx].inThroneRoom = false;
      }

      const nextState = {
        ...state,
        seq: state.seq + 1,
        players: moved.players,
        phase: 'draw',
        attackChain: null,
        lastEvent: {
          ...moved.event,
          // Preserve hazardKind so Trapdoor / Catapult / Portal ALWAYS animates cleanly!
          attackerId: chain.attackerId,
        },
        log: moved.log,
      };
      nextState.turnIndex = chain.fromPocket ? chain.originTurnIndex : advanceTurn(nextState, chain.originTurnIndex);
      return nextState;
    }

    case 'INSPECT_THRONE_PROP': {
      // Independent real-time Castle Hall exploration — ZERO setback trapdoors!
      const pIdx = state.players.findIndex((p) => p.id === action.playerId);
      if (pIdx === -1 || !state.players[pIdx].inThroneRoom) return state;
      const propId = action.propId;
      const pl = state.players[pIdx];
      const prevList = state.throneRoom.inspectedByPlayer[pl.id] || [];
      const nextInspected = prevList.includes(propId) ? prevList : [...prevList, propId];

      // Found the randomized Secret Mechanism -> SLIDES OPEN THE HIDDEN VAULT DOOR!
      if (propId === state.throneRoom.relicPropId) {
        const propLabel = THRONE_PROPS.find((pr) => pr.id === propId)?.label || 'mechanism';
        const msg = `🗝️ CLICK! ${pl.name} triggered the ${propLabel} — a hidden stone doorway rumbled open behind the Throne! Run inside for the Crown!`;
        return {
          ...state,
          seq: state.seq + 1,
          throneRoom: {
            ...state.throneRoom,
            inspectedByPlayer: {
              ...state.throneRoom.inspectedByPlayer,
              [pl.id]: nextInspected,
            },
            secretDoorOpenByPlayer: {
              ...(state.throneRoom.secretDoorOpenByPlayer || {}),
              [pl.id]: true,
            },
          },
          log: pushLog(state, msg),
          lastEvent: {
            id: state.seq + 1,
            kind: 'secret_door_open',
            actorId: pl.id,
            text: msg,
          },
        };
      }

      const propDef = THRONE_PROPS.find((pr) => pr.id === propId);
      const msg = `${pl.name} checked the ${propDef?.label || 'item'}: ${propDef?.emptyNote || 'Nothing unusual.'}`;
      return {
        ...state,
        seq: state.seq + 1,
        throneRoom: {
          ...state.throneRoom,
          inspectedByPlayer: {
            ...state.throneRoom.inspectedByPlayer,
            [pl.id]: nextInspected,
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

    case 'CLAIM_CASTLE_CROWN': {
      // Player walked through the opened Secret Passage and reached the Summit Crown!
      const pIdx = state.players.findIndex((p) => p.id === action.playerId);
      if (pIdx === -1 || !state.players[pIdx].inThroneRoom) return state;
      const pl = state.players[pIdx];
      if (!state.throneRoom.secretDoorOpenByPlayer?.[pl.id]) return state;

      const msg = `👑 ${pl.name} entered the Secret Vault and claimed the ${state.throneRoom.relic.name} to win Mountain Madness!`;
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

    case 'BOT_THRONE_TICK': {
      const botIdx = state.players.findIndex((p) => p.id === action.playerId && p.isBot && p.inThroneRoom);
      if (botIdx === -1) return state;
      const bot = state.players[botIdx];
      // If bot already opened the secret door, claim the Crown on the next tick!
      if (state.throneRoom.secretDoorOpenByPlayer?.[bot.id]) {
        return mountainReducer(state, { type: 'CLAIM_CASTLE_CROWN', playerId: bot.id });
      }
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
 * Smart AI Bot turn & Minus Counter-Chain decision helper!
 */
export function chooseBotAction(state) {
  if (state.phase === 'finished') return null;

  // Handle Minus Counter-Chain response if a bot is the current target!
  if (state.phase === 'counter_chain' && state.attackChain) {
    const resp = state.players.find((p) => p.id === state.attackChain.targetId);
    if (!resp?.isBot) return null;

    const minusCard = resp.pocket.find((c) => c.kind === 'give_minus');
    const doubleCard = resp.pocket.find((c) => c.kind === 'double');
    const shieldCard = resp.pocket.find((c) => c.kind === 'shield');

    // Counter-stack & pass along in turn order if bot holds a Minus or Double card!
    if (minusCard || doubleCard) {
      const cardUids = [];
      if (minusCard) cardUids.push(minusCard.uid);
      if (doubleCard && (state.attackChain.baseMinus >= 3 || !minusCard)) cardUids.push(doubleCard.uid);
      return {
        type: 'COUNTER_STACK',
        cardUids,
      };
    }
    if (resp.shielded || shieldCard) {
      return { type: 'COUNTER_SHIELD' };
    }
    return { type: 'ACCEPT_COUNTER_HIT' };
  }

  const cur = state.players[state.turnIndex];
  if (!cur?.isBot) return null;

  const nextTargetIdx = nextMinusTargetIndex(state.players, state.turnIndex);
  const nextClimber = nextTargetIdx !== -1 ? state.players[nextTargetIdx] : null;

  if (state.phase === 'draw') {
    const doubleCard = cur.pocket.find((c) => c.kind === 'double');
    const minusCard = cur.pocket.find((c) => c.kind === 'give_minus');
    const shieldCard = cur.pocket.find((c) => c.kind === 'shield');

    if (shieldCard && !cur.shielded && cur.tile >= 14) {
      return { type: 'PLAY_POCKET_CARD', cardUid: shieldCard.uid };
    }
    if (doubleCard && minusCard && nextClimber && nextClimber.tile >= Math.max(20, cur.tile + 3) && !cur.doubleArmed) {
      return { type: 'PLAY_POCKET_CARD', cardUid: doubleCard.uid };
    }
    if (minusCard && nextClimber && (cur.doubleArmed || nextClimber.tile >= cur.tile + 10 || nextClimber.tile >= TOTAL_TILES - 18)) {
      return { type: 'PLAY_POCKET_CARD', cardUid: minusCard.uid };
    }
    if (doubleCard && !cur.doubleArmed && cur.tile >= TOTAL_TILES - 24) {
      return { type: 'PLAY_POCKET_CARD', cardUid: doubleCard.uid };
    }
    return { type: 'DRAW_CARD' };
  }

  if (state.phase === 'card_reveal') {
    return { type: 'RESOLVE_DRAWN_CARD' };
  }

  if (state.phase === 'card_choice' && state.activeCard) {
    if (cur.pocket.length < MAX_POCKET_SIZE && (state.activeCard.kind === 'double' || state.activeCard.kind === 'give_minus')) {
      if (state.activeCard.kind === 'give_minus' && nextClimber && nextClimber.tile >= cur.tile + 12) {
        return { type: 'PLAY_DRAWN_SPECIAL' };
      }
      return { type: 'POCKET_DRAWN_CARD' };
    }
    return { type: 'PLAY_DRAWN_SPECIAL' };
  }

  if (state.phase === 'choose_target' && state.activeCard) {
    const switchable = getSwitchableRivals(state.players, state.turnIndex);
    const bestTarget = [...switchable].sort((a, b) => b.tile - a.tile)[0];
    if (bestTarget) {
      return { type: 'RESOLVE_TARGET', targetId: bestTarget.id };
    }
  }

  return null;
}
