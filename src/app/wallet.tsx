import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import { Banner, Card, Field, GoldButton, Muted, Title } from '@/components/ui';
import { useAppState } from '@/context/AppState';
import { colors } from '@/theme/tokens';
import { formatAmount } from '@/utils/format';

export default function WalletScreen() {
  const { balances, ledger, refreshWallet, treasury } = useAppState();
  const [deposit, setDeposit] = useState('250');
  const [redeem, setRedeem] = useState('1');
  const [dest, setDest] = useState('TESTNET-SC-DEST');
  const [note, setNote] = useState('');

  const buy = async (id: string) => {
    const result = await walletAdapter.purchasePackage(id);
    setNote(`Credited ${result.playerCreditEc} EC (95%), treasury retained ${result.treasuryCutEc} EC (5%), plus ${result.bonusSweeps} SC bonus.`);
    await refreshWallet();
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Wallet</Title>
      <Muted>Play-money / testnet adapter. No private keys. No live mainnet connection.</Muted>
      <Banner>
        Simulated coin-package purchases route through the single Operator Treasury: 5% retained, 95% credited as Entertainment Coins, plus promotional Sweeps Coins.
      </Banner>
      <Card>
        <Text style={styles.line}>Entertainment Coins: {formatAmount(balances.ec, 'EC')}</Text>
        <Text style={styles.line}>Sweeps Coins: {formatAmount(balances.sc, 'SC')}</Text>
        <Text style={styles.line}>Treasury: {treasury.accountName}</Text>
      </Card>
      {walletAdapter.listPackages().map((pack) => (
        <Card key={pack.id}>
          <Text style={styles.name}>{pack.name}</Text>
          <Muted>{pack.priceSim} simulated units → {pack.entertainmentCoins} EC package, {pack.bonusSweeps} SC bonus</Muted>
          <Muted>Player receives {pack.entertainmentCoins * 0.95} EC. Operator keeps {pack.entertainmentCoins * 0.05} EC.</Muted>
          <GoldButton label="Simulate purchase" onPress={() => buy(pack.id)} />
        </Card>
      ))}
      <Card>
        <Text style={styles.name}>Simulated crypto deposit</Text>
        <Field value={deposit} onChange={setDeposit} keyboardType="decimal-pad" />
        <GoldButton
          label="Deposit BTC-TEST as EC"
          tone="ghost"
          onPress={async () => {
            await walletAdapter.simulateCryptoDeposit('BTC-TEST', Number(deposit));
            setNote('Testnet deposit credited as Entertainment Coins.');
            await refreshWallet();
          }}
        />
      </Card>
      <Card>
        <Text style={styles.name}>Redeem Sweeps</Text>
        <Muted>Redemptions pay automatically out of the single Operator Treasury. Simulated only.</Muted>
        <Field value={redeem} onChange={setRedeem} keyboardType="decimal-pad" />
        <Field value={dest} onChange={setDest} placeholder="Testnet destination" />
        <GoldButton
          label="Redeem SC"
          onPress={async () => {
            try {
              const result = await walletAdapter.redeemSweeps(Number(redeem), dest);
              setNote(`Redeemed ${result.amount} SC from treasury. Treasury now ${result.treasury.balance}.`);
              await refreshWallet();
            } catch (err) {
              setNote(err instanceof Error ? err.message : 'Redemption failed');
            }
          }}
        />
      </Card>
      {note ? <Banner tone="info">{note}</Banner> : null}
      <Text style={styles.name}>Ledger</Text>
      {ledger.slice(0, 30).map((entry) => (
        <View key={entry.id} style={styles.row}>
          <Text style={styles.kind}>{entry.kind}</Text>
          <Text style={styles.meta}>{entry.amount} {entry.currency} · {entry.note}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, paddingBottom: 48 },
  line: { color: colors.cream, fontWeight: '700' },
  name: { color: colors.gold, fontSize: 18, fontWeight: '700' },
  row: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 8 },
  kind: { color: colors.goldSoft, fontWeight: '700' },
  meta: { color: colors.muted },
});
