import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Banner, Card, Muted, Title } from '@/components/ui';
import { colors } from '@/theme/tokens';

const SECTIONS = [
  ['Prototype status', 'These Official Rules are a template for engineering review only. They are not legal advice. An attorney must approve Official Rules, AMOE, custody, payments, and redemptions before any real launch.'],
  ['Eligibility', 'Intended for adults 21+. The prototype blocks United States access by default and offers a Demo / Reviewer Override for local testing.'],
  ['Currencies', 'Entertainment Coins are play-only and have no cash value. Sweeps Coins are a simulated redeemable play-money / testnet balance. No live mainnet payouts occur.'],
  ['No purchase necessary', 'Players may claim daily free coins and use the AMOE Sweeps path. A purchase is not required to obtain Sweeps Coins or to play.'],
  ['Purchases', 'Simulated coin packages route to one Operator Treasury. 5% is retained as operator revenue and 95% is credited as Entertainment Coins, with promotional Sweeps Coins added. These are internal ledger entries, not segregated player bank accounts.'],
  ['Custody and redemptions', 'Simulated Sweeps redemptions are paid from the same Operator Treasury. Holding redeemable player funds in one operator account makes the operator a custodian and likely triggers money transmitter licensing and gaming compliance duties.'],
  ['Poker cash', 'Texas Hold\'em cash games take a 5% pot rake, no-flop-no-drop, with stake-based per-hand caps. Rake is collected automatically into the Operator Treasury ledger.'],
  ['Poker tournaments', 'Buy-ins include a 5% house fee. Prize pools equal buy-ins only. Tables run automatically through dealing, blinds, eliminations, and prize payouts.'],
  ['House games', 'Blackjack and European Roulette use fair fixed mathematical odds. Dice discloses a 1% house edge. Crash discloses a 3% house edge / 97% RTP. There are no slot games.'],
  ['Adapters', 'WalletAdapter and GameAggregatorAdapter are pluggable. The default implementations are mock play-money / testnet services and do not request private keys.'],
];

export default function RulesScreen() {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Official Rules</Title>
      <Muted>Prototype template — attorney sign-off required before any real launch.</Muted>
      <Banner>NOT LEGAL ADVICE. Do not treat this page as compliant sweepstakes, MTL, or gaming counsel.</Banner>
      {SECTIONS.map(([title, body]) => (
        <Card key={title}>
          <Text style={styles.name}>{title}</Text>
          <Muted>{body}</Muted>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, paddingBottom: 48 },
  name: { color: colors.gold, fontSize: 18, fontWeight: '700' },
});
