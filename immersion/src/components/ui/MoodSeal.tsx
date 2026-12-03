import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { MOOD_PALETTE } from '@/core/analysis/lexicons';
import type { DreamMood } from '@/core/models';

/** A static two-layer seal, also suitable for recycled journal rows. */
export function MoodSeal({ mood, size = 36 }: { mood: DreamMood; size?: number }) {
  const { primary, glow } = MOOD_PALETTE[mood];
  return (
    <View accessible={false} pointerEvents="none" style={[styles.orbit, {
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: primary + '12', borderColor: glow + '40',
    }]}>
      <LinearGradient colors={[glow, primary, '#17122A']} locations={[0, 0.42, 1]}
        start={{ x: 0.26, y: 0.1 }} end={{ x: 0.8, y: 0.94 }} style={styles.core} />
      <View style={[styles.satellite, { backgroundColor: glow }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  orbit: { flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  core: { width: '61%', height: '61%', borderRadius: 100 },
  satellite: { position: 'absolute', width: 4, height: 4, borderRadius: 2, top: '12%', right: '11%' },
});
