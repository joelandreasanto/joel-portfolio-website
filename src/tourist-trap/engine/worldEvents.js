/* ============================================================================
   TOURIST TRAP — WORLD CLOCK, SEASONAL EVENTS & NATURAL DISASTERS (Section 4)
   The engine owns a 10-minute world clock (6 min day / 4 min night). Every
   full cycle, or every 5 rounds (whichever comes first), a seasonal headline
   activates for one full round. The Phase 4 sky dome reads this same clock.
   ============================================================================ */

import { CYCLE_LENGTH_MS, SEASONAL_EVERY_ROUNDS, RARE_DISASTER_CHANCE } from '../config/rules.js';
import { REGION_STYLES } from '../config/theme.js';
import { SEASONAL_EVENTS, SEASONAL_EVENTS_BY_ID } from '../data/seasonalEvents.js';
import { SITE_DAMAGE_EVENTS, GROUNDING_EVENTS, WEATHER_GROUNDING } from '../data/disasters.js';
import { getPlayer } from './banking.js';
import { requestPayment } from './decisions.js';
import { log, nextSeq, fmt } from './ledger.js';
import { pick, random } from './rng.js';
import { alivePlayers, netWorth, ownedIndices, tileAt } from './selectors.js';
import { expireTrades } from './trading.js';

const MAX_TICK_MS = 5000;

/** Advances the world clock; a completed day/night cycle makes a headline due. */
export function tickClock(g, ms) {
  const step = Math.max(0, Math.min(MAX_TICK_MS, Math.round(ms)));
  const before = Math.floor(g.world.clockMs / CYCLE_LENGTH_MS);
  g.world.clockMs += step;
  const after = Math.floor(g.world.clockMs / CYCLE_LENGTH_MS);
  if (after > before && g.settings.seasonalEvents) g.world.eventDue = true;
}

/** Grounds a traveler at their current tile (storms, hurricanes, embassy). */
export function groundPlayer(g, playerId, weather) {
  const rule = WEATHER_GROUNDING[weather];
  const p = getPlayer(g, playerId);
  p.skipTurns = Math.max(p.skipTurns, rule.skip);
  p.grounded = { weather, skipped: 0, charterAfter: rule.charterAfter };
  if (g.players[g.turn.current].id === playerId) {
    g.turn.rollAgain = false;
    g.turn.bonusRolls = 0;
  }
  const turns = rule.skip === 1 ? '1 turn' : `${rule.skip} turns`;
  log(g, `⛔ ${p.name} is grounded (${rule.label}): skips ${turns}.`, { playerId, tone: 'bad' });
}

function activateSeasonalEvent(g) {
  const choices = SEASONAL_EVENTS.filter((e) => e.id !== g.world.lastEventId);
  const ev = pick(g, choices);
  g.world.activeEvent = { id: ev.id, round: g.turn.round, seq: nextSeq(g) };
  g.world.lastEventId = ev.id;
  g.world.lastEventRound = g.turn.round;
  g.world.eventDue = false;
  g.world.eventsFired += 1;
  log(g, `📰 ${ev.icon} ${ev.title}: ${ev.headline}`, { tone: 'event', kind: 'headline' });
}

function tileRegion(tile) {
  return tile.region || tile.zone;
}

function siteDamage(g) {
  const ev = pick(g, SITE_DAMAGE_EVENTS);
  const region = pick(g, ev.regions);
  const regionLabel = REGION_STYLES[region].label;
  g.world.lastDisaster = { id: ev.id, region, round: g.turn.round, seq: nextSeq(g) };
  log(g, `${ev.icon} ${ev.title}! ${ev.headline.replace('{region}', regionLabel)}`, { tone: 'event', kind: 'disaster' });
  for (const p of alivePlayers(g)) {
    const damaged = ownedIndices(g, p.id, 'attraction').filter((i) => {
      const t = tileAt(g, i);
      return t.region === region && g.ownership[i].level > 0;
    });
    const tiers = damaged.reduce((sum, i) => sum + g.ownership[i].level, 0);
    if (!tiers) continue;
    const amount = tiers * ev.feePerTier;
    requestPayment(g, {
      playerId: p.id,
      amount,
      to: { kind: 'bank' },
      category: 'repair',
      reason: `${ev.title} repairs: ${damaged.map((i) => tileAt(g, i).short).join(', ')} (${tiers} × ${fmt(ev.feePerTier)})`,
    });
  }
}

function weatherGrounding(g) {
  const ev = pick(g, GROUNDING_EVENTS);
  const region = pick(g, ev.regions);
  const regionLabel = REGION_STYLES[region].label;
  g.world.lastDisaster = { id: ev.id, region, round: g.turn.round, seq: nextSeq(g) };
  log(g, `${ev.icon} ${ev.title}! ${ev.headline.replace('{region}', regionLabel)}`, { tone: 'event', kind: 'disaster' });
  for (const p of alivePlayers(g)) {
    if (p.inJail) continue;
    if (tileRegion(tileAt(g, p.position)) === region) groundPlayer(g, p.id, ev.weather);
  }
}

/** Runs at the start of every round. */
export function roundStart(g) {
  const round = g.turn.round;
  expireTrades(g);
  const active = g.world.activeEvent;
  if (active && active.round < round) {
    log(g, `The ${SEASONAL_EVENTS_BY_ID[active.id].title} headline fades.`, { tone: 'info', kind: 'headline' });
    g.world.activeEvent = null;
  }
  if (g.settings.seasonalEvents) {
    const roundsDue = round - g.world.lastEventRound >= SEASONAL_EVERY_ROUNDS;
    if (roundsDue || g.world.eventDue) activateSeasonalEvent(g);
  }
  if (round >= 2 && random(g) < RARE_DISASTER_CHANCE) {
    if (random(g) < 0.65) siteDamage(g);
    else weatherGrounding(g);
  }
  g.history.push({
    round,
    worth: Object.fromEntries(g.players.map((p) => [p.id, netWorth(g, p.id)])),
  });
}
