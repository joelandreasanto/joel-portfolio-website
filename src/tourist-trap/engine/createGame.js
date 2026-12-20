/* ============================================================================
   TOURIST TRAP — NEW MATCH
   Builds the initial game state from lobby settings and seats.
   ============================================================================ */

import { DEFAULT_SETTINGS, MIN_PLAYERS, MAX_PLAYERS } from '../config/rules.js';
import { TOKENS } from '../data/tokens.js';
import { PLAYER_COLORS } from '../config/theme.js';
import { startingWallet } from './banking.js';
import { generateBoard } from './boardGenerator.js';
import { buildDecks } from './cardEffects.js';
import { emptyStats, log } from './ledger.js';
import { makeSeed } from './rng.js';
import { beginFirstTurn, freshTurn } from './reducer.js';

export const STATE_VERSION = 2;

/**
 * @param {object} settingsInput lobby settings (see DEFAULT_SETTINGS)
 * @param {{name:string, isBot:boolean, token:string, color:string}[]} seats
 * @param {number} [seed]
 */
export function createGame(settingsInput, seats, seed = makeSeed()) {
  const settings = { ...DEFAULT_SETTINGS, ...settingsInput };
  if (seats.length < MIN_PLAYERS || seats.length > MAX_PLAYERS) {
    throw new Error(`A trip needs ${MIN_PLAYERS}–${MAX_PLAYERS} travelers`);
  }
  const g = {
    version: STATE_VERSION,
    id: `trip-${seed.toString(36)}`,
    seed,
    rng: seed >>> 0,
    seq: 0,
    createdAt: Date.now(),
    settings,
    board: null,
    players: [],
    ownership: {},
    decks: null,
    loungePool: 0,
    pending: [],
    trades: [], // open Trade & Offer Table offers
    tradeMemory: [], // recently declined bot proposals, so bots do not repeat themselves
    vouchers: [], // Free-Stay Vouchers in circulation
    auction: null, // the live auction, if one is running
    chat: [], // Room Chat messages (system events stay in the log)
    turn: freshTurn(0, 1),
    world: {
      clockMs: 0,
      eventDue: false,
      activeEvent: null,
      lastEventId: null,
      lastEventRound: 0,
      eventsFired: 0,
      lastDisaster: null,
    },
    log: [],
    ledger: [],
    history: [],
    moves: [],
    lastRoll: null,
    lastCard: null,
    lastError: null,
    status: 'playing',
    winner: null,
    endReason: null,
    finalStandings: null,
  };

  g.board = generateBoard(g, settings);
  g.decks = buildDecks(g);
  g.players = seats.map((seat, i) => ({
    id: `p${i + 1}`,
    seat: i,
    name: (seat.name || '').trim() || `Traveler ${i + 1}`,
    isBot: Boolean(seat.isBot),
    token: seat.token || TOKENS[i % TOKENS.length].id,
    color: seat.color || PLAYER_COLORS[i % PLAYER_COLORS.length].key,
    position: 0,
    wallet: startingWallet(settings.startingCash),
    inJail: false,
    jailAttempts: 0,
    skipTurns: 0,
    grounded: null,
    keepCards: [],
    redFlags: [],
    bankrupt: false,
    bankruptRound: null,
    stats: emptyStats(),
  }));

  const shape = settings.sides === 6 ? 'Grand Tour Hexagon' : 'Classic Square';
  log(g, `✈️ The trip begins on the ${shape} (${g.board.size} tiles, ${g.board.attractionIndices.length} attractions).`, {
    tone: 'event',
    kind: 'system',
  });
  beginFirstTurn(g);
  return g;
}
