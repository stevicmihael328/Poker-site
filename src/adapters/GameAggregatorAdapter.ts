export interface AggregatedProvider {
  id: string;
  name: string;
  licensed: boolean;
  status: 'demo' | 'ready' | 'disabled';
}

export interface AggregatedGame {
  id: string;
  providerId: string;
  title: string;
  category: 'poker' | 'blackjack' | 'roulette' | 'dice' | 'crash';
  route: string;
}

export interface LaunchSession {
  gameId: string;
  sessionId: string;
  mode: 'demo';
}

/**
 * Boundary for future licensed B2B game providers.
 * The prototype ships a mock in-house studio only.
 */
export interface GameAggregatorAdapter {
  listProviders(): Promise<AggregatedProvider[]>;
  listGames(providerId?: string): Promise<AggregatedGame[]>;
  launchGame(gameId: string): Promise<LaunchSession>;
}
