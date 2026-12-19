import { shuffledDeck, type Card } from '../cards';

export type BjAction = 'hit' | 'stand' | 'double' | 'split';

export interface BjHand {
  cards: Card[];
  bet: number;
  stood: boolean;
  doubled: boolean;
  busted: boolean;
  blackjack: boolean;
  fromSplit: boolean;
}

export interface BjState {
  shoe: Card[];
  dealer: Card[];
  hands: BjHand[];
  active: number;
  phase: 'betting' | 'player' | 'dealer' | 'settled';
  message: string;
  payout: number;
}

export function handValue(cards: Card[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === 14) {
      aces += 1;
      total += 11;
    } else if (card.rank >= 10) total += 10;
    else total += card.rank;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return { total, soft: aces > 0 };
}

function freshShoe(): Card[] {
  return [...shuffledDeck(), ...shuffledDeck(), ...shuffledDeck(), ...shuffledDeck(), ...shuffledDeck(), ...shuffledDeck()];
}

export function createBlackjack(): BjState {
  return { shoe: freshShoe(), dealer: [], hands: [], active: 0, phase: 'betting', message: 'Place your bet', payout: 0 };
}

function draw(state: BjState): Card {
  if (state.shoe.length < 52) state.shoe = freshShoe();
  const card = state.shoe.pop();
  if (!card) throw new Error('Empty shoe');
  return card;
}

function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21;
}

export function dealBlackjack(prev: BjState, bet: number): BjState {
  const state: BjState = { ...prev, shoe: prev.shoe.slice(), dealer: [], hands: [], active: 0, payout: 0, phase: 'player' };
  const player = [draw(state), draw(state)];
  const dealer = [draw(state), draw(state)];
  state.dealer = dealer;
  state.hands = [{
    cards: player,
    bet,
    stood: false,
    doubled: false,
    busted: false,
    blackjack: isBlackjack(player),
    fromSplit: false,
  }];
  if (state.hands[0].blackjack || isBlackjack(dealer)) return settle(state);
  state.message = 'Your action';
  return state;
}

function settle(state: BjState): BjState {
  while (handValue(state.dealer).total < 17) state.dealer.push(draw(state));
  const dealerVal = handValue(state.dealer).total;
  const dealerBj = isBlackjack(state.dealer);
  let payout = 0;
  for (const hand of state.hands) {
    const value = handValue(hand.cards).total;
    if (hand.blackjack && !dealerBj) payout += hand.bet + hand.bet * 1.5;
    else if (hand.busted || value > 21) payout += 0;
    else if (dealerBj && !hand.blackjack) payout += 0;
    else if (dealerVal > 21 || value > dealerVal) payout += hand.bet * 2;
    else if (value === dealerVal) payout += hand.bet;
  }
  state.payout = Math.round(payout * 100) / 100;
  state.phase = 'settled';
  state.message = `Dealer ${dealerVal > 21 ? 'busts' : dealerVal}. Returned ${state.payout}`;
  return state;
}

export function actBlackjack(prev: BjState, action: BjAction): BjState {
  const state: BjState = {
    ...prev,
    shoe: prev.shoe.slice(),
    dealer: prev.dealer.slice(),
    hands: prev.hands.map((hand) => ({ ...hand, cards: hand.cards.slice() })),
  };
  const hand = state.hands[state.active];
  if (!hand || state.phase !== 'player') return prev;

  if (action === 'hit') {
    hand.cards.push(draw(state));
    const value = handValue(hand.cards).total;
    if (value > 21) {
      hand.busted = true;
      hand.stood = true;
    } else if (value === 21) hand.stood = true;
  } else if (action === 'stand') {
    hand.stood = true;
  } else if (action === 'double') {
    if (hand.cards.length !== 2) return prev;
    hand.bet *= 2;
    hand.doubled = true;
    hand.cards.push(draw(state));
    hand.busted = handValue(hand.cards).total > 21;
    hand.stood = true;
  } else if (action === 'split') {
    if (hand.cards.length !== 2 || hand.cards[0].rank !== hand.cards[1].rank || state.hands.length > 1) return prev;
    const moved = hand.cards.pop();
    if (!moved) return prev;
    hand.cards.push(draw(state));
    hand.fromSplit = true;
    const second: BjHand = {
      cards: [moved, draw(state)],
      bet: hand.bet,
      stood: false,
      doubled: false,
      busted: false,
      blackjack: false,
      fromSplit: true,
    };
    state.hands.push(second);
  }

  while (state.active < state.hands.length && state.hands[state.active].stood) state.active += 1;
  if (state.active >= state.hands.length) return settle(state);
  state.message = `Hand ${state.active + 1}: ${handValue(state.hands[state.active].cards).total}`;
  return state;
}

export function canDouble(state: BjState): boolean {
  const hand = state.hands[state.active];
  return !!hand && hand.cards.length === 2 && state.phase === 'player';
}

export function canSplit(state: BjState): boolean {
  const hand = state.hands[state.active];
  return !!hand && state.hands.length === 1 && hand.cards.length === 2 && hand.cards[0].rank === hand.cards[1].rank;
}
