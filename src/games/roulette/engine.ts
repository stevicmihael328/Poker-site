import { randomInt } from '../../utils/rng';

export type RouletteBetKind =
  | 'straight' | 'split' | 'street' | 'corner' | 'sixline'
  | 'dozen' | 'column' | 'red' | 'black' | 'odd' | 'even' | 'low' | 'high';

export interface RouletteBet {
  id: string;
  kind: RouletteBetKind;
  numbers: number[];
  amount: number;
  label: string;
}

export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export function spinWheel(): number {
  return randomInt(37);
}

export function payoutMultiplier(kind: RouletteBetKind): number {
  switch (kind) {
    case 'straight': return 35;
    case 'split': return 17;
    case 'street': return 11;
    case 'corner': return 8;
    case 'sixline': return 5;
    case 'dozen':
    case 'column': return 2;
    default: return 1;
  }
}

export function betWins(bet: RouletteBet, result: number): boolean {
  if (bet.kind === 'red') return RED.has(result);
  if (bet.kind === 'black') return result !== 0 && !RED.has(result);
  if (bet.kind === 'odd') return result !== 0 && result % 2 === 1;
  if (bet.kind === 'even') return result !== 0 && result % 2 === 0;
  if (bet.kind === 'low') return result >= 1 && result <= 18;
  if (bet.kind === 'high') return result >= 19 && result <= 36;
  return bet.numbers.includes(result);
}

export function settleRoulette(bets: RouletteBet[], result: number): number {
  return bets.reduce((sum, bet) => (betWins(bet, result) ? sum + bet.amount * (payoutMultiplier(bet.kind) + 1) : sum), 0);
}

export function colorOf(n: number): 'green' | 'red' | 'black' {
  if (n === 0) return 'green';
  return RED.has(n) ? 'red' : 'black';
}
