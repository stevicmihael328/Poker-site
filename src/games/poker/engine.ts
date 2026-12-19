import { shuffledDeck, type Card } from '../cards';
import { round2 } from '../../utils/format';
import { evaluateBest, preflopStrength } from './evaluate';
import { POKER_RAKE } from './tables';

export type Street = 'waiting' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
export type PokerAction = { type: 'fold' | 'check' | 'call' | 'allin' } | { type: 'raise'; amount: number };

export interface Seat {
  id: string;
  name: string;
  stack: number;
  hole: Card[];
  bet: number;
  contributed: number;
  folded: boolean;
  allIn: boolean;
  sittingOut: boolean;
  isHero: boolean;
  acted: boolean;
  lastAction: string;
}

export interface WinnerShare {
  seat: number;
  amount: number;
  handName: string;
}

export interface TableState {
  seats: Seat[];
  deck: Card[];
  board: Card[];
  button: number;
  actor: number;
  street: Street;
  pot: number;
  currentBet: number;
  minRaise: number;
  sb: number;
  bb: number;
  ante: number;
  rakePercent: number;
  rakeCap: number;
  flopDealt: boolean;
  lastRake: number;
  handNumber: number;
  winners: WinnerShare[];
  log: string[];
  handOver: boolean;
  message: string;
}

const BOT_NAMES = ['Mira', 'Cassian', 'Noor', 'Ellis', 'Pia', 'Rafi', 'Soren', 'Ivy'];

export function createSeat(id: string, name: string, stack: number, isHero: boolean): Seat {
  return {
    id,
    name,
    stack,
    hole: [],
    bet: 0,
    contributed: 0,
    folded: false,
    allIn: false,
    sittingOut: stack <= 0,
    isHero,
    acted: false,
    lastAction: '',
  };
}

export function createCashTable(sb: number, bb: number, rakeCap: number, heroStack: number): TableState {
  const seats = [createSeat('hero', 'You', heroStack, true)];
  for (let i = 0; i < 5; i += 1) {
    seats.push(createSeat(`bot_${i}`, BOT_NAMES[i], heroStack, false));
  }
  return {
    seats,
    deck: [],
    board: [],
    button: 0,
    actor: -1,
    street: 'waiting',
    pot: 0,
    currentBet: 0,
    minRaise: bb,
    sb,
    bb,
    ante: 0,
    rakePercent: POKER_RAKE,
    rakeCap,
    flopDealt: false,
    lastRake: 0,
    handNumber: 0,
    winners: [],
    log: ['Table opened. 5% pot rake, no-flop-no-drop.'],
    handOver: true,
    message: 'Ready for the next hand',
  };
}

export function createTournamentTable(sb: number, bb: number, ante: number, stacks: { id: string; name: string; stack: number; isHero: boolean }[]): TableState {
  return {
    seats: stacks.map((seat) => createSeat(seat.id, seat.name, seat.stack, seat.isHero)),
    deck: [],
    board: [],
    button: 0,
    actor: -1,
    street: 'waiting',
    pot: 0,
    currentBet: 0,
    minRaise: bb,
    sb,
    bb,
    ante,
    rakePercent: 0,
    rakeCap: 0,
    flopDealt: false,
    lastRake: 0,
    handNumber: 0,
    winners: [],
    log: ['Tournament table opened. House fee collected at registration.'],
    handOver: true,
    message: 'Ready for the next hand',
  };
}

function contesting(state: TableState): number[] {
  return state.seats.map((seat, index) => ({ seat, index })).filter(({ seat }) => !seat.folded && !seat.sittingOut && (seat.hole.length > 0 || seat.contributed > 0)).map(({ index }) => index);
}

function nextOccupied(state: TableState, from: number): number {
  for (let step = 1; step <= state.seats.length; step += 1) {
    const index = (from + step) % state.seats.length;
    const seat = state.seats[index];
    if (!seat.sittingOut && (seat.stack > 0 || seat.contributed > 0) && !seat.folded) return index;
  }
  return from;
}

function nextToAct(state: TableState, from: number): number {
  for (let step = 1; step <= state.seats.length; step += 1) {
    const index = (from + step) % state.seats.length;
    const seat = state.seats[index];
    if (!seat.sittingOut && !seat.folded && !seat.allIn && seat.stack > 0) return index;
  }
  return -1;
}

