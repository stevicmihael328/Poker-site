export type Currency = 'EC' | 'SC';

export type LedgerKind =
  | 'welcome'
  | 'daily'
  | 'amoe'
  | 'purchase'
  | 'purchase_split_player'
  | 'purchase_split_treasury'
  | 'sc_bonus'
  | 'crypto_deposit'
  | 'redeem'
  | 'wager'
  | 'payout'
  | 'rake'
  | 'tournament_buyin'
  | 'tournament_fee'
  | 'tournament_prize'
  | 'table_buyin'
  | 'table_cashout'
  | 'treasury_config';

export interface LedgerEntry {
  id: string;
  ts: number;
  kind: LedgerKind;
  amount: number;
  currency: Currency | 'SIM';
  playerEcAfter: number;
  playerScAfter: number;
  treasuryAfter: number;
  note: string;
}

export interface PlayerBalances {
  ec: number;
  sc: number;
}

export interface OperatorTreasury {
  accountId: string;
  accountName: string;
  /** Single custodial account: player SC liabilities + retained operator revenue + reserve. */
  balance: number;
  custodiedPlayerSc: number;
  retainedRevenue: number;
  reserve: number;
}

export interface CoinPackage {
  id: string;
  name: string;
  priceSim: number;
  entertainmentCoins: number;
  bonusSweeps: number;
}

export interface PurchaseResult {
  packageId: string;
  grossEc: number;
  playerCreditEc: number;
  treasuryCutEc: number;
  bonusSweeps: number;
  balances: PlayerBalances;
  treasury: OperatorTreasury;
}

export interface RedeemResult {
  amount: number;
  destination: string;
  balances: PlayerBalances;
  treasury: OperatorTreasury;
}

/**
 * Play-money / testnet wallet boundary.
 * Implementations must never request private keys or talk to live mainnet wallets.
 */
export interface WalletAdapter {
  readonly mode: 'play-money-testnet';
  getBalances(): Promise<PlayerBalances>;
  getTreasury(): Promise<OperatorTreasury>;
  configureTreasury(accountId: string, accountName: string): Promise<OperatorTreasury>;
  listPackages(): CoinPackage[];
  purchasePackage(packageId: string): Promise<PurchaseResult>;
  simulateCryptoDeposit(asset: 'BTC-TEST' | 'ETH-TEST' | 'USDT-TEST', amount: number): Promise<PlayerBalances>;
  redeemSweeps(amount: number, destination: string): Promise<RedeemResult>;
  claimDaily(): Promise<{ balances: PlayerBalances; alreadyClaimed: boolean }>;
  claimAmoeSweeps(): Promise<{ balances: PlayerBalances; alreadyClaimed: boolean }>;
  debit(currency: Currency, amount: number, kind: LedgerKind, note: string): Promise<PlayerBalances>;
  credit(currency: Currency, amount: number, kind: LedgerKind, note: string): Promise<PlayerBalances>;
  collectHouseTake(currency: Currency, amount: number, kind: LedgerKind, note: string): Promise<OperatorTreasury>;
  getLedger(): Promise<LedgerEntry[]>;
  getTreasuryLedger(): Promise<LedgerEntry[]>;
  hydrate(): Promise<void>;
}
