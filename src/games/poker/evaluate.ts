import type { Card, Rank } from '../cards';

export interface HandValue {
  score: number;
  name: string;
  ranks: number[];
}

const CATEGORY = {
  high: 0,
  pair: 1,
  twoPair: 2,
  trips: 3,
  straight: 4,
  flush: 5,
  fullHouse: 6,
  quads: 7,
  straightFlush: 8,
};

function encode(category: number, ranks: number[]): number {
  return ranks.reduce((score, rank, index) => score + rank * 15 ** (4 - index), category * 15 ** 5);
}

function straightHigh(uniqueDesc: number[]): number | null {
  const ranks = uniqueDesc.slice();
  if (ranks.includes(14)) ranks.push(1);
  for (let i = 0; i <= ranks.length - 5; i += 1) {
    if (ranks[i] - ranks[i + 4] === 4) return ranks[i] === 1 ? 5 : ranks[i];
  }
  return null;
}

export function evaluateFive(cards: Card[]): HandValue {
  const ranks = cards.map((card) => card.rank).sort((a, b) => b - a);
  const flush = cards.every((card) => card.suit === cards[0].suit);
  const counts = new Map<number, number>();
  for (const rank of ranks) counts.set(rank, (counts.get(rank) ?? 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const uniqueDesc = [...new Set(ranks)];
  const straight = uniqueDesc.length === 5 ? straightHigh(uniqueDesc) : null;

  if (flush && straight) {
    const name = straight === 14 ? 'Royal Flush' : 'Straight Flush';
    return { score: encode(CATEGORY.straightFlush, [straight]), name, ranks: [straight] };
  }
  if (groups[0][1] === 4) {
    const kicker = groups[1][0];
    return { score: encode(CATEGORY.quads, [groups[0][0], kicker]), name: 'Four of a Kind', ranks: [groups[0][0], kicker] };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return { score: encode(CATEGORY.fullHouse, [groups[0][0], groups[1][0]]), name: 'Full House', ranks: [groups[0][0], groups[1][0]] };
  }
  if (flush) {
    return { score: encode(CATEGORY.flush, ranks), name: 'Flush', ranks };
  }
  if (straight) {
    return { score: encode(CATEGORY.straight, [straight]), name: 'Straight', ranks: [straight] };
  }
  if (groups[0][1] === 3) {
    const kickers = groups.slice(1).map((group) => group[0]);
    return { score: encode(CATEGORY.trips, [groups[0][0], ...kickers]), name: 'Three of a Kind', ranks: [groups[0][0], ...kickers] };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    const highPair = Math.max(groups[0][0], groups[1][0]);
    const lowPair = Math.min(groups[0][0], groups[1][0]);
    const kicker = groups[2][0];
    return { score: encode(CATEGORY.twoPair, [highPair, lowPair, kicker]), name: 'Two Pair', ranks: [highPair, lowPair, kicker] };
  }
  if (groups[0][1] === 2) {
    const kickers = groups.slice(1).map((group) => group[0]);
    return { score: encode(CATEGORY.pair, [groups[0][0], ...kickers]), name: 'One Pair', ranks: [groups[0][0], ...kickers] };
  }
  return { score: encode(CATEGORY.high, ranks), name: 'High Card', ranks };
}

function combinations<T>(items: T[], k: number): T[][] {
  const out: T[][] = [];
  const walk = (start: number, acc: T[]) => {
    if (acc.length === k) {
      out.push(acc.slice());
      return;
    }
    for (let i = start; i < items.length; i += 1) {
      acc.push(items[i]);
      walk(i + 1, acc);
      acc.pop();
    }
  };
  walk(0, []);
  return out;
}

export function evaluateBest(cards: Card[]): HandValue {
  if (cards.length < 5) throw new Error('Need at least 5 cards');
  let best = evaluateFive(cards.slice(0, 5));
  for (const combo of combinations(cards, 5)) {
    const value = evaluateFive(combo);
    if (value.score > best.score) best = value;
  }
  return best;
}

export function preflopStrength(hole: Card[]): number {
  const [a, b] = hole[0].rank >= hole[1].rank ? hole : [hole[1], hole[0]];
  const pair = a.rank === b.rank;
  const suited = a.suit === b.suit;
  const gap = a.rank - b.rank;
  let score = a.rank + b.rank;
  if (pair) score += 18 + a.rank;
  if (suited) score += 4;
  if (gap === 1) score += 3;
  if (a.rank >= 12 && b.rank >= 10) score += 6;
  return score;
}

export function rankName(rank: Rank): string {
  return String(rank);
}
