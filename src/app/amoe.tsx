import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import { Banner, Card, GoldButton, Muted, Title } from '@/components/ui';
import { useAppState } from '@/context/AppState';
import { colors } from '@/theme/tokens';

export default function AmoeScreen() {
  const { refreshWallet } = useAppState();
  const [note, setNote] = useState('');

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Free entry / AMOE</Title>
      <Muted>No purchase is necessary to receive Sweeps Coins or play. Purchases never improve prize odds in a real deployment; this prototype only simulates balances.</Muted>
      <Banner>Prototype AMOE template. Attorney sign-off required before any real launch. Not legal advice.</Banner>
      <Card>
        <Text style={styles.name}>Daily free claim</Text>
        <Muted>Once per day: 1,000 Entertainment Coins and 1 Sweeps Coin.</Muted>
        <GoldButton
          label="Claim daily coins"
          onPress={async () => {
            const result = await walletAdapter.claimDaily();
            setNote(result.alreadyClaimed ? 'Daily claim already used today.' : 'Daily coins credited.');
            await refreshWallet();
          }}
        />
      </Card>
      <Card>
        <Text style={styles.name}>Free Sweeps entry instructions</Text>
        <Muted>
          To request Sweeps Coins without purchase, a real deployment would accept a handwritten mail-in card with name, return address, and the statement “Please credit free Sweeps Coins.” This prototype simulates that credit instantly for review.
        </Muted>
        <GoldButton
          label="Simulate AMOE Sweeps credit"
          tone="ghost"
          onPress={async () => {
            const result = await walletAdapter.claimAmoeSweeps();
            setNote(result.alreadyClaimed ? 'AMOE Sweeps already credited today.' : '2 Sweeps Coins credited via AMOE.');
            await refreshWallet();
          }}
        />
      </Card>
      {note ? <Banner tone="info">{note}</Banner> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, paddingBottom: 48 },
  name: { color: colors.gold, fontSize: 18, fontWeight: '700' },
});
