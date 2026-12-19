import { Link } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { gameAggregator } from '@/adapters/MockGameAggregator';
import type { AggregatedGame } from '@/adapters/GameAggregatorAdapter';
import { Banner, Card, Muted, Title } from '@/components/ui';
import { colors } from '@/theme/tokens';

export default function LobbyScreen() {
  const { width } = useWindowDimensions();
  const [games, setGames] = useState<AggregatedGame[]>([]);
  const columns = width > 980 ? 3 : width > 640 ? 2 : 1;

  useEffect(() => {
    gameAggregator.listGames().then(setGames);
  }, []);

  const poker = games.filter((game) => game.category === 'poker');
  const house = games.filter((game) => game.category !== 'poker');

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>The poker salon</Title>
      <Muted>Flagship Texas Hold&apos;em cash games and tournaments, with secondary house games. Entertainment Coins and Sweeps Coins only.</Muted>
      <Banner>
        Prototype only. Play-money / testnet balances. Official Rules, treasury custody, and payout flows require attorney sign-off before any real launch.
      </Banner>
      <Text style={styles.section}>Poker</Text>
      <View style={styles.grid}>
        {poker.map((game) => (
          <Link key={game.id} href={game.route as '/poker'} asChild>
            <Pressable style={StyleSheet.flatten([styles.tile, { width: columns === 1 ? '100%' : columns === 2 ? '48%' : '31%' }])}>
              <Text style={styles.kicker}>FLAGSHIP</Text>
              <Text style={styles.tileTitle}>{game.title}</Text>
              <Text style={styles.tileCopy}>Automated dealing, 5% disclosed rake or buy-in fee.</Text>
            </Pressable>
          </Link>
        ))}
      </View>
      <Text style={styles.section}>House games</Text>
      <View style={styles.grid}>
        {house.map((game) => (
          <Link key={game.id} href={game.route as '/blackjack'} asChild>
            <Pressable style={StyleSheet.flatten([styles.tile, styles.house, { width: columns === 1 ? '100%' : columns === 2 ? '48%' : '31%' }])}>
              <Text style={styles.kicker}>HOUSE</Text>
              <Text style={styles.tileTitle}>{game.title}</Text>
              <Text style={styles.tileCopy}>Fair published odds. No slots on this floor.</Text>
            </Pressable>
          </Link>
        ))}
      </View>
      <Card>
        <Text style={styles.tileTitle}>No purchase necessary</Text>
        <Muted>Claim daily free coins or follow the AMOE Sweeps entry path. Purchases are optional simulated packages.</Muted>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16, paddingBottom: 48 },
  section: { color: colors.gold, fontSize: 18, fontWeight: '700', marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { backgroundColor: '#1A1610', borderColor: colors.gold, borderWidth: 1, borderRadius: 16, padding: 18, minHeight: 140, gap: 8 },
  house: { borderColor: colors.line, backgroundColor: colors.bgCard },
  kicker: { color: colors.gold, letterSpacing: 1.5, fontSize: 11, fontWeight: '700' },
  tileTitle: { color: colors.cream, fontSize: 22, fontWeight: '700' },
  tileCopy: { color: colors.muted, lineHeight: 20 },
});
