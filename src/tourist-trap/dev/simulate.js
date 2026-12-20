/* ============================================================================
   TOURIST TRAP — HEADLESS BOT-VS-BOT SIMULATOR (dev only, never bundled)
   Plays full matches with AI bots on every board configuration and checks
   engine invariants after every action. Every other game runs with Live
   Auctions on; bots trade among themselves in all of them. Patch 4A: every
   other game also walks its dice moves by hand (STEP by STEP).

   Usage (from the repo root):
     node src/tourist-trap/dev/simulate.js            # 60 games per config
     node src/tourist-trap/dev/simulate.js 300        # 300 games per config
   ============================================================================ */

import { createGame } from '../engine/createGame.js';
import { gameReducer } from '../engine/reducer.js';
import { chooseBotAction } from '../ai/botBrain.js';
import { billsTotal } from '../engine/banking.js';
import { DENOMINATIONS } from '../config/rules.js';
import { TOKENS } from '../data/tokens.js';
import { PLAYER_COLORS } from '../config/theme.js';

const GAMES = Number(process.argv[2]) || 60;
const MAX_ACTIONS = 60000;
const ROUND_CAP = 150; // then the trip is ended and ranked by net worth (END_TRIP)

const configs = [];
for (const sides of [6, 4]) for (const tilesPerSide of [8, 10, 12]) configs.push({ sides, tilesPerSide });

function seats(n) {
  return Array.from({ length: n }, (_, i) => ({
    name: `Bot ${i + 1}`,
    isBot: true,
    token: TOKENS[i].id,
    color: PLAYER_COLORS[i].key,
  }));
}

function systemCash(g) {
  return g.players.reduce((s, p) => s + billsTotal(p.wallet), 0) + g.loungePool;
}

function checkInvariants(g, label) {
  const errors = [];
  if (g.status === 'playing') {
    for (const v of g.vouchers) {
      if (g.ownership[v.tileIndex]?.owner !== v.issuerId) errors.push(`voucher ${v.id} outlived its issuer's ownership`);
      if (v.uses < 1 || v.uses > 5) errors.push(`voucher ${v.id} has ${v.uses} uses`);
    }
    const pairs = new Set();
    for (const t of g.trades) {
      const pair = `${t.from}>${t.to}`;
      if (pairs.has(pair)) errors.push(`two open offers ${pair}`);
      pairs.add(pair);
      if (g.turn.round > t.createdRound + t.rounds) errors.push(`offer ${t.id} outlived its rounds`);
    }
    if (g.auction && g.pending[0]?.type !== 'auction') errors.push('auction running without its decision');
    if (!g.auction && g.pending.some((d) => d.type === 'auction')) errors.push('auction decision without an auction');
  } else if (g.trades.length || g.auction) errors.push('trip over with open offers or auction');
  if (g.loungePool < 0) errors.push('negative lounge pool');
  for (const p of g.players) {
    for (const d of DENOMINATIONS) if ((p.wallet[d] || 0) < 0) errors.push(`${p.id} negative $${d} bills`);
    if (p.position < 0 || p.position >= g.board.size) errors.push(`${p.id} off board`);
    if (p.bankrupt && billsTotal(p.wallet) > 0) errors.push(`${p.id} bankrupt with cash`);
  }
  for (const set of g.board.sets) {
    const owners = new Set(set.tileIndices.map((i) => g.ownership[i]?.owner ?? null));
    const levels = new Set(set.tileIndices.map((i) => g.ownership[i]?.level ?? 0));
    if (levels.size > 1) errors.push(`${set.id} uneven VIP levels`);
    const level = [...levels][0];
    if (level > 0 && (owners.size !== 1 || owners.has(null))) errors.push(`${set.id} upgraded without full set`);
    if (level > 0 && set.tileIndices.some((i) => g.ownership[i]?.mortgaged)) errors.push(`${set.id} upgraded while mortgaged`);
  }
  for (const key of Object.keys(g.ownership)) {
    const owner = g.players.find((p) => p.id === g.ownership[key].owner);
    if (!owner || owner.bankrupt) errors.push(`tile ${key} owned by inactive player`);
  }
  const keepHeld = g.players.reduce((n, p) => n + p.keepCards.length, 0);
  const cards = g.decks.boardingPass.draw.length + g.decks.boardingPass.discard.length + g.decks.travelDiary.draw.length + g.decks.travelDiary.discard.length;
  const inHand = g.pending.filter((d) => d.type === 'card').length; // Patch 4A: drawn, waiting for Continue
  if (cards + keepHeld + inHand !== 44) errors.push(`card count ${cards + keepHeld + inHand} != 44`);
  if (errors.length) throw new Error(`${label}: ${errors.join('; ')}`);
}

function ledgerDelta(prev, next) {
  // Money entering (from bank) minus money leaving (to bank) in the new ledger entries.
  const lastSeq = prev.ledger.length ? prev.ledger[prev.ledger.length - 1].seq : 0;
  let delta = 0;
  for (const e of next.ledger) {
    if (e.seq <= lastSeq) continue;
    if (e.from.kind === 'bank') delta += e.amount;
    if (e.to.kind === 'bank') delta -= e.amount;
  }
  return delta;
}

