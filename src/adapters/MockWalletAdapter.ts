import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomId } from '@/utils/rng';
import { round2 } from '@/utils/format';
import type {
  CoinPackage,
  Currency,
  LedgerEntry,
  LedgerKind,
  OperatorTreasury,
  PlayerBalances,
  PurchaseResult,
  RedeemResult,
  WalletAdapter,
} from './WalletAdapter';

const STORAGE_KEY = 'aurelia.wallet.v1';
const HOUSE_CUT = 0.05;
const PLAYER_SHARE = 0.95;

const PACKAGES: CoinPackage[] = [
  { id: 'bronze', name: 'Bronze Night', priceSim: 4.99, entertainmentCoins: 5000, bonusSweeps: 5 },
  { id: 'silver', name: 'Silver Salon', priceSim: 19.99, entertainmentCoins: 22000, bonusSweeps: 25 },
  { id: 'gold', name: 'Gold Reserve', priceSim: 49.99, entertainmentCoins: 60000, bonusSweeps: 80 },
];

interface PersistedWallet {
  balances: PlayerBalances;
  treasury: OperatorTreasury;
  ledger: LedgerEntry[];
  lastDaily: string | null;
  lastAmoe: string | null;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultState(): PersistedWallet {
  return {
    balances: { ec: 10000, sc: 5 },
    treasury: {
      accountId: 'treasury_operator_001',
      accountName: 'Aurelia Operator Treasury',
      balance: 10050,
      custodiedPlayerSc: 5,
      retainedRevenue: 0,
      reserve: 10045,
    },
    ledger: [],
    lastDaily: null,
    lastAmoe: null,
  };
}

export class MockWalletAdapter implements WalletAdapter {
  readonly mode = 'play-money-testnet' as const;
  private state: PersistedWallet = defaultState();
  private ready = false;

