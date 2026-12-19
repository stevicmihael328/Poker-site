export interface CashTableConfig {
  id: string;
  name: string;
  sb: number;
  bb: number;
  minBuyIn: number;
  maxBuyIn: number;
  rakeCap: number;
}

export const CASH_TABLES: CashTableConfig[] = [
  { id: 'micro', name: 'Velvet Micro', sb: 1, bb: 2, minBuyIn: 40, maxBuyIn: 200, rakeCap: 1 },
  { id: 'low', name: 'Gilded Low', sb: 5, bb: 10, minBuyIn: 200, maxBuyIn: 1000, rakeCap: 3 },
  { id: 'mid', name: 'Obsidian Mid', sb: 25, bb: 50, minBuyIn: 1000, maxBuyIn: 5000, rakeCap: 10 },
  { id: 'high', name: 'Crown High', sb: 100, bb: 200, minBuyIn: 4000, maxBuyIn: 20000, rakeCap: 30 },
];

export const POKER_RAKE = 0.05;
export const TOURNAMENT_FEE = 0.05;

export interface BlindLevel {
  level: number;
  sb: number;
  bb: number;
  ante: number;
  hands: number;
}

export interface TournamentConfig {
  id: string;
  name: string;
  kind: 'sng' | 'mtt';
  buyIn: number;
  field: number;
  startingStack: number;
  payouts: number[];
  blinds: BlindLevel[];
}

const STANDARD_BLINDS: BlindLevel[] = [
  { level: 1, sb: 10, bb: 20, ante: 0, hands: 6 },
  { level: 2, sb: 15, bb: 30, ante: 0, hands: 6 },
  { level: 3, sb: 25, bb: 50, ante: 0, hands: 6 },
  { level: 4, sb: 50, bb: 100, ante: 10, hands: 6 },
  { level: 5, sb: 75, bb: 150, ante: 15, hands: 5 },
  { level: 6, sb: 100, bb: 200, ante: 25, hands: 5 },
  { level: 7, sb: 150, bb: 300, ante: 40, hands: 5 },
  { level: 8, sb: 200, bb: 400, ante: 50, hands: 4 },
  { level: 9, sb: 300, bb: 600, ante: 75, hands: 4 },
  { level: 10, sb: 500, bb: 1000, ante: 100, hands: 4 },
];

export const TOURNAMENTS: TournamentConfig[] = [
  {
    id: 'sng-6',
    name: 'Salon Sit & Go',
    kind: 'sng',
    buyIn: 100,
    field: 6,
    startingStack: 1500,
    payouts: [0.65, 0.35],
    blinds: STANDARD_BLINDS,
  },
  {
    id: 'sng-turbo',
    name: 'Turbo Sit & Go',
    kind: 'sng',
    buyIn: 250,
    field: 6,
    startingStack: 1500,
    payouts: [0.7, 0.3],
    blinds: STANDARD_BLINDS.map((level) => ({ ...level, hands: Math.max(3, level.hands - 2) })),
  },
  {
    id: 'mtt-daily',
    name: 'Daily Championship',
    kind: 'mtt',
    buyIn: 200,
    field: 18,
    startingStack: 3000,
    payouts: [0.5, 0.3, 0.2],
    blinds: STANDARD_BLINDS,
  },
  {
    id: 'mtt-night',
    name: 'Nightfall Classic',
    kind: 'mtt',
    buyIn: 500,
    field: 27,
    startingStack: 4000,
    payouts: [0.4, 0.25, 0.15, 0.12, 0.08],
    blinds: STANDARD_BLINDS,
  },
];

export function tournamentFee(buyIn: number): number {
  return Math.round(buyIn * TOURNAMENT_FEE * 100) / 100;
}

export function prizePool(config: TournamentConfig): number {
  return config.buyIn * config.field;
}

export function prizeBreakdown(config: TournamentConfig): { place: number; amount: number; pct: number }[] {
  const pool = prizePool(config);
  return config.payouts.map((pct, index) => ({
    place: index + 1,
    amount: Math.round(pool * pct * 100) / 100,
    pct,
  }));
}
