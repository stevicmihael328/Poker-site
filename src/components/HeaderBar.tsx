import { Link, usePathname } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useAppState } from '@/context/AppState';
import { formatAmount } from '@/utils/format';
import { colors } from '@/theme/tokens';

const LINKS = [
  { href: '/', label: 'Lobby' },
  { href: '/poker', label: 'Cash' },
  { href: '/tournaments', label: 'Events' },
  { href: '/wallet', label: 'Wallet' },
  { href: '/treasury', label: 'Treasury' },
  { href: '/amoe', label: 'AMOE' },
  { href: '/rules', label: 'Rules' },
] as const;

export function HeaderBar() {
  const { currency, setCurrency, balances } = useAppState();
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const compact = width < 820;

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <View>
          <Text style={styles.brand}>AURELIA</Text>
          <Text style={styles.sub}>Poker Club · Play-money prototype</Text>
        </View>
        <View style={styles.balances}>
          <Text style={styles.ec}>{formatAmount(balances.ec, 'EC')}</Text>
          <Text style={styles.sc}>{formatAmount(balances.sc, 'SC')}</Text>
          <View style={styles.toggle}>
            <Pressable onPress={() => setCurrency('EC')} style={[styles.togBtn, currency === 'EC' && styles.togOn]}>
              <Text style={styles.togText}>EC</Text>
            </Pressable>
            <Pressable onPress={() => setCurrency('SC')} style={[styles.togBtn, currency === 'SC' && styles.togOnSc]}>
              <Text style={styles.togText}>SC</Text>
            </Pressable>
          </View>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.nav}>
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} asChild>
            <Pressable style={StyleSheet.flatten([styles.navItem, pathname === link.href && styles.navOn])}>
              <Text style={[styles.navText, compact && { fontSize: 13 }]}>{link.label}</Text>
            </Pressable>
          </Link>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.bgElevated, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, gap: 10 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  brand: { color: colors.gold, fontSize: 22, fontWeight: '800', letterSpacing: 3 },
  sub: { color: colors.muted, fontSize: 12 },
  balances: { alignItems: 'flex-end', gap: 4 },
  ec: { color: colors.ec, fontWeight: '700' },
  sc: { color: colors.sc, fontWeight: '700' },
  toggle: { flexDirection: 'row', borderWidth: 1, borderColor: colors.line, borderRadius: 999, overflow: 'hidden' },
  togBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  togOn: { backgroundColor: '#3A3118' },
  togOnSc: { backgroundColor: '#16332F' },
  togText: { color: colors.cream, fontWeight: '700' },
  nav: { gap: 8, paddingBottom: 4 },
  navItem: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  navOn: { borderColor: colors.gold, backgroundColor: '#2A2418' },
  navText: { color: colors.cream, fontWeight: '600' },
});
