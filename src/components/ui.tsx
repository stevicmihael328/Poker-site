import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import { colors, radii } from '@/theme/tokens';

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Title({ children }: { children: React.ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function GoldButton({ label, onPress, disabled, tone = 'gold' }: { label: string; onPress: () => void; disabled?: boolean; tone?: 'gold' | 'ghost' | 'danger' | 'success' }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.btn, tone === 'ghost' && styles.ghost, tone === 'danger' && styles.danger, tone === 'success' && styles.success, disabled && styles.disabled]}>
      <Text style={[styles.btnText, tone === 'ghost' && styles.ghostText]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ value, onChange, placeholder, keyboardType }: { value: string; onChange: (value: string) => void; placeholder?: string; keyboardType?: 'default' | 'numeric' | 'decimal-pad' }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      keyboardType={keyboardType}
      style={styles.input}
    />
  );
}

export function Banner({ children, tone = 'warn' }: { children: React.ReactNode; tone?: 'warn' | 'info' }) {
  return (
    <View style={[styles.banner, tone === 'info' && styles.bannerInfo]}>
      <Text style={styles.bannerText}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  card: { backgroundColor: colors.bgCard, borderColor: colors.line, borderWidth: 1, borderRadius: radii.md, padding: 16, gap: 8 },
  title: { color: colors.cream, fontSize: 28, fontWeight: '700', letterSpacing: 0.4 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  btn: { backgroundColor: colors.gold, paddingVertical: 12, paddingHorizontal: 16, borderRadius: radii.sm, alignItems: 'center' },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.gold },
  danger: { backgroundColor: colors.danger },
  success: { backgroundColor: colors.success },
  disabled: { opacity: 0.45 },
  btnText: { color: '#1A1408', fontWeight: '700' },
  ghostText: { color: colors.goldSoft },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radii.sm, color: colors.cream, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.bgElevated },
  banner: { backgroundColor: '#3A2414', borderColor: colors.gold, borderWidth: 1, borderRadius: radii.sm, padding: 12 },
  bannerInfo: { backgroundColor: '#14241F', borderColor: colors.sc },
  bannerText: { color: colors.cream, lineHeight: 20 },
});
