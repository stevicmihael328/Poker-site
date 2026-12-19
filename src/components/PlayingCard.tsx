import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RANK_LABEL, SUIT_GLYPH, isRed, type Card } from '@/games/cards';
import { colors } from '@/theme/tokens';

export function PlayingCard({ card, hidden, small }: { card?: Card; hidden?: boolean; small?: boolean }) {
  if (!card || hidden) {
    return <View style={[styles.card, styles.back, small && styles.small]} />;
  }
  const red = isRed(card.suit);
  return (
    <View style={[styles.card, small && styles.small]}>
      <Text style={[styles.rank, red && styles.red, small && styles.smallText]}>{RANK_LABEL[card.rank]}</Text>
      <Text style={[styles.suit, red && styles.red]}>{SUIT_GLYPH[card.suit]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: 54, height: 76, borderRadius: 8, backgroundColor: '#F7F1E4', alignItems: 'center', justifyContent: 'center', marginHorizontal: 3, borderWidth: 1, borderColor: '#D9CBB0' },
  back: { backgroundColor: '#6B1E2A', borderColor: colors.gold },
  small: { width: 38, height: 54 },
  rank: { color: '#1A1408', fontWeight: '800', fontSize: 16 },
  suit: { color: '#1A1408', fontSize: 18 },
  smallText: { fontSize: 13 },
  red: { color: '#B42318' },
});
