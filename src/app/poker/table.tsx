import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import { PokerArena } from '@/components/PokerArena';
import { Banner, GoldButton, Muted, Title } from '@/components/ui';
import { useAppState } from '@/context/AppState';
import { createCashTable, type TableState } from '@/games/poker/engine';
import { CASH_TABLES, POKER_RAKE } from '@/games/poker/tables';
import { colors } from '@/theme/tokens';
import { formatAmount, formatPct } from '@/utils/format';

export default function PokerTableScreen() {
  const { id, buyIn } = useLocalSearchParams<{ id: string; buyIn: string }>();
  const config = CASH_TABLES.find((table) => table.id === id) ?? CASH_TABLES[0];
  const stake = Number(buyIn) || config.minBuyIn;
  const { currency, refreshWallet } = useAppState();
  const router = useRouter();
  const [table, setTable] = useState<TableState | null>(null);
  const [error, setError] = useState('');
  const seated = useRef(false);
  const lastRakeHand = useRef(0);
  const { width, height } = useWindowDimensions();
  const tightDesktop = width >= 760 && height <= 860;

  useEffect(() => {
    if (seated.current) return;
    seated.current = true;
    (async () => {
      try {
        await walletAdapter.debit(currency, stake, 'table_buyin', `Cash buy-in at ${config.name}`);
        await refreshWallet();
        setTable(createCashTable(config.sb, config.bb, config.rakeCap, stake));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to sit');
      }
    })();
  }, [config, currency, refreshWallet, stake]);

  const onHandComplete = useCallback(async (finished: TableState) => {
    if (finished.lastRake > 0 && lastRakeHand.current !== finished.handNumber) {
      lastRakeHand.current = finished.handNumber;
      await walletAdapter.collectHouseTake(currency, finished.lastRake, 'rake', `5% NFND cash rake from ${config.name} hand #${finished.handNumber}`);
      await refreshWallet();
    }
  }, [config.name, currency, refreshWallet]);

  const leave = async () => {
    if (table) {
      const hero = table.seats.find((seat) => seat.isHero);
      if (hero && hero.stack > 0) {
        await walletAdapter.credit(currency, hero.stack, 'table_cashout', `Cashed out of ${config.name}`);
        await refreshWallet();
      }
    }
    router.replace('/poker');
  };

  if (error) {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Title>Cannot sit</Title>
        <Muted>{error}</Muted>
        <GoldButton label="Back to lobby" onPress={() => router.replace('/poker')} />
      </ScrollView>
    );
  }

  if (!table) {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Muted>Taking your seat…</Muted>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={[styles.page, tightDesktop && styles.pageTight]}>
      {tightDesktop ? <Text style={styles.titleTight}>{config.name}</Text> : <Title>{config.name}</Title>}
      <Text style={styles.meta}>Playing {currency} · blinds {config.sb}/{config.bb}</Text>
      {tightDesktop ? (
        <Text style={styles.rakeTight}>
          HUD rake: {formatPct(POKER_RAKE)} pot, no-flop-no-drop, cap {formatAmount(config.rakeCap, currency)}. Collected automatically to Operator Treasury.
        </Text>
      ) : (
        <Banner>
          HUD rake: {formatPct(POKER_RAKE)} pot, no-flop-no-drop, cap {formatAmount(config.rakeCap, currency)}. Collected automatically to Operator Treasury.
        </Banner>
      )}
      <PokerArena
        table={table}
        currency={currency}
        rakeLabel={`Rake ${formatPct(POKER_RAKE)} · cap ${config.rakeCap} · NFND`}
        onTable={setTable}
        onHandComplete={onHandComplete}
      />
      <GoldButton label="Leave table and cash out" tone="ghost" onPress={leave} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 48 },
  pageTight: { padding: 10, gap: 6, paddingBottom: 16 },
  titleTight: { color: colors.cream, fontSize: 20, fontWeight: '700' },
  meta: { color: colors.muted },
  rakeTight: { color: colors.goldSoft, fontSize: 12, lineHeight: 16 },
});