function post(state: TableState, index: number, amount: number, label: string): void {
  const seat = state.seats[index];
  const paid = Math.min(seat.stack, amount);
  seat.stack = round2(seat.stack - paid);
  seat.bet = round2(seat.bet + paid);
  seat.contributed = round2(seat.contributed + paid);
  if (seat.stack === 0) seat.allIn = true;
  seat.lastAction = label;
}

function resetStreetBets(state: TableState): void {
  for (const seat of state.seats) {
    state.pot = round2(state.pot + seat.bet);
    seat.bet = 0;
    seat.acted = seat.folded || seat.allIn || seat.sittingOut;
  }
  state.currentBet = 0;
  state.minRaise = state.bb;
}

function bettingComplete(state: TableState): boolean {
  const stillIn = contesting(state);
  if (stillIn.length <= 1) return true;
  return state.seats.every((seat) => {
    if (seat.folded || seat.sittingOut || seat.allIn || seat.hole.length === 0) return true;
    return seat.acted && seat.bet === state.currentBet;
  });
}

export function startHand(prev: TableState): TableState {
  const state: TableState = {
    ...prev,
    seats: prev.seats.map((seat) => ({
      ...seat,
      hole: [],
      bet: 0,
      contributed: 0,
      folded: seat.stack <= 0,
      allIn: false,
      sittingOut: seat.stack <= 0,
      acted: false,
      lastAction: '',
    })),
    deck: shuffledDeck(),
    board: [],
    street: 'preflop',
    pot: 0,
    currentBet: 0,
    minRaise: prev.bb,
    flopDealt: false,
    lastRake: 0,
    handNumber: prev.handNumber + 1,
    winners: [],
    handOver: false,
    log: prev.log.slice(-12),
    message: `Hand #${prev.handNumber + 1}`,
  };

  const occupied = state.seats.map((seat, index) => (!seat.sittingOut ? index : -1)).filter((index) => index >= 0);
  if (occupied.length < 2) {
    state.handOver = true;
    state.street = 'waiting';
    state.message = 'Waiting for players';
    return state;
  }

  state.button = nextOccupied({ ...state, seats: state.seats.map((seat) => ({ ...seat, folded: false })) }, prev.button);
  const headsUp = occupied.length === 2;
  const sbIndex = headsUp ? state.button : nextOccupied(state, state.button);
  const bbIndex = nextOccupied(state, sbIndex);

  if (state.ante > 0) {
    for (const index of occupied) post(state, index, state.ante, 'Ante');
    for (const seat of state.seats) {
      state.pot = round2(state.pot + seat.bet);
      seat.bet = 0;
    }
  }

  post(state, sbIndex, state.sb, 'SB');
  post(state, bbIndex, state.bb, 'BB');
  state.currentBet = Math.max(state.seats[sbIndex].bet, state.seats[bbIndex].bet);
  state.minRaise = state.bb;

  for (let n = 0; n < 2; n += 1) {
    for (const index of occupied) {
      const card = state.deck.pop();
      if (card) state.seats[index].hole.push(card);
    }
  }

  state.actor = nextToAct(state, bbIndex);
  state.log.push(`Hand #${state.handNumber}: blinds ${state.sb}/${state.bb}`);
  if (state.actor < 0 || bettingComplete(state)) return advance(state);
  return state;
}

function dealBoard(state: TableState, count: number): void {
  state.deck.pop();
  for (let i = 0; i < count; i += 1) {
    const card = state.deck.pop();
    if (card) state.board.push(card);
  }
}

function advance(state: TableState): TableState {
  if (contesting(state).length <= 1) return finishHand(state);
  resetStreetBets(state);
  if (state.street === 'preflop') {
    dealBoard(state, 3);
    state.street = 'flop';
    state.flopDealt = true;
  } else if (state.street === 'flop') {
    dealBoard(state, 1);
    state.street = 'turn';
  } else if (state.street === 'turn') {
    dealBoard(state, 1);
    state.street = 'river';
  } else {
    return finishHand(state);
  }

  const canAct = state.seats.filter((seat) => !seat.folded && !seat.sittingOut && !seat.allIn && seat.stack > 0);
  if (canAct.length <= 1) {
    if (state.street !== 'river') return advance(state);
    return finishHand(state);
  }
  state.actor = nextToAct(state, state.button);
  state.message = state.street.toUpperCase();
  return state;
}

