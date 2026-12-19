import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GateLayer } from '@/components/Gates';
import { HeaderBar } from '@/components/HeaderBar';
import { AppProvider, useAppState } from '@/context/AppState';
import { colors } from '@/theme/tokens';

function Frame() {
  const { ageVerified, geoBlocked, ready } = useAppState();
  const showChrome = ready && ageVerified && !geoBlocked;
  return (
    <GateLayer>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {showChrome ? <HeaderBar /> : null}
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
      </View>
    </GateLayer>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <Frame />
      </AppProvider>
    </SafeAreaProvider>
  );
}
