import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { walletAdapter } from '@/adapters/MockWalletAdapter';
import { PokerArena } from '@/components/PokerArena';
import { Banner, GoldButton, Muted, Title } from '@/components/ui';
import { useAppState } from '@/context/AppState';
import { createTournamentTable, type TableState } from '@/games/poker/engine';
import { TOURNAMENTS, prizeBreakdown, tournamentFee } from '@/games/poker/tables';
import { colors } from '@/theme/tokens';
import { formatAmount } from '@/utils/format';
import { randomInt } from '@/utils/rng';

interface FieldPlayer {
  id: string;
  name: string;
  stack: number;
  isHero: boolean;
}

const BOTS = ['Mira', 'Cassian', 'Noor', 'Ellis', 'Pia', 'Rafi', 'Soren', 'Ivy', 'Jules', 'Kenji', 'Lila', 'Omar', 'Quinn', 'Bea', 'Theo', 'Uma', 'Vik', 'Wynn', 'Yael', 'Zed', 'Ari', 'Bo', 'Cy', 'Dee', 'Eve', 'Fox'];

export default function TournamentPlay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = TOURNAMENTS.find((item) => item.id === id) ?? TOURNAMENTS[0];
  const { currency, refreshWallet } = useAppState();
  const router = useRouter();
  const [table, setTable] = useState<TableState | null>(null);
  const [levelIdx, setLevelIdx] = useState(0);
  const [remaining, setRemaining] = useState(event.field);
  const [status, setStatus] = useState('Registering…');
  const [place, setPlace] = useState<number | null>(null);
  const field = useRef<FieldPlayer[]>([]);
  const registered = useRef(false);
  const paid = useRef(false);

  const level = event.blinds[Math.min(levelIdx, event.blinds.length - 1)];

  const seatTable = (players: FieldPlayer[], nextLevel = level) => {
    const live = players.filter((player) => player.stack > 0);
    const hero = live.find((player) => player.isHero);
    const others = live.filter((player) => !player.isHero).slice(0, 5);
    const seated = hero ? [hero, ...others] : others.slice(0, 6);
    setTable(createTournamentTable(nextLevel.sb, nextLevel.bb, nextLevel.ante, seated));
  };

  useEffect(() => {
    if (registered.current) return;
    registered.current = true;
    (async () => {
      const fee = tournamentFee(event.buyIn);
      try {
        await walletAdapter.debit(currency, event.buyIn, 'tournament_buyin', `${event.name} buy-in`);
        await walletAdapter.debit(currency, fee, 'tournament_fee', `${event.name} 5% house fee`);
        await walletAdapter.collectHouseTake(currency, fee, 'tournament_fee', `${event.name} 5% fee retained in Operator Treasury`);
        await refreshWallet();
        field.current = [
          { id: 'hero', name: 'You', stack: event.startingStack, isHero: true },
          ...Array.from({ length: event.field - 1 }, (_, index) => ({
            id: `bot_${index}`,
            name: BOTS[index % BOTS.length],
            stack: event.startingStack,
            isHero: false,
          })),
        ];
        setRemaining(event.field);
        setStatus('Tournament running');
        seatTable(field.current, event.blinds[0]);
      } catch (err) {
        setStatus(err instanceof Error ? err.message : 'Registration failed');
      }
    })();
  }, [currency, event, refreshWallet]);

  const finishIfNeeded = useCallback(async (players: FieldPlayer[]) => {
    const live = players.filter((player) => player.stack > 0);
    setRemaining(live.length);
    const hero = players.find((player) => player.isHero);
    if (hero && hero.stack <= 0 && place == null) {
      const finish = live.length + 1;
      setPlace(finish);
      setStatus(`Eliminated in place #${finish}`);
      const prize = prizeBreakdown(event).find((row) => row.place === finish);
      if (prize && !paid.current) {
        paid.current = true;
        await walletAdapter.credit(currency, prize.amount, 'tournament_prize', `${event.name} prize for place #${finish}`);
        await refreshWallet();
      }
      return true;
    }
    if (live.length === 1 && live[0].isHero && !paid.current) {
      paid.current = true;
      setPlace(1);
      const prize = prizeBreakdown(event)[0];
      await walletAdapter.credit(currency, prize.amount, 'tournament_prize', `${event.name} first-place prize`);
      await refreshWallet();
      setStatus(`You won ${formatAmount(prize.amount, currency)}`);
      return true;
    }
    return live.length <= 1 || (!!hero && hero.stack <= 0);
  }, [currency, event, place, refreshWallet]);

  const onHandComplete = useCallback(async (finished: TableState) => {
    const byId = new Map(finished.seats.map((seat) => [seat.id, seat.stack]));
    field.current = field.current.map((player) => (byId.has(player.id) ? { ...player, stack: byId.get(player.id) ?? 0 } : player));

    if (event.kind === 'mtt') {
      const offTable = field.current.filter((player) => player.stack > 0 && !finished.seats.some((seat) => seat.id === player.id));
      if (offTable.length > 0 && randomInt(100) < 45) {
        const victim = offTable[randomInt(offTable.length)];
        victim.stack = 0;
      }
    }

    const handsIntoLevel = finished.handNumber;
    const current = event.blinds[Math.min(levelIdx, event.blinds.length - 1)];
    let nextLevelIdx = levelIdx;
    if (handsIntoLevel > 0 && handsIntoLevel % current.hands === 0 && levelIdx < event.blinds.length - 1) {
      nextLevelIdx = levelIdx + 1;
      setLevelIdx(nextLevelIdx);
    }

    const done = await finishIfNeeded(field.current);
    if (done) {
      setTable({ ...finished, handOver: true, message: 'Tournament complete' });
      return;
    }

    const nextLevel = event.blinds[Math.min(nextLevelIdx, event.blinds.length - 1)];
    const live = field.current.filter((player) => player.stack > 0);
    if (live.length <= 6 || finished.seats.filter((seat) => seat.stack > 0).length < 3) {
      seatTable(field.current, nextLevel);
    } else if (table) {
      setTable({
        ...finished,
        sb: nextLevel.sb,
        bb: nextLevel.bb,
        ante: nextLevel.ante,
        seats: finished.seats.map((seat) => ({ ...seat, sittingOut: seat.stack <= 0 })),
      });
    }
  }, [event, finishIfNeeded, levelIdx, table]);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>{event.name}</Title>
      <Text style={styles.meta}>{status} · {remaining} left · Level {level.level} blinds {level.sb}/{level.bb}{level.ante ? ` ante ${level.ante}` : ''}</Text>
      <Banner>Automated tournament: blinds rise on schedule, busted stacks are removed, prizes pay from the buy-in pool. 5% fee already collected.</Banner>
      {table ? (
        <PokerArena
          table={table}
          currency={currency}
          rakeLabel="Tournament · no pot rake · 5% buy-in fee"
          onTable={setTable}
          onHandComplete={onHandComplete}
          autoStart={place == null && remaining > 1}
        />
      ) : (
        <Muted>{status}</Muted>
      )}
      <GoldButton label="Back to events" tone="ghost" onPress={() => router.replace('/tournaments')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 48 },
  meta: { color: colors.goldSoft },
});
