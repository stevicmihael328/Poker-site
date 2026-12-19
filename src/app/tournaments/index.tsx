import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Banner, Card, GoldButton, Muted, Title } from '@/components/ui';
import { useAppState } from '@/context/AppState';
import { TOURNAMENTS, prizeBreakdown, prizePool, tournamentFee } from '@/games/poker/tables';
import { colors } from '@/theme/tokens';
import { formatAmount, formatPct } from '@/utils/format';

export default function TournamentLobby() {
  const router = useRouter();
  const { currency, balances } = useAppState();
  const bank = currency === 'EC' ? balances.ec : balances.sc;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Tournaments</Title>
      <Muted>Sit & Go events start when you register. Championships simulate a larger field, then play down to a final table.</Muted>
      <Banner>Every buy-in carries a disclosed 5% house fee routed to the Operator Treasury. Prize pools use buy-ins only.</Banner>
      {TOURNAMENTS.map((event) => {
        const fee = tournamentFee(event.buyIn);
        const cost = event.buyIn + fee;
        return (
          <Card key={event.id}>
            <Text style={styles.name}>{event.name}</Text>
            <Text style={styles.meta}>{event.kind.toUpperCase()} · {event.field} players · {formatAmount(event.buyIn, currency)} + {formatAmount(fee, currency)} fee ({formatPct(0.05)})</Text>
            <Text style={styles.meta}>Prize pool {formatAmount(prizePool(event), currency)}</Text>
            {prizeBreakdown(event).map((row) => (
              <Text key={row.place} style={styles.meta}>#{row.place}: {formatAmount(row.amount, currency)} ({formatPct(row.pct)})</Text>
            ))}
            <Text style={styles.meta}>Blinds start {event.blinds[0].sb}/{event.blinds[0].bb} and rise automatically.</Text>
            <GoldButton
              label={bank < cost ? 'Insufficient balance' : `Register ${formatAmount(cost, currency)}`}
              disabled={bank < cost}
              onPress={() => router.push({ pathname: '/tournaments/play', params: { id: event.id } })}
            />
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14, paddingBottom: 48 },
  name: { color: colors.cream, fontSize: 20, fontWeight: '700' },
  meta: { color: colors.muted },
});