  async hydrate(): Promise<void> {
    if (this.ready) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) this.state = { ...defaultState(), ...JSON.parse(raw) };
    } catch {
      this.state = defaultState();
    }
    if (this.state.ledger.length === 0) {
      this.push('welcome', 10000, 'EC', 'Welcome Entertainment Coins (play-only, no cash value)');
      this.push('welcome', 5, 'SC', 'Welcome promotional Sweeps Coins held in the Operator Treasury');
      await this.persist();
    }
    this.syncTreasury();
    this.ready = true;
  }

  listPackages(): CoinPackage[] {
    return PACKAGES;
  }

  async getBalances(): Promise<PlayerBalances> {
    await this.hydrate();
    return { ...this.state.balances };
  }

  async getTreasury(): Promise<OperatorTreasury> {
    await this.hydrate();
    this.syncTreasury();
    return { ...this.state.treasury };
  }

  async configureTreasury(accountId: string, accountName: string): Promise<OperatorTreasury> {
    await this.hydrate();
    this.state.treasury.accountId = accountId.trim() || this.state.treasury.accountId;
    this.state.treasury.accountName = accountName.trim() || this.state.treasury.accountName;
    this.push('treasury_config', 0, 'SIM', `Treasury configured as ${this.state.treasury.accountName} (${this.state.treasury.accountId})`);
    await this.persist();
    return this.getTreasury();
  }

  async purchasePackage(packageId: string): Promise<PurchaseResult> {
    await this.hydrate();
    const pack = PACKAGES.find((item) => item.id === packageId);
    if (!pack) throw new Error('Unknown coin package');
    const playerCreditEc = round2(pack.entertainmentCoins * PLAYER_SHARE);
    const treasuryCutEc = round2(pack.entertainmentCoins * HOUSE_CUT);
    this.state.balances.ec = round2(this.state.balances.ec + playerCreditEc);
    this.state.balances.sc = round2(this.state.balances.sc + pack.bonusSweeps);
    this.state.treasury.retainedRevenue = round2(this.state.treasury.retainedRevenue + treasuryCutEc);
    this.push('purchase', pack.priceSim, 'SIM', `Simulated package purchase ${pack.name} for ${pack.priceSim} test units`);
    this.push('purchase_split_player', playerCreditEc, 'EC', `95% of ${pack.entertainmentCoins} EC credited to player`);
    this.push('purchase_split_treasury', treasuryCutEc, 'EC', `5% house cut retained in Operator Treasury`);
    this.push('sc_bonus', pack.bonusSweeps, 'SC', `Promotional Sweeps Coins bonus for ${pack.name}`);
    this.syncTreasury();
    await this.persist();
    return {
      packageId,
      grossEc: pack.entertainmentCoins,
      playerCreditEc,
      treasuryCutEc,
      bonusSweeps: pack.bonusSweeps,
      balances: { ...this.state.balances },
      treasury: { ...this.state.treasury },
    };
  }

  async simulateCryptoDeposit(asset: 'BTC-TEST' | 'ETH-TEST' | 'USDT-TEST', amount: number): Promise<PlayerBalances> {
    await this.hydrate();
    if (amount <= 0) throw new Error('Deposit must be positive');
    const credit = round2(amount);
    this.state.balances.ec = round2(this.state.balances.ec + credit);
    this.push('crypto_deposit', credit, 'EC', `Simulated ${asset} testnet deposit credited as Entertainment Coins`);
    await this.persist();
    return { ...this.state.balances };
  }

  async redeemSweeps(amount: number, destination: string): Promise<RedeemResult> {
    await this.hydrate();
    const value = round2(amount);
    if (value <= 0) throw new Error('Redemption must be positive');
    if (value > this.state.balances.sc) throw new Error('Insufficient Sweeps balance');
    this.syncTreasury();
    if (value > this.state.treasury.balance) throw new Error('Operator Treasury cannot cover this simulated redemption');
    this.state.balances.sc = round2(this.state.balances.sc - value);
    this.push('redeem', value, 'SC', `Simulated Sweeps redemption to ${destination || 'testnet destination'} paid from Operator Treasury`);
    this.syncTreasury();
    await this.persist();
    return {
      amount: value,
      destination,
      balances: { ...this.state.balances },
      treasury: { ...this.state.treasury },
    };
  }

  async claimDaily(): Promise<{ balances: PlayerBalances; alreadyClaimed: boolean }> {
    await this.hydrate();
    if (this.state.lastDaily === todayKey()) {
      return { balances: { ...this.state.balances }, alreadyClaimed: true };
    }
    this.state.lastDaily = todayKey();
    this.state.balances.ec = round2(this.state.balances.ec + 1000);
    this.state.balances.sc = round2(this.state.balances.sc + 1);
    this.push('daily', 1000, 'EC', 'Daily free Entertainment Coins claim');
    this.push('daily', 1, 'SC', 'Daily free Sweeps Coins claim (AMOE)');
    this.syncTreasury();
    await this.persist();
    return { balances: { ...this.state.balances }, alreadyClaimed: false };
  }

  async claimAmoeSweeps(): Promise<{ balances: PlayerBalances; alreadyClaimed: boolean }> {
    await this.hydrate();
    if (this.state.lastAmoe === todayKey()) {
      return { balances: { ...this.state.balances }, alreadyClaimed: true };
    }
    this.state.lastAmoe = todayKey();
    this.state.balances.sc = round2(this.state.balances.sc + 2);
    this.push('amoe', 2, 'SC', 'No-purchase-necessary Sweeps entry credited');
    this.syncTreasury();
    await this.persist();
    return { balances: { ...this.state.balances }, alreadyClaimed: false };
  }

  async debit(currency: Currency, amount: number, kind: LedgerKind, note: string): Promise<PlayerBalances> {
    await this.hydrate();
    const value = round2(amount);
    if (value < 0) throw new Error('Debit must be positive');
    if (value === 0) return { ...this.state.balances };
    if (this.state.balances[currency === 'EC' ? 'ec' : 'sc'] < value) {
      throw new Error(`Insufficient ${currency} balance`);
    }
    if (currency === 'EC') this.state.balances.ec = round2(this.state.balances.ec - value);
    else this.state.balances.sc = round2(this.state.balances.sc - value);
    this.push(kind, value, currency, note);
    this.syncTreasury();
    await this.persist();
    return { ...this.state.balances };
  }

  async credit(currency: Currency, amount: number, kind: LedgerKind, note: string): Promise<PlayerBalances> {
    await this.hydrate();
    const value = round2(amount);
    if (value < 0) throw new Error('Credit must be positive');
    if (value === 0) return { ...this.state.balances };
    if (currency === 'EC') this.state.balances.ec = round2(this.state.balances.ec + value);
    else this.state.balances.sc = round2(this.state.balances.sc + value);
    this.push(kind, value, currency, note);
    this.syncTreasury();
    await this.persist();
    return { ...this.state.balances };
  }

  async collectHouseTake(currency: Currency, amount: number, kind: LedgerKind, note: string): Promise<OperatorTreasury> {
    await this.hydrate();
    const value = round2(amount);
    if (value <= 0) return this.getTreasury();
    this.state.treasury.retainedRevenue = round2(this.state.treasury.retainedRevenue + value);
    this.push(kind, value, currency, note);
    this.syncTreasury();
    await this.persist();
    return { ...this.state.treasury };
  }

  async getLedger(): Promise<LedgerEntry[]> {
    await this.hydrate();
    return this.state.ledger.slice().reverse();
  }

  async getTreasuryLedger(): Promise<LedgerEntry[]> {
    await this.hydrate();
    return this.state.ledger
      .filter((entry) =>
        ['purchase', 'purchase_split_treasury', 'purchase_split_player', 'sc_bonus', 'redeem', 'rake', 'tournament_fee', 'daily', 'amoe', 'welcome', 'treasury_config', 'payout', 'tournament_prize'].includes(entry.kind),
      )
      .slice()
      .reverse();
  }

  private syncTreasury(): void {
    const sc = this.state.balances.sc;
    this.state.treasury.custodiedPlayerSc = sc;
    this.state.treasury.balance = round2(
      this.state.treasury.reserve + this.state.treasury.retainedRevenue + this.state.treasury.custodiedPlayerSc,
    );
  }

  private push(kind: LedgerKind, amount: number, currency: Currency | 'SIM', note: string): void {
    this.syncTreasury();
    this.state.ledger.push({
      id: randomId('led'),
      ts: Date.now(),
      kind,
      amount: round2(amount),
      currency,
      playerEcAfter: this.state.balances.ec,
      playerScAfter: this.state.balances.sc,
      treasuryAfter: this.state.treasury.balance,
      note,
    });
  }

  private async persist(): Promise<void> {
    this.syncTreasury();
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }
}

export const walletAdapter: WalletAdapter = new MockWalletAdapter();