function sidePots(state: TableState): { amount: number; eligible: number[] }[] {
  const contribs = state.seats
    .map((seat, index) => ({ index, amount: seat.contributed, folded: seat.folded || seat.sittingOut }))
    .filter((row) => row.amount > 0);
  const levels = [...new Set(contribs.map((row) => row.amount))].sort((a, b) => a - b);
  const pots: { amount: number; eligible: number[] }[] = [];
  let prev = 0;
  for (const level of levels) {
    const involved = contribs.filter((row) => row.amount >= level);
    const amount = round2((level - prev) * involved.length);
    const eligible = involved.filter((row) => !row.folded).map((row) => row.index);
    if (amount > 0) pots.push({ amount, eligible });
    prev = level;
  }
  return pots;
}

export function computeRake(pot: number, flopDealt: boolean, rakePercent: number, rakeCap: number): number {
  if (!flopDealt || rakePercent <= 0 || pot <= 0) return 0;
  return round2(Math.min(pot * rakePercent, rakeCap || pot));
}

function finishHand(state: TableState): TableState {
  resetStreetBets(state);
  const totalPot = state.pot;
  const rake = computeRake(totalPot, state.flopDealt, state.rakePercent, state.rakeCap);
  state.lastRake = rake;
  let remainingRake = rake;
  const pots = sidePots(state);
  const winners: WinnerShare[] = [];

  for (const pot of pots) {
    let take = 0;
    if (remainingRake > 0) {
      take = Math.min(remainingRake, pot.amount);
      remainingRake = round2(remainingRake - take);
    }
    const distributable = round2(pot.amount - take);
    const eligible = pot.eligible.length ? pot.eligible : contesting(state);
    if (eligible.length === 1) {
      state.seats[eligible[0]].stack = round2(state.seats[eligible[0]].stack + distributable);
      winners.push({ seat: eligible[0], amount: distributable, handName: 'Uncontested' });
      continue;
    }
    const ranked = eligible.map((index) => ({
      index,
      value: evaluateBest([...state.seats[index].hole, ...state.board]),
    }));
    const best = Math.max(...ranked.map((row) => row.value.score));
    const champs = ranked.filter((row) => row.value.score === best);
    const share = round2(distributable / champs.length);
    let leftover = round2(distributable - share * champs.length);
    for (const champ of champs) {
      const extra = leftover > 0 ? 0.01 : 0;
      leftover = round2(leftover - extra);
      const amount = round2(share + extra);
      state.seats[champ.index].stack = round2(state.seats[champ.index].stack + amount);
      winners.push({ seat: champ.index, amount, handName: champ.value.name });
    }
  }

  state.pot = 0;
  state.winners = winners;
  state.handOver = true;
  state.street = 'showdown';
  state.actor = -1;
  const summary = winners.map((win) => `${state.seats[win.seat].name} wins ${win.amount} (${win.handName})`).join(' · ');
  state.message = rake > 0 ? `${summary} · rake ${rake}` : summary;
  state.log.push(state.message);
  for (const seat of state.seats) {
    if (seat.stack <= 0) seat.sittingOut = true;
  }
  return state;
}

export function legalActions(state: TableState): { canCheck: boolean; canCall: boolean; callAmount: number; minRaiseTo: number; maxRaiseTo: number } {
  const seat = state.seats[state.actor];
  if (!seat) return { canCheck: false, canCall: false, callAmount: 0, minRaiseTo: 0, maxRaiseTo: 0 };
  const callAmount = round2(Math.max(0, state.currentBet - seat.bet));
  const maxRaiseTo = round2(seat.bet + seat.stack);
  const minRaiseTo = round2(Math.min(maxRaiseTo, state.currentBet + state.minRaise));
  return {
    canCheck: callAmount === 0,
    canCall: callAmount > 0 && seat.stack > 0,
    callAmount: Math.min(callAmount, seat.stack),
    minRaiseTo,
    maxRaiseTo,
  };
}

