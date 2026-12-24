import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';

import { authStore } from '@/storage/auth-store';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';


SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const tokens = await authStore.getTokens();
        if (!cancelled) setIsAuthenticated(!!tokens);
      } catch {
        if (!cancelled) setIsAuthenticated(false);
      } finally {
        if (!cancelled) {
          setChecking(false);
          // Sembunyikan splash screen setelah auth dicek dan siap render konten.
          SplashScreen.hideAsync().catch(() => undefined);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Saat masih mengecek auth, biarkan splash screen tetap tampil agar tidak layar kosong/macet.
  if (checking) {
    return (
      <ThemeProvider value={DarkTheme}>
        <StatusBar style="light" />
        <View style={styles.splashContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.splashText}>Memuat NgeGig…</Text>
        </View>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        {!isAuthenticated ? (
          <Stack.Screen name="auth" />
        ) : (
          <>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="task/[id]" />
            <Stack.Screen name="wallet/withdraw" />
            <Stack.Screen name="cv" />
            <Stack.Screen name="advertiser/create" />
          </>
        )}
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  splashText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
