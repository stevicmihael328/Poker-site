import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppState } from '@/context/AppState';
import { colors } from '@/theme/tokens';
import { Banner, Field, GoldButton, Muted, Title } from './ui';

export function GateLayer({ children }: { children: React.ReactNode }) {
  const { ready, ageVerified, geoBlocked, geoCountry, geoOverride, verifyAge, setGeoOverride } = useAppState();
  const [birth, setBirth] = useState('1990-01-15');
  const [error, setError] = useState('');

  if (!ready) {
    return (
      <View style={styles.center}>
        <Title>Aurelia</Title>
        <Muted>Opening the salon…</Muted>
      </View>
    );
  }

  if (!ageVerified) {
    return (
      <View style={styles.center}>
        <Title>21+ Age Verification</Title>
        <Muted>This prototype is restricted to adults 21 and older. Enter your date of birth (YYYY-MM-DD).</Muted>
        <Field value={birth} onChange={setBirth} placeholder="YYYY-MM-DD" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <GoldButton
          label="Confirm I am 21 or older"
          onPress={async () => {
            const ok = await verifyAge(birth);
            setError(ok ? '' : 'You must be 21 or older to enter.');
          }}
        />
        <Banner>Prototype access gate only. Not a legal compliance determination.</Banner>
      </View>
    );
  }

  if (geoBlocked) {
    return (
      <View style={styles.center}>
        <Title>Restricted jurisdiction</Title>
        <Muted>
          Access from the United States is blocked by default in this prototype
          {geoCountry === 'US' ? ' (detected region: US).' : '.'} This is a demo control, not legal advice.
        </Muted>
        <Banner>
          Demo / Reviewer Override lets you test the app locally. Enabling it does not authorize real-money play.
        </Banner>
        <GoldButton label="Enable Demo / Reviewer Override" onPress={() => setGeoOverride(true)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {geoOverride ? (
        <View style={styles.override}>
          <Text style={styles.overrideText}>Demo / Reviewer Override is on. U.S. geo-block bypassed for local testing only.</Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' },
  error: { color: colors.danger },
  override: { backgroundColor: '#3A2414', paddingHorizontal: 16, paddingVertical: 8 },
  overrideText: { color: colors.goldSoft, fontSize: 12 },
});
