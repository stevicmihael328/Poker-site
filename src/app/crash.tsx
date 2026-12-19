import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import { Banner, Field, GoldButton, Muted, Title } from '@/components/ui';
import { useActiveBalance, useAppState } from '@/context/AppState';
import { CRASH_HOUSE_EDGE, crashMultiplierAt, crashRtp, generateCrashPoint } from '@/games/crash/engine';
import { colors } from '@/theme/tokens';
import { formatPct } from '@/utils/format';

export default function CrashScreen() {
  const { currency, refreshWallet } = useAppState();
  const balance = useActiveBalance();
  const [bet, setBet] = useState('10');
  const [auto, setAuto] = useState('2.00');
  const [running, setRunning] = useState(false);
  const [multiplier, setMultiplier] = useState(1);
  const [history, setHistory] = useState<number[]>([]);
  const [message, setMessage] = useState('Place a bet to start a round.');
  const crashAt = useRef(1);
  const started = useRef(0);
  const stake = useRef(0);
  const cashed = useRef(false);
  const frame = useRef<number | null>(null);

  const stopLoop = () => {
    if (frame.current != null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };

  useEffect(() => () => stopLoop(), []);

  useEffect(() => {
    if (!running) return;
    let alive = true;
    const settleCrash = async (cashedOut: boolean, at: number) => {
      stopLoop();
      setRunning(false);
      setHistory((prev) => [crashAt.current, ...prev].slice(0, 12));
      if (cashedOut) {
        const payout = Math.round(stake.current * at * 100) / 100;
        await walletAdapter.credit(currency, payout, 'payout', `Crash cash-out at ${at.toFixed(2)}x`);
        setMessage(`Cashed out at ${at.toFixed(2)}x for ${payout} ${currency}. Crash was ${crashAt.current.toFixed(2)}x.`);
      } else {
        await walletAdapter.collectHouseTake(currency, stake.current, 'payout', 'Crash house result');
        setMessage(`Crashed at ${crashAt.current.toFixed(2)}x.`);
      }
      await refreshWallet();
    };
    const tick = () => {
      if (!alive) return;
      const elapsed = performance.now() - started.current;
      const next = crashMultiplierAt(elapsed);
      setMultiplier(next);
      const autoAt = Number(auto);
      if (!cashed.current && autoAt >= 1.01 && next >= autoAt && autoAt < crashAt.current) {
        cashed.current = true;
        settleCrash(true, autoAt);
        return;
      }
      if (next >= crashAt.current) {
        settleCrash(false, next);
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      alive = false;
      stopLoop();
    };
  }, [running, auto, currency, refreshWallet]);

  const launch = async () => {
    const amount = Number(bet);
    if (!amount || amount <= 0 || amount > balance || running) {
      setMessage('Enter a valid bet.');
      return;
    }
    await walletAdapter.debit(currency, amount, 'wager', 'Crash wager');
    stake.current = amount;
    cashed.current = false;
    crashAt.current = generateCrashPoint();
    started.current = performance.now();
    setRunning(true);
    setMultiplier(1);
    setMessage('Multiplier climbing…');
    await refreshWallet();
  };

  const cashOut = async () => {
    if (!running || cashed.current) return;
    cashed.current = true;
    stopLoop();
    setRunning(false);
    setHistory((prev) => [crashAt.current, ...prev].slice(0, 12));
    const payout = Math.round(stake.current * multiplier * 100) / 100;
    await walletAdapter.credit(currency, payout, 'payout', `Crash cash-out at ${multiplier.toFixed(2)}x`);
    setMessage(`Cashed out at ${multiplier.toFixed(2)}x for ${payout} ${currency}. Crash was ${crashAt.current.toFixed(2)}x.`);
    await refreshWallet();
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Crash</Title>
      <Muted>Watch the multiplier rise and cash out before it breaks. Auto cash-out is optional.</Muted>
      <Banner>Disclosed house edge {formatPct(CRASH_HOUSE_EDGE)} · RTP {formatPct(crashRtp())}. Instant 1.00x rounds create the edge.</Banner>
      <View style={styles.stage}>
        <Text style={[styles.mult, running ? styles.live : null]}>{multiplier.toFixed(2)}x</Text>
        <Text style={styles.msg}>{message}</Text>
      </View>
      <Field value={bet} onChange={setBet} keyboardType="decimal-pad" placeholder="Bet" />
      <Field value={auto} onChange={setAuto} keyboardType="decimal-pad" placeholder="Auto cash-out" />
      <View style={styles.row}>
        <GoldButton label={running ? 'In flight' : `Bet ${currency}`} disabled={running} onPress={launch} />
        <GoldButton label="Cash out" tone="success" disabled={!running} onPress={cashOut} />
      </View>
      <Muted>History: {history.map((point) => `${point.toFixed(2)}x`).join('  ') || '—'}</Muted>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, paddingBottom: 48 },
  stage: { minHeight: 220, borderRadius: 20, backgroundColor: '#10151A', borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 8 },
  mult: { color: colors.cream, fontSize: 64, fontWeight: '800' },
  live: { color: colors.gold },
  msg: { color: colors.muted },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
