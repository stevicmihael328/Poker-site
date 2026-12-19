import { evaluateBest, evaluateFive } from '../src/games/poker/evaluate.ts';
import { computeRake, createCashTable, startHand, applyAction } from '../src/games/poker/engine.ts';
import { handValue } from '../src/games/blackjack/engine.ts';
import { payoutMultiplier, settleRoulette } from '../src/games/roulette/engine.ts';
import { diceMultiplier, winChance, DICE_HOUSE_EDGE } from '../src/games/dice/engine.ts';
import { CRASH_HOUSE_EDGE, generateCrashPoint } from '../src/games/crash/engine.ts';
import { makeDeck } from '../src/games/cards.ts';
import { tournamentFee, prizePool, TOURNAMENTS } from '../src/games/poker/tables.ts';

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const deck = makeDeck();
const royal = evaluateFive(deck.filter((card) => card.suit === 's' && card.rank >= 10));
assert(royal.name === 'Royal Flush', 'royal flush');

const wheel = evaluateBest([
  { rank: 14, suit: 's', id: 'As' },
  { rank: 2, suit: 'h', id: '2h' },
  { rank: 3, suit: 'd', id: '3d' },
  { rank: 4, suit: 'c', id: '4c' },
  { rank: 5, suit: 's', id: '5s' },
  { rank: 9, suit: 'h', id: '9h' },
  { rank: 13, suit: 'd', id: 'Kd' },
]);
assert(wheel.name === 'Straight', 'wheel straight');

assert(computeRake(100, false, 0.05, 3) === 0, 'no flop no drop');
assert(computeRake(100, true, 0.05, 3) === 3, 'rake cap');
assert(computeRake(40, true, 0.05, 3) === 2, 'uncapped 5%');

assert(handValue([{ rank: 14, suit: 's', id: 'As' }, { rank: 13, suit: 'h', id: 'Kh' }]).total === 21, 'blackjack 21');
assert(payoutMultiplier('straight') === 35, 'roulette straight');
assert(settleRoulette([{ id: '1', kind: 'red', numbers: [], amount: 10, label: 'Red' }], 1) === 20, 'red even money');
assert(settleRoulette([{ id: '1', kind: 'red', numbers: [], amount: 10, label: 'Red' }], 0) === 0, 'zero loses even money');

assert(Math.abs(winChance(50, 'over') - 49.99) < 0.001, 'dice chance');
assert(diceMultiplier(50, 'over') === Math.round(((1 - DICE_HOUSE_EDGE) / 0.4999) * 100) / 100, 'dice multiplier');
assert(CRASH_HOUSE_EDGE === 0.03, 'crash edge');

let instant = 0;
for (let i = 0; i < 4000; i += 1) if (generateCrashPoint() === 1) instant += 1;
assert(instant > 50 && instant < 250, `crash instant rate ${instant}`);

assert(tournamentFee(100) === 5, 'tournament fee');
assert(prizePool(TOURNAMENTS[0]) === 600, 'sng prize pool');

let table = createCashTable(1, 2, 1, 100);
table = startHand(table);
assert(table.seats.every((seat) => seat.hole.length === 2), 'hole cards dealt');
assert(table.board.length === 0, 'preflop board empty');
const actor = table.seats[table.actor];
assert(!!actor, 'actor assigned');
table = applyAction(table, { type: 'fold' });
assert(table.handNumber === 1, 'hand started');

console.log('verify-math: all checks passed');
