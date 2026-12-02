import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { colors } from '@vibe/shared';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { persistDehydrateOptions, queryClient, queryPersister } from '../src/api/query-client';
import { AfterAuthNotice } from '../src/auth/AfterAuthNotice';
import { useSession } from '../src/auth/session';
import { useLocalPrefsHydrated } from '../src/state/local-prefs';
import { fontAssets } from '../src/ui/theme';
import { ToastProvider } from '../src/ui/Toast';

void SplashScreen.preventAutoHideAsync();

/** Bump to drop cached API data after a breaking response change. */
const CACHE_BUSTER = 'v1';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const status = useSession((s) => s.status);
  const bootstrap = useSession((s) => s.bootstrap);
  const prefsHydrated = useLocalPrefsHydrated();
  const ready = (fontsLoaded || !!fontError) && status !== 'loading' && prefsHydrated;

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister: queryPersister,
          maxAge: 24 * 60 * 60_000,
          buster: CACHE_BUSTER,
          dehydrateOptions: persistDehydrateOptions,
        }}
      >
        <ToastProvider>
          <AfterAuthNotice />
          <StatusBar style="dark" />
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
          >
            <Stack.Screen
              name="save-to-collection"
              options={{ presentation: 'formSheet', sheetAllowedDetents: [0.6, 1] }}
            />
            <Stack.Screen name="sign-in" options={{ presentation: 'modal' }} />
            <Stack.Screen name="join" options={{ presentation: 'modal' }} />
          </Stack>
        </ToastProvider>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
