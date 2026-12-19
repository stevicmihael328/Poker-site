import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { gameAggregator } from '@/adapters/MockGameAggregator';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import type { Currency, LedgerEntry, OperatorTreasury, PlayerBalances } from '@/adapters/WalletAdapter';

const GATE_KEY = 'aurelia.gates.v1';

interface GateState {
  ageVerified: boolean;
  birthDate: string | null;
  geoOverride: boolean;
}

interface AppContextValue {
  ready: boolean;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  balances: PlayerBalances;
  treasury: OperatorTreasury;
  ledger: LedgerEntry[];
  refreshWallet: () => Promise<void>;
  ageVerified: boolean;
  geoBlocked: boolean;
  geoOverride: boolean;
  geoCountry: string;
  verifyAge: (birthDate: string) => Promise<boolean>;
  setGeoOverride: (value: boolean) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function isTwentyOne(birthDate: string): boolean {
  const born = new Date(birthDate);
  if (Number.isNaN(born.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - born.getFullYear();
  const month = now.getMonth() - born.getMonth();
  if (month < 0 || (month === 0 && now.getDate() < born.getDate())) age -= 1;
  return age >= 21;
}

async function detectCountry(): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const response = await fetch('https://ipapi.co/json/', { signal: controller.signal });
    clearTimeout(timer);
    const data = await response.json();
    if (data?.country_code) return String(data.country_code);
  } catch {
    // Fall through to timezone heuristic.
  }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  if (zone.startsWith('America/')) return 'US';
  return 'UN';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [currency, setCurrency] = useState<Currency>('EC');
  const [balances, setBalances] = useState<PlayerBalances>({ ec: 0, sc: 0 });
  const [treasury, setTreasury] = useState<OperatorTreasury>({
    accountId: '',
    accountName: '',
    balance: 0,
    custodiedPlayerSc: 0,
    retainedRevenue: 0,
    reserve: 0,
  });
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [ageVerified, setAgeVerified] = useState(false);
  const [geoOverride, setGeoOverrideState] = useState(false);
  const [geoCountry, setGeoCountry] = useState('UN');

  const refreshWallet = useCallback(async () => {
    const [nextBalances, nextTreasury, nextLedger] = await Promise.all([
      walletAdapter.getBalances(),
      walletAdapter.getTreasury(),
      walletAdapter.getLedger(),
    ]);
    setBalances(nextBalances);
    setTreasury(nextTreasury);
    setLedger(nextLedger);
  }, []);

  useEffect(() => {
    (async () => {
      await walletAdapter.hydrate();
      await gameAggregator.listGames();
      const raw = await AsyncStorage.getItem(GATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GateState;
        setAgeVerified(!!parsed.ageVerified);
        setGeoOverrideState(!!parsed.geoOverride);
      }
      const country = await detectCountry();
      setGeoCountry(country);
      await refreshWallet();
      setReady(true);
    })();
  }, [refreshWallet]);

  const persistGates = async (next: GateState) => {
    await AsyncStorage.setItem(GATE_KEY, JSON.stringify(next));
  };

  const verifyAge = async (birthDate: string) => {
    const ok = isTwentyOne(birthDate);
    if (!ok) return false;
    setAgeVerified(true);
    await persistGates({ ageVerified: true, birthDate, geoOverride });
    return true;
  };

  const setGeoOverride = async (value: boolean) => {
    setGeoOverrideState(value);
    await persistGates({ ageVerified, birthDate: null, geoOverride: value });
  };

  const geoBlocked = geoCountry === 'US' && !geoOverride;

  const value = useMemo<AppContextValue>(() => ({
    ready,
    currency,
    setCurrency,
    balances,
    treasury,
    ledger,
    refreshWallet,
    ageVerified,
    geoBlocked,
    geoOverride,
    geoCountry,
    verifyAge,
    setGeoOverride,
  }), [ready, currency, balances, treasury, ledger, refreshWallet, ageVerified, geoBlocked, geoOverride, geoCountry]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('AppState missing');
  return ctx;
}

export function useActiveBalance(): number {
  const { currency, balances } = useAppState();
  return currency === 'EC' ? balances.ec : balances.sc;
}