const summary = [];
let totalErrors = 0;
const started = Date.now();

for (const cfg of configs) {
  const rounds = [];
  let unfinished = 0;
  let botErrors = 0;
  const stats = { jackpots: 0, events: 0, disasters: 0, bankrupt: 0, gondola: 0, flights: 0, redFlags: 0, trades: 0, auctions: 0, chat: 0 };
  for (let n = 0; n < GAMES; n += 1) {
    const players = 2 + (n % 5);
    const settings = {
      ...cfg,
      flightDie: n % 3 !== 2,
      seasonalEvents: n % 4 !== 3,
      exactMatch: true,
      liveAuctions: n % 2 === 1,
      startingCash: [1500, 1500, 1000, 2000][n % 4],
    };
    let g = createGame(settings, seats(players), 1000 + n * 7919 + cfg.sides * 31 + cfg.tilesPerSide);
    const label = `${cfg.sides}x${cfg.tilesPerSide} game ${n}`;
    checkInvariants(g, label);
    let actions = 0;
    while (g.status === 'playing' && actions < MAX_ACTIONS && g.turn.round <= ROUND_CAP) {
      let action = chooseBotAction(g);
      // Patch 4A: every other game walks its dice moves by hand, one STEP (or a jump to a tile) at a time.
      if (n % 2 === 0 && action?.type === 'ROLL') action = { ...action, autoMove: false };
      if (n % 2 === 0 && action?.type === 'STEP' && g.turn.motion) {
        action = actions % 3 === 0 ? { type: 'STEP', by: action.by, to: (g.players[g.turn.current].position + g.turn.motion.remaining) % g.board.size } : { type: 'STEP', by: action.by };
      }
      if (!action && g.auction) {
        // Nobody else wants to bid: let the clock run out and the hammer fall.
        let next = g;
        for (let t = 0; t < 4 && next.auction; t += 1) next = gameReducer(next, { type: 'TICK', ms: 4000 });
        if (next.auction || next.seq <= g.seq) throw new Error(`${label}: the hammer did not fall`);
        g = next;
        checkInvariants(g, label);
        continue;
      }
      if (!action) throw new Error(`${label}: no bot action available (phase ${g.turn.phase}, pending ${g.pending.map((d) => d.type)})`);
      const before = systemCash(g);
      const next = gameReducer(g, action);
      if (next.lastError) {
        botErrors += 1;
        throw new Error(`${label}: bot made an invalid move ${JSON.stringify(action)} → ${next.lastError.message}`);
      }
      // The UI's bot scheduler keys on seq: every accepted action must advance it.
      if (next.seq <= g.seq) throw new Error(`${label}: ${action.type} was accepted without advancing seq`);
      const expected = before + ledgerDelta(g, next);
      const bankruptcyTransfer = next.ledger.some((e) => e.category === 'bankruptcy' && e.seq > (g.ledger.at(-1)?.seq ?? 0));
      if (!bankruptcyTransfer && systemCash(next) !== expected) {
        throw new Error(`${label}: money leak on ${action.type}: ${before} → ${systemCash(next)} (expected ${expected})`);
      }
      g = next;
      if (actions % 7 === 0 && !g.auction) g = gameReducer(g, { type: 'TICK', ms: 4000 });
      checkInvariants(g, label);
      actions += 1;
    }
    if (g.status === 'playing') {
      g = gameReducer(g, { type: 'END_TRIP' });
      if (g.status !== 'over' || !g.winner) throw new Error(`${label}: END_TRIP failed`);
      unfinished += 1;
    } else rounds.push(g.turn.round);
    stats.jackpots += g.players.reduce((s, p) => s + p.stats.jackpotsWon, 0);
    stats.events += g.world.eventsFired;
    stats.disasters += g.log.filter((l) => l.kind === 'disaster').length;
    stats.bankrupt += g.players.filter((p) => p.bankrupt).length;
    stats.gondola += g.players.reduce((s, p) => s + p.stats.gondolaRides, 0);
    stats.flights += g.players.reduce((s, p) => s + p.stats.airportFlights, 0);
    stats.redFlags += g.players.reduce((s, p) => s + p.stats.redFlagsTotal, 0);
    stats.trades += g.players.reduce((s, p) => s + p.stats.tradesMade, 0) / 2;
    stats.auctions += g.players.reduce((s, p) => s + p.stats.auctionsWon, 0);
    stats.chat += g.chat.length;
  }
  rounds.sort((a, b) => a - b);
  const median = rounds.length ? rounds[Math.floor(rounds.length / 2)] : '-';
  const mean = rounds.length ? Math.round(rounds.reduce((a, b) => a + b, 0) / rounds.length) : '-';
  summary.push({ board: `${cfg.sides === 6 ? 'Hex' : 'Square'} ${cfg.tilesPerSide}/side`, games: GAMES, bankruptcyFinish: rounds.length, endedAtCap: unfinished, medianRounds: median, meanRounds: mean, botErrors, ...stats });
  totalErrors += botErrors;
}

console.table(summary);
console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)}s, ${totalErrors} bot errors, invariants held on every action.`);
