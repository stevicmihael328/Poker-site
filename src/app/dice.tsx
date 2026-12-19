import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import { Banner, Field, GoldButton, Muted, Title } from '@/components/ui';
import { useActiveBalance, useAppState } from '@/context/AppState';
import { DICE_HOUSE_EDGE, diceMultiplier, diceWins, rollDice, winChance } from '@/games/dice/engine';
import { colors } from '@/theme/tokens';
import { formatPct } from '@/utils/format';

export default function DiceScreen() {
  const { currency, refreshWallet } = useAppState();
  const balance = useActiveBalance();
  const [bet, setBet] = useState('10');
  const [target, setTarget] = useState(50);
  const [mode, setMode] = useState<'over' | 'under'>('over');
  const [roll, setRoll] = useState<number | null>(null);
  const [message, setMessage] = useState('Set a target and roll.');
  const chance = useMemo(() => winChance(target, mode), [target, mode]);
  const multiplier = useMemo(() => diceMultiplier(target, mode), [target, mode]);

  const play = async () => {
    const amount = Number(bet);
    if (!amount || amount <= 0 || amount > balance) {
      setMessage('Enter a valid bet.');
      return;
    }
    await walletAdapter.debit(currency, amount, 'wager', 'Dice wager');
    const result = rollDice();
    setRoll(result);
    const won = diceWins(result, target, mode);
    if (won) {
      const payout = Math.round(amount * multiplier * 100) / 100;
      await walletAdapter.credit(currency, payout, 'payout', `Dice win at ${multiplier}x`);
      await walletAdapter.collectHouseTake(currency, Math.max(0, amount * DICE_HOUSE_EDGE), 'payout', 'Dice disclosed house edge');
      setMessage(`Rolled ${result.toFixed(2)} · win ${payout} ${currency}`);
    } else {
      await walletAdapter.collectHouseTake(currency, amount, 'payout', 'Dice house result');
      setMessage(`Rolled ${result.toFixed(2)} · no win`);
    }
    await refreshWallet();
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Dice</Title>
      <Muted>Transparent roll from 0.00 to 99.99. Adjust the target to change win chance. Multiplier updates live.</Muted>
      <Banner>Disclosed house edge: {formatPct(DICE_HOUSE_EDGE)}. Multiplier = (1 − edge) / win chance.</Banner>
      <View style={styles.panel}>
        <Text style={styles.big}>{roll == null ? '—' : roll.toFixed(2)}</Text>
        <Text style={styles.msg}>{message}</Text>
        <Text style={styles.meta}>Target {target.toFixed(2)} · {mode} · chance {chance.toFixed(2)}% · pays {multiplier.toFixed(2)}x</Text>
      </View>
      <View style={styles.row}>
        <GoldButton label="Roll under" tone={mode === 'under' ? 'gold' : 'ghost'} onPress={() => setMode('under')} />
        <GoldButton label="Roll over" tone={mode === 'over' ? 'gold' : 'ghost'} onPress={() => setMode('over')} />
      </View>
      <View style={styles.row}>
        <GoldButton label="-5" tone="ghost" onPress={() => setTarget((value) => Math.max(2, value - 5))} />
        <GoldButton label="-1" tone="ghost" onPress={() => setTarget((value) => Math.max(2, value - 1))} />
        <GoldButton label="+1" tone="ghost" onPress={() => setTarget((value) => Math.min(98, value + 1))} />
        <GoldButton label="+5" tone="ghost" onPress={() => setTarget((value) => Math.min(98, value + 5))} />
      </View>
      <Field value={bet} onChange={setBet} keyboardType="decimal-pad" />
      <GoldButton label={`Roll ${currency}`} onPress={play} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, paddingBottom: 48 },
  panel: { backgroundColor: colors.bgCard, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', gap: 8 },
  big: { color: colors.gold, fontSize: 56, fontWeight: '800' },
  msg: { color: colors.cream },
  meta: { color: colors.muted, textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
