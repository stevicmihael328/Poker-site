import { Link, usePathname } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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
  const phone = width <= 430;

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact, phone && styles.wrapPhone]}>
      <View style={styles.top}>
        <View>
          <Text style={[styles.brand, phone && styles.brandPhone]}>AURELIA</Text>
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
      <View style={[styles.nav, compact && styles.navWrap]}>
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} asChild>
            <Pressable style={StyleSheet.flatten([styles.navItem, phone && styles.navItemPhone, pathname === link.href && styles.navOn])}>
              <Text style={[styles.navText, compact && styles.navTextCompact, phone && styles.navTextPhone]}>{link.label}</Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.bgElevated, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6, gap: 8 },
  wrapCompact: { paddingHorizontal: 12, paddingTop: 8, gap: 6 },
  wrapPhone: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  brand: { color: colors.gold, fontSize: 22, fontWeight: '800', letterSpacing: 3 },
  brandPhone: { fontSize: 18, letterSpacing: 2 },
  sub: { color: colors.muted, fontSize: 12 },
  balances: { alignItems: 'flex-end', gap: 4 },
  ec: { color: colors.ec, fontWeight: '700' },
  sc: { color: colors.sc, fontWeight: '700' },
  toggle: { flexDirection: 'row', borderWidth: 1, borderColor: colors.line, borderRadius: 999, overflow: 'hidden' },
  togBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  togOn: { backgroundColor: '#3A3118' },
  togOnSc: { backgroundColor: '#16332F' },
  togText: { color: colors.cream, fontWeight: '700' },
  nav: { flexDirection: 'row', flexWrap: 'nowrap', gap: 8, paddingBottom: 2 },
  navWrap: { flexWrap: 'wrap', gap: 6 },
  navItem: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  navItemPhone: { paddingHorizontal: 8, paddingVertical: 6 },
  navOn: { borderColor: colors.gold, backgroundColor: '#2A2418' },
  navText: { color: colors.cream, fontWeight: '600' },
  navTextCompact: { fontSize: 13 },
  navTextPhone: { fontSize: 12 },
});
