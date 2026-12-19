import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import type { LedgerEntry } from '@/adapters/WalletAdapter';
import { Banner, Card, Field, GoldButton, Muted, Title } from '@/components/ui';
import { useAppState } from '@/context/AppState';
import { colors } from '@/theme/tokens';
import { formatAmount } from '@/utils/format';

export default function TreasuryScreen() {
  const { treasury, refreshWallet } = useAppState();
  const [accountId, setAccountId] = useState(treasury.accountId);
  const [accountName, setAccountName] = useState(treasury.accountName);
  const [rows, setRows] = useState<LedgerEntry[]>([]);

  useEffect(() => {
    let alive = true;
    walletAdapter.getTreasuryLedger().then((next) => {
      if (alive) setRows(next);
    });
    return () => {
      alive = false;
    };
  }, [treasury.balance, treasury.accountId]);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Operator Treasury</Title>
      <Muted>Single play-money / testnet custodial account for purchases, rake, fees, and Sweeps redemptions.</Muted>
      <Banner>
        COMPLIANCE WARNING: Holding all player redeemable funds in a single operator account makes the operator a custodian and likely triggers money transmitter licensing (MTL) and sweepstakes / gaming compliance obligations. Attorney sign-off is required before any real-money flow. This screen is a prototype ledger only — not legal advice.
      </Banner>
      <Card>
        <Text style={styles.line}>{treasury.accountName}</Text>
        <Text style={styles.meta}>Account {treasury.accountId}</Text>
        <Text style={styles.line}>Treasury balance {formatAmount(treasury.balance)}</Text>
        <Text style={styles.meta}>Custodied player SC {formatAmount(treasury.custodiedPlayerSc, 'SC')}</Text>
        <Text style={styles.meta}>Retained revenue {formatAmount(treasury.retainedRevenue)}</Text>
        <Text style={styles.meta}>Reserve {formatAmount(treasury.reserve)}</Text>
      </Card>
      <Card>
        <Text style={styles.line}>Configure treasury account</Text>
        <Field value={accountId} onChange={setAccountId} placeholder="Account id" />
        <Field value={accountName} onChange={setAccountName} placeholder="Account name" />
        <GoldButton
          label="Save treasury settings"
          onPress={async () => {
            await walletAdapter.configureTreasury(accountId, accountName);
            setRows(await walletAdapter.getTreasuryLedger());
            await refreshWallet();
          }}
        />
      </Card>
      <Text style={styles.line}>Treasury ledger</Text>
      {rows.slice(0, 40).map((entry) => (
        <View key={entry.id} style={styles.row}>
          <Text style={styles.kind}>{entry.kind} · {entry.amount} {entry.currency}</Text>
          <Text style={styles.meta}>{entry.note}</Text>
          <Text style={styles.meta}>Treasury after {entry.treasuryAfter} · player SC {entry.playerScAfter}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, paddingBottom: 48 },
  line: { color: colors.cream, fontWeight: '700', fontSize: 16 },
  meta: { color: colors.muted },
  row: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 8, gap: 2 },
  kind: { color: colors.goldSoft, fontWeight: '700' },
});
