import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { PlayingCard } from '@/components/PlayingCard';
import { GoldButton, Muted } from '@/components/ui';
import {
  applyAction,
  botAction,
  displayedPot,
  heroTimeoutAction,
  legalActions,
  startHand,
  type PokerAction,
  type TableState,
} from '@/games/poker/engine';
import { colors } from '@/theme/tokens';
import { formatAmount } from '@/utils/format';
import type { Currency } from '@/adapters/WalletAdapter';

const TURN_MS = 18000;

export function PokerArena({
  table,
  currency,
  rakeLabel,
  onTable,
  onHandComplete,
  autoStart = true,
}: {
  table: TableState;
  currency: Currency;
  rakeLabel: string;
  onTable: (next: TableState) => void;
  onHandComplete?: (finished: TableState) => void;
  autoStart?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const tightDesktop = !compact && height <= 860;
  const [seconds, setSeconds] = useState(18);
  const tableRef = useRef(table);
  const completedHand = useRef(0);

  useEffect(() => {
    tableRef.current = table;
  }, [table]);

  useEffect(() => {
    if (!autoStart) return;
    if (table.handOver && table.seats.filter((seat) => seat.stack > 0).length >= 2) {
      const timer = setTimeout(() => onTable(startHand(tableRef.current)), 1600);
      return () => clearTimeout(timer);
    }
  }, [autoStart, table.handOver, table.handNumber, onTable, table.seats]);

  useEffect(() => {
    if (table.handOver || table.actor < 0) return;
    const actor = table.seats[table.actor];
    if (!actor) return;
    if (!actor.isHero) {
      const timer = setTimeout(() => onTable(applyAction(tableRef.current, botAction(tableRef.current))), 650);
      return () => clearTimeout(timer);
    }
    const started = performance.now();
    const tick = setInterval(() => {
      const left = Math.max(0, Math.ceil((TURN_MS - (performance.now() - started)) / 1000));
      setSeconds(left);
      if (left <= 0) {
        clearInterval(tick);
        onTable(applyAction(tableRef.current, heroTimeoutAction(tableRef.current)));
      }
    }, 250);
    return () => clearInterval(tick);
  }, [table.actor, table.handOver, table.handNumber, table.street, onTable, table.seats]);

  useEffect(() => {
    if (table.handOver && table.handNumber > 0 && completedHand.current !== table.handNumber) {
      completedHand.current = table.handNumber;
      onHandComplete?.(table);
    }
  }, [table, onHandComplete]);

  const heroTurn = !table.handOver && table.actor >= 0 && table.seats[table.actor]?.isHero;
  const options = useMemo(() => (heroTurn ? legalActions(table) : null), [heroTurn, table]);

  const act = (action: PokerAction) => onTable(applyAction(table, action));

  return (
    <View style={[styles.wrap, tightDesktop && styles.wrapTight]}>
      <View style={styles.hud}>
        <Text style={styles.hudText}>Hand #{table.handNumber}</Text>
        <Text style={styles.hudText}>Pot {formatAmount(displayedPot(table), currency)}</Text>
        <Text style={styles.hudText}>{rakeLabel}</Text>
        {table.lastRake > 0 ? <Text style={styles.rake}>Last rake {formatAmount(table.lastRake, currency)}</Text> : null}
      </View>
      <View style={[styles.felt, compact && styles.feltCompact, tightDesktop && styles.feltTight]}>
        <View style={[styles.board, tightDesktop && styles.boardTight]}>
          {table.board.length === 0 ? <Muted>Waiting for the flop</Muted> : table.board.map((card) => <PlayingCard key={card.id} card={card} small={tightDesktop} />)}
        </View>
        <Text style={styles.message}>{table.message}</Text>
        <View style={[styles.seats, tightDesktop && styles.seatsTight]}>
          {table.seats.map((seat, index) => (
            <View key={seat.id} style={[styles.seat, tightDesktop && styles.seatTight, table.actor === index && styles.seatAct, seat.isHero && styles.hero]}>
              <Text style={styles.seatName}>{seat.name}{table.button === index ? ' · D' : ''}</Text>
              <Text style={styles.stack}>{formatAmount(seat.stack, currency)}</Text>
              <View style={styles.hole}>
                {seat.hole.length === 0 ? null : seat.hole.map((card) => (
                  <PlayingCard key={card.id} card={card} hidden={!seat.isHero && !table.handOver} small />
                ))}
              </View>
              <Text style={styles.action}>{seat.folded ? 'Folded' : seat.lastAction}{seat.bet ? ` · ${seat.bet}` : ''}</Text>
            </View>
          ))}
        </View>
      </View>
      {heroTurn && options ? (
        <View style={styles.actions}>
          <Text style={styles.timer}>Your turn · {seconds}s</Text>
          <View style={styles.row}>
            <GoldButton label="Fold" tone="danger" onPress={() => act({ type: 'fold' })} />
            {options.canCheck ? <GoldButton label="Check" tone="ghost" onPress={() => act({ type: 'check' })} /> : null}
            {options.canCall ? <GoldButton label={`Call ${options.callAmount}`} onPress={() => act({ type: 'call' })} /> : null}
            {options.maxRaiseTo > table.currentBet ? (
              <GoldButton label={`Raise ${options.minRaiseTo}`} tone="success" onPress={() => act({ type: 'raise', amount: options.minRaiseTo })} />
            ) : null}
            <GoldButton label="All-in" tone="ghost" onPress={() => act({ type: 'allin' })} />
          </View>
        </View>
      ) : (
        <Muted>{table.handOver ? 'Next hand deals automatically.' : 'Waiting on other seats…'}</Muted>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  wrapTight: { gap: 8 },
  hud: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  hudText: { color: colors.goldSoft, fontWeight: '700' },
  rake: { color: colors.sc, fontWeight: '700' },
  felt: { backgroundColor: colors.felt, borderRadius: 28, borderWidth: 8, borderColor: '#3A2A16', padding: 16, minHeight: 360, gap: 12 },
  feltCompact: { minHeight: 420 },
  feltTight: { minHeight: 0, padding: 10, gap: 6, borderWidth: 6, borderRadius: 20 },
  board: { flexDirection: 'row', justifyContent: 'center', minHeight: 80, alignItems: 'center' },
  boardTight: { minHeight: 56 },
  message: { color: colors.cream, textAlign: 'center' },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  seatsTight: { gap: 6 },
  seat: { width: 150, backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 12, padding: 8, borderWidth: 1, borderColor: 'transparent' },
  seatTight: { width: 138, padding: 6, borderRadius: 10 },
  seatAct: { borderColor: colors.gold },
  hero: { backgroundColor: 'rgba(212,175,55,0.12)' },
  seatName: { color: colors.cream, fontWeight: '700' },
  stack: { color: colors.goldSoft, fontSize: 12 },
  hole: { flexDirection: 'row', marginVertical: 4 },
  action: { color: colors.muted, fontSize: 11 },
  actions: { gap: 8 },
  timer: { color: colors.gold, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
