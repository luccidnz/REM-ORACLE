import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { colours, spacing, typography } from '@/theme/tokens';

const FULL_BOOT_MS = 9800;
const QUICK_BOOT_MS = 2300;
const messages = ['Opening the vault', 'Tracing dream threads', 'Listening for symbols', 'Aligning the constellation'];
const splashSource = require('../assets/branding/rem-oracle-splash-portrait.png');

export default function BootScreen() {
  const onboarded = useSettingsStore((state) => state.hasCompletedOnboarding);
  const fullBoot = useSettingsStore((state) => state.fullBootEveryLaunch);
  const reduceMotion = useReducedMotionPreference();
  const battery = useSettingsStore((state) => state.mapQuality === 'battery');
  const duration = reduceMotion ? 1000 : fullBoot ? FULL_BOOT_MS : QUICK_BOOT_MS;
  const [stage, setStage] = useState(0);
  const [canEnter, setCanEnter] = useState(false);
  const departed = useRef(false);
  const drift = useRef(new Animated.Value(0)).current;
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.max(160, height - 155);
  const heroWidth = Math.min(width, heroHeight * 0.72);
  const enter = useCallback(() => {
    if (departed.current) return;
    departed.current = true;
    router.replace(onboarded ? '/(tabs)/map' : '/onboarding');
  }, [onboarded]);

  useEffect(() => {
    const timers = [setTimeout(enter, duration), setTimeout(() => setCanEnter(true), Math.min(1800, duration / 3))];
    if (!reduceMotion) {
      for (let i = 1; i < messages.length; i++) {
        timers.push(setTimeout(() => setStage(i), duration * i / messages.length));
      }
    }
    const animation = Animated.timing(drift, {
      toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    });
    if (!reduceMotion && !battery) animation.start();
    return () => {
      timers.forEach(clearTimeout);
      animation.stop();
    };
  }, [battery, drift, duration, enter, reduceMotion]);

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#080a1d', '#040510', '#151226']} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={styles.stage} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { width: heroWidth, height: heroHeight, maxHeight: heroWidth * 1.78 }]}>
          <Animated.Image
            source={splashSource}
            accessibilityLabel="REM ORACLE by Tohunga-Tech"
            resizeMode="cover"
            style={[styles.art, !reduceMotion && !battery && {
              transform: [{ scale: drift.interpolate({ inputRange: [0, 1], outputRange: [1.035, 1] }) }],
            }]}
          />
          <LinearGradient pointerEvents="none" colors={['#04051000', '#04051000', '#0a0a18']} locations={[0, 0.8, 1]} style={StyleSheet.absoluteFill} />
        </View>
        <View style={styles.console}>
          <View style={styles.rail} accessible accessibilityRole="progressbar" accessibilityLabel="Opening the dream vault" accessibilityValue={{ min: 0, max: 4, now: stage + 1 }}>
            {messages.map((message, i) => <View key={message} style={[styles.segment, i <= stage && styles.lit]} />)}
          </View>
          <Text style={styles.message}>{messages[stage]}</Text>
          <View style={styles.actionSlot}>
            {canEnter && <Pressable onPress={enter} accessibilityRole="button" style={({ pressed }) => [styles.enter, pressed && styles.pressed]}>
              <Text style={styles.enterText}>Enter now</Text>
            </Pressable>}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#040510' },
  stage: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 6 },
  hero: { overflow: 'hidden', backgroundColor: '#040510' },
  art: { width: '100%', height: '100%' },
  console: { alignItems: 'center', padding: spacing.sm, width: '100%', maxWidth: 430 },
  rail: { width: '68%', flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 2, borderRadius: 1, backgroundColor: '#433c58' },
  lit: { backgroundColor: '#9ce7dc' },
  message: { ...typography.caption, color: colours.text, marginTop: 12, textAlign: 'center', letterSpacing: 0.5 },
  actionSlot: { marginTop: 4, minHeight: 46, justifyContent: 'center' },
  enter: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20 },
  enterText: { ...typography.overline, color: '#d3c3f0', textTransform: 'uppercase' },
  pressed: { opacity: 0.68 },
});
