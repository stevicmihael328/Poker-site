import { randomId } from '@/utils/rng';
import type { AggregatedGame, AggregatedProvider, GameAggregatorAdapter, LaunchSession } from './GameAggregatorAdapter';

const PROVIDERS: AggregatedProvider[] = [
  { id: 'inhouse', name: 'Aurelia In-House Studio', licensed: false, status: 'demo' },
];

const GAMES: AggregatedGame[] = [
  { id: 'poker-cash', providerId: 'inhouse', title: "Texas Hold'em Cash", category: 'poker', route: '/poker' },
  { id: 'poker-mtt', providerId: 'inhouse', title: 'Poker Tournaments', category: 'poker', route: '/tournaments' },
  { id: 'blackjack', providerId: 'inhouse', title: 'Blackjack', category: 'blackjack', route: '/blackjack' },
  { id: 'roulette', providerId: 'inhouse', title: 'European Roulette', category: 'roulette', route: '/roulette' },
  { id: 'dice', providerId: 'inhouse', title: 'Dice', category: 'dice', route: '/dice' },
  { id: 'crash', providerId: 'inhouse', title: 'Crash', category: 'crash', route: '/crash' },
];

export class MockGameAggregator implements GameAggregatorAdapter {
  async listProviders(): Promise<AggregatedProvider[]> {
    return PROVIDERS;
  }

  async listGames(providerId?: string): Promise<AggregatedGame[]> {
    return providerId ? GAMES.filter((game) => game.providerId === providerId) : GAMES;
  }

  async launchGame(gameId: string): Promise<LaunchSession> {
    const game = GAMES.find((item) => item.id === gameId);
    if (!game) throw new Error('Unknown game');
    return { gameId, sessionId: randomId('sess'), mode: 'demo' };
  }
}

export const gameAggregator: GameAggregatorAdapter = new MockGameAggregator();
