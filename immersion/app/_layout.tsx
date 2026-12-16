import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { useDreamStore } from '@/stores/useDreamStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { colours, radius, typography } from '@/theme/tokens';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import {MorningEchoNavigation} from '@/components/system/MorningEchoNavigation';
import { ReleaseWatcher } from '@/components/system/ReleaseWatcher';

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const reducedMotion = useReducedMotionPreference();
  const [ready, setReady] = useState(false);
  const [startupError, setStartupError] = useState<string | null>(null);
  const hydrateDreams = useDreamStore((state) => state.hydrate);
  const hydrateSettings = useSettingsStore((state) => state.hydrate);

  const initialise = useCallback(async () => {
    setReady(false);
    setStartupError(null);
    try {
      await Promise.all([hydrateDreams(), hydrateSettings()]);
      const dreamError = useDreamStore.getState().error;
      if (dreamError) throw new Error(dreamError);
      setReady(true);
    } catch (error) {
      setStartupError(error instanceof Error ? error.message : 'The private dream vault could not be opened.');
    } finally {
      if (Platform.OS !== 'web') await SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [hydrateDreams, hydrateSettings]);

  useEffect(() => { void initialise(); }, [initialise]);

  if (!ready) {
    if (!startupError) return null;
    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <StatusBar style="light" />
          <SafeAreaView style={styles.errorSafe}>
            <View style={styles.errorIcon}><WebSafeIcon name="warning-outline" size={34} color={colours.amber} /></View>
            <Text style={styles.errorTitle}>The vault did not open</Text>
            <Text style={styles.errorBody}>{startupError}</Text>
            <Text style={styles.errorHint}>An unsuccessful read does not establish whether your records are intact. Keep existing storage, retry first, and avoid uninstalling or resetting the vault.</Text>
            <Pressable style={styles.retry} onPress={() => { void initialise(); }}><Text style={styles.retryText}>Retry safely</Text></Pressable>
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <ReleaseWatcher />
        <MorningEchoNavigation />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colours.void }, animation: reducedMotion ? 'none' : 'fade' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="dream/new" options={{ presentation: 'modal', animation: reducedMotion ? 'none' : 'slide_from_bottom' }} />
          <Stack.Screen name="dream/[id]" options={{ animation: reducedMotion ? 'none' : 'fade_from_bottom' }} />
          <Stack.Screen name="dream-meanings" />
          <Stack.Screen name="return-to-sleep" />
          <Stack.Screen name="paywall" options={{ presentation: 'modal', animation: reducedMotion ? 'none' : 'slide_from_bottom' }} />
          <Stack.Screen name="settings" options={{ animation: reducedMotion ? 'none' : 'slide_from_right' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colours.void },
  errorSafe: { flex: 1, backgroundColor: colours.void, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28 },
  errorIcon: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,200,107,0.08)', borderWidth: 1, borderColor: 'rgba(255,200,107,0.24)' },
  errorTitle: { ...typography.h1, color: colours.text, textAlign: 'center', marginTop: 22 },
  errorBody: { ...typography.body, color: colours.textMuted, textAlign: 'center', marginTop: 12 },
  errorHint: { ...typography.caption, color: colours.textFaint, textAlign: 'center', lineHeight: 19, marginTop: 14 },
  retry: { minWidth: 170, minHeight: 52, borderRadius: radius.pill, backgroundColor: colours.violet, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  retryText: { ...typography.bodyStrong, color: colours.white },
});
