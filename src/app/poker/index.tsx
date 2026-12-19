import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Banner, Card, GoldButton, Muted, Title } from '@/components/ui';
import { useAppState } from '@/context/AppState';
import { CASH_TABLES, POKER_RAKE } from '@/games/poker/tables';
import { colors } from '@/theme/tokens';
import { formatAmount, formatPct } from '@/utils/format';

export default function PokerLobby() {
  const router = useRouter();
  const { currency, balances } = useAppState();
  const bank = currency === 'EC' ? balances.ec : balances.sc;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Cash games</Title>
      <Muted>6-max Texas Hold&apos;em. Tables deal automatically. Switch EC / SC in the header before you sit.</Muted>
      <Banner>
        Cash rake is {formatPct(POKER_RAKE)} of the pot, no-flop-no-drop, with a per-hand cap by stake. Rake posts to the Operator Treasury ledger.
      </Banner>
      {CASH_TABLES.map((table) => (
        <Card key={table.id}>
          <Text style={styles.name}>{table.name}</Text>
          <Text style={styles.meta}>Blinds {table.sb}/{table.bb} · Buy-in {table.minBuyIn}–{table.maxBuyIn} {currency}</Text>
          <Text style={styles.meta}>Rake {formatPct(POKER_RAKE)} · cap {formatAmount(table.rakeCap, currency)} · NFND</Text>
          <GoldButton
            label={bank < table.minBuyIn ? 'Insufficient balance' : `Sit ${formatAmount(table.minBuyIn, currency)}`}
            disabled={bank < table.minBuyIn}
            onPress={() => router.push({ pathname: '/poker/table', params: { id: table.id, buyIn: String(table.minBuyIn) } })}
          />
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14, paddingBottom: 48 },
  name: { color: colors.cream, fontSize: 20, fontWeight: '700' },
  meta: { color: colors.muted },
});