export function applyAction(prev: TableState, action: PokerAction): TableState {
  const state: TableState = {
    ...prev,
    seats: prev.seats.map((seat) => ({ ...seat, hole: seat.hole.slice() })),
    board: prev.board.slice(),
    deck: prev.deck.slice(),
    log: prev.log.slice(),
    winners: prev.winners.slice(),
  };
  const index = state.actor;
  const seat = state.seats[index];
  if (!seat || state.handOver) return prev;
  const options = legalActions(state);

  if (action.type === 'fold') {
    seat.folded = true;
    seat.acted = true;
    seat.lastAction = 'Fold';
  } else if (action.type === 'check') {
    if (!options.canCheck) return prev;
    seat.acted = true;
    seat.lastAction = 'Check';
  } else if (action.type === 'call') {
    const pay = Math.min(seat.stack, options.callAmount);
    seat.stack = round2(seat.stack - pay);
    seat.bet = round2(seat.bet + pay);
    seat.contributed = round2(seat.contributed + pay);
    seat.acted = true;
    seat.lastAction = pay >= options.callAmount ? 'Call' : 'All-in';
    if (seat.stack === 0) seat.allIn = true;
  } else if (action.type === 'allin' || action.type === 'raise') {
    const target = action.type === 'raise' ? Math.max(action.amount, options.minRaiseTo) : options.maxRaiseTo;
    const raiseTo = action.type === 'raise'
      ? integerRaiseTo(target, options.minRaiseTo, options.maxRaiseTo)
      : Math.min(options.maxRaiseTo, target);
    const pay = round2(raiseTo - seat.bet);
    if (pay <= 0) return prev;
    const raisedBy = round2(raiseTo - state.currentBet);
    seat.stack = round2(seat.stack - pay);
    seat.bet = round2(seat.bet + pay);
    seat.contributed = round2(seat.contributed + pay);
    if (seat.stack === 0) seat.allIn = true;
    if (raiseTo > state.currentBet) {
      state.minRaise = Math.max(state.bb, raisedBy);
      state.currentBet = raiseTo;
      for (const other of state.seats) {
        if (other !== seat && !other.folded && !other.allIn && !other.sittingOut) other.acted = false;
      }
      seat.lastAction = seat.allIn ? 'All-in' : `Raise ${raiseTo}`;
    } else {
      seat.lastAction = 'Call';
    }
    seat.acted = true;
  }

  state.log.push(`${seat.name}: ${seat.lastAction}`);
  if (contesting(state).length <= 1 || bettingComplete(state)) return advance(state);
  state.actor = nextToAct(state, index);
  if (state.actor < 0) return advance(state);
  state.message = `${state.seats[state.actor].name} to act`;
  return state;
}

/** Snap a raise-to amount to whole chips while staying inside the legal min/max. */
export function integerRaiseTo(desired: number, minRaiseTo: number, maxRaiseTo: number): number {
  if (maxRaiseTo <= minRaiseTo) return maxRaiseTo;
  const capped = Math.min(maxRaiseTo, Math.max(minRaiseTo, desired));
  if (capped >= maxRaiseTo) return maxRaiseTo;
  let rounded = Math.round(capped);
  if (rounded < minRaiseTo) rounded = Math.ceil(minRaiseTo);
  if (rounded > maxRaiseTo) return maxRaiseTo;
  return rounded;
}

export function botAction(state: TableState): PokerAction {
  const seat = state.seats[state.actor];
  const options = legalActions(state);
  const strength = state.board.length >= 3
    ? evaluateBest([...seat.hole, ...state.board]).score / 15 ** 5
    : preflopStrength(seat.hole) / 50;
  const potOdds = options.callAmount / Math.max(1, state.pot + state.seats.reduce((sum, item) => sum + item.bet, 0) + options.callAmount);
  const roll = Math.random();

  if (options.canCheck) {
    if (strength > 0.55 && roll > 0.45) {
      const raiseTo = Math.min(options.maxRaiseTo, state.currentBet + Math.max(state.bb, state.pot * 0.6));
      return { type: 'raise', amount: integerRaiseTo(raiseTo, options.minRaiseTo, options.maxRaiseTo) };
    }
    return { type: 'check' };
  }
  if (strength < 0.28 && potOdds > 0.2 && roll > 0.12) return { type: 'fold' };
  if (strength > 0.7 && roll > 0.35 && options.maxRaiseTo > options.minRaiseTo) {
    return { type: 'raise', amount: integerRaiseTo(options.minRaiseTo, options.minRaiseTo, options.maxRaiseTo) };
  }
  if (strength + 0.15 > potOdds || roll > 0.8) return { type: 'call' };
  return { type: 'fold' };
}

export function heroTimeoutAction(state: TableState): PokerAction {
  return legalActions(state).canCheck ? { type: 'check' } : { type: 'fold' };
}

export function displayedPot(state: TableState): number {
  return round2(state.pot + state.seats.reduce((sum, seat) => sum + seat.bet, 0));
}
