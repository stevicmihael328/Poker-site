import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import { Banner, GoldButton, Muted, Title } from '@/components/ui';
import { useActiveBalance, useAppState } from '@/context/AppState';
import { colorOf, settleRoulette, spinWheel, type RouletteBet } from '@/games/roulette/engine';
import { colors } from '@/theme/tokens';
import { randomId } from '@/utils/rng';

const CHIPS = [1, 5, 25, 100];

export default function RouletteScreen() {
  const { currency, refreshWallet } = useAppState();
  const balance = useActiveBalance();
  const [chip, setChip] = useState(5);
  const [bets, setBets] = useState<RouletteBet[]>([]);
  const [result, setResult] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState('Place inside or outside bets.');

  const addBet = (partial: Omit<RouletteBet, 'id' | 'amount'>) => {
    setBets((prev) => [...prev, { ...partial, id: randomId('rb'), amount: chip }]);
  };

  const spin = async () => {
    const total = bets.reduce((sum, bet) => sum + bet.amount, 0);
    if (!total || total > balance) {
      setMessage('Place bets within your balance.');
      return;
    }
    setSpinning(true);
    await walletAdapter.debit(currency, total, 'wager', 'Roulette wagers');
    let ticks = 0;
    const anim = setInterval(() => {
      setResult(spinWheel());
      ticks += 1;
      if (ticks > 12) clearInterval(anim);
    }, 80);
    setTimeout(async () => {
      const landed = spinWheel();
      const payout = settleRoulette(bets, landed);
      setResult(landed);
      if (payout > 0) await walletAdapter.credit(currency, payout, 'payout', `Roulette win on ${landed}`);
      const lost = total - payout;
      if (lost > 0) await walletAdapter.collectHouseTake(currency, lost, 'payout', 'Roulette house result');
      setMessage(`Ball landed on ${landed}. Returned ${payout} ${currency}.`);
      setBets([]);
      setSpinning(false);
      await refreshWallet();
    }, 1100);
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>European Roulette</Title>
      <Muted>Single zero, 0–36. Straight 35:1, split 17:1, street 11:1, corner 8:1, six-line 5:1, dozens/columns 2:1, even money 1:1.</Muted>
      <Banner tone="info">House edge is the natural 2.70% from the single zero. Odds are not adjusted.</Banner>
      <View style={[styles.wheel, result != null && { borderColor: colorOf(result) === 'red' ? '#B42318' : colorOf(result) === 'black' ? '#111' : colors.success }]}>
        <Text style={styles.result}>{result == null ? '—' : result}</Text>
      </View>
      <Text style={styles.msg}>{message}</Text>
      <View style={styles.row}>
        {CHIPS.map((value) => (
          <Pressable key={value} onPress={() => setChip(value)} style={[styles.chip, chip === value && styles.chipOn]}>
            <Text style={styles.chipText}>{value}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.numbers}>
        <Pressable onPress={() => addBet({ kind: 'straight', numbers: [0], label: '0' })} style={[styles.num, styles.green]}><Text style={styles.numText}>0</Text></Pressable>
        {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
          <Pressable key={n} onPress={() => addBet({ kind: 'straight', numbers: [n], label: String(n) })} style={[styles.num, colorOf(n) === 'red' ? styles.red : styles.black]}>
            <Text style={styles.numText}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <GoldButton label="1-18" tone="ghost" onPress={() => addBet({ kind: 'low', numbers: [], label: 'Low' })} />
        <GoldButton label="Even" tone="ghost" onPress={() => addBet({ kind: 'even', numbers: [], label: 'Even' })} />
        <GoldButton label="Red" tone="danger" onPress={() => addBet({ kind: 'red', numbers: [], label: 'Red' })} />
        <GoldButton label="Black" tone="ghost" onPress={() => addBet({ kind: 'black', numbers: [], label: 'Black' })} />
        <GoldButton label="Odd" tone="ghost" onPress={() => addBet({ kind: 'odd', numbers: [], label: 'Odd' })} />
        <GoldButton label="19-36" tone="ghost" onPress={() => addBet({ kind: 'high', numbers: [], label: 'High' })} />
      </View>
      <View style={styles.row}>
        <GoldButton label="1st 12" tone="ghost" onPress={() => addBet({ kind: 'dozen', numbers: [1,2,3,4,5,6,7,8,9,10,11,12], label: 'Dozen 1' })} />
        <GoldButton label="2nd 12" tone="ghost" onPress={() => addBet({ kind: 'dozen', numbers: [13,14,15,16,17,18,19,20,21,22,23,24], label: 'Dozen 2' })} />
        <GoldButton label="3rd 12" tone="ghost" onPress={() => addBet({ kind: 'dozen', numbers: [25,26,27,28,29,30,31,32,33,34,35,36], label: 'Dozen 3' })} />
      </View>
      <View style={styles.row}>
        <GoldButton label="Col 1" tone="ghost" onPress={() => addBet({ kind: 'column', numbers: [1,4,7,10,13,16,19,22,25,28,31,34], label: 'Column 1' })} />
        <GoldButton label="Col 2" tone="ghost" onPress={() => addBet({ kind: 'column', numbers: [2,5,8,11,14,17,20,23,26,29,32,35], label: 'Column 2' })} />
        <GoldButton label="Col 3" tone="ghost" onPress={() => addBet({ kind: 'column', numbers: [3,6,9,12,15,18,21,24,27,30,33,36], label: 'Column 3' })} />
      </View>
      <View style={styles.row}>
        <GoldButton label="Split 1-2" tone="ghost" onPress={() => addBet({ kind: 'split', numbers: [1, 2], label: 'Split 1-2' })} />
        <GoldButton label="Street 1-3" tone="ghost" onPress={() => addBet({ kind: 'street', numbers: [1, 2, 3], label: 'Street 1-3' })} />
        <GoldButton label="Corner 1-5" tone="ghost" onPress={() => addBet({ kind: 'corner', numbers: [1, 2, 4, 5], label: 'Corner 1-5' })} />
        <GoldButton label="Six 1-6" tone="ghost" onPress={() => addBet({ kind: 'sixline', numbers: [1, 2, 3, 4, 5, 6], label: 'Six line 1-6' })} />
      </View>
      <Muted>Open bets: {bets.map((bet) => `${bet.label} ${bet.amount}`).join(', ') || 'none'}</Muted>
      <GoldButton label={spinning ? 'Spinning…' : `Spin ${currency}`} disabled={spinning} onPress={spin} />
      <GoldButton label="Clear bets" tone="ghost" onPress={() => setBets([])} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, paddingBottom: 48 },
  wheel: { alignSelf: 'center', width: 120, height: 120, borderRadius: 60, borderWidth: 6, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.feltDark },
  result: { color: colors.cream, fontSize: 36, fontWeight: '800' },
  msg: { color: colors.cream, textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: '#3A3118' },
  chipText: { color: colors.cream, fontWeight: '700' },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  num: { width: 42, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '700' },
  red: { backgroundColor: '#8E1E1E' },
  black: { backgroundColor: '#1A1A1A' },
  green: { backgroundColor: '#1F7A4D' },
});
