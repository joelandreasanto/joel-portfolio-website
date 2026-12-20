/* ============================================================================
   TOURIST TRAP — FOREIGN JAIL (Section 2)
   Escape by rolling doubles, paying bail ($50 + $25 per Red Flag) or using
   Diplomatic Immunity. After the 3rd failed doubles attempt bail is due and
   the traveler moves by that roll.
   ============================================================================ */

import { MAX_JAIL_ATTEMPTS } from '../config/rules.js';
import { getPlayer, RuleError } from './banking.js';
import { botQuip } from './chat.js';
import { requestPayment } from './decisions.js';
import { log, bumpStat } from './ledger.js';
import { teleport, startDiceMotion } from './movement.js';
import { spendKeepCard } from './passport.js';
import { bailAmount, keepCount } from './selectors.js';

export function sendToJail(g, playerId, reason) {
  const p = getPlayer(g, playerId);
  teleport(g, playerId, g.board.corners.foreignJail, 'jail');
  p.inJail = true;
  p.jailAttempts = 0;
  bumpStat(g, playerId, 'jailVisits');
  if (g.players[g.turn.current].id === playerId) {
    g.turn.motion = null;
    g.turn.rollAgain = false;
    g.turn.bonusRolls = 0;
  }
  log(g, `🚨 ${p.name} is sent to Foreign Jail (${reason}).`, { playerId, tone: 'bad' });
  botQuip(g, playerId, 'jail');
}

export function releaseFromJail(g, playerId, how) {
  const p = getPlayer(g, playerId);
  p.inJail = false;
  p.jailAttempts = 0;
  log(g, `${p.name} walks out of Foreign Jail (${how}).`, { playerId, tone: 'good' });
}

/** Queues the optional bail payment (pre-roll). */
export function requestBail(g, playerId) {
  const p = getPlayer(g, playerId);
  if (!p.inJail) throw new RuleError('You are not in jail');
  requestPayment(g, {
    playerId,
    amount: bailAmount(p),
    to: { kind: 'pool' },
    category: 'fine',
    reason: 'Foreign Jail bail',
    optional: true,
    effects: [{ type: 'releaseFromJail', playerId, how: 'bail paid' }],
  });
}

export function releaseWithImmunity(g, playerId) {
  const p = getPlayer(g, playerId);
  if (!p.inJail) throw new RuleError('You are not in jail');
  if (keepCount(p, 'immunity') < 1) throw new RuleError('No Diplomatic Immunity card');
  spendKeepCard(g, playerId, 'immunity');
  releaseFromJail(g, playerId, 'Diplomatic Immunity');
}

/**
 * Resolves a roll made from inside Foreign Jail.
 * @param {{ total:number, doubles:boolean }} roll 2d6 result
 * @param {number} steps total movement including Flight Die steps
 */
export function resolveJailRoll(g, playerId, roll, steps, face) {
  const p = getPlayer(g, playerId);
  if (roll.doubles) {
    releaseFromJail(g, playerId, `rolled doubles ${roll.dice.join('-')}`);
    g.turn.rollAgain = false; // escaping with doubles does not grant another roll
    startDiceMotion(g, playerId, { steps, diceTotal: roll.total, face });
    return;
  }
  p.jailAttempts += 1;
  if (p.jailAttempts >= MAX_JAIL_ATTEMPTS) {
    log(g, `${p.name} fails a ${MAX_JAIL_ATTEMPTS}rd doubles attempt: bail is due.`, { playerId, tone: 'bad' });
    requestPayment(g, {
      playerId,
      amount: bailAmount(p),
      to: { kind: 'pool' },
      category: 'fine',
      reason: 'Foreign Jail bail (3rd attempt)',
      effects: [
        { type: 'releaseFromJail', playerId, how: 'bail after 3 attempts' },
        { type: 'startDiceMotion', playerId, steps, diceTotal: roll.total, face },
      ],
    });
    return;
  }
  log(g, `${p.name} stays in Foreign Jail (attempt ${p.jailAttempts}/${MAX_JAIL_ATTEMPTS}).`, { playerId, tone: 'info' });
}
