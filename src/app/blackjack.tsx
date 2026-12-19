import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import { PlayingCard } from '@/components/PlayingCard';
import { Banner, Field, GoldButton, Muted, Title } from '@/components/ui';
import { useActiveBalance, useAppState } from '@/context/AppState';
import { actBlackjack, canDouble, canSplit, createBlackjack, dealBlackjack, handValue, type BjState } from '@/games/blackjack/engine';
import { colors } from '@/theme/tokens';

export default function BlackjackScreen() {
  const { currency, refreshWallet } = useAppState();
  const balance = useActiveBalance();
  const [bet, setBet] = useState('10');
  const [game, setGame] = useState<BjState>(createBlackjack());
  const [error, setError] = useState('');

  const deal = async () => {
    const amount = Number(bet);
    if (!amount || amount <= 0 || amount > balance) {
      setError('Enter a valid bet within your balance.');
      return;
    }
    try {
      await walletAdapter.debit(currency, amount, 'wager', 'Blackjack wager');
      const next = dealBlackjack(game, amount);
      if (next.phase === 'settled' && next.payout > 0) {
        await walletAdapter.credit(currency, next.payout, 'payout', 'Blackjack settlement');
      }
      if (next.phase === 'settled') {
        const lost = next.hands.reduce((sum, hand) => sum + hand.bet, 0) - next.payout;
        if (lost > 0) await walletAdapter.collectHouseTake(currency, lost, 'payout', 'Blackjack house result');
      }
      setGame(next);
      setError('');
      await refreshWallet();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deal failed');
    }
  };

  const act = async (action: 'hit' | 'stand' | 'double' | 'split') => {
    try {
      if (action === 'double' || action === 'split') {
        const extra = game.hands[game.active].bet;
        await walletAdapter.debit(currency, extra, 'wager', `Blackjack ${action}`);
      }
      const next = actBlackjack(game, action);
      if (next.phase === 'settled') {
        if (next.payout > 0) await walletAdapter.credit(currency, next.payout, 'payout', 'Blackjack settlement');
        const wagered = next.hands.reduce((sum, hand) => sum + hand.bet, 0);
        const lost = wagered - next.payout;
        if (lost > 0) await walletAdapter.collectHouseTake(currency, lost, 'payout', 'Blackjack house result');
      }
      setGame(next);
      await refreshWallet();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Blackjack</Title>
      <Muted>6-deck shoe, dealer stands on 17, blackjack pays 3:2. Hit, stand, double, split. Fair fixed odds.</Muted>
      <Banner tone="info">No RTP adjustment. Outcomes come from a shuffled 6-deck shoe.</Banner>
      <View style={styles.felt}>
        <Text style={styles.label}>Dealer {game.dealer.length ? (game.phase === 'player' ? '' : handValue(game.dealer).total) : ''}</Text>
        <View style={styles.row}>
          {game.dealer.map((card, index) => (
            <PlayingCard key={`${card.id}-${index}`} card={card} hidden={game.phase === 'player' && index === 1} />
          ))}
        </View>
        {game.hands.map((hand, index) => (
          <View key={index} style={{ gap: 6 }}>
            <Text style={styles.label}>Hand {index + 1} · {handValue(hand.cards).total} · bet {hand.bet}</Text>
            <View style={styles.row}>{hand.cards.map((card, cardIndex) => <PlayingCard key={`${card.id}-${cardIndex}`} card={card} />)}</View>
          </View>
        ))}
        <Text style={styles.msg}>{game.message}</Text>
      </View>
      {game.phase === 'betting' || game.phase === 'settled' ? (
        <>
          <Field value={bet} onChange={setBet} keyboardType="decimal-pad" placeholder="Bet" />
          <GoldButton label={`Deal ${currency}`} onPress={deal} />
        </>
      ) : (
        <View style={styles.row}>
          <GoldButton label="Hit" onPress={() => act('hit')} />
          <GoldButton label="Stand" tone="ghost" onPress={() => act('stand')} />
          <GoldButton label="Double" tone="success" disabled={!canDouble(game)} onPress={() => act('double')} />
          <GoldButton label="Split" tone="ghost" disabled={!canSplit(game)} onPress={() => act('split')} />
        </View>
      )}
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, paddingBottom: 48 },
  felt: { backgroundColor: colors.felt, borderRadius: 20, padding: 16, gap: 10, borderWidth: 6, borderColor: '#3A2A16' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  label: { color: colors.goldSoft, fontWeight: '700' },
  msg: { color: colors.cream },
  err: { color: colors.danger },
});
